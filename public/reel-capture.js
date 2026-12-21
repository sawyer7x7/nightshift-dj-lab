import {playedRoom} from './side-stages.js'
import {finishMovie} from './video-index.js'
import {rooms} from './engine.js'
import {campaigns} from './series.js'
// This exporter accepts an already generated Web Audio node. It never
// requests a microphone, display stream, live mix, or access to another tab.
const types=['video/webm;codecs=vp8,opus','video/webm;codecs=vp9,opus','video/webm']
export function videoType(){
  if(!HTMLCanvasElement.prototype.captureStream||!window.MediaRecorder?.isTypeSupported)return ''
  return types.find(v=>MediaRecorder.isTypeSupported(v))||''
}
export function filmCapture(ac,source,run,finish){
  const choice=videoType()
  if(!choice)throw Error('Video export is unavailable. Try a desktop Chromium browser.')
  const view=document.createElement('canvas'),w=view.width=1280,h=view.height=720
  const ctx=view.getContext('2d',{alpha:false}),ink=campaigns[run.code].color
  const stream=view.captureStream(30),audio=ac.createMediaStreamDestination()
  const chunks=[]
  let encoder,closed=false,accepted=false,latest=-1
  function release(blob){
    if(closed)return
    closed=true
    for(const track of stream.getTracks())track.stop()
    try{source.disconnect(audio)}catch{}
    chunks.length=0
    if(blob)finishMovie(blob).then(finish)
    else finish(null)
  }
  try{
    stream.addTrack(audio.stream.getAudioTracks()[0]);source.connect(audio)
    encoder=new MediaRecorder(stream,{mimeType:choice,videoBitsPerSecond:6300000,audioBitsPerSecond:192000})
    encoder.ondataavailable=e=>{if(!closed&&e.data.size)chunks.push(e.data)}
    encoder.onstop=()=>release(chunks.length&&accepted?new Blob(chunks,{type:'video/webm'}):null)
    encoder.onerror=()=>release(null)
    encoder.start(1000)
  }catch(e){release(null);throw e}
  function end(complete){
    if(closed)return
    accepted=complete
    if(encoder.state!=='inactive')encoder.stop()
    else release(null)
  }
  function draw(scene,t,chapter,beat){
    if(closed||!scene.width||!scene.height||t-latest<.026)return
    latest=t
    const aspect=scene.width/scene.height
    const fit=aspect>1.34&&aspect<2?Math.max(w/scene.width,h/scene.height):Math.min(w/scene.width,h/scene.height)
    const width=scene.width*fit,height=scene.height*fit
    ctx.fillStyle='#0a0813';ctx.fillRect(0,0,w,h)
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(scene,(w-width)/2,(h-height)/2,width,height)
    const show=run.shows[chapter],room=playedRoom(rooms,show),part=beat%32
    const fade=Math.min(1,Math.max(0,(9-part)/1.2))
    const shade=ctx.createLinearGradient(0,500,0,720)
    shade.addColorStop(0,'#09071900');shade.addColorStop(1,'#090719df')
    ctx.fillStyle=shade;ctx.fillRect(0,500,w,220)
    ctx.fillStyle=ink;ctx.fillRect(0,713,Math.round(w*beat/96),7)
    ctx.textAlign='right';ctx.fillStyle='#fff8ed'
    ctx.font='italic 900 29px Segoe UI,Arial';ctx.fillText(run.artist.toUpperCase(),1230,650,390)
    ctx.font='bold 20px Consolas,monospace';ctx.fillStyle=ink;ctx.fillText(run.name.toUpperCase(),1230,678,390)
    ctx.save()
    ctx.globalAlpha=fade
    ctx.fillStyle=ink;ctx.fillRect(48,574,6,106)
    ctx.textAlign='left'
    ctx.font='bold 19px Consolas,monospace'
    ctx.fillText('STOP 0'+(chapter+1)+'   /   NIGHT '+show.night+'   /   '+room.type.toUpperCase(),74,595,650)
    ctx.font='italic 900 64px Segoe UI,Arial';ctx.fillStyle='#fff9e9'
    ctx.fillText(room.name.toUpperCase(),69,663,695)
    ctx.restore()
  }
  return {end,draw}
}
