import {el,button,group,icon,$} from './ui.js'
import {streetView} from './city-view.js'
import {cityDeck} from './city-deck.js'
import {addresses,blocks,walker,landingFor,pavement,advance,distance,nearest} from './city-map.js'
import {action,ctMap,ctGig,badgeFor} from './city-sheet.js'
import {contributor,countStamps} from './city-listening.js'
import {ctListen} from './city-quiz.js'
import {ctTape} from './city-tape.js'

export function nightLine({s,save,settings,launch,refresh,setGain,canOpen}){
  const page=el('dialog','','ctCity')
  page.id='city';page.setAttribute('aria-label','Night Line · Explore the city')
  document.body.append(page)
  let area=0,avatar=walker(),camera=0,visible=false,mode='',audio,view,points,tags,ani
  let previousGoal=null,goal=null,near=null,last=0,time=0,radioBeat=0,streetTime=0
  let original='',ui=null,activeBlock=-1,updateSheet=null,renderError=false
  let lastSound=0,glow=0,volumeOpen=false,dance=false
  const arrows=new Set()
  const apply=()=>{save();updateTicket()}
  function open(){
    if(visible||!canOpen())return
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
    const top=group('ctHead',name,money,mix,map,close)
    const intro=el('span','','ctHintLine'),focus=el('b'),knob=el('small','E')
    const interact=action('Enter','',enter,'ctAction')
    interact.append(knob,focus)
    const tip=group('ctPrompt',intro,interact)
    const event=el('div','','ctNotice');event.setAttribute('role','status')
    const hud=group('ctBadges')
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
    const groove=action('Dance','Dance',toggleDance)
    groove.title='G · Dance on the street';groove.setAttribute('aria-pressed','false')
    const controls=group('ctControl',soundLabel,group('ctQuick',groove,cameraKey,radio,volume),sound)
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
    main.append(top,hud,foot,event,prev,next,pad)
    page.append(main,sheet)
    ui={canvas,main,sheet,host,exit,slider,sheetGain,panel,hud,focus,intro,interact,knob,radio,groove,soundLabel,prev,next,name,money,mix,event}
    paintVolume()
    page.showModal()
    audio=cityDeck(()=>Number(slider.value)/100,redraw,msg=>note(msg))
    try{
      view=streetView(canvas,settings)
      view.angle(camera)
    }catch{renderError=true}
    switchTo(area,null,false)
    canvas.focus({preventScroll:true})
    if(renderError)showMap()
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
    ui.money.textContent=s.credits+' CR'
    for(const [point,b] of tags||[]){
      b.firstChild.textContent=badgeFor(point,s.street)+point.name
    }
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
      b.append(el('b'),el('span',contributor[point.key].kind))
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
    place(id)
    if(view&&activeBlock!==id&&!renderError){
      try{view.load(id,s.look);activeBlock=id}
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
    goal=landingFor(point);previousGoal=point;danceOff()
    ui.canvas.focus({preventScroll:true})
  }
  function go(i,point){
    outside(true)
    switchTo(i,point)
    if(point)visit(point)
    else if(renderError)showMap()
  }
  function visit(p){
    arrows.clear();goal=previousGoal=null
    if(p.kind==='rail'){ride(p.to===((area+1)%4)?1:-1);return}
    if(p.kind==='gig'){popup('gig',ctx=>ctGig(ctx,p));return}
    if(p.kind==='person'){quiz(p);return}
    if(p.kind==='shop'){depart('shop',p.key);return}
    if(p.id==='den'){closeCity();return}
    depart(p.id)
  }
  function enter(){
    if(goal&&previousGoal){go(area,previousGoal);return}
    if(near){visit(near);return}
    const todo=tags.find(([pt])=>!(s.street.parts&(1<<contributor[pt.key].lane)))
    if(todo)approach(todo[0])
    else showMap()
  }
  function changeCamera(){
    camera=(camera+1)%3;view?.angle(camera)
    note(['Street','Wide','Close'][camera]+' view')
  }
  function updateFocus(){
    const p=near=nearest(avatar,points)
    const todo=tags.find(([pt])=>!(s.street.parts&(1<<contributor[pt.key].lane)))
    let top,bottom
    if(goal&&previousGoal){top='On foot · E to skip';bottom=previousGoal.name}
    else if(p){
      top=p.tag
      bottom=(p.kind==='person'?'Talk to ':p.kind==='gig'?'Visit ':p.kind==='rail'?'Ride to ':p.id==='den'?'Go home':'Enter ')+(p.id==='den'?'':p.name)
    }else{
      top=todo?'Collect '+contributor[todo[0].key].kind.toLowerCase()+' · 8 loops in town':'Night Line · Free travel'
      bottom=todo?'Meet '+todo[0].name:'Choose a stop'
    }
    if(ui.intro.textContent!==top)ui.intro.textContent=top
    if(ui.focus.textContent!==bottom)ui.focus.textContent=bottom
  }
  function popup(which,show){
    if(!visible)return
    arrows.clear();goal=previousGoal=null;danceOff();updateSheet=null
    audio.stop()
    mode=which
    ui.main.inert=true
    ui.sheet.hidden=false
    ui.host.replaceChildren()
    ui.host.style.removeProperty('--ctNote')
    ui.panel.dataset.view=which
    ui.sheetGain.value=ui.slider.value
    ui.exit.textContent=renderError&&which==='map'?'Home ×':'Close ×'
    updateSheet=show({host:ui.host,go,map:showMap,tape:showTape,here:area,s,back:outside,again:quiz,depart,save:apply,deck:audio})
    if(renderError&&which==='map')ui.host.prepend(el('p','3D street unavailable. Pick any stop below.','ctHint'))
    ui.panel.scrollTop=0
    ui.exit.focus({preventScroll:true})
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
    mode='';updateSheet=null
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
    const current=mode?ui.host.querySelector('.ctStatus'):null
    if(current){current.textContent=msg;return}
    ui.event.textContent=msg;glow=time+2.35
  }
  function redraw(state){
    if(!visible||!ui)return
    updateSheet?.(state)
    const on=state?.mode==='radio'||state?.loading==='radio'
    ui.radio.setAttribute('aria-pressed',String(!!on))
    ui.radio.replaceChildren(icon('learn'),document.createTextNode(on?'Stop':'Radio'))
    if(!on)ui.soundLabel.textContent=''
  }
  function tune(){
    if(!mode&&audio.state()){audio.stop();return}
    audio.start('radio',{hero:avatar,points})
    note(+ui.slider.value?'Walk up to hear each part come forward.':'Volume is at zero. Choose 0% to adjust it.')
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
    if(mode){updateSheet?.(state);return}
    if(renderError||!view)return
    if(last&&stamp-last<((arrows.size||goal||dance||state)?15:32))return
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
    streetTime+=dt
    if(state?.mode==='radio'&&time-lastSound>.1){
      const person=audio.walk(avatar,points)
      const label=person?person.name+' / '+contributor[person.key].kind:'Last Train West  ·  120 BPM'
      if(ui.soundLabel.textContent!==label)ui.soundLabel.textContent=label
      lastSound=time
    }
    radioBeat=(state?.mode==='radio'?state.at:streetTime)*2
    try{view.draw(avatar,goal,dt,streetTime,radioBeat)}
    catch{fallback();return}
    for(const [p,b] of tags){
      const xy=view.project(p,2.119)
      b.hidden=!xy.visible
      if(!b.hidden)b.style.transform='translate('+Math.round(xy.x)+'px,'+Math.round(xy.y)+'px) translate(-50%,-100%)'
    }
    updateFocus()
  }
  function closeCity(){
    if(!visible)return
    visible=false
    cancelAnimationFrame(ani)
    arrows.clear();updateSheet=null
    audio?.close();audio=null
    view?.close();view=null
    tags=null;ui=null;mode=''
    page.close();page.replaceChildren()
    if(original!==s.street.display+'/'+s.street.foil+'/'+s.street.parts)refresh()
  }
  function escape(){
    if(mode)outside()
    else if(volumeOpen){
      volumeOpen=false;ui.main.querySelector('.ctSound').hidden=true;ui.canvas.focus()
    }else closeCity()
  }
  page.oncancel=e=>{e.preventDefault();escape()}
  page.onclose=()=>{if(visible&&!page.open)closeCity()}
  page.onkeydown=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||!visible)return
    if(e.key==='Escape')return
    if(mode||e.target.tagName==='INPUT')return
    if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyA','KeyW','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code)){
      e.preventDefault();move(e.code);return
    }
    if(e.repeat)return
    const activate=(e.key==='Enter'||e.code==='Space')&&e.target.tagName!=='BUTTON'
    const fn=activate?enter:({KeyE:enter,KeyM:showMap,KeyT:showTape,KeyC:changeCamera,KeyR:tune,KeyG:toggleDance})[e.code]
    if(fn){e.preventDefault();fn()}
  }
  window.addEventListener('keyup',e=>arrows.delete(e.code))
  window.addEventListener('blur',()=>arrows.clear())
  document.addEventListener('visibilitychange',()=>{if(visible&&document.hidden){arrows.clear();audio.stop()}})
  return {open,current:()=>visible}
}
