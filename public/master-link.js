import {Packets} from './master-buffer.js'
export const masterInput='nightshift:master-fx'
const unavailable='Turn on Nightshift Master in VirtualDJ’s MASTER effects, then retry. You can also choose a live device or share window audio.'
export async function masterReader(signal,auto=false){
  const headers={'X-Nightshift-Audio':'1'}
  if(auto)headers['X-Nightshift-Auto']='1'
  const result=await fetch('/master',{headers,cache:'no-store',signal})
  if(result.ok&&result.body&&result.headers.get('Content-Type')==='application/octet-stream')return result.body.getReader()
  await result.body?.cancel()
  if(auto&&[204,404,503].includes(result.status))return null
  if(result.status===403)throw Error('Access denied. Start VirtualDJ and Nightshift under the same Windows account, with the same permissions.')
  if(result.status===404)throw Error('Restart the updated Nightshift launcher to enable Master FX.')
  if(result.status===409)throw Error('Master FX is in use. Stop the check or close the other set and retry.')
  throw Error(unavailable)
}
export async function openMaster(ac,signal,reader=null){
  if(!ac.audioWorklet)throw Error('Master FX needs a browser with AudioWorklet. Try Chrome or Edge.')
  await ac.audioWorklet.addModule('./master-worklet.js')
  signal.throwIfAborted()
  const node=new AudioWorkletNode(ac,'nightshift-master',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[1]})
  const sink=ac.createGain();sink.gain.value=0;node.connect(sink);sink.connect(ac.destination)
  let active=false,last=0,connected=false,timer
  node.port.onmessage=({data})=>{active=data}
  const request=()=>masterReader(signal)
  async function pump(reader){
    if(signal.aborted)return
    const packets=new Packets(data=>{
      last=performance.now()
      node.port.postMessage(data,[data.mono.buffer])
    })
    try{
      reader??=await request()
      connected=true
      while(!signal.aborted){
        const {value,done}=await reader.read()
        if(done)break
        packets.push(value)
      }
    }catch{
      // Recover while a set is open. No automatic fallback to a microphone.
    }finally{
      connected=active=false
      reader?.cancel().catch(()=>{})
      if(!signal.aborted){
        node.port.postMessage(null)
        timer=setTimeout(()=>pump(),650)
      }
    }
  }
  signal.addEventListener('abort',()=>{clearTimeout(timer);node.port.close();node.disconnect();sink.disconnect()},{once:true})
  // Allow a short grace period when a level check has just closed its pipe.
  try{reader??=await request()}catch(error){
    if(signal.aborted||error.message!==unavailable)throw error
    await new Promise(resolve=>setTimeout(resolve,240))
    reader=await request()
  }
  pump(reader)
  return {node,lost:()=>!connected||!active||performance.now()-last>700}
}
