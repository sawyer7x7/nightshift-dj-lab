// In-memory excerpts. 5 s of rolling history + up to 7 s after each mark.
// Maximum 12 manual marks and one each of six automatic highlights.
// Bounded at about 21 MB of mono PCM even in an hour-long booking.
const automatic={
  opener:'B2B handoff',transition:'Deck handoff',swap:'Bass swap',mashup:'Layered stems',
  stem:'Stem control',return:'Bass return'
}
export class ClipTray {
  constructor(rate=48000){
    this.rate=Math.max(1,Math.min(48000,Math.round(rate)))
    this.ring=new Int16Array(this.rate*5);this.offset=0;this.available=0
    this.clips=[];this.count=0;this.captured=new Set()
    this.finished=false
  }
  write(chunk){
    if(this.finished)return
    const ring=this.ring
    if(chunk.length>ring.length)throw Error('Audio block exceeds the history buffer')
    for(const c of this.clips){
      if(c.length===c.samples.length)continue
      const n=Math.min(c.samples.length-c.length,chunk.length)
      c.samples.set(chunk.subarray(0,n),c.length);c.length+=n
    }
    const n=Math.min(ring.length-this.offset,chunk.length)
    ring.set(chunk.subarray(0,n),this.offset)
    if(n<chunk.length)ring.set(chunk.subarray(n),0)
    this.offset=(this.offset+chunk.length)%ring.length
    this.available=Math.min(ring.length,this.available+chunk.length)
  }
  capture(t,kind,label){
    if(this.finished||!Number.isFinite(t)||t<0)return
    const auto=kind!=='mark'
    if(auto){
      if(['drums','vocal','melody'].includes(kind))kind='stem'
      if(!Object.hasOwn(automatic,kind)||this.captured.has(kind))return
      this.captured.add(kind)
    }else{
      if(this.count>=12)return
      this.count++
    }
    const lead=this.available
    const samples=new Int16Array(lead+7*this.rate)
    const start=(this.offset-lead+this.ring.length)%this.ring.length
    const n=Math.min(lead,this.ring.length-start)
    samples.set(this.ring.subarray(start,start+n))
    if(n<lead)samples.set(this.ring.subarray(0,lead-n),n)
    this.clips.push({t,kind,title:automatic[kind]||label||'Marker '+this.count,lead:lead/this.rate,samples,length:lead,rate:this.rate})
  }
  finish(){
    this.finished=true;this.ring.fill(0)
    this.clips=this.clips.filter(c=>{
      if(c.length>=this.rate*.45)return true
      c.samples.fill(0);return false
    })
    return this
  }
  clear(){
    this.finished=true;this.ring.fill(0)
    for(const clip of this.clips)clip.samples.fill(0)
    this.clips=[]
  }
}
export async function connectReplay(context,source){
  await context.audioWorklet.addModule('./replay-worklet.js')
  const node=new AudioWorkletNode(context,'replay-tap',{numberOfOutputs:0})
  const tray=new ClipTray(context.sampleRate/Math.ceil(context.sampleRate/48000))
  node.port.onmessage=({data})=>tray.write(data)
  source.connect(node)
  let off=false
  return {
    capture:(...args)=>tray.capture(...args),
    finish(discard=false){
      if(!off){
        off=true
        node.port.onmessage=null;node.port.close()
        source.disconnect(node);node.disconnect()
      }
      if(discard){tray.clear();return null}
      return tray.finish()
    }
  }
}
