import {signature} from './guest-finder.js'
import {totalBeats} from './lineups.js'

// A second unmonitored analyzer on the same master. No new device permission
// or sound output. Retain the beat estimate only. No recording is saved.
export function guestTap(context,source,relay){
  let analyzer,worker,closed=false,ready=false,busy=false,latest=null
  let time=0,onset=null,lastMusic=-Infinity
  const frame=new Float32Array(32768)
  const rate=context.sampleRate
  function close(){
    if(closed)return
    closed=true;relay.finding=false;latest=null
    if(analyzer)try{source.disconnect(analyzer);analyzer.disconnect()}catch{}
    worker?.terminate()
    analyzer=worker=null;frame.fill(0)
  }
  try{
    analyzer=context.createAnalyser()
    analyzer.fftSize=frame.length;analyzer.smoothingTimeConstant=0
    source.connect(analyzer)
    worker=new Worker('./guest-worker.js',{type:'module'})
    worker.onerror=close
    worker.onmessage=({data})=>{
      if(closed)return
      if(data.ready)ready=true
      if(data.hit)latest=data.hit
      busy=false
    }
    worker.postMessage({key:relay.key,short:relay.short})
    relay.finding=true
  }catch{close();return null}
  function estimate(){
    if(closed)return null
    if(relay.done||relay.mode==='manual'){close();return null}
    const now=context.currentTime
    if(now-time>=.395&&!busy&&context.state==='running'){
      time=now
      if(relay.mode==='deck'&&relay.grid&&relay.lock)return null
      analyzer.getFloatTimeDomainData(frame)
      let first=-1,loud=0
      for(let i=0;i<frame.length;i++){
        if(first<0&&Math.abs(frame[i])>.008)first=i
        loud+=frame[i]*frame[i]
      }
      if(first>=0&&loud/frame.length>.000002){
        if(time-lastMusic>1.15)onset=time-(frame.length-first)/rate
        lastMusic=time
        if(ready){
          const features=signature(frame,null,rate)
          busy=true
          worker.postMessage({time,features,onset},[features.buffer])
        }
      }
      frame.fill(0)
    }
    if(!latest||now-latest.at>1.12||now<latest.at||context.state!=='running')return null
    return {beat:Math.min(totalBeats,latest.beat+(now-latest.at)*relay.act.bpm/60),
      short:relay.matchShort,confidence:latest.confidence}
  }
  return {estimate,close}
}
