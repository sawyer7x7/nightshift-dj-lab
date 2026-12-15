import {el,$,button,group} from './ui.js'
import {stamp} from './engine.js'

// The same controls play a timestamp from the user's file, or one of the
// explicitly armed live excerpts. Never create an object URL for a live set.
export function listenBack(file,tray,time,onPosition){
  let element,url,context,source,gain,active=0,frame,point,playing=false,repeat=false,span=12
  const listen=button('Replay',()=>playing?stop():playExcerpt(),'listenNow')
  const loop=button('Loop',()=>{repeat=!repeat;loop.setAttribute('aria-pressed',repeat)})
  loop.setAttribute('aria-pressed','false')
  const length=el('select')
  for(const n of [6,12,24,48])length.add(new Option(n+' sec',n))
  length.setAttribute('aria-label','Replay length')
  length.value=span;length.hidden=!file
  length.onchange=()=>{span=+length.value;stop()}
  const level=el('input');level.type='range';level.min=0;level.max=100;level.value=$('volume').value
  level.setAttribute('aria-label','Nightshift playback volume')
  const volume=el('output',level.value+'%')
  const sound=group('replayVolume',el('span','Vol'),level,volume)
  const state=el('small','','replayStatus')
  const row=group('listenBack',group('replayActions',listen,loop,length,sound),state)
  function setVolume(){
    const v=(+level.value/100)**1.5
    if(element)element.volume=v
    if(gain&&context)gain.gain.setTargetAtTime(v,context.currentTime,.014)
    volume.textContent=level.value+'%'
  }
  level.oninput=()=>{
    $('volume').value=level.value;$('volume').dispatchEvent(new Event('input'))
    setVolume()
  }
  function range(){
    if(point?.audio){
      const c=point.audio
      return {start:c.t-c.lead,end:c.t-c.lead+c.length/c.rate}
    }
    // A tempo estimate needs more than one beat to settle after a cut.
    const lead=['Tempo change','Tempo feel'].includes(point.title)?.76:.42
    const start=Math.max(0,Math.min(point.t-span*lead,time-span))
    return {start,end:Math.min(time,start+span)}
  }
  function at(t){return (t<0?'−':'')+stamp(Math.abs(t))}
  function ready(){
    if(!point)return
    const {start,end}=range()
    state.textContent=(file?'File  ·  ':'Temporary mono clip  ·  ')+at(start)+' – '+at(end)
  }
  function stop(){
    active++;playing=false;cancelAnimationFrame(frame)
    if(element){element.onended=null;element.pause()}
    if(source){source.onended=null;source.stop();source.disconnect();source=null}
    if(context){context.close().catch(()=>{});context=gain=null}
    listen.textContent='Replay';listen.classList.remove('replaying')
    onPosition(null);ready()
  }
  async function playExcerpt(){
    if(!file&&!point?.audio)return
    if(!+level.value){state.textContent='Raise Vol to hear this replay.';return}
    const ticket=++active
    playing=true
    listen.textContent='Stop replay';listen.classList.add('replaying')
    const {start,end}=range()
    const finish=()=>{
      if(ticket!==active)return
      stop()
      if(repeat)playExcerpt()
    }
    let position
    try{
      if(file){
        if(!element){url=URL.createObjectURL(file);element=new Audio(url)}
        element.currentTime=start;setVolume();element.onended=finish
        position=()=>element.currentTime
        await element.play()
      }else{
        const ac=context=new AudioContext()
        await ac.resume()
        if(ticket!==active)return
        const c=point.audio
        const buf=ac.createBuffer(1,c.length,c.rate),channel=buf.getChannelData(0)
        for(let i=0;i<c.length;i++)channel[i]=c.samples[i]/32768
        source=ac.createBufferSource();source.buffer=buf
        gain=ac.createGain();gain.gain.value=(+level.value/100)**1.5
        source.connect(gain).connect(ac.destination)
        const origin=ac.currentTime
        source.start();source.onended=finish
        position=()=>ac.currentTime-origin+start
      }
      let last=-100
      function tick(){
        if(active!==ticket)return
        const pos=position()
        if(pos>=end){finish();return}
        if(pos-last>.052){
          last=pos;onPosition(pos)
          state.textContent=at(pos)+'  /  '+at(end)+(pos<0?'   ·   Before your handoff':file?'   ·   From your file':'   ·   Temporary mono clip')
        }
        frame=requestAnimationFrame(tick)
      }
      tick()
    }catch{
      if(ticket===active){stop();state.textContent='Could not play this excerpt. Check your browser’s audio output.'}
    }
  }
  function select(moment){
    point=moment;stop()
    row.hidden=!file&&!point.audio
  }
  function close(){
    stop()
    if(url)URL.revokeObjectURL(url)
    point=element=null;tray?.clear()
  }
  function sync(){level.value=$('volume').value;setVolume()}
  row.hidden=true
  return {row,close,select,stop,sync}
}
