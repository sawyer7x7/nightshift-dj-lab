import {trySet} from './set-try.js'
import {$,group,button,el} from './ui.js'
import {rooms} from './engine.js'
import {saveSet,generated,leafOf,fullTitle} from './set-model.js'
import {schedule,onClock,rateLabel,moveName,cueSheet,countLabel,timingLabel} from './set-route.js'
import {playlistString} from './set-import.js'
import {maxPreview,packLength,maxPack} from './set-render.js'
import {setJob} from './set-audio.js'
import {safeName,saveAs,input,label,action,choose,workerPanel,messageBox} from './set-tools.js'
import {timelinePlot} from './set-graph.js'

export function setOutput({s,plan,selected,again,tab,launch,source,ranked,armed,disarm}){
  const box=messageBox('Out','Rehearse or play')
  const route=schedule(plan),room=rooms[plan.room]
  const title=safeName(plan.name)
  const complete=plan.tracks.every(generated)
  const content=group('setActions'),tabs=group('setTabs')
  const status=el('p','','setNotice')
  status.setAttribute('role','status')
  const notice=(s,bad=false)=>{status.textContent=s;status.classList.toggle('bad',bad)}
  const err=e=>notice(e,true)
  let clip=null,fileURL='',audio=null
  function stop(){
    if(audio){
      audio.pause();audio.ontimeupdate=null;audio.onended=null;audio.onerror=null
      audio.removeAttribute('src');audio.load();audio=null
    }
    if(fileURL){URL.revokeObjectURL(fileURL);fileURL=''}
  }
  const tidy=box.onclose
  box.onclose=()=>{stop();clip=null;tidy()}
  const close=action('ExitOut','×',()=>box.close())
  close.setAttribute('aria-label','Back to plan')
  box.append(group('setBar',el('h2',plan.name),close),el('small',room.name+' · '+countLabel(plan.tracks.length)+' · '+onClock(route.duration)+' · '+timingLabel(route.remaining)),tabs,content,status)
  function render(i){
    stop()
    for(const [k,b] of [...tabs.children].entries())b.setAttribute('aria-pressed',String(k===i))
    content.replaceChildren();notice('')
    if(i===0)playback()
    else if(i===1)live()
    else if(i===2)exports()
    else trySet({plan,s,selected,again,ranked,content,report:notice,begin:player=>{stop();box.close();launch({source:'decks',ranked:player.run.paid,player})}})
  }
  for(const [i,n] of ['Listen','Play live','Export','Play here'].entries())tabs.append(action('View'+i,n,()=>render(i)))
  function playback(){
    const prep=action('PrintRef','Build reference mix',()=>{
      workerPanel('Mixing records',(signal,progress)=>setJob('mix',plan,signal,progress),f=>{
        if(!box.open)return
        clip=f;render(0)
      },err)
    },'primary')
    prep.disabled=!complete||route.duration>maxPreview+.01
    if(!clip){
      content.append(el('strong','Hear the entire plan before your gig'),
        el('p',!complete?'For your own files, use Transition → Rehearse on two decks in the plan. Play live follows your choices on stage.':prep.disabled?'Try a shorter plan of up to 15 minutes. You can still practise individual transitions or use live guidance.':'Nightshift can perform up to 15 minutes of its own music, including bass swaps, cuts and a looped hook exchange. The reference changes speed and pitch together. Listen for where you would mix differently.'),
        group('setRow',prep,action('TryHere','Mix it myself ↗',()=>render(3),'setAccent'),action('TryLive','Use my decks',()=>render(1))))
      return
    }
    const canvas=el('canvas','','setGraph')
    const seek=input('Seek','0',10,'range')
    seek.min='0';seek.max=route.duration;seek.step='.05';seek.setAttribute('aria-label','Reference position')
    const volume=input('Gain',$('volume').value,5,'range')
    volume.min=0;volume.max=100;volume.setAttribute('aria-label','Nightshift volume')
    const sound=audio=new Audio()
    sound.preload='metadata'
    sound.src=fileURL=URL.createObjectURL(clip)
    const gain=()=>{sound.volume=Math.pow(+volume.value/100,1.5)}
    gain()
    volume.oninput=()=>{$('volume').value=volume.value;$('volume').dispatchEvent(new Event('input'));gain()}
    const head=el('strong'),body=el('p'),time=el('b')
    const pick=choose('Jump',route.steps.map(s=>[s.i,(s.i+1)+' · '+s.cut.title]),selected)
    const onward=action('ListenFrom','Hear transition',()=>play(Math.max(0,route.steps[+pick.value].at-5)))
    const toggle=action('Listen','Play',()=>{if(sound.paused)play();else{sound.pause();update()}},'setAccent')
    const show=action('Audience','Run with crowd ↗',()=>{
      stop();box.close();launch({source:'file',ranked:false,reference:clip})
    },'primary')
    show.title='Play the reference from the beginning in Free play'
    function update(){
      if(audio!==sound)return
      const t=sound.currentTime
      const item=route.steps.findLast(s=>s.at<=t)||route.steps[0],m=item.move
      time.textContent=onClock(t)+' / '+onClock(route.duration)
      toggle.textContent=sound.paused?'Play':'Pause'
      seek.value=t
      head.textContent=(item.i+1)+' · '+fullTitle(item.cut)
      const isBlend=m&&m.seconds&&t<item.at+m.seconds
      body.textContent=isBlend?moveName(m)+' · '+rateLabel(m)+' · '+(t<item.focus?'Midpoint in '+onClock(item.focus-t):'A out in '+onClock(item.at+m.seconds-t)):item.cut.note||'Listen to the pocket.'
      timelinePlot(canvas,route,plan,item.i,t)
    }
    function jump(t){sound.currentTime=t;update()}
    function play(t){
      if(t!=null)jump(t)
      sound.play().then(update).catch(()=>{if(audio===sound)err('Press Play to start the reference.')})
    }
    sound.ontimeupdate=sound.onended=sound.onloadedmetadata=update
    sound.onerror=()=>err('Couldn’t start the WAV. Try saving it for your player.')
    seek.oninput=()=>jump(+seek.value)
    canvas.onclick=e=>jump(route.duration*e.offsetX/canvas.clientWidth)
    content.append(canvas,seek,group('setBar',toggle,time,group('setRow',el('small','Vol'),volume)),head,body,
      group('setRow',label('Listen from five seconds before',pick),onward),
      group('setRow',show,action('SaveRef','Save WAV ↓',()=>saveAs(title+' - Reference.wav',clip))))
    requestAnimationFrame(update)
  }
  function live(){
    const unlocked=s.unlocked>=plan.room
    const choice=choose('Source',[['window','VirtualDJ window'],['live','Live input / Master FX'],['file','Local recording']],['window','live','file'].includes(source)?source:'window')
    const mode=choose('Mode',[[0,'Free play'],[1,unlocked?'Career':'Career · unlock venue']],ranked&&unlocked?1:0)
    mode.options[1].disabled=!unlocked
    const run=action('Arm','Use plan at '+room.name+' ↗',()=>{
      const take={source:choice.value,ranked:mode.value==='1'}
      box.close();launch(take)
    },'primary')
    const copy=el('p')
    const describe=()=>{
      copy.textContent=choice.value==='file'?'Choose your recorded set at the gig. Mark each track by hand as it starts.':'Connect your master audio in Inputs. If you also connect deck readings, the coach can follow unique on-air titles. You can mark tracks manually or turn off matching at any time.'
    }
    choice.onchange=describe;describe()
    content.append(el('strong',room.name+'  /  '+plan.minutes+' minute booking'),el('p',room.host+' — '+room.brief),
      group('setRow',label('Music source',choice),label('Booking',mode)),copy,
      el('small','The plan appears in Coach for the next matching set. This opens the gig screen. You still start the music and control the decks. Planning never awards points.'),
      group('setRow',run))
    if(armed)content.append(action('Disarm','Stop following this plan',()=>{disarm();box.close()}))
  }
  function exports(){
    const save=action('Text','Cue sheet ↓',()=>saveAs(title+' - Cues.txt',cueSheet(plan)),'setAccent')
    const project=action('Project','Save editable plan ↓',()=>saveAs(title+'.nightshift-set.json',saveSet(plan)))
    const withPaths=input('Paths','',10,'checkbox')
    const paths=plan.tracks.filter(t=>!!t.path).length
    const list=action('M3U','Save M3U8 ↓',()=>{
      try{saveAs(title+'.m3u8',playlistString(plan,withPaths.checked))}
      catch(e){err(e.message)}
    })
    list.disabled=plan.tracks.some(t=>!leafOf(t))
    const pack=action('Pack','Practice ZIP ↓',()=>{
      workerPanel('Preparing track pack',(signal,p)=>setJob('pack',plan,signal,p),blob=>saveAs(title+' - Tracks.zip',blob),err)
    },'primary')
    pack.disabled=!complete||packLength(plan)>maxPack
    const packInfo=!complete?'The practice pack is available for sets made entirely from Nightshift music.':pack.disabled?'Choose up to 22 minutes of untrimmed Nightshift records to create a pack.':
      'Separate full-length stereo WAVs, a playlist, an editable plan and cue notes. About '+Math.ceil(packLength(plan)*.1764)+' MB. Extract the folder before playing.'
    content.append(el('strong','Take your plan to the booth'),group('setRow',save,project),
      el('small','The plan contains titles, artist names, notes, filenames and any Nightshift song patterns. It excludes original folders and audio.'),
      group('setRow',list),el('small',list.disabled?'Attach audio for the missing filenames first.':'The playlist carries order only. Keep it with the matching music files. For imported paths, check the location of the original playlist.'))
    if(paths)content.append(label('Include '+paths+' original paths in the playlist · keep it private',withPaths,'setPathCheck'))
    content.append(group('setRow',pack),el('small',packInfo))
  }
  render(tab);box.showModal()
}
