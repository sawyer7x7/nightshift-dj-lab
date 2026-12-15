import {ClubMixer} from './club-mixer.js'

// Port 0 is the room and tape, port 1 is the local listening mix. Both share
// the audio clock. In particular PFL cannot start a gig or reach the judge.
class BoothProcessor extends AudioWorkletProcessor{
  constructor(options){
    super()
    const {duration,tape}=options.processorOptions
    this.bus=new ClubMixer(sampleRate,duration)
    this.stride=tape?Math.max(1,Math.ceil(sampleRate/(duration>900?24000:48000))):0
    this.at=this.left=this.right=this.part=this.next=0
    this.closed=false
    if(tape)this.buf=new Int16Array(32768)
    this.port.onmessage=({data:d})=>{
      if(this.closed)return
      try{
        if(d.key==='load'){
          const ok=this.bus.load(d.id,d.sound,d.hot)
          this.port.postMessage({loaded:d.id,ok})
        }else if(!this.bus.command(d.key,d.id,d.n)){
          this.port.postMessage({rejected:d.key,id:d.id})
        }
        if(d.key==='stop'||d.key==='load'||currentTime>=this.next)this.send()
      }catch(e){this.port.postMessage({error:e.message})}
    }
  }
  send(){
    const state=this.bus.state()
    if(state.ended){
      if(this.stride&&this.at)this.flush()
      this.closed=true
    }
    this.port.postMessage({state})
    this.next=currentTime+.022
  }
  flush(){
    const samples=this.buf.subarray(0,this.at)
    this.port.postMessage({samples,rate:sampleRate/this.stride},[samples.buffer])
    this.buf=new Int16Array(32768);this.at=0
  }
  process(_,outputs){
    if(this.closed)return false
    const n=this.bus.render(outputs[0],outputs[1])
    if(this.stride){
      for(let i=0;i<n;i++){
        this.left+=outputs[0][0][i];this.right+=outputs[0][1][i]
        if(++this.part===this.stride){
          this.buf[this.at++]=Math.round(32767*this.left/this.stride)
          this.buf[this.at++]=Math.round(32767*this.right/this.stride)
          this.left=0;this.right=0;this.part=0
          if(this.at===this.buf.length)this.flush()
        }
      }
    }
    if(currentTime>=this.next||this.bus.v.ended)this.send()
    return !this.closed
  }
}
registerProcessor('nightshift-club',BoothProcessor)
