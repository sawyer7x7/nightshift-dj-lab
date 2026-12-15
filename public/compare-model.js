// A pair can contain timestamps from one recording, different files,
// or the short-lived excerpts the player chose to arm for a live set.
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
export const prompts={
  phase:['Which mix has a clearer kick?','Listen for a short double attack. Compare the first two beats with the last two.'],
  drift:['Which blend stays together longer?','Count eight bars. If the gap grows, try a small tempo adjustment before another nudge.'],
  phrase:['Which hook arrives more naturally?','Count backward from the hook. Try moving the incoming cue by four or eight bars.'],
  bass:['Which handoff keeps a firmer low end?','Follow the bass before and after the trade. Listen for a missing beat or two competing notes.'],
  level:['Which change feels smoother in level?','Compare the intro with a full section. Turn off level matching to check your original trims.'],
  stems:['Which mix gives the hook more space?','Hum one lead part. Can you still follow the line when the second track arrives?'],
  release:['Which return has more impact?','Listen for the last pulse before the break. Does the new kick arrive where you expected?'],
  half:['Which tempo change keeps the pulse?','Count two fast beats over one slow beat. Check which accents carry through the change.']
}
export function parseCue(raw){
  const str=String(raw).trim()
  if(!/^\d+(?::\d{1,2}){0,2}(?:\.\d{1,3})?$/.test(str))return null
  const parts=str.split(':').map(Number)
  if(parts.slice(1).some(v=>v>=60))return null
  const seconds=parts.reduce((v,x)=>v*60+x,0)
  return Number.isFinite(seconds)?seconds:null
}
export function timecode(seconds){
  const d=Math.max(0,Math.round(seconds*1000)),tenths=(d%1000)
  const m=Math.floor(d/60000),s=Math.floor(d/1000)%60
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+(tenths?'.'+String(tenths).padStart(3,'0').replace(/0+$/,''):'')
}
export function excerpt(selected,seconds){
  const length=Math.max(0,Math.min(seconds,48,...selected.map(q=>q.source?.duration??Infinity)))
  return selected.map(q=>{
    const src=q.source
    if(!src)return null
    const at=clamp(q.at,0,src.duration)
    const start=clamp(at-length*5/12,0,src.duration-length)
    return {start,end:start+length,length,at,fraction:length?(at-start)/length:0}
  })
}
export function alignedLevels(a,b){
  if(!(a>.0003&&b>.0003&&Number.isFinite(a)&&Number.isFinite(b)))return null
  const target=Math.min(a,b)
  return [target/a,target/b]
}
export function listenOrder(blind,random=Math.random){
  return blind&&random()<.5?[1,0]:[0,1]
}
export function waveHeader(head,fileSize){
  if(head.byteLength<44)return null
  const d=new DataView(head),u16=i=>d.getUint16(i,true),u32=i=>d.getUint32(i,true)
  const ascii=i=>String.fromCharCode(...new Uint8Array(head,i,4))
  if(ascii(0)!=='RIFF'||ascii(8)!=='WAVE')return null
  let meta=null
  for(let i=12;i+8<=head.byteLength;){
    const id=ascii(i),length=u32(i+4),start=i+8
    if(id==='fmt '&&length>=16&&start+16<=head.byteLength){
      const format=u16(start),channels=u16(start+2),rate=u32(start+4),stride=u16(start+12),bits=u16(start+14)
      if(channels!==1&&channels!==2||rate<8000||rate>96000||stride!==channels*bits/8)return null
      if(!(format===1&&[16,24,32].includes(bits)||format===3&&bits===32))return null
      meta={channels,rate,stride,format,bits}
    }
    if(id==='data'&&meta){
      const frames=Math.floor(Math.min(length,fileSize-start)/meta.stride)
      if(frames<meta.rate*.25)return null
      return {...meta,start,frames,duration:frames/meta.rate}
    }
    i=start+length+length%2
  }
  return null
}
export function pcmChannels(bytes,meta){
  const {stride,channels,format,bits}=meta,d=new DataView(bytes)
  const frames=Math.floor(bytes.byteLength/stride)
  const out=Array.from({length:channels},()=>new Float32Array(frames))
  for(let c=0;c<channels;c++)for(let i=0;i<frames;i++){
    const k=stride*i+c*bits/8
    const sample=format===3?d.getFloat32(k,true):bits===16?d.getInt16(k,true)/32768:
      bits===24?(d.getInt8(k+2)*65536+d.getUint16(k,true))/8388608:d.getInt32(k,true)/2147483648
    out[c][i]=Number.isFinite(sample)?clamp(sample,-1,1):0
  }
  return out
}
export function envelope(channels,steps=192){
  let power=0,count=0
  const bars=new Float32Array(steps)
  for(const data of channels){
    const scale=steps/data.length
    for(let j=0;j<data.length;j++){
      const q=data[j],bin=Math.min(steps-1,Math.floor(j*scale))
      bars[bin]=Math.max(bars[bin],Math.abs(q))
      power+=q*q
    }
    count+=data.length
  }
  return {bars,rms:count?Math.sqrt(power/count):0}
}
