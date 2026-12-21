import {playedRoom} from './side-stages.js'
import {clipStart,clipFor,clipAudio,evidenceNotes} from './booth-notes.js'
import {$,el,button,group} from './ui.js'
import {pick,saveAs,audioTypes} from './set-tools.js'
import {rooms} from './engine.js'
import {displaySource} from './logbook.js'
import {overview,getFrame,fps} from './booth-tape.js'
import {replayHead,loadShow,loadExample,syncShow,downloadTape} from './booth-player.js'
import {tickText,percent,asDB,pickLoop,barLength,markNames,includeEvent,pretty,evidence,inspectMoment,csvTape} from './booth-lesson.js'
import {scenePlot,deckShelf} from './booth-view.js'
import {restage} from './booth-stage.js'
import {listenOnly} from './booth-blind.js'
const {min,max,abs,round,floor}=Math
const set=(n,text)=>{if(n.textContent!==text)n.textContent=text}
function key(id,label,run,style=''){
  const b=button(label,run,style);b.id='booth'+id;return b
}
function menu(id,label,picks,selected=0){
  const control=el('select')
  for(const [i,row] of picks.entries())control.add(Array.isArray(row)?new Option(row[1],row[0]):new Option(row,i))
  control.setAttribute('aria-label',label);control.id='booth'+id;control.value=selected
  return control
}
function slider(id,label,limit,step,value){
  const o=el('input');o.type='range';o.id='booth'+id;o.min=0;o.max=limit;o.step=step;o.value=value;o.setAttribute('aria-label',label)
  return o
}
function row(...nodes){return group('boothRow',...nodes)}
export function boothWindow({s,settings,setGain}){
  let box=null,destroy=null,job=null,ticket=0
  const current=()=>box?.open
  function tidy(){
    ticket++
    job?.();job=null
    destroy?.();destroy=null
    box?.remove();box=null
  }
  function open(q=null,file=null,clips=[]){
    if(current())return
    tidy()
    const modal=box=el('dialog','','deskOuter')
    modal.id='boothDesk';modal.setAttribute('aria-label','Booth replay')
    const close=key('Close','×',()=>modal.close(),'labClose')
    close.setAttribute('aria-label','Close booth replay')
    const room=el('small','Mix journal','deskEyebrow')
    const head=group('deskHead',group('',room,el('h2','Booth replay')),close)
    const status=el('p','','boothStatus')
    status.setAttribute('role','status')
    const say=(copy,bad=false)=>{status.textContent=copy;status.classList.toggle('bad',bad)}
    modal.append(head);document.body.append(modal)
    modal.onclose=()=>{if(modal===box)tidy()}
    modal.showModal()
    function render(x,audio,demo=false){
      if(!current())return
      const config={q:x,file:audio,demo,clips,settings:settings(),profile:s,status,say,setGain}
      room.textContent=playedRoom(rooms,x).name+'  /  '+(demo?'Practice recording':displaySource(x.source))+'  /  '+tickText(x.time)
      modal.classList.remove('boothIntro')
      modal.replaceChildren(head)
      say('')
      try{destroy=workbench(modal,config)}
      catch(e){say('Could not open this replay. '+e.message,true);modal.append(status);throw e}
      modal.scrollTop=0
    }
    if(q){render(q,file);return}
    modal.classList.add('boothIntro')
    const launch=key('Example','Try Trade places ↗',example,'primary')
    const attach=pick('BoothPlan','.nightshift-replay.json,.json,application/json',fromFile)
    const use=key('Open','Open replay…',()=>attach.click())
    const exampleMark=el('div','','deskIcon')
    for(let i=0;i<48;i++){
      const v=el('i')
      v.style.setProperty('--n',String(.17+.72*Math.pow(Math.sin(.9*i)*.47+.51,1.1)*(.94-.4*Math.sin(.33*i))))
      exampleMark.append(v)
    }
    function ready(value){
      launch.disabled=use.disabled=value
      cancel.hidden=!value
    }
    function cancelJob(){job?.();job=null;ticket++;ready(false);say('')}
    const cancel=key('CancelIntro','Cancel',cancelJob)
    const fail=msg=>{if(!current())return;ready(false);say(msg,true)}
    function example(){
      ready(true);say('Preparing three Nightshift records…')
      job=loadExample(v=>say('Preparing · '+v),d=>{job=null;render(d.q,d.file,true)},fail)
    }
    async function fromFile(f){
      ready(true);say('Opening your replay…')
      const seq=++ticket
      try{const r=await loadShow(f);if(seq===ticket)render(r,null)}
      catch(e){if(seq===ticket)fail(e.message)}
    }
    ready(false)
    const intro=group('boothWelcome',exampleMark,el('strong','Hear it before you see it.'),
      el('p','Three tracks, two bass trades. One leaves two basslines playing together. The other trades them under a hook. Listen first, then check the deck readings or view the floor.'),row(launch,cancel))
    const yours=group('boothWelcome',el('strong','Pick up a past set'),
      el('p','Open a Nightshift replay file. Add the master recording separately and line it up with Find start. The replay contains the readings you saved.'),row(use,attach))
    modal.append(intro,yours,status,el('small','For a new replay, play a live set, a recording or a Set builder mix. Open Booth replay in the promoter report and choose Save replay.','deskNote'))
    launch.focus()
  }
  return {open,current}
}
function workbench(root,config){
  const {q,file,demo,clips,status,say,settings,profile,setGain}=config
  const v=overview(q),shelf=deckShelf()
  let selected=q.events.find(m=>m.kind==='mark')||q.events.find(m=>m.kind==='swap')||q.events[0]
  let lastFrame=-1,closeMatch=null,venue=null,quiz=null,disposed=false,clock=0
  let clipMode=!file&&!!clips.length,currentClip=null,offsetMemo=q.offset||0
  const player=replayHead(q.time,paint)
  const master=el('strong'),energy=el('strong'),crowd=el('strong'),bpm=el('strong')
  const tile=(label,n)=>group('tapeValue',el('small',label),n)
  const metrics=group('boothMetrics',tile('Master · RMS',master),tile('Energy',energy),tile('Dancing',crowd),tile('Tempo',bpm))
  const frame=el('canvas');frame.id='boothScene';frame.setAttribute('aria-label','New simulation of the saved room')
  const angles=menu('Camera','Camera',['Stage','From booth','Down front','Flyover','Floor','Booth side','Fan','Mixer','Artist'])
  const stageRow=group('boothStage',frame,angles,el('small','New simulation · original readings above'))
  stageRow.hidden=true
  const signal=el('strong'),motion=el('span')
  const detail=group('boothEvidence',signal,motion)
  const canvas=el('canvas'),arrow=el('i')
  canvas.id='boothPlot';canvas.setAttribute('aria-hidden','true')
  const timeline=group('boothGraph',canvas,arrow)
  const ruler=slider('Seek','Replay position in seconds',q.time,.01,0)
  ruler.oninput=()=>seek(+ruler.value)
  const deck=key('Channels','Decks',()=>view(false))
  const stage=key('Floor','Floor view',()=>view(true))
  const filter=menu('Zoom','Visible time',[[0,'Full mix'],[15,'15 seconds'],[30,'30 seconds'],[60,'1 minute'],[240,'4 minutes']])
  const loop=menu('Loop','Loop around this moment',[[0,'Loop off'],[2,'2 bars'],[4,'4 bars'],[8,'8 bars'],[16,'16 bars']])
  const speed=menu('Speed','Playback speed',[[.75,'0.75×'],[.9,'0.9×'],[1,'1×'],[1.2,'1.2×']],1)
  const volume=slider('Volume','Replay volume',100,1,+$('volume').value)
  volume.oninput=()=>{player.volume(+volume.value/100);setGain(+volume.value)}
  player.volume(+volume.value/100)
  const now=el('time','00:00.0')
  const play=key('Play','Play',toggle,'primary')
  const left=key('Left','−1 bar',()=>step(-1))
  const right=key('Right','+1 bar',()=>step(1))
  const showBlind=key('Listen','Listen first ↗',()=>quiz.open(selected),'boothFocus')
  const transport=group('boothStrip',play,now,left,right,loop,speed,group('tapeVolume',el('small','Vol'),volume))
  const keyline=row(group('tapeColors',el('small','Music'),el('small','Dancing'),el('small','On air')),filter)
  const viewButtons=group('boothViews',row(deck,stage),showBlind)
  const main=group('boothMain',viewButtons,metrics,shelf.view,stageRow,detail,keyline,timeline,ruler,transport)
  const graph=scenePlot(canvas,arrow,q,v,seek)
  const kind=menu('Filter','Filter markers',markNames)
  const caption=el('strong','Select a moment'),copy=el('p')
  const facts=group('boothFacts')
  const unmark=key('Unmark','Remove tag',removeMark)
  const keep=key('Keep','Keep',()=>pin('keep'))
  const retry=key('Retry','Retry',()=>pin('retry'))
  const pins=group('boothTags',el('small','Tag here'),keep,retry,unmark)
  const hint=group('boothHint',caption,copy,facts,pins)
  const items=group('boothList')
  const reset=key('Start','From start',()=>{selected=null;player.loop(null);player.seek(0);drawRows()})
  const previous=key('Prev','‹',()=>next(-1)),following=key('Next','›',()=>next(1))
  previous.setAttribute('aria-label','Previous page of moments');following.setAttribute('aria-label','Next page of moments')
  const where=el('small')
  const nav=row(previous,where,following)
  const side=group('boothAside',row(kind,reset),items,nav,hint)
  const grid=group('boothWork',main,side)
  const source=el('small'),details=el('details','','boothOptions')
  const audioFile=pick('BoothAudio',audioTypes,file=>{clipMode=false;currentClip=null;attachFile(file)})
  const choose=key('Recording','Add recording…',()=>audioFile.click())
  const detach=key('Detach','Detach',()=>{
    currentClip=null
    if(clips.length&&!clipMode){clipMode=true;switchClip(selected?.t??player.t,true)}
    else{clipMode=false;attachFile(null)}
  })
  const quick=key('QuickAudio','Add recording…',()=>audioFile.click())
  const clipToggle=key('Clips','Use live clips',()=>{clipMode=true;switchClip(selected?.t??player.t,true)})
  const find=key('Match','Find start',findStart)
  const cancel=key('CancelMatch','Cancel',()=>{stopMatch();say('')})
  const accept=key('Accept','Use match',()=>{player.setOffset(+accept.dataset.value);accept.hidden=true;say('Check a second passage near the end.')},'boothFocus')
  const adjust=el('input');adjust.type='number';adjust.id='boothOffset';adjust.step='.01';adjust.min=-q.time;adjust.max=14400;adjust.value=0;adjust.setAttribute('aria-label','File offset in seconds')
  const behind=key('Back100','−0.1',()=>player.setOffset(player.offset-.1))
  const ahead=key('Plus100','+0.1',()=>player.setOffset(player.offset+.1))
  const sync=row(el('small','File offset · s'),behind,adjust,ahead,find,cancel,accept)
  const setup=el('summary','Recording & sync')
  const fileClock=el('small')
  const grab=key('SaveAudio','Save example WAV',()=>saveAs(file.name,file))
  grab.hidden=!demo
  details.append(setup,row(source,choose,detach,clipToggle,grab,audioFile),sync,fileClock,el('small','Positive offset means the recording starts before the set. Find start compares levels in a local PCM WAV or MP3. Verify each suggested match by ear.'))
  const names=el('input');names.type='checkbox';names.id='boothNames'
  const permission=el('label')
  permission.append(names,el('span','Include track names'))
  permission.hidden=!q.songs.some(r=>r.artist||r.title)
  const save=key('Save','Save replay ↓',()=>downloadTape(q,names.checked),'boothFocus')
  const csv=key('CSV','Moments · CSV',()=>saveAs('Nightshift - Moments.csv',new Blob(['\ufeff'+csvTape(q,names.checked,player.offset)],{type:'text/csv;charset=utf-8'})))
  const info=group('boothLinks',row(details),row(permission,csv,save))
  const note=el('small',(q.clipped?'History limit reached. ':'')+'Replay saves measurements, markers and eligible controller moves. Audio stays separate. A new floor simulation may react differently.','deskNote')
  const detailBox=group('boothFoot',info,status,note)
  const noteAudio=el('small')
  const quickAccess=group('boothQuick',noteAudio,quick)
  const page=group('boothActive',quickAccess,grid,detailBox)
  root.append(page)
  const blind=group('boothBlind')
  blind.hidden=true
  root.append(blind)
  quiz=listenOnly(q,player,blind,{visible:show=>{
    page.hidden=show;blind.hidden=!show
    if(show)stopMatch()
    root.scrollTop=0
  },inspect:m=>{kind.value=0;select(m,false)}})
  let buffer=[],pageIndex=0
  const chunk=7
  function drawRows(keep=false){
    buffer=q.events.filter(m=>includeEvent(m,+kind.value))
    if(!keep)pageIndex=max(0,floor(buffer.indexOf(selected)/chunk))
    const pages=max(1,Math.ceil(buffer.length/chunk))
    pageIndex=min(pageIndex,pages-1)
    const rows=buffer.slice(pageIndex*chunk,pageIndex*chunk+chunk)
    items.replaceChildren()
    for(const event of rows){
      const b=button('',()=>select(event))
      b.setAttribute('aria-pressed',String(event===selected))
      b.append(el('time',tickText(event.t)),el('span',(clipMode&&clipFor(clips,event.t)?'▶ ':'')+pretty(event)))
      items.append(b)
    }
    if(!rows.length)items.append(el('p','No moments in this category. Use the timeline to pick a passage.'))
    nav.hidden=pages<2;previous.disabled=pageIndex===0;following.disabled=pageIndex>=pages-1
    where.textContent=pageIndex+1+' / '+pages
    unmark.hidden=!['keep','retry'].includes(selected?.kind)
    facts.replaceChildren(...evidenceNotes(q,selected?.t).map(line=>el('small',line)))
    caption.textContent=selected?tickText(selected.t)+' · '+pretty(selected):'Check the handoff'
    copy.textContent=demo&&selected?.kind==='mark'?'The incoming low EQ opens at 00:32 and the old one stays up until 00:34. Compare it with the swap at 01:04.':inspectMoment(q,selected)
  }
  function pin(tag){
    const t=round(player.heard()*1000)/1000
    if(q.events.length>=4096){say('Marker list is full. Remove a tag first.');return}
    const existing=q.events.find(m=>['keep','retry'].includes(m.kind)&&abs(m.t-t)<.25)
    if(existing){existing.kind=tag;selected=existing}
    else{selected={t,kind:tag,deck:0};q.events.push(selected);q.events.sort((a,b)=>a.t-b.t)}
    if(!includeEvent(selected,+kind.value))kind.value=4
    drawRows();graph.draw(player.t,player.span,selected,true)
    say('Tagged '+tickText(t)+'. Save the replay to keep these tags. The promoter grade stays the same.')
  }
  function removeMark(){
    if(!selected||!['keep','retry'].includes(selected.kind))return
    const i=q.events.indexOf(selected)
    if(i<0)return
    q.events.splice(i,1);selected=null;drawRows()
    graph.draw(player.t,player.span,selected,true);say('Tag removed.')
  }
  function next(sign){pageIndex=max(0,pageIndex+sign);drawRows(true)}
  kind.onchange=()=>{pageIndex=0;drawRows(true)}
  function chooseLoop(bars,at){
    const l=pickLoop(q,at,bars)
    if(bars&&!l){loop.value=0;say('Choose a point with a tempo reading to loop by bars.');return}
    player.loop(l)
    if(l){player.seek(l.a);say('Loop centered at '+tickText(at)+' using the tempo there.')}
  }
  function select(event,lead=true){
    selected=event
    if(clipMode)switchClip(event.t)
    const bars=+loop.value
    player.loop(null)
    if(bars)chooseLoop(bars,event.t)
    else player.seek(max(0,event.t-(lead?min(5,2*(barLength(q,event.t)||2)):0)))
    drawRows();graph.draw(player.t,player.span,selected,true)
  }
  function toggle(){if(player.active)player.pause();else player.play()}
  function step(sign){
    const bar=barLength(q,player.t)
    seek(player.t+sign*(bar||2))
  }
  function seek(t){player.seek(max(0,min(q.time,t)))}
  loop.onchange=()=>chooseLoop(+loop.value,player.t)
  speed.onchange=()=>player.speed(+speed.value)
  filter.onchange=()=>{graph.zoom(+filter.value);graph.draw(player.t,player.span,selected,true)}
  adjust.onchange=()=>player.setOffset(+adjust.value||0)
  angles.onchange=()=>paint(player.t,player.active,'view')
  function view(open){
    if(open&&!venue){
      try{venue=restage(frame,q,profile,settings)}
      catch{say('A second WebGL scene is unavailable. The recorded meters and audio still work.',true);return}
    }
    stageRow.hidden=!open;shelf.view.hidden=open
    stage.setAttribute('aria-pressed',String(open));deck.setAttribute('aria-pressed',String(!open))
    paint(player.t,player.active,'view')
  }
  function stopMatch(){
    closeMatch?.();closeMatch=null;cancel.hidden=true;accept.hidden=true
    find.disabled=!player.duration
  }
  function attachFile(f){
    stopMatch();player.attach(f);drawRows(true)
  }
  function switchClip(t,force=false){
    const active=clipFor(clips,t)
    if(force||active!==currentClip){
      currentClip=active;attachFile(active?clipAudio(active):null)
    }
  }
  function findStart(){
    if(!player.duration||!player.file||closeMatch)return
    player.pause();stopMatch()
    find.disabled=true;cancel.hidden=false;say('Comparing level changes…')
    closeMatch=syncShow(player.file,v.level,s=>say(s),r=>{
      stopMatch()
      if(r.ok){
        accept.hidden=false;accept.dataset.value=r.seconds
        accept.textContent='Use '+(r.seconds>0?'+':'')+r.seconds.toFixed(3)+' s'
        say('Possible alignment from the master levels. Check an early and a late phrase.')
      }else say(r.reason)
    },msg=>{stopMatch();say(msg,true)})
  }
  function paint(t,active,why){
    if(disposed)return
    if(quiz?.active()){
      quiz.frame(t,active,why);return
    }
    const nowSeconds=performance.now()/1000
    if(why==='tick'&&nowSeconds-clock<.033)return
    clock=nowSeconds
    if(why==='failed'||why==='pending')say('Wait for the recording, then press Play again.',true)
    if(why==='invalid')say('Could not read this recording. Try a stereo WAV or MP3.',true)
    if(why==='outside')say('This selection is outside the file. Check the file offset or turn the loop off.',true)
    if(why==='offset'&&!clipMode){
      offsetMemo=player.offset;q.offset=offsetMemo
    }
    if(why==='attached'||why==='detached'||why==='offset'||why==='loading'||why==='invalid'){
      const loaded=!!player.duration
      const clip=clipMode&&currentClip
      quickAccess.hidden=!!player.file&&!clipMode
      noteAudio.textContent=clip?'Temporary clip · '+tickText(max(0,clipStart(clip)))+' – '+tickText(clipStart(clip)+clip.length/clip.rate):clipMode?'Pick a ▶ marker to hear a temporary clip.':'Readings only. Attach a recording to hear the set.'
      clipToggle.hidden=!clips.length||clipMode
      detach.textContent=!clipMode&&clips.length?'Back to clips':'Detach'
      source.textContent=player.file?player.file.name:'Silent playback · readings only'
      choose.textContent=player.file?'Replace audio…':'Add recording…'
      detach.hidden=!player.file;sync.hidden=!loaded||clipMode
      adjust.value=round(player.offset*1000)/1000
      setup.textContent=clipMode?'Live clips & recording':loaded?'Recording & sync · '+tickText(player.duration):'Add a recording'
      find.disabled=!loaded
      if(why==='attached'&&clip){
        player.setOffset(-clipStart(clip))
        say('▶ markers have sound. Temporary audio clears when you close the report and stays out of the replay file.')
      }else if(why==='attached'&&!clipMode&&offsetMemo)player.setOffset(offsetMemo)
      if(why==='loading')say('Reading the attached recording…')
      if(why==='attached'&&!clipMode)say(demo?'Practice audio loaded. Try Listen first to find the bass swap by ear.':player.file===file?'Audio from this take. Select a marker to cue the lead-in.':'Recording attached. Use Find start to match the level changes or set the offset by ear.')
      if(why==='detached'&&clipMode)say('Choose a ▶ marker to hear a short replay.')
      if(why==='detached'&&!clipMode)say('Silent playback. Attach your recording for sound or to try Listen first.')
    }
    if(why==='loop'||why==='seek')loop.value=player.span?.bars||0
    const j=min(q.count-1,floor(t*fps))
    const effective=t>=q.time?max(0,t-.126):t
    const at=getFrame(q,effective)
    if(j!==lastFrame||why!=='tick'){
      const info=evidence(q,effective)
      set(master,asDB(at?.db));set(energy,percent(at?.energy));set(crowd,percent(at?.moving))
      set(bpm,at?.bpm?at.bpm.toFixed(1)+' · '+at.clock:'—')
      shelf.show(at,v.decks)
      set(signal,info.summary)
      set(motion,info.gestures.length?'MIDI · '+info.gestures.map(x=>x.copy).join(' / '):at?.diff!=null?'Low EQ · 50% is center':v.decks?'On-air readings':'Master analysis')
      lastFrame=j
    }
    if(venue&&!stageRow.hidden)venue.paint(t,at,+angles.value)
    set(now,tickText(t));set(play,active?'Pause':player.duration?(clipMode?'Play clip':'Play'):'Play silent')
    showBlind.disabled=!player.duration||!quiz?.ready()
    showBlind.title=showBlind.disabled?'Attach a recording with a cue, return, stem change or handoff.':'Hide the meters and tap on the change'
    if(!ruler.matches(':active'))ruler.value=t
    ruler.setAttribute('aria-valuetext',tickText(t))
    const bar=barLength(q,t)
    set(left,bar?'−1 bar':'−2 sec');set(right,bar?'+1 bar':'+2 sec')
    if(details.open&&player.duration)set(fileClock,'Set '+tickText(t)+'  /  File '+(t+player.offset>=0&&t+player.offset<player.duration?tickText(t+player.offset):'outside recording'))
    graph.draw(t,player.span,selected)
  }
  details.ontoggle=()=>{info.classList.toggle('expanded',details.open);paint(player.t,player.active,'setup')}
  const observer=new ResizeObserver(()=>{if(!disposed&&!page.hidden)graph.draw(player.t,player.span,selected,true)})
  observer.observe(canvas)
  root.onkeydown=e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.matches('input,select,textarea'))return
    if(quiz.active()){quiz.key(e);return}
    if(e.code==='Space'&&!e.target.matches('button:focus-visible')){e.preventDefault();if(!e.repeat)toggle()}
    if(!e.repeat&&e.code==='KeyM'){e.preventDefault();pin(e.shiftKey?'keep':'retry')}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  }
  drawRows();stopMatch();view(false)
  if(selected)select(selected)
  if(!clipMode)player.attach(file)
  else if(!currentClip)switchClip(selected?.t??0,true)
  if(!file&&!clipMode)details.open=true
  return ()=>{
    disposed=true;observer.disconnect();stopMatch();player.close();venue?.close()
    details.ontoggle=null;root.onkeydown=null
  }
}
