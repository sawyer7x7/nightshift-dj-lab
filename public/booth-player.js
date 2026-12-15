import {saveAs} from './set-tools.js'
import {openTape,maxDocument,saveTape} from './booth-tape.js'
const {max,min,abs}=Math
const clamp=(v,a,b)=>min(b,max(a,v))
const stamp=()=>performance.now()/1000
export function replayHead(time,onChange){
  const audio=new Audio()
  audio.preload='metadata'
  let file=null,trackURL='',audible=false,alive=true,playing=false,cursor=0,offset=0,rate=1,start=0,span=null,raf=0,seq=0
  const duration=()=>audible&&Number.isFinite(audio.duration)?audio.duration:0
  function zero(){return duration()?max(0,-offset):0}
  function last(){return duration()?min(time,duration()-offset):time}
  function changed(why){if(alive)onChange(cursor,playing,why)}
  function set(t){
    cursor=clamp(t,0,time)
    if(audible&&duration()){
      const next=clamp(cursor+offset,0,max(0,duration()-.002))
      if(abs(audio.currentTime-next)>.001)audio.currentTime=next
    }
    start=stamp()-cursor/rate
  }
  function pause(){
    seq++;playing=false;audio.pause()
    cancelAnimationFrame(raf);raf=0
    changed('pause')
  }
  function step(){
    if(!playing||!alive)return
    cursor=duration()?audio.currentTime-offset:(stamp()-start)*rate
    if(span&&(cursor>=min(span.b,last())-.004||audio.ended)){
      if(span.once){
        const done=span.once;span=null
        pause();done();return
      }
      set(max(zero(),span.a))
      if(duration()&&audio.ended)audio.play().catch(()=>pause())
    }else if(cursor>=last()-.004||audio.ended&&audible){
      cursor=max(0,last());pause();return
    }
    changed('tick')
    if(playing)raf=requestAnimationFrame(step)
  }
  async function play(){
    if(playing||!alive)return
    if(file&&!duration()){changed('pending');return}
    const a=max(zero(),span?.a??0),b=min(last(),span?.b??time)
    if(b-a<.08){changed('outside');return}
    if(cursor<a||cursor>=b-.04)set(a)
    const active=++seq
    playing=true;start=stamp()-cursor/rate
    try{
      if(duration()){
        set(cursor);audio.playbackRate=rate
        await audio.play()
      }
      if(!alive||active!==seq)return
      cancelAnimationFrame(raf);raf=requestAnimationFrame(step)
      changed('play')
    }catch(e){if(active===seq&&alive){pause();changed('failed')}}
  }
  function seek(t){
    if(!Number.isFinite(t))return
    if(span&&(t<span.a||t>=span.b))span=null
    if(playing&&(t<zero()||t>=last()))pause()
    set(t);changed('seek')
  }
  function setOffset(v){
    if(!Number.isFinite(v))return
    pause();offset=clamp(v,-time+.1,max(0,duration()-.1))
    set(cursor);changed('offset')
  }
  function speed(v){
    if(!Number.isFinite(v)||v<.5||v>2)return
    rate=v;audio.playbackRate=v;start=stamp()-cursor/rate
  }
  function attach(source){
    pause();span=null;offset=0;audible=false;file=source||null
    audio.onloadedmetadata=audio.onerror=null
    audio.removeAttribute('src');audio.load()
    if(trackURL)URL.revokeObjectURL(trackURL)
    trackURL=''
    if(!file){changed('detached');return}
    audio.onloadedmetadata=()=>{
      if(!alive||file!==source)return
      if(!Number.isFinite(audio.duration)||audio.duration<=0){changed('invalid');return}
      audible=true
      set(cursor);changed('attached')
    }
    audio.onerror=()=>{
      if(!alive||file!==source)return
      pause();audible=false;changed('invalid')
    }
    trackURL=URL.createObjectURL(source)
    audio.src=trackURL
    changed('loading')
  }
  function loop(v){span=v;changed('loop')}
  function close(){
    alive=false;attach(null)
  }
  return {
    seek,play,pause,attach,setOffset,speed,close,loop,
    volume:v=>{audio.volume=clamp(v,0,1)},
    heard:()=>playing&&duration()?clamp(audio.currentTime-offset,0,time):cursor,
    get t(){return cursor},get span(){return span},get active(){return playing},
    get duration(){return duration()},get offset(){return offset},get file(){return file}
  }
}
function background(worker,payload,update,done,fail){
  let current=true
  function kill(){current=false;worker.terminate()}
  worker.onmessage=({data})=>{
    if(!current)return
    if(data.label||data.p!=null){update(data.label||'Matching · '+data.p+'%');return}
    kill()
    if(data.error)fail(data.error)
    else done(data.result||data)
  }
  worker.onerror=()=>{if(current){kill();fail('Couldn’t prepare that file. Check the format and try again.')}}
  worker.postMessage(payload)
  return kill
}
export function loadShow(file){
  if(!file||file.size>maxDocument)throw Error('Choose a Nightshift replay up to 15 MB.')
  return file.text().then(openTape)
}
export function loadExample(...callbacks){
  return background(new Worker(new URL('./booth-example-worker.js',import.meta.url),{type:'module'}),{},...callbacks)
}
export function syncShow(file,levels,...callbacks){
  return background(new Worker(new URL('./booth-match-worker.js',import.meta.url),{type:'module'}),{file,levels},...callbacks)
}
export function downloadTape(q,names){
  const display='Nightshift - Booth replay '+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.nightshift-replay.json'
  saveAs(display,new Blob([saveTape(q,names)],{type:'application/json'}))
}
