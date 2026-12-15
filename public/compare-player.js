import {envelope,pcmChannels,waveHeader} from './compare-model.js'

export async function localSong(file){
  const head=await file.slice(0,65536).arrayBuffer()
  const meta=waveHeader(head,file.size)
  if(meta)return {file,name:file.name,duration:meta.duration,meta}
  const url=URL.createObjectURL(file)
  const a=new Audio()
  a.preload='metadata'
  try{
    const duration=await new Promise((ok,fail)=>{
      const timer=setTimeout(()=>fail(Error('No audio info. Try another file.')),7000)
      a.onerror=()=>{clearTimeout(timer);fail(Error('Unable to play this file. Try a WAV, FLAC or MP3.'))}
      a.onloadedmetadata=()=>{clearTimeout(timer);ok(a.duration)}
      a.src=url
    })
    if(!Number.isFinite(duration)||duration<.25)throw Error('Choose a longer recording.')
    return {file,name:file.name,duration}
  }finally{
    a.onerror=a.onloadedmetadata=null;a.removeAttribute('src');a.load()
    URL.revokeObjectURL(url)
  }
}

// Only unpack the requested portion of a stereo/mono PCM file. Other
// recordings use a streaming HTML player, never a whole-set decode.
export async function cutSource(source,region){
  if(!source||!region)return null
  const {clip,meta,file}=source
  if(file&&!meta)return {file,region,bars:new Float32Array(192),rms:null}
  const rate=clip?.rate||meta.rate
  const i=Math.round(region.start*rate),j=Math.round(region.end*rate)
  let pcm
  if(clip){
    pcm=[Float32Array.from(clip.samples.subarray(i,Math.min(clip.length,j)),v=>v/32768)]
  }else{
    const raw=await file.slice(meta.start+i*meta.stride,meta.start+Math.min(j,meta.frames)*meta.stride).arrayBuffer()
    pcm=pcmChannels(raw,meta)
  }
  if(!pcm[0]?.length)throw Error('That passage is empty. Choose another part of the recording.')
  return {rate,pcm,region,...envelope(pcm)}
}

export function comparePlayer({tick,ended,problem}){
  let context=null,out=null,current=null,token=0
  function stop(){
    ++token
    const old=current
    if(!old)return
    current=null
    clearInterval(old.timer)
    const {element,url,source,gain,analyser}=old
    if(element){
      element.onended=element.onerror=null;element.pause()
      element.removeAttribute('src');element.load()
      URL.revokeObjectURL(url)
    }else if(source){
      source.onended=null;source.stop()
    }
    source?.disconnect();gain?.disconnect();analyser?.disconnect()
  }
  function level(v){
    if(out&&context)out.gain.setTargetAtTime(v,context.currentTime,.012)
  }
  async function play(item,index,amplitude,volume){
    stop()
    const ticket=token
    const down=message=>{if(ticket===token){stop();problem(message)}}
    try{
      if(!context){
        context=new AudioContext()
        out=context.createGain();out.connect(context.destination)
      }
      const ac=context
      await ac.resume()
      if(ticket!==token)return
      out.gain.cancelScheduledValues(ac.currentTime)
      out.gain.value=volume
      const gain=ac.createGain();gain.connect(out)
      const state=current={index,gain,energy:0,samples:0}
      const {length,start}=item.region
      let position
      const finishNow=()=>{
        if(ticket!==token)return
        if(state.samples>0&&state.last>=length*.92&&state.samples/2048>=Math.min(4,length*8)){
          item.rms=Math.sqrt(state.energy/state.samples)
        }
        stop();ended(index)
      }
      function fade(time){
        const p=gain.gain
        p.setValueAtTime(0,time)
        p.linearRampToValueAtTime(amplitude,time+.009)
        p.setValueAtTime(amplitude,time+Math.max(.02,length-.016))
        p.linearRampToValueAtTime(0,time+length)
      }
      if(item.file){
        const a=state.element=new Audio()
        const analyser=state.analyser=ac.createAnalyser()
        analyser.fftSize=2048
        state.scratch=new Float32Array(analyser.fftSize)
        state.url=URL.createObjectURL(item.file)
        const src=state.source=ac.createMediaElementSource(a)
        src.connect(analyser);analyser.connect(gain)
        a.onerror=()=>down('This browser could not play the selected recording.')
        a.onended=finishNow
        a.src=state.url;a.currentTime=start
        gain.gain.value=0
        await a.play()
        if(ticket!==token)return
        position=()=>Math.max(0,a.currentTime-start)
        fade(ac.currentTime)
      }else{
        const buf=ac.createBuffer(item.pcm.length,item.pcm[0].length,item.rate)
        item.pcm.forEach((channel,c)=>buf.copyToChannel(channel,c))
        const src=state.source=ac.createBufferSource()
        src.buffer=buf;src.connect(gain)
        const time=ac.currentTime+.015
        src.onended=finishNow;fade(time);src.start(time)
        position=()=>Math.max(0,ac.currentTime-time)
      }
      const draw=()=>{
        if(ticket!==token)return
        const elapsed=position()
        if(elapsed>=length){finishNow();return}
        state.last=elapsed
        if(state.analyser){
          const wave=state.scratch
          state.analyser.getFloatTimeDomainData(wave)
          let peak=0,power=0
          for(let i=0;i<wave.length;i++){
            const v=wave[i];peak=Math.max(peak,Math.abs(v));power+=v*v
          }
          state.energy+=power;state.samples+=wave.length
          const bin=Math.floor(elapsed/length*item.bars.length)
          item.bars[bin]=Math.max(item.bars[bin],peak)
        }
        tick(index,elapsed,length)
      }
      state.timer=setInterval(draw,25);draw()
    }catch{down('Playback failed. Try another recording or check the selected output.')}
  }
  function close(){
    stop()
    context?.close().catch(()=>{})
    context=out=null
  }
  return {stop,play,close,level}
}
