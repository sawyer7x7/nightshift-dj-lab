// Clock only. AudioContext drives this even when animation is throttled.
class StagePulse extends AudioWorkletProcessor{
  constructor(){super();this.next=0}
  process(){
    if(currentFrame>=this.next){
      this.port.postMessage(1)
      this.next=currentFrame+Math.ceil(sampleRate/36)
    }
    return true
  }
}
registerProcessor('nightshift-tick',StagePulse)
