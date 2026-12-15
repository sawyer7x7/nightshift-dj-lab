import {guestTap} from './guest-tap.js'
import {masterInput,openMaster} from './master-link.js'
let direct,tracker
export const guestEstimate=()=>tracker?.estimate()??null
function dropGuest(){tracker?.close();tracker=null}
import {crowdSound} from './room-sound.js'
import {clockFor} from './analysis-clock.js'
import {connectReplay} from './replay.js'
import {printGuest,GuestBooth} from './booth.js'
import {measure} from './meter.js'
import {groove} from './groove.js'
import {FLXInput} from './flx-input.js'
let ac,stream,element,source,meter,timer,seqStart,loadId=0
let roomFx,amount=0
export function crowdVolume(v){amount=v;roomFx?.adjust(v)}
export function hearFloor(playing,events,stats,beat,bpm){roomFx?.update(playing,events,stats,beat,bpm)}
let output,level=.4,job,booth,clearClock
export function watchAudio(tick){
  clearClock?.()
  if(ac)clearClock=clockFor(ac,tick)
}
export function guestControls(type,value){booth?.control(type,value)}
export function guestState(){return booth?.state}
export function beginSlot(){
  dropGuest()
  if(booth)seqStart=booth.origin
  meter?.reset()
}
export function playbackVolume(v){
  level=v
  if(ac&&output)output.gain.setTargetAtTime(v**1.5,ac.currentTime,.012)
}
export function stopAudio(){
  dropGuest()
  roomFx?.close();roomFx=null
  loadId++;clearClock?.();clearClock=null;clearInterval(timer);job?.abort();job=booth=direct=null;seqStart=0
  if(element){element.onended=null;element.pause();URL.revokeObjectURL(element.src);element=null}
  if(stream){for(const tr of stream.getTracks())tr.stop();stream=null}
  if(ac)ac.close().catch(()=>{})
  ac=source=meter=output=null
}
export async function inputs(){
  const test=await navigator.mediaDevices.getUserMedia({audio:true})
  try{return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput')}
  finally{test.getTracks().forEach(t=>t.stop())}
}
export async function startAudio(kind,input,onEnd,game=null,relay=null,{allowQuietWindow=false,crowdRoom=-1,player=null}={}){
  stopAudio();const ticket=loadId
  ac=new AudioContext();await ac.resume()
  if(ticket!==loadId)return
  const generated=kind==='demo'||!!game
  if(player||generated||kind==='file'){
    output=ac.createGain();output.gain.value=level**1.5;output.connect(ac.destination)
  }
  if(player){
    source=ac.createGain()
    await player.wire(ac,source,output)
    if(ticket!==loadId)return
  }else if(generated){
    seqStart=ac.currentTime+.11
    source=ac.createGain();source.connect(output)
    if(crowdRoom>=0&&crowdRoom<8&&(kind==='demo'||kind==='arcade'))roomFx=crowdSound(ac,output,crowdRoom,amount)
    if(relay&&game){
      job=new AbortController()
      const press=await printGuest(relay.key,relay.short,false,job.signal)
      if(ticket!==loadId)return
      booth=new GuestBooth(ac,source,game,press)
      seqStart=booth.at(booth.initial)
      timer=setInterval(()=>booth?.tick(),16)
    }else{
      const synth=groove(ac,source,seqStart,game)
      const lead=game?.066:.35
      synth(seqStart+lead)
      timer=setInterval(()=>synth(ac.currentTime+lead),game?13:70)
    }
  }else if(kind==='file'){
    element=new Audio(URL.createObjectURL(input));element.onended=onEnd
    source=ac.createMediaElementSource(element);source.connect(output)
    await element.play()
  }else if(kind==='live'&&input===masterInput){
    job=new AbortController()
    const link=await openMaster(ac,job.signal)
    if(ticket!==loadId)return
    direct=link;source=link.node
  }else{
    let opened
    if(kind==='window'){
      if(navigator.userAgent.includes('Electron/'))throw Error('For single-window audio use the browser edition. Here, choose a clean recording input or Master FX.')
    if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Window audio needs Chrome or Edge. You can also use Live input.')
      opened=await navigator.mediaDevices.getDisplayMedia({
        video:{displaySurface:'window'},audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},
        windowAudio:'window',systemAudio:'exclude',selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude'
      })
      const onlyWindow=opened.getVideoTracks()[0]?.getSettings().displaySurface==='window'
      for(const track of opened.getVideoTracks())track.stop()
      if(!onlyWindow||!opened.getAudioTracks().length){
        opened.getTracks().forEach(track=>track.stop())
        throw Error('No application audio. Choose the VirtualDJ window with audio enabled, or select Live input.')
      }
    }else opened=await navigator.mediaDevices.getUserMedia({audio:{deviceId:{exact:input},echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:{ideal:2}}})
    if(ticket!==loadId){opened.getTracks().forEach(tr=>tr.stop());return}
    stream=opened;source=ac.createMediaStreamSource(stream)
  }
  meter=measure(ac,source)
  if(relay?.live&&relay.matchSound)tracker=guestTap(ac,source,relay)
  if(kind==='window'&&!relay&&!allowQuietWindow){
    let heard=0
    for(let i=0;i<60&&heard<4;i++){
      await new Promise(resolve=>setTimeout(resolve,100))
      if(ticket!==loadId)return
      if(stream.getAudioTracks()[0].readyState!=='live')break
      if(meter.heard())heard++
    }
    if(heard<4)throw Error('Window audio was silent. ASIO may bypass Windows capture. Try the FLX10 recording feed or a clean master under Live input.')
  }
}
export async function armReplay(){
  if((!stream&&!direct)||!ac?.audioWorklet)return null
  try{return await connectReplay(ac,source)}catch{return null}
}
export function fileDuration(){return Number.isFinite(element?.duration)&&element.duration>0?element.duration:0}
export function audioTime(){return element?.currentTime??(ac?Math.max(0,ac.currentTime-(seqStart||0)):0)}
export function readAudio(t,dt,kind,game=null){
  if(!meter||direct?.lost()||ac.state!=='running'||(stream&&stream.getAudioTracks().some(x=>x.muted||x.readyState!=='live')))return {lost:true,energy:0,level:0}
  return meter.read(t,dt,kind,game)
}
export function connectDJ(cb,parts=false){
  const events=new EventSource('/events?pro=1'+(parts?'&parts=1':''))
  events.onmessage=e=>cb(JSON.parse(e.data))
  events.onerror=()=>cb({lost:true})
  return ()=>events.close()
}
export async function connectMidi(cb,note,lost){
  if(!navigator.requestMIDIAccess)throw Error('Web MIDI is unavailable here. Try Chrome or use audio and deck data alone.')
  const bus=await navigator.requestMIDIAccess({sysex:false})
  const port=[...bus.inputs.values()].find(p=>/DDJ[- ]?FLX10/i.test(p.name)&&p.state==='connected')
  if(!port)throw Error('FLX10 not detected. Keep VirtualDJ open and check USB. Audio can run on its own.')
  await port.open()
  const reader=new FLXInput()
  let done=false
  const end=()=>{
    if(done)return
    done=true;port.onmidimessage=port.onstatechange=null
    Promise.resolve(port.close()).catch(()=>{})
  }
  port.onstatechange=()=>{
    if(!done&&port.state==='disconnected'){end();lost?.()}
  }
  port.onmidimessage=e=>{
    const m=reader.read(e.data)
    if(m?.note)note?.(m.note)
    if(m?.motion)cb(m.motion)
  }
  return end
}
// Used only by the explicit, time-limited recording button in Check my mix.
// The worklet has no output, and a single recording fits in a fixed RAM buffer.
export async function exerciseTap(seconds,update,done){
  const ctx=ac,nodeIn=source
  if(!nodeIn||!ctx?.audioWorklet||!direct&&!stream)throw Error('This browser cannot capture the exercise. Use a local recording instead.')
  await ctx.audioWorklet.addModule('./replay-worklet.js')
  if(ac!==ctx||source!==nodeIn)return null
  const rate=Math.round(ctx.sampleRate/Math.ceil(ctx.sampleRate/48000)),max=rate*seconds
  const node=new AudioWorkletNode(ctx,'replay-tap',{numberOfOutputs:0,processorOptions:{limit:max}})
  const start=ctx.currentTime
  let samples=new Int16Array(max),pos=0,stopped=false
  const timer=setInterval(()=>{
    if((stream&&stream.getAudioTracks().some(t=>t.readyState==='ended'))||ctx.currentTime-start>=seconds+1)done()
    else if(direct?.lost())update(pos/rate,0,true)
  },250)
  node.port.onmessage=({data})=>{
    if(stopped)return
    const n=Math.min(max-pos,data.length)
    samples.set(data.subarray(0,n),pos);pos+=n
    let sum=0
    for(let i=0;i<n;i++)sum+=data[i]*data[i]
    update(pos/rate,Math.sqrt(sum/(n||1))/32768,false)
    if(pos>=max)done()
  }
  nodeIn.connect(node)
  return (discard=false)=>{
    if(stopped)return
    stopped=true;clearInterval(timer);node.port.onmessage=null;node.port.close()
    nodeIn.disconnect(node);node.disconnect()
    const take=discard?null:new Float32Array(pos)
    if(take)for(let i=0;i<pos;i++)take[i]=samples[i]/32768
    samples.fill(0);samples=null
    return {take,rate}
  }
}
