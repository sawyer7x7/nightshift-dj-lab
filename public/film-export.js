import {framesAt,filmSize} from './video-plan.js'

export const filmRate=30
const yieldUI=()=>new Promise(r=>setTimeout(r,0))

async function encoder(lib,extension,width,height,sampleRate){
  const videoQ=new lib.Quality({bitrate:width===height?4500000:7200000})
  const audioQ=new lib.Quality({bitrate:192000})
  for(const [format,audio,options] of [['mp4','aac',['avc']],['webm','opus',['vp9','vp8']]]){
    if(extension&&extension!==format)continue
    if(!await lib.canEncodeAudio(audio,{numberOfChannels:2,sampleRate,quality:audioQ}))continue
    for(const video of options){
      if(await lib.canEncodeVideo(video,{width,height,quality:videoQ})){
        return {format,video,audio,videoQ,audioQ}
      }
    }
  }
  throw Error('This browser cannot write that video format. Try another format or a current desktop Chrome or Edge.')
}

function audioSlice(sound,i){
  const n=Math.min(sound.rate,sound.left.length-i)
  const buf=new AudioBuffer({length:n,sampleRate:sound.rate,numberOfChannels:2})
  buf.copyToChannel(sound.left.subarray(i,i+n),0)
  buf.copyToChannel(sound.right.subarray(i,i+n),1)
  return buf
}

// Render against the record clock. Waiting for WebGL, window focus or an
// encoder never changes a beat or advances the virtual camera.
export async function makeFilm({film,scene,sound,extension='',signal,progress=()=>{}}){
  const check=()=>{if(signal?.aborted)throw new DOMException('Video cancelled','AbortError')}
  check()
  if(!globalThis.VideoEncoder||!globalThis.AudioEncoder)throw Error('Use a desktop browser with WebCodecs for movies. You can still save a picture.')
  const lib=await import('./vendor/mediabunny.min.js')
  const [width,height]=filmSize(film.edit.shape)
  const {format,video,audio,videoQ,audioQ}=await encoder(lib,extension,width,height,sound.rate)
  check()
  const output=new lib.Output({
    target:new lib.BufferTarget(),
    format:format==='mp4'?new lib.Mp4OutputFormat({fastStart:'in-memory'}):new lib.WebMOutputFormat()
  })
  scene.resize(width,height)
  scene.reset(film,sound)
  const frames=framesAt(film.duration,filmRate),start=performance.now()
  let clock=0,submitted=0
  const update=(i,done=false)=>{
    const now=performance.now()
    progress({frames,frame:i,seconds:(now-start)/1000,format,done})
    clock=now
  }
  try{
    const screen=new lib.CanvasSource(scene.canvas,{codec:video,quality:videoQ,keyFrameInterval:2,
      latencyMode:'quality',onEncodedPacket:()=>submitted++})
    const music=new lib.AudioBufferSource({codec:audio,quality:audioQ})
    output.addVideoTrack(screen,{frameRate:filmRate})
    output.addAudioTrack(music)
    output.setMetadataTags({artist:film.artist,title:film.song.title})
    await output.start()
    update(0)
    let sample=0
    for(let i=0;i<frames;i++){
      check()
      if(!(i%filmRate)&&sample<sound.left.length){
        const b=audioSlice(sound,sample)
        await music.add(b)
        sample+=b.length
      }
      const t=i/filmRate
      scene.draw(t)
      await screen.add(t,1/filmRate)
      if(performance.now()-clock>95){
        update(i+1)
        await yieldUI()
      }
    }
    if(sample<sound.left.length)await music.add(audioSlice(sound,sample))
    check()
    screen.close();music.close()
    await output.finalize()
    check()
    if(submitted!==frames||!output.target.buffer?.byteLength)throw Error('A frame was lost. Close other video apps and try a shorter clip.')
    update(frames,true)
    return {format,video,audio,frames,blob:new Blob([output.target.buffer],{type:'video/'+format})}
  }finally{
    if(output.state==='started'||output.state==='pending')await output.cancel().catch(()=>{})
  }
}
