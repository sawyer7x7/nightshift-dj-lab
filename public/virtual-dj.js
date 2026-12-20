import {masterReader} from './master-link.js'

// VirtualDJ gets its own source picker, while scoring, bookings, exercises,
// live challenges and reports use the existing live-input rules.
export const feedKind=source=>source==='vdj'?'live':source
export const recordingSettings=id=>({audio:{deviceId:{exact:id},echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:{ideal:2}}})

export function flxRecordings(list){
  // Windows may call the USB record return "Microphone (2- DDJ-FLX10)".
  // Never open an alias that could change to the computer's default mic.
  const unique=new Map()
  for(const d of list){
    if(d.kind!=='audioinput'||!d.deviceId||['default','communications'].includes(d.deviceId))continue
    if(!/(?:^|[^a-z0-9])(?:DDJ[-_ ]*)?FLX[-_ ]*10(?![a-z0-9])/i.test(d.label))continue
    if(/\b(?:cue|headphones?|phones?|booth|monitor|line in|phono)\b/i.test(d.label))continue
    unique.set(d.deviceId,d)
  }
  return [...unique.values()]
}

const release=stream=>stream.getTracks().forEach(t=>t.stop())
const denied=e=>['NotAllowedError','SecurityError'].includes(e?.name)

// A device request can finish after Cancel. Stop any late stream without
// touching the next session, and let the UI return to booking immediately.
async function openRecording(media,id,signal){
  let cancel
  const aborted=new Promise((_,reject)=>{
    cancel=()=>reject(signal.reason)
    signal.addEventListener('abort',cancel,{once:true})
  })
  try{
    const open=media.getUserMedia(recordingSettings(id)).then(stream=>{
      const track=stream.getAudioTracks()[0]
      const actual=track?.getSettings?.().deviceId
      if(signal.aborted||!track||track.readyState==='ended'||actual&&actual!==id){
        release(stream)
        signal.throwIfAborted()
        throw Error('FLX10 input unavailable')
      }
      return stream
    })
    return await Promise.race([open,aborted])
  }finally{signal.removeEventListener('abort',cancel)}
}

export async function findVirtualDJ({signal,wait,media=navigator.mediaDevices,allow=globalThis.requestFLX10Input,master=masterReader}){
  let asked=false,blocked=false,busy=false
  while(true){
    signal.throwIfAborted()
    let reader,issue=false
    try{reader=await master(signal,true)}catch{issue=true}
    if(reader){
      if(signal.aborted)await reader.cancel().catch(()=>{})
      signal.throwIfAborted()
      return {reader,name:'VirtualDJ Master FX'}
    }
    signal.throwIfAborted()
    let state=issue?'link':'missing'
    if(media?.enumerateDevices){
      try{
        let list=await media.enumerateDevices()
        signal.throwIfAborted()
        const visible=()=>list.some(d=>d.kind==='audioinput'&&d.label&&d.deviceId)
        if(!visible()&&!asked&&allow){
          asked=true
          blocked=!await allow()
          signal.throwIfAborted()
          if(!blocked)list=await media.enumerateDevices()
        }
        signal.throwIfAborted()
        const found=flxRecordings(list)
        if(blocked)state='denied'
        else if(!visible()&&!allow)state='private'
        else if(found.length>1)state='multiple'
        else if(found.length===1){
          if(!busy){
            try{
              const stream=await openRecording(media,found[0].deviceId,signal)
              if(signal.aborted){release(stream);signal.throwIfAborted()}
              return {stream,name:'DDJ-FLX10 USB'}
            }catch(e){blocked=denied(e);busy=!blocked}
          }
          state=blocked?'denied':'busy'
        }else busy=false
      }catch(e){state=denied(e)?'denied':'unavailable'}
    }
    signal.throwIfAborted()
    const action=await wait(state)
    if(action==='retry'){asked=blocked=busy=false}
    if(action==='devices')busy=false
  }
}
