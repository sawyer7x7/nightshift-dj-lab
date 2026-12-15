import {MasterBuffer} from './master-buffer.js'
class MasterInput extends AudioWorkletProcessor {
  constructor(){
    super()
    this.queue=new MasterBuffer(sampleRate)
    this.active=false
    this.port.onmessage=({data})=>data?this.queue.put(data):this.queue.reset()
  }
  process(_,outputs){
    const active=this.queue.read(outputs[0][0])
    if(active!==this.active){this.active=active;this.port.postMessage(active)}
    return true
  }
}
registerProcessor('nightshift-master',MasterInput)
