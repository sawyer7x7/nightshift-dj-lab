// A pulse contains no PCM data. The worklet has no audio input and produces
// silence. A frame can be skipped entirely when the stage was drawn recently.
export function clockFor(context,tick){
  let node,closed=false
  function fire(){if(!closed)tick()}
  // Also gives the UI a chance to report a suspended audio context.
  const timer=setInterval(fire,140)
  if(context?.audioWorklet)context.audioWorklet.addModule('./pulse-worklet.js').then(()=>{
    if(closed||context.state==='closed')return
    node=new AudioWorkletNode(context,'nightshift-tick',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]})
    node.port.onmessage=fire
    node.connect(context.destination)
  }).catch(()=>{}) // The interval and visible stage clock remain available.
  return ()=>{
    closed=true;clearInterval(timer)
    if(node){node.port.onmessage=null;node.port.close();node.disconnect()}
  }
}

export function needsSample(elapsed,hidden){
  return elapsed>=(hidden?.018:.066)
}
