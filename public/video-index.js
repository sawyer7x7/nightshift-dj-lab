// Chrome's live VP8/Opus MediaRecorder stream has no duration or seek table.
// Only finish that exact layout. If the browser already muxed a file, or
// writes a different container, leave its bytes alone.
// https://www.webmproject.org/docs/container/  ·  https://www.matroska.org/technical/elements.html
const cluster=0x1f43b675
function width(x){
  if(!x)throw Error('Missing field')
  return Math.clz32(x)-23
}
const be32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255]
function indexWebM(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  function number(pos,length){
    let n=0
    for(let i=pos;i<pos+length;i++)n=n*256+view.getUint8(i)
    return n
  }
  function field(pos){
    const idBytes=width(bytes[pos])
    if(idBytes>4)throw Error('Unsupported EBML ID')
    const id=number(pos,idBytes),at=pos+idBytes,n=width(bytes[at]),start=at+n
    if(n===8&&bytes[at]===1&&bytes.subarray(at+1,start).every(b=>b===255)&&start<=bytes.length)return {pos,id,at,start,open:true}
    if(n>4)throw Error('Non-stream field')
    const size=number(at,n)-2**(7*n),end=start+size
    if(size<0||end>bytes.length)throw Error('Incomplete WebM')
    return {pos,id,at,start,end,size}
  }
  function children(root){
    const out=[]
    for(let p=root.start;p<root.end;){
      const item=field(p)
      if(item.open||item.end>root.end||out.length>64)throw Error('Unsupported header')
      out.push(item);p=item.end
    }
    return out
  }
  const val=({start,size})=>number(start,size)
  const header=field(0)
  if(header.id!==0x1a45dfa3||header.open)return
  const segment=field(header.end)
  if(segment.id!==0x18538067||!segment.open)return
  const info=field(segment.start)
  if(info.id!==0x1549a966||info.open||info.size+11>126||info.start-info.at!==1)return
  const metadata=children(info)
  if(metadata.some(a=>a.id===0x4489||a.id===0xbf)||val(metadata.find(a=>a.id===0x2ad7b1))!==1000000)return
  const tracks=field(info.end)
  if(tracks.id!==0x1654ae6b||tracks.open)return
  let video
  for(const item of children(tracks)){
    if(item.id!==0xae)continue
    const params=children(item)
    if(val(params.find(a=>a.id===0x83))===1)video=val(params.find(a=>a.id===0xd7))
  }
  if(!(video>0&&video<127))return
  let tick,base=-1,last=-1
  const cues=[]
  // The data payload is skipped by its encoded size. A byte pattern in
  // compressed audio or video must never be mistaken for a new cluster.
  for(let pos=tracks.end;pos<bytes.length;){
    const a=field(pos)
    if(a.id===cluster&&a.open){base=a.pos-segment.start;tick=undefined;pos=a.start;continue}
    if(a.open||base<0)return
    if(a.id===0xe7&&a.size<=4)tick=val(a)
    else if(a.id===0xa3&&a.size>=4&&bytes[a.start]>128&&tick!=null){
      const time=tick+view.getInt16(a.start+1)
      if(time<0||time>120000)return
      last=Math.max(time,last)
      if(bytes[a.start]===128+video&&(bytes[a.start+3]&128)&&cues.at(-1)?.pos!==base)cues.push({time,pos:base})
    }else return
    pos=a.end
  }
  if(last<=0||!cues.length||cues.length>2000)return
  const duration=new Uint8Array(11)
  duration.set([0x44,0x89,0x88])
  new DataView(duration.buffer).setFloat64(3,last+20)
  const points=cues.length*19
  const table=new Uint8Array(8+points)
  table.set([0x1c,0x53,0xbb,0x6b,...be32(0x10000000+points)])
  for(const [i,{time,pos}] of cues.entries()){
    const offset=pos+duration.length+table.length
    table.set([0xbb,0x91,0xb3,0x84,...be32(time),0xb7,0x89,0xf7,0x81,video,0xf1,0x84,...be32(offset)],8+i*19)
  }
  // Replace the open-ended Segment length, keeping its original eight bytes.
  const prefix=bytes.slice(0,info.end)
  prefix.set([1,0,0,0,...be32(bytes.length-segment.start+duration.length+table.length)],segment.at)
  prefix[info.at]+=duration.length
  return new Blob([prefix,duration,bytes.subarray(info.end,tracks.end),table,bytes.subarray(tracks.end)],{type:'video/webm'})
}

export async function finishMovie(blob){
  if(!blob?.size||blob.size>96*1024*1024)return blob
  try{return indexWebM(new Uint8Array(await blob.arrayBuffer()))||blob}catch{return blob}
}
