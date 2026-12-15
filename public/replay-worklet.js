// Local mono preview for opt-in replay or a short Mix room exercise.
// This processor has no audible output. Transfer 2048 samples at a time.
class ReplayTap extends AudioWorkletProcessor {
  constructor(opts){
    super()
    this.remaining=opts?.processorOptions?.limit||Infinity
    this.stride=Math.max(1,Math.ceil(sampleRate/48000))
    this.samples=new Int16Array(2048);this.at=0;this.part=0;this.sum=0
  }
  process(inputs){
    const channels=inputs[0]
    if(!channels?.length)return true
    for(let i=0;i<channels[0].length;i++){
      for(let c=0;c<channels.length;c++)this.sum+=channels[c][i]/channels.length
      if(++this.part>=this.stride){
        this.samples[this.at++]=Math.round(Math.max(-1,Math.min(1,this.sum/this.stride))*32767)
        this.part=0;this.sum=0
        this.remaining--
        if(this.at===2048||this.remaining===0){
          const message=this.remaining?this.samples:this.samples.subarray(0,this.at)
          this.port.postMessage(message,[message.buffer])
          if(!this.remaining)return false
          this.samples=new Int16Array(2048);this.at=0
        }
      }
    }
    return true
  }
}
registerProcessor('replay-tap',ReplayTap)
