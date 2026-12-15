import {SetMixer} from './set-mixer.js'
class SetPlayEngine extends AudioWorkletProcessor{
  constructor(options){
    super()
    const script=options.processorOptions
    this.mixer=new SetMixer(script,sampleRate)
    this.stride=script.tape?Math.max(1,Math.ceil(sampleRate/48000)):0
    this.at=0;this.sumL=0;this.sumR=0;this.part=0;this.next=0;this.closed=false
    if(this.stride)this.buf=new Int16Array(16384)
    this.port.onmessage=({data})=>{
      if(this.closed)return
      try{
        if(data.kind==='load'){
          this.mixer.load(data.j,data.sound)
          this.port.postMessage({loaded:data.j})
        }else{
          const ok=this.mixer.command(data.kind,data.value)
          this.port.postMessage({command:data.kind,ok})
        }
        this.send()
      }catch(e){this.port.postMessage({error:e.message})}
    }
  }
  send(){
    const state=this.mixer.state()
    if(state.ended){
      if(this.stride&&this.at)this.flush()
      this.closed=true
    }
    this.port.postMessage({state})
    this.next=currentTime+.024
  }
  flush(){
    const samples=this.buf.subarray(0,this.at)
    this.port.postMessage({samples,rate:sampleRate/this.stride},[samples.buffer])
    this.buf=new Int16Array(16384);this.at=0
  }
  process(_,outputs){
    if(this.closed)return false
    const before=this.mixer.frame
    this.mixer.render(outputs[0],outputs[1])
    if(this.stride){
      const n=this.mixer.frame-before
      for(let i=0;i<n;i++){
        this.sumL+=outputs[0][0][i];this.sumR+=outputs[0][1][i]
        if(++this.part===this.stride){
          this.buf[this.at++]=Math.round(32767*this.sumL/this.stride)
          this.buf[this.at++]=Math.round(32767*this.sumR/this.stride)
          this.sumL=0;this.sumR=0;this.part=0
          if(this.at===this.buf.length)this.flush()
        }
      }
    }
    if(this.mixer.stopped||currentTime>=this.next)this.send()
    return !this.closed
  }
}
registerProcessor('set-play-engine',SetPlayEngine)
