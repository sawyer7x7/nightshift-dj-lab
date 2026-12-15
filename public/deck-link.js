// Read a fixed NSD1 snapshot from the optional second Master FX feed.
// Keep this path independent of OSC, MIDI and the master audio connection.
import {partKeys} from './stem-watch.js'
const size=1776,deckSize=440
const numbers=['is_audible','get_bpm','get_beatpos','volume','eq_low','get_level','stemReady',...partKeys]
const decoder=new TextDecoder()
function label(bytes){
  const last=bytes.indexOf(0)
  return decoder.decode(bytes.subarray(0,last<0?bytes.length:last)).replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\ufffd$/u,'').trim().slice(0,140)
}
const valid=(i,x)=>Number.isFinite(x)&&(i===1?x>=40&&x<=260:i===2?x>=-4096&&x<1e7:
  i===0||i===6?x===0||x===1:i===5?x>=0&&x<16:x>=0&&x<=1)
export function readSnapshot(frame,parts=false){
  if(frame.byteLength!==size)throw Error('Incomplete snapshot')
  const view=new DataView(frame.buffer,frame.byteOffset,frame.byteLength)
  if(view.getUint32(0,true)!==0x3144534e||view.getUint32(12,true)!==Number(parts))throw Error('Unrecognized deck data')
  const took=view.getUint32(8,true)
  if(took>265)return []
  const messages=[]
  for(let j=0;j<4;j++){
    const deck=j+1,off=16+deckSize*j,known=view.getUint32(off,true)
    if(!(known&1))continue
    const live=view.getFloat64(off+8,true)
    const ready=parts&&!!(known&64)&&view.getFloat64(off+56,true)===1
    if(!valid(0,live))continue
    for(let i=0;i<numbers.length;i++){
      if(i>0&&!live||i>=6&&!parts||i>=7&&!ready||!(known&(1<<i)))continue
      const value=view.getFloat64(off+8+8*i,true)
      if(valid(i,value))messages.push({deck,field:numbers[i],value})
    }
    if(!live)continue
    if(known&4096)messages.push({deck,field:'get_title',value:label(frame.subarray(off+104,off+300))})
    if(known&8192)messages.push({deck,field:'get_artist',value:label(frame.subarray(off+300,off+440))})
  }
  return messages
}

export class DeckReader {
  constructor(parts){this.parts=parts;this.chunk=new Uint8Array(size);this.used=0}
  push(bytes){
    let recent=null
    for(let pos=0;pos<bytes.length;){
      const n=Math.min(bytes.length-pos,size-this.used)
      this.chunk.set(bytes.subarray(pos,pos+n),this.used);pos+=n;this.used+=n
      if(this.used===size){
        this.used=0
        if(bytes.length-pos<size)recent=readSnapshot(this.chunk,this.parts)
      }
    }
    return recent
  }
}

const unavailable='Switch on Nightshift Master beta 2 in the MASTER effects. Retrying locally. You can also disconnect and choose OSC.'
const help={
  403:'Run VirtualDJ and Nightshift under the same Windows account and privileges.',
  404:'Restart the updated Nightshift launcher for FX deck readings.',
  409:'Another window is receiving FX deck readings. Disconnect it to switch.'
}
export function connectDeckLink(onRead,parts=false){
  const stop=new AbortController()
  let retry,cancel=null
  async function start(){
    const reader=new DeckReader(parts)
    let stream,timer
    const run=new AbortController()
    cancel=()=>run.abort()
    const arm=()=>{clearTimeout(timer);timer=setTimeout(cancel,2500)}
    let issue=unavailable
    try{
      arm()
      const result=await fetch('/deck-link'+(parts?'?parts=1':''),{cache:'no-store',headers:{'X-Nightshift-Decks':'1'},signal:run.signal})
      if(!result.ok||!result.body||result.headers.get('Content-Type')!=='application/octet-stream'){
        issue=help[result.status]||unavailable
        await result.body?.cancel()
        return
      }
      stream=result.body.getReader()
      while(!stop.signal.aborted){
        const {done,value}=await stream.read()
        if(done)break
        const messages=reader.push(value)
        if(messages&&!stop.signal.aborted){
          arm()
          if(!messages.length)onRead({lost:true,issue:'FX connected. Waiting for valid on-air flags.'})
          else for(const m of messages)onRead(m)
        }
      }
    }catch{}finally{
      clearTimeout(timer);run.abort()
      stream?.cancel().catch(()=>{})
      if(!stop.signal.aborted){
        onRead({lost:true,issue})
        retry=setTimeout(start,1450)
      }
    }
  }
  start()
  return ()=>{stop.abort();clearTimeout(retry);cancel?.()}
}
