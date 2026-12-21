import {playedRoom} from './side-stages.js'
import {rooms,stamp} from './engine.js'
import {measure} from './meter.js'
import {boothFeed} from './console.js'
import {el,group,button,$} from './ui.js'
import {notes,tourChapters,souvenirPair,souvenirLength,mixAt} from './souvenir.js'
import {filmCapture,videoType} from './reel-capture.js'

function download(blob,name){
  const url=URL.createObjectURL(blob)
  const a=el('a');a.href=url;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(url),4000)
}
const cuts=[0,1,7,5,2,8,6,4,0,5,1,3]
const control=(id,t,f,cls)=>{const b=button(t,f,cls);b.id=id;return b}
export function afterparty({enter,venue,angle,leave,still}){
  const panel=$('encore')
  let state=null
  function open(run){
    if(state||panel.open)return
    const ac=new AudioContext(),pair=souvenirPair(run.code)
    const status=el('small','Printing this mix…')
    const place=el('strong',run.name.toUpperCase())
    const caption=el('small',run.artist,'caption')
    const meter=el('div')
    const timing=el('b','00:00')
    const play=control('filmPlay','Play again',()=>spin(s,0,false))
    const next=control('filmNext','Next stop',()=>spin(s,(s.chapter+1)%3,false))
    const save=control('filmWave','Save WAV ↓',()=>download(s.wave,s.file))
    const record=control('filmMake','Make video',()=>spin(s,0,true),'filmRecord')
    record.hidden=!videoType()
    const clip=control('filmSave','Save WebM ↓',()=>download(s.movie,'Nightshift-Tour-'+run.number+'.webm'),'primary')
    clip.hidden=true
    const back=control('filmBack','Close',()=>close())
    const volume=el('input')
    volume.type='range';volume.min=0;volume.max=100;volume.value=$('volume').value
    volume.setAttribute('aria-label','Nightshift playback volume')
    const setting=el('span',volume.value+'%')
    volume.oninput=()=>{
      $('volume').value=volume.value;$('volume').dispatchEvent(new Event('input'))
      setting.textContent=volume.value+'%'
      s.level.gain.setTargetAtTime((volume.value/100)**1.5,ac.currentTime,.015)
    }
    const title=group('filmHeader',group('',caption,place),group('filmVol',el('b','Vol'),volume,setting),back)
    const foot=group('filmFooter',group('filmBar',meter),group('filmButtons',timing,play,next,save,record,clip),status)
    const master=ac.createGain(),level=ac.createGain()
    master.gain.value=.91;master.connect(level)
    level.gain.value=(+volume.value/100)**1.5;level.connect(ac.destination)
    const s=state={ac,run,master,level,pair,status,caption,place,meter,timing,play,next,save,record,clip,chapter:-1,shot:-1,token:0,at:0,prev:-1}
    controls(s)
    panel.replaceChildren(title,foot)
    panel.oncancel=e=>{e.preventDefault();close()}
    enter();document.body.classList.add('showingTape');panel.showModal()
    try{
      const job=s.worker=new Worker(new URL('./souvenir-worker.js',import.meta.url),{type:'module'})
      job.onerror=()=>{status.textContent='Couldn’t render the tour. Close and try again.';job.terminate()}
      job.onmessage=async({data})=>{
        job.terminate();s.worker=null
        if(state!==s)return
        if(data.error){status.textContent='Couldn’t render this tour.';return}
        try{
          s.wave=new Blob([data.data],{type:'audio/wav'});s.file=data.file
          const buffer=await ac.decodeAudioData(data.data)
          if(state!==s)return
          s.buffer=buffer;controls(s);spin(s,0,false)
        }catch{status.textContent='The browser could not play the soundtrack.'}
      }
      job.postMessage(run)
      ac.resume().catch(()=>{})
    }catch{status.textContent='This browser does not support the tour player.'}
  }
  function controls(s){
    const busy=s.recording||!s.buffer
    s.play.disabled=s.save.disabled=s.record.disabled=!!busy
    s.next.disabled=!!busy||s.chapter===2
    s.clip.hidden=!s.movie||!!s.recording
    s.record.textContent=s.recording?'Recording…':'Make video'
  }
  function close(){
    if(!state)return
    const s=state;state=null
    s.worker?.terminate()
    if(s.source){s.source.onended=null;s.source.stop()}
    s.capture?.end(false)
    s.ac.close().catch(()=>{})
    panel.close();panel.replaceChildren()
    document.body.classList.remove('showingTape')
    leave()
  }
  function change(s,part,beat){
    if(part!==s.chapter){
      s.chapter=part
      venue(s.run,part)
      const v=playedRoom(rooms,s.run.shows[part])
      s.caption.textContent=s.run.artist+'  /  '+s.run.name+'  /  '+tourChapters[part]
      s.place.textContent='0'+(part+1)+'   '+v.name.toUpperCase()
      controls(s)
    }
    const cut=Math.min(11,Math.floor(beat/8))
    if(cut!==s.shot){
      s.shot=cut
      angle(still()?0:cuts[cut])
    }
  }
  async function spin(s,part,record){
    if(state!==s||!s.buffer||s.recording)return
    if(s.source){s.source.onended=null;s.source.stop();s.source.disconnect();s.source=null}
    const ticket=++s.token
    try{
      await s.ac.resume()
      if(state!==s||ticket!==s.token)return
      const start=part*32,offset=start*60/s.pair.bpm
      s.prev=start-.001;s.at=start;s.shot=s.chapter=-1
      change(s,part,start)
      if(s.meters)s.meters.reset();else s.meters=measure(s.ac,s.master)
      if(record){
        s.recording=true;s.movie=null;controls(s)
        s.capture=filmCapture(s.ac,s.master,s.run,blob=>{
          if(s!==state)return
          s.capture=null;s.recording=false
          if(blob)s.movie=blob
          controls(s)
          s.status.textContent=blob?'Video ready. Save the WebM before closing this player.':'Recording stopped. Keep this page visible while making the video.'
        })
      }
      s.status.textContent=record?'Recording an original game remix and the rendered venues. Keep this screen visible. Close cancels.':
        'Original remix  ·  '+s.pair.bpm+' BPM  /  '+s.pair.key+'  ·  Your live audio and local projection are excluded.'
      const src=s.source=s.ac.createBufferSource()
      src.buffer=s.buffer
      src.connect(s.master)
      const t=s.ac.currentTime+.096
      s.start=t-offset
      src.onended=()=>{
        if(s!==state||s.source!==src)return
        s.source=null;s.at=souvenirLength
        s.capture?.end(true)
        src.disconnect()
        if(!record)s.status.textContent='Three stops on tape. Try the WAV on your decks or make a video with this soundtrack.'
      }
      src.start(t,offset)
    }catch{
      s.capture?.end(false);s.recording=false
      controls(s)
      s.status.textContent=record?'Video export is unavailable in this browser. Try desktop Chrome or Edge.':'Couldn’t play the mix. Check your output and try Play again.'
    }
  }
  function step(dt){
    const s=state
    if(!s||!s.meters)return null
    const bpm=s.pair.bpm,t=s.source?Math.max(0,s.ac.currentTime-s.start):s.at*60/bpm
    const beat=Math.min(souvenirLength,Math.max(s.at,t*bpm/60))
    s.at=beat;change(s,Math.min(2,Math.floor(beat/32)),beat)
    const audio=s.meters.read(t,dt)
    const mix=mixAt(beat)
    audio.board=boothFeed(mix.x,!mix.swap&&!mix.soft,mix.swap)
    audio.bpm=bpm;audio.energy=Math.min(.97,.82*audio.energy+(!s.source?0:mix.soft?.04:.12+s.chapter*.064))
    const events=[]
    for(const [at,kind] of notes)if(at>s.prev&&at<=beat)events.push({kind,t:at*60/bpm,strength:.95})
    s.prev=beat
    s.timing.textContent=stamp(t)+' / '+stamp(s.buffer.duration)
    s.meter.style.width=100*beat/souvenirLength+'%'
    return {s:audio,bpm,c:{a:beat},events,paused:!s.source}
  }
  function draw(t){
    const s=state
    if(s?.capture)s.capture.draw($('scene'),t,s.chapter,s.at)
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&state?.recording)state.capture?.end(false)
  })
  return {open,step,draw,active:()=>!!state}
}
