import {dollars} from './money.js'
import {el,button,group,icon,$} from './ui.js'
import {streetView} from './city-view.js'
import {cityDeck} from './city-deck.js'
import {streetRadio} from './street-radio.js'
import {addresses,blocks,walker,landingFor,pavement,advance,distance,nearest} from './city-map.js'
import {action,ctMap,ctGig} from './city-sheet.js'
import {contributor,countStamps} from './city-listening.js'
import {ctListen} from './city-quiz.js'
import {ctTape} from './city-tape.js'
import {conversation,danceWith} from './city-chat.js'
import {streetVisits} from './street-greetings.js'
import {helloBubble} from './city-hello.js'
import {streetShow} from './city-show.js'
import {tonight,outingLine} from './night-out.js'
import {walkPair} from './street-walk.js'
import {finishNightOut} from './career.js'
import {invitation,photoWalk,streetParty,walkToGig} from './city-tonight.js'
import {souvenir,showSouvenir} from './night-postcard.js'
import {meet,hasStep} from './street-friends.js'
import {neighbors} from './street-stories.js'
import {dances} from './regulars.js'

export function nightLine({s,save,settings,launch,refresh,setGain,canOpen,canListen,warn}){
  const page=el('dialog','','ctCity')
  page.id='city';page.setAttribute('aria-label','Night Line · Explore the city')
  document.body.append(page)
  let area=0,avatar=walker(),camera=0,visible=false,mode='',audio,view,points,tags,ani
  let previousGoal=null,goal=null,near=null,last=0,time=0,radioBeat=0,streetTime=0,arrivalNight=0
  let original='',ui=null,activeBlock=-1,updateSheet=null,renderError=false
  let lastSound=0,glow=0,volumeOpen=false,dance=false,meeting=null,preferred=''
  const arrows=new Set()
  const visits=streetVisits(s)
  const station=streetRadio(()=>+$('volume').value/100,paintRadio,msg=>visible?note(msg):warn(msg))
  const skipSong=()=>station.skip()
  const mini=group('radioMini',action('RoomStop','■',()=>station.stop()),action('RoomSkip','Skip',skipSong))
  mini.hidden=true
  mini.firstChild.setAttribute('aria-label','Stop street radio')
  mini.lastChild.setAttribute('aria-label','Skip radio track')
  $('mix').append(mini)
  const apply=()=>{save();updateTicket();view?.updateFlyers(s)}
  function open(who,perform=false){
    if(visible||!canOpen())return
    const location=blocks.findIndex(b=>b.people.includes(who))
    const plan=tonight(s)
    if(location>=0)area=location
    else if(arrivalNight!==s.night&&plan?.party){area=plan.area;avatar=walker()}
    arrivalNight=s.night
    visible=true;mode='';firstFrame()
    original=s.street.display+'/'+s.street.foil+'/'+s.street.parts
    activeBlock=-1;renderError=false;volumeOpen=false;dance=false
    page.replaceChildren()
    const canvas=el('canvas');canvas.id='ctStreet'
    canvas.setAttribute('aria-label','City street. Walk with arrow keys or WASD. Press E to interact or M to choose a stop.')
    canvas.tabIndex=0
    const main=group('ctWorld',canvas,group('ctShade'))
    const name=el('div','','ctName'),money=el('span','','ctMoney')
    const map=action('Map','Map',showMap,'ctMapButton','city')
    const mix=action('Tape','',showTape,'ctTapeButton')
    const close=action('Home','Home',closeCity,'ctHome','home')
    const tonightLink=action('Tonight','',()=>openTonight(),'ctTonight')
    const top=group('ctHead',name,money,tonightLink,mix,map,close)
    const intro=el('span','','ctHintLine'),focus=el('b'),knob=el('small','E')
    const interact=action('Enter','',enter,'ctAction')
    interact.append(knob,focus)
    const tip=group('ctPrompt',intro,interact)
    const event=el('div','','ctNotice');event.setAttribute('role','status')
    const hud=group('ctBadges')
    const hello=helloBubble(s,visits,talk,canvas)
    const help=group('ctMove',el('div','W A S D   /   Arrows'),el('span','Tap a place or walk · Shift to run'))
    const cameraKey=action('Angle','View',changeCamera,'ctView')
    const radio=action('Radio','Radio',tune,'','learn')
    radio.setAttribute('aria-pressed','false')
    const volume=action('Volume','',()=>{
      volumeOpen=!volumeOpen;sound.hidden=!volumeOpen
      if(volumeOpen)slider.focus()
    })
    volume.setAttribute('aria-label','Playback volume')
    const slider=el('input');slider.type='range';slider.min=0;slider.max=100
    slider.id='ctGain';slider.setAttribute('aria-label','Nightshift playback volume')
    function paintVolume(){
      slider.value=$('volume').value
      volume.textContent=slider.value+'%'
      if(ui)ui.sheetGain.value=slider.value
    }
    function changeLevel(v){
      setGain(v);audio.level(v/100);paintVolume()
    }
    slider.oninput=()=>changeLevel(+slider.value)
    const sound=group('ctSound',slider)
    sound.hidden=true
    const soundLabel=el('span','','ctRadioName')
    soundLabel.setAttribute('role','status')
    const skip=action('RadioSkip','Skip ›',skipSong)
    skip.title='Skip track · X'
    const nowPlaying=group('ctOnAir',soundLabel,skip)
    const groove=action('Dance','Dance',toggleDance)
    groove.title='G · Dance on the street';groove.setAttribute('aria-pressed','false')
    const controls=group('ctControl',nowPlaying,group('ctQuick',groove,cameraKey,radio,volume),sound)
    const prev=action('Prev','‹',()=>ride(-1),'ctSide')
    const next=action('Next','›',()=>ride(1),'ctSide')
    const foot=group('ctBase',help,tip,controls)
    const sheet=el('section','','ctSheet'),host=group('ctPaper')
    const sheetGain=el('input');sheetGain.type='range';sheetGain.min=0;sheetGain.max=100;sheetGain.id='ctSheetGain'
    sheetGain.oninput=()=>changeLevel(+sheetGain.value)
    const soundHead=el('label','Volume');soundHead.append(sheetGain)
    const exit=action('Exit','Close ×',outside)
    const panel=group('ctInner',group('ctNav',soundHead,exit),host)
    sheet.append(panel);sheet.hidden=true;sheet.onclick=e=>{if(e.target===sheet)outside()}
    const pad=group('ctPad')
    for(const [key,arrow] of [['ArrowLeft','←'],['ArrowUp','↑'],['ArrowDown','↓'],['ArrowRight','→']]){
      const b=button(arrow,()=>{})
      b.setAttribute('aria-label','Walk '+key.slice(5).toLowerCase())
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);move(key)}
      b.onlostpointercapture=()=>arrows.delete(key)
      b.onpointerup=b.onpointercancel=()=>arrows.delete(key)
      b.oncontextmenu=e=>e.preventDefault()
      b.onclick=e=>{if(!e.detail)stepKey(key)}
      pad.append(b)
    }
    canvas.onclick=e=>{
      if(!view||mode)return
      const result=view.pick(e.clientX,e.clientY,points)
      if(result.point)approach(result.point)
      else if(result.goal){goal=result.goal;previousGoal=null;danceOff()}
      volumeOpen=false;sound.hidden=true
    }
    main.append(top,hud,hello.card,foot,event,prev,next,pad)
    page.append(main,sheet)
    ui={canvas,main,sheet,host,exit,slider,sheetGain,panel,hud,focus,intro,interact,knob,radio,groove,soundLabel,nowPlaying,prev,next,name,money,mix,tonightLink,event,hello}
    paintVolume();paintRadio()
    page.showModal()
    audio=cityDeck(()=>Number(slider.value)/100,redraw,msg=>note(msg))
    try{
      view=streetView(canvas,settings)
      view.angle(camera)
    }catch{renderError=true}
    const person=location>=0?addresses(area).find(p=>p.key===who):null
    switchTo(area,person,false)
    canvas.focus({preventScroll:true})
    if(perform==='tonight'&&plan)openTonight()
    else if(person&&perform===true&&!renderError&&meet(s,who).ending)playShow(person)
    else if(person)talk(person)
    else if(renderError)showMap()
    ani=requestAnimationFrame(frame)
  }
  function firstFrame(){
    last=0;lastSound=0;glow=0
    arrows.clear();goal=null;previousGoal=null;near=null
  }
  function updateTicket(){
    if(!ui)return
    const progress=el('span',countStamps(s.street.parts)+'/8')
    ui.mix.replaceChildren(icon('vinyl'),el('b','City tape'),progress)
    ui.money.textContent=dollars(s.credits)
    const pick=ui.pick=tonight(s)
    ui.mix.hidden=!!pick
    ui.tonightLink.hidden=!pick
    if(pick){
      const label=pick.title+' · '+pick.name+' in '+pick.place
      ui.tonightLink.setAttribute('aria-label','Tonight · '+label)
      ui.tonightLink.title=label
      ui.tonightLink.replaceChildren(icon(pick.party?'vinyl':'heart'),el('b','Tonight'),el('span',pick.title))
      ui.tonightLink.style.setProperty('--call',pick.color)
    }
    for(const [point,b] of tags||[]){
      const info=meet(s,point.key)
      b.firstChild.textContent=point.name
      b.lastChild.textContent=info.ready?info.status:(s.hearts[point.key]||0)+' ♥'
      b.classList.toggle('ctNew',info.ready)
      b.title=info.actor.role+' · '+info.status
    }
    preferred=tags?.find(([pt])=>meet(s,pt.key).ready)?.[0]||null
  }
  function place(state){
    const block=blocks[state]
    page.style.setProperty('--ctHue',block.color)
    ui.name.replaceChildren(el('small','NIGHT LINE   /   '+block.route),el('strong',block.name))
    for(const [i,button] of [[-1,ui.prev],[1,ui.next]]){
      const target=blocks[(state+i+4)%4]
      button.title='Train to '+target.name;button.setAttribute('aria-label',button.title)
    }
    ui.hud.replaceChildren()
    tags=points.filter(p=>p.kind==='person').map(point=>{
      const b=action('Talk'+point.key,'',()=>approach(point),'ctTag')
      b.style.setProperty('--ctWho',neighbors[point.key].color)
      b.append(el('b'),el('span'))
      ui.hud.append(b)
      return [point,b]
    })
    updateTicket()
  }
  function switchTo(id,point,reset=true){
    firstFrame()
    if(point){
      const p=landingFor(point)
      avatar=walker(p.x,p.z,p.angle)
    }else if(reset)avatar=walker()
    area=id;points=addresses(id)
    ui.hello.hide();visits.enter(id,points)
    place(id)
    if(view&&activeBlock!==id&&!renderError){
      try{view.load(id,s);activeBlock=id}
      catch{fallback()}
    }
    updateFocus()
  }
  function fallback(){
    renderError=true;view?.close();view=null
    note('3D street unavailable. Use the map to reach any stop.')
    if(!mode)showMap()
  }
  function ride(dir){
    outside();switchTo((area+dir+4)%4)
    note(blocks[area].vibe)
  }
  function approach(point){
    if(mode)return
    if(distance(avatar,point)<point.r*.93){visit(point);return}
    if(visits.current()?.point===point)visits.reset()
    goal=landingFor(point);previousGoal=point;danceOff()
    ui.canvas.focus({preventScroll:true})
  }
  function go(i,point,listen=false){
    outside(true)
    switchTo(i,point)
    if(point&&listen&&point.kind==='person')quiz(point)
    else if(point)visit(point)
    else if(renderError)showMap()
  }
  function visit(p){
    arrows.clear();goal=previousGoal=null
    if(p.kind==='rail'){ride(p.to===((area+1)%4)?1:-1);return}
    if(p.kind==='gig'){popup('gig',ctx=>ctGig(ctx,p));return}
    if(p.kind==='outing'){openTonight();return}
    if(p.kind==='person'){talk(p);return}
    if(p.kind==='shop'){depart('shop',p.key);return}
    if(p.id==='den'){closeCity();return}
    depart(p.id)
  }
  function enter(){
    if(goal&&previousGoal){go(area,previousGoal);return}
    if(near){visit(near);return}
    if(preferred)approach(preferred)
    else showMap()
  }
  function changeCamera(){
    camera=(camera+1)%3;view?.angle(camera)
    note(['Street','Wide','Close'][camera]+' view')
  }
  function updateFocus(){
    const event=ui.pick
    const onFloor=event?.party&&area===event.area&&Math.hypot(avatar.x,avatar.z-1.49)<1.57
    const guest=visits.current()
    const door=guest&&nearest(avatar,points.filter(p=>p.kind!=='person'))
    const p=near=onFloor?{kind:'outing',tag:event.name+' · Tonight',name:event.title}:door||nearest(avatar,points)
    let top,bottom
    if(goal&&previousGoal){top='On foot · E to skip';bottom=previousGoal.name}
    else if(p){
      top=p.kind==='person'?neighbors[p.key].role:p.tag
      bottom=(p.kind==='outing'?'Join ':p.kind==='person'?'Talk to ':p.kind==='gig'?'Visit ':p.kind==='rail'?'Ride to ':p.id==='den'?'Go home':'Enter ')+(p.id==='den'?'':p.name)
    }else{
      top=preferred?neighbors[preferred.key].role:'Free travel'
      bottom=preferred?(s.bonds[preferred.key]?'Catch up with ':'Meet ')+preferred.name:'Choose a stop'
    }
    if(ui.intro.textContent!==top)ui.intro.textContent=top
    if(ui.focus.textContent!==bottom)ui.focus.textContent=bottom
  }
  function popup(which,show,scene=null){
    if(!visible)return
    ui.hello.hide();visits.interrupt(scene?.point?.key)
    arrows.clear();goal=previousGoal=null;danceOff();updateSheet=null
    audio.stop()
    mode=which;meeting=scene
    listen()
    page.dataset.overlay=which;page.dataset.flat=String(renderError)
    ui.main.inert=true
    ui.sheet.hidden=false
    ui.host.replaceChildren()
    ui.host.style.removeProperty('--ctNote')
    ui.panel.dataset.view=which
    ui.sheetGain.value=ui.slider.value
    ui.exit.textContent=renderError&&which==='map'?'Home ×':scene?(renderError?'‹ Map':'‹ Street'):'Close ×'
    updateSheet=show({host:ui.host,panel:ui.panel,go,map:showMap,tape:showTape,here:area,s,back:outside,again:quiz,talk,pairUp,playShow,flat:renderError,depart,save:apply,deck:audio,
      openTonight,startOuting,finishOuting,snap})
    if(renderError&&which==='map')ui.host.prepend(el('p','3D street unavailable. Pick any stop below.','ctHint'))
    ui.panel.scrollTop=0
    if(!scene&&which!=='souvenir')ui.exit.focus({preventScroll:true})
  }
  function openTonight(notice=''){
    const pick=tonight(s,true,true)
    if(!pick){outside();return}
    if(pick.area!==area){
      outside(true);switchTo(pick.area)
    }
    const point=points.find(p=>p.key===pick.key)
    popup('chat',ctx=>invitation(ctx,pick,notice),{mode:'chat',point,pick})
  }
  function startOuting(pick){
    const point=points.find(p=>p.key===pick.key)
    if(pick.walk!=null){
      const scene={mode:'walk',point,pick,trip:walkPair(pick)}
      popup('walk',ctx=>walkToGig(ctx,scene,settings().still),scene)
    }else{
      const scene={mode:pick.party?'party':'photo',point,pick,pose:pick.pose||0,still:settings().still}
      popup(scene.mode,ctx=>(pick.party?streetParty:photoWalk)(ctx,scene),scene)
    }
  }
  function snap(){
    if(!renderError&&view)try{return view.photo()}catch{}
    return null
  }
  function finishOuting(scene,outcome,frame){
    if(!visible||meeting!==scene)return
    const {pick}=scene
    const memory=finishNightOut(s,pick,outcome)
    if(memory)apply()
    if(scene.trip){
      const landing=landingFor(scene.trip.door)
      avatar=walker(landing.x,landing.z,landing.angle)
      return memory
    }
    const photo=souvenir(s,pick,frame,scene.pose)
    const review=memory||{entry:{...pick,...outcome},line:outingLine(pick,outcome)}
    popup('souvenir',ctx=>showSouvenir(ctx,pick,photo,review))
  }
  function talk(point,feedback,line,hangOut=false){
    popup('chat',ctx=>conversation(ctx,point,feedback,line,hangOut),{point,mode:'chat'})
  }
  function pairUp(point){
    const scene={point,mode:'duet',copy:true,bar:0}
    popup('duet',ctx=>danceWith(ctx,point,scene),scene)
  }
  function playShow(point){
    const scene={point,mode:'show',title:meet(s,point.key).ending.title}
    popup('show',ctx=>streetShow(ctx,scene),scene)
  }
  function quiz(point,hard){popup('listen',ctx=>ctListen(ctx,point,hard))}
  function showTape(){popup('mix',ctTape)}
  function showMap(){popup('map',ctMap)}
  function outside(skip=false){
    if(!visible)return
    if(renderError&&skip!==true){
      if(mode==='map')closeCity()
      else showMap()
      return
    }
    mode='';updateSheet=null;meeting=null
    listen()
    delete page.dataset.overlay
    audio.stop()
    ui.sheet.hidden=true
    ui.main.inert=false
    ui.host.replaceChildren()
    ui.canvas.focus({preventScroll:true})
    last=0
  }
  function depart(kind,id){
    closeCity()
    launch(kind,id,open)
  }
  function note(msg){
    if(!ui)return
    if(mode==='party'){openTonight(msg);return}
    if((mode==='duet'||mode==='show')&&meeting){talk(meeting.point,msg);return}
    const current=mode?ui.host.querySelector('.ctStatus'):null
    if(current){current.textContent=msg;return}
    ui.event.textContent=msg;glow=time+2.35
  }
  function redraw(state){
    if(!visible||!ui)return
    updateSheet?.(state)
  }
  function paintRadio(){
    const signal=station.state()
    mini.hidden=!signal||signal.paused||visible
    if(signal)mini.title=signal.song.artist+' · '+signal.song.title
    if(!ui)return
    ui.nowPlaying.hidden=!signal
    ui.radio.setAttribute('aria-pressed',String(!!signal))
    ui.radio.title=signal?'Stop radio · R':'Play street radio · R'
    ui.radio.replaceChildren(icon('learn'),document.createTextNode(signal?'Stop':'Radio'))
    ui.soundLabel.textContent=signal?.loading?'Tuning…':signal?signal.song.title+' · '+signal.song.bpm+' BPM':''
    ui.soundLabel.title=mini.title
  }
  function listen(){
    if(!station.state())return
    station.allow(!document.hidden&&(visible?!['listen','mix','duet','show','party'].includes(mode):canListen()))
  }
  function tune(){
    station.toggle();listen()
    if(station.state()&&!+ui.slider.value)note('Volume is at zero. Choose 0% to adjust it.')
  }
  function danceOff(){
    dance=false
    if(!ui)return
    ui.groove.setAttribute('aria-pressed','false')
  }
  function toggleDance(){
    if(dance){danceOff();return}
    arrows.clear();goal=previousGoal=null;dance=true
    avatar.facing=Math.PI
    ui.groove.setAttribute('aria-pressed','true')
    if(hasStep(s,s.streetStep))note(dances[neighbors[s.streetStep].move])
  }
  function move(key){
    arrows.add(key);goal=previousGoal=null;danceOff()
  }
  function stepKey(key){
    goal=pavement(avatar.x+Number(key==='ArrowRight')-Number(key==='ArrowLeft'),avatar.z+Number(key==='ArrowDown')-Number(key==='ArrowUp'))
    previousGoal=null;danceOff()
  }
  function frame(stamp){
    if(!visible)return
    ani=requestAnimationFrame(frame)
    if(document.hidden){last=0;return}
    const state=audio.state()
    if(mode){
      updateSheet?.(state)
      if(!meeting||renderError||!view)return
      if(last&&stamp-last<(meeting.mode==='chat'?41:16))return
      const dt=last?Math.min(.12,(stamp-last)*.001):.017
      last=stamp;streetTime+=dt
      const beat=meeting.mode==='party'?(state?.at||0)*meeting.pick.show.bpm/60:(state?.at??streetTime)*2
      try{view.draw(avatar,null,dt,streetTime,beat,meeting)}
      catch{fallback()}
      return
    }
    if(renderError||!view)return
    const radio=station.state()
    if(last&&stamp-last<((arrows.size||goal||dance||radio)?15:32))return
    const dt=last?Math.min(.171,(stamp-last)*.001):.017
    last=stamp;time+=dt
    if(glow&&time>glow){ui.event.textContent='';glow=0}
    const up=Number(arrows.has('ArrowUp')||arrows.has('KeyW'))
    const right=Number(arrows.has('ArrowRight')||arrows.has('KeyD'))
    const left=Number(arrows.has('ArrowLeft')||arrows.has('KeyA'))
    const down=Number(arrows.has('ArrowDown')||arrows.has('KeyS'))
    const axis={x:right-left,z:down-up,quick:!!goal||arrows.has('ShiftLeft')||arrows.has('ShiftRight')}
    if(advance(avatar,dt,axis,goal)){
      const destination=previousGoal
      goal=previousGoal=null
      if(destination){visit(destination);if(!visible||mode)return}
    }
    avatar.a=(avatar.a??.113)+((dance?.82:.113)-(avatar.a??.113))*(1-Math.exp(-dt*4))
    avatar.move=dance?neighbors[s.streetStep]?.move:null
    avatar.dancing=dance
    streetTime+=dt
    const busy=!!(dance||goal||arrows.size||volumeOpen||glow||document.hidden)
    const visitor=visits.step(dt,avatar,busy,settings().still,ui.hello.hold())
    if(radio&&!radio.loading&&time-lastSound>.1){
      const person=station.walk(avatar,points)
      const label=person?person.name+' · '+contributor[person.key].kind:radio.song.title+' · '+radio.song.bpm+' BPM'
      if(ui.soundLabel.textContent!==label)ui.soundLabel.textContent=label
      lastSound=time
    }
    radioBeat=radio&&!radio.loading?radio.beat:streetTime*2
    try{view.draw(avatar,goal,dt,streetTime,radioBeat,null,visitor)}
    catch{fallback();return}
    ui.hello.draw(visitor,view)
    for(const [p,b] of tags){
      const xy=view.project(p,2.119)
      b.hidden=!xy.visible||!ui.hello.card.hidden&&(p===visitor?.point||innerWidth<580)
      if(!b.hidden){
        const margin=b.offsetWidth*.5+5
        const x=Math.max(margin,Math.min(ui.canvas.clientWidth-margin,xy.x))
        b.style.transform='translate('+Math.round(x)+'px,'+Math.round(xy.y)+'px) translate(-50%,-100%)'
      }
    }
    updateFocus()
  }
  function closeCity(){
    if(!visible)return
    visible=false
    visits.reset()
    cancelAnimationFrame(ani)
    arrows.clear();updateSheet=null
    audio?.close();audio=null
    view?.close();view=null
    tags=null;ui=null;mode='';meeting=null;delete page.dataset.overlay
    page.close();page.replaceChildren()
    station.walk();listen();paintRadio()
    if(original!==s.street.display+'/'+s.street.foil+'/'+s.street.parts)refresh()
  }
  function escape(){
    if(mode==='party'||mode==='photo'||mode==='walk'&&!meeting.arrived)openTonight()
    else if(mode==='duet'||mode==='show')talk(meeting.point)
    else if(mode)outside()
    else if(!ui.hello.card.hidden)ui.hello.dismiss()
    else if(volumeOpen){
      volumeOpen=false;ui.main.querySelector('.ctSound').hidden=true;ui.canvas.focus()
    }else closeCity()
  }
  page.oncancel=e=>{e.preventDefault();escape()}
  page.onclose=()=>{if(visible&&!page.open)closeCity()}
  page.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!visible)return
    if(e.key==='Escape')return
    if(mode==='walk'&&e.code==='Space'&&!meeting.arrived){
      e.preventDefault()
      if(!e.repeat)$('ctSkipWalk')?.click()
      return
    }
    if(['photo','party'].includes(mode)&&e.code==='Space'&&e.target.tagName!=='INPUT'){
      e.preventDefault()
      if(!e.repeat)$(mode==='party'?'ctClap':'ctShutter')?.click()
      return
    }
    if(['chat','show','photo'].includes(mode)&&['1','2'].includes(e.key)&&!e.repeat){
      e.preventDefault();$((mode==='show'?'ctLayer':mode==='photo'?'ctPose':'ctReply')+(Number(e.key)-1))?.click();return
    }
    if(mode||e.target.tagName==='INPUT')return
    if(!ui.hello.card.hidden&&['1','2'].includes(e.key)&&!e.repeat){
      e.preventDefault();ui.hello.reply(Number(e.key)-1);return
    }
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyA','KeyW','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
      e.preventDefault();move(e.code);return
    }
    if(e.repeat)return
    if(e.code==='KeyX'&&station.state()){e.preventDefault();skipSong();return}
    const activate=(e.key==='Enter'||e.code==='Space')&&e.target.tagName!=='BUTTON'
    const fn=activate?enter:({KeyE:enter,KeyM:showMap,KeyT:showTape,KeyN:ui.pick?openTonight:null,KeyC:changeCamera,KeyR:tune,KeyG:toggleDance})[e.code]
    if(fn){e.preventDefault();fn()}
  }
  window.addEventListener('keyup',e=>arrows.delete(e.code))
  window.addEventListener('blur',()=>arrows.clear())
  document.addEventListener('visibilitychange',()=>{if(visible&&document.hidden){
    arrows.clear()
    if(mode==='party')openTonight('Paused. Start again whenever you’re ready.')
    else if(mode==='duet'||mode==='show')talk(meeting.point,'Paused. Start again whenever you’re ready.')
    else audio.stop()
  }})
  document.addEventListener('visibilitychange',listen)
  return {open,current:()=>visible,listen,level:station.level}
}
