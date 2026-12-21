import {dollars} from './money.js'
import {venueArt,energyBrief} from './venue-art.js'
import {venueChoices,sideStage,location as gigLocation} from './side-stages.js'
import {rememberedTimes} from './set-times.js'
import {mountShelf,fromShelf} from './club-shelf.js'
import {openBooth,clubResult} from './club-setup.js'
import {clubBoard} from './club-board.js'
import {nightLine} from './city.js'
import {BoothTape} from './booth-tape.js'
import {boothWindow} from './booth-panel.js'
import {runBoard,boothResult} from './run-board.js'
import {crowdPads,callNote} from './show-controls.js'
import {setDesk} from './set-desk.js'
import {followReview} from './set-follow-ui.js'
import {prepStudio} from './prep-ui.js'
import {pairs as studyPairs} from './pair-music.js'
import {pauseReview as pauseTake} from './review.js'
import {storyDesk} from './guestbook-ui.js'
import {pendingStory,storyPage,chapters,pinnedCard,guestCue,guestMode,storyTarget,supportedStory} from './guestbook.js'
import {floorReads} from './floor-reads.js'
import {recordOnAir} from './sleeve-show.js'
import {filmEditor} from './film-editor.js'
import {recordDesk} from './record-ui.js'
import {blocks} from './composition.js'
import {OnAirRecords,framedRecord,loadedSong,recordById,recordStage} from './label.js'
import {FramePace} from './frame-pace.js'
import {rigCheck} from './deck-check.js'
import {connectDeckLink} from './deck-link.js'
import {floorText} from './floor-notes.js'
import {afterparty} from './afterparty.js'
import {routeUI} from './series-ui.js'
import {currentStop,onRoute,canDesign,victory} from './series.js'
import {headline,evaluatePlan} from './prep-plan.js'
import {partsSummary} from './stem-watch.js'
import {masterInput} from './master-link.js'
import {feedKind} from './virtual-dj.js'
import {virtualStandby} from './virtual-standby.js'
import {regulars} from './regulars.js'
import {fieldGuide} from './field-guide.js'
import {OpenArc} from './set-arc.js'
import {loadOffset} from './tap-trainer.js'
import {flxPanel} from './flx-panel.js'
import {SetAwards,minMusic} from './awards.js'
import {awardDisplay,awardSummary} from './award-view.js'
import {collectTips,showcase,showcasePay} from './career.js'
import {setupFLX} from './flx-setup.js'
import {miniBooth} from './mini-booth.js'
import {needsSample} from './analysis-clock.js'
import {mentorClub} from './mentor-ui.js'
import {markRehearsal,status,teachers} from './workshops.js'
import {textIndex} from './transfer-view.js'
import {ConsoleFeed,boothFeed} from './console.js'
import {showOutput} from './show-output.js'
import {lightDesk} from './light-desk.js'
import {viewfinder} from './lens.js'
import {homeShots,angles} from './director.js'
import {SoundStart} from './downbeat.js'
import {tourBook} from './tour-book.js'
import {journalUI,scoringGuide,addComparison} from './journal.js'
import {getArc,addTake,energyAdvice,isAudio} from './logbook.js'
import {routeCheck} from './check-input.js'
import {mixRoom} from './mix-room.js'
import {MixCoach,previousTake} from './coach.js'
import {guidance,summarize} from './guide-ui.js'
import {academy} from './academy.js'
import {recommend,byLesson} from './lessons.js'
import {Listeners,musicToken,vinylCode} from './fans.js'
import {calendarUI} from './dates.js'
import {reserved,matchesGig} from './calendar.js'
import {shopping} from './stores.js'
import {recordOwned,getProperty} from './market.js'
import {setupTours} from './estates.js'
import {guestUI} from './guest-ui.js'
import {Relay,hasSignal} from './relay.js'
import {guestState,guestEstimate,beginSlot,watchAudio,hearFloor,crowdVolume} from './audio.js'
import {acts} from './lineups.js'
import {liveCounters} from './beat-count.js'
import {DeckState,deckSummary} from './deckstate.js'
import {Technique,trials,supportsTrial} from './trials.js'
import {hangout} from './hangout.js'
import {visits} from './visits.js'
import {reportView,releaseReport} from './results.js'
import {Timeline,closeReview,openReview} from './review.js'
import {patternsMenu} from './mixmodes.js'
import {stage} from './stage.js'
import {SetLog,rooms,venueGate,clamp,stamp,demo,rehearsalCues} from './engine.js'
import {inputs,connectDJ,startAudio,stopAudio,readAudio,audioTime,playbackVolume,fileDuration,armReplay,recordingEnded} from './audio.js'
import {Performance,records,lengthOf} from './arcade.js'
import {cues} from './audience.js'
import {tonight,visitNote} from './night-out.js'
import {bookingCast,rivalScore,settle,finishBedroom,loadCareer,storeKey,gear,payRange,gateText,nextRoom,shoppingGoal,unread,objective,rank,plans,venues} from './career.js'
import {designer} from './designer.js'
import {lifeUI} from './social.js'
import {controller} from './controller.js'
import {$,el,group,button} from './ui.js'
const now=()=>performance.now()/1000
let studio,pressRoom,movie,reads,city,restoreGain=40
function setGain(v){
  $('volume').value=v;$('gainRead').textContent=v+'%';$('mute').textContent=v?'Sound':'Muted'
  $('mute').setAttribute('aria-label',v?'Mute playback':'Unmute playback')
  if(v)restoreGain=v
  playbackVolume(v/100);studio?.level(v/100);reads?.level(v/100);pressRoom?.level(v/100);movie?.level(v/100)
  city?.level()
  try{localStorage.setItem('nightshift.output',v)}catch{}
}
try{setGain(clamp(Number(localStorage.getItem('nightshift.output')??40),0,100))}catch{setGain(40)}
function setCrowd(v){
  v=Math.max(0,Math.min(100,Number(v)||0))
  $('crowdGain').value=v;$('crowdRead').textContent=v?v+'%':'Off'
  crowdVolume(v/100)
  try{localStorage.setItem('nightshift.crowdSound',v)}catch{}
}
try{setCrowd(localStorage.getItem('nightshift.crowdSound'))}catch{setCrowd(0)}
$('crowdGain').oninput=e=>setCrowd(e.target.value)
$('volume').oninput=e=>setGain(+e.target.value)
$('mute').onclick=()=>setGain(+$('volume').value?0:restoreGain)
let career=loadCareer()
try{
  const current=localStorage.getItem(storeKey)
  career=loadCareer(JSON.parse(current||localStorage.getItem('nightshift.v1')))
}catch{$('alert').textContent='Could not read your save. This session will use a fresh career.'}
const pace=new FramePace()
const stageList=venueChoices(rooms)
let sideKey=''
let render,room=2,ranked=false,cam=0,beat=0,body=0,last=now(),nextText=0,session=null,pending=false,reportText='',reportName=''
const decks=new DeckState(),consoleFeed=new ConsoleFeed()
let offDJ,lastDeckView=0,bridgeLost=false,lastMidi='',lastMidiAt=-10,selected,alertTimer,quality=.8
let taps=[],tapTempo=0,roster=0,energy=.56,rate=120,crowdInfo={},page='home',editor,life,screen=8,roomSeed=7821
let fullDancer=false,reportReturn='home',reportRoom=0,nextFan=0
const controllerUI=controller(),guide=guidance(()=>session)
let selectedGuest=null,coachingId='',prepGoal=null
const guestPanel=guestUI({
  getSession:()=>session,
  configure:(pick,source)=>{
    coachingId='';selectedGuest=pick
    if(page==='home')goGigs(career.intro!=='new',career.unlocked,source)
    else{if(source!==feedKind($('source').value))$('source').value=source;select(room)}
  },
  unselect:()=>{selectedGuest=null;if(page==='booking')select(room)}
})
function guestFor(src){
  if(!['live','window','arcade'].includes(feedKind(src)))return null
  return selectedGuest
}
const warn=msg=>{clearTimeout(alertTimer);$('alert').textContent=msg;alertTimer=setTimeout(()=>$('alert').textContent='',6500)}
const monitor=flxPanel({getSession:()=>session})
const cheers=awardDisplay()
const midi=setupFLX({monitor,motion:controllerMotion,reset(lost){
  consoleFeed.reset();lastMidiAt=-10;lastMidi=''
  session?.awards?.handsOff()
  if(lost)warn('FLX10 input stopped. Audio analysis can continue.')
}})
const mini=miniBooth({current:()=>session,warn})
try{render=stage($('scene'))}catch(e){$('alert').textContent='3D rendering unavailable. Enable WebGL 2 in a hardware-accelerated browser.';throw e}
function save(){
  if(career.savingFor&&!shoppingGoal(career))career.savingFor=''
  try{localStorage.setItem(storeKey,JSON.stringify(career))}
  catch{warn('Storage unavailable. Progress remains in this tab only.')}
  badge()
}
function badge(){
  $('rep').textContent=career.rep+' REP'
  const pick=tonight(career)
  $('cityLink').classList.toggle('hasPlans',!!pick)
  $('cityLink').setAttribute('aria-description',pick?'Tonight, '+pick.title+' with '+pick.name:'Explore the Night Line')
  $('cityLink').title=pick?pick.name+' · '+pick.title+' at '+pick.place:'Explore the Night Line'
  const num=unread(career)
  $('unread').textContent=num||'';$('unread').hidden=!num
  $('night').textContent='Night '+String(career.night).padStart(2,'0')+'   /   '+rank(career)
  $('alias').textContent=career.name
  const meeting=career.label.items.some(r=>r.first&&!r.route)
  $('recordBadge').textContent=meeting?'•':''
  $('recordsLink').classList.toggle('meeting',meeting)
  $('recordsLink').title=meeting?'Bea has a release offer on your shelf':'Make music in the bedroom studio'
  $('alias').style.setProperty('--len',Math.max(career.name.length,7))
  const wins=career.shows.reduce((a,b)=>a+b,0)
  const saving=shoppingGoal(career)
  $('shopLink').title=saving?saving.name+' · '+(saving.cost>career.credits?dollars(saving.cost-career.credits)+' to go':'Ready to buy'):'Shop'
  $('shopLink').classList.toggle('goalReady',!!saving&&saving.cost<=career.credits)
  $('wallet').replaceChildren(el('span',dollars(career.credits)),el('span',career.fans+' fans'),
    el('span',career.history.length||career.rep?wins+' rebooking'+(wins===1?'':'s'):getProperty(career).name,'homeWins'),
    el('span',career.rep+' REP','homeRep'))
  const fresh=career.intro==='new'
  const target=nextRoom(career),gate=venueGate(career),complete=career.shows.every(n=>n>=3)
  const label=complete?'Eight residencies':gate?'Next  /  '+rooms[gate.next].name:'Residency  /  '+rooms[target].name
  $('careerMap').replaceChildren(el('b','Career '+(career.unlocked+1)+'/8'),
    ...rooms.map((r,i)=>el('i','',career.shows[i]>=3?'resident':career.shows[i]?'won':i<=career.unlocked?'open':'')),el('span','Map ↗'))
  $('careerMap').title=objective(career)
  $('task').textContent=fresh?'First lesson':label
  $('hint').textContent=fresh?'32 sec  ·  +$50':complete?'Every venue pays a $60 premium.':gate?gateText(career):gateText(career,target)
  $('continue').textContent=fresh?'Bedroom mix':'Play career'
  const held=reserved(career)
  const stop=currentStop(career)
  if(stop!=null&&!held&&!fresh){
    const run=career.series.active
    $('task').textContent='On tour  /  '+run.name
    $('hint').textContent='Stop '+(run.shows.length+1)+' / 3 · '+rooms[stop].name
    $('continue').textContent='Play next stop ↗'
  }
  if(held&&!fresh){
    $('task').textContent='Tonight  /  '+held.name
    $('hint').textContent=rooms[held.room].name+'  ·  '+held.condition+'  ·  +'+dollars(held.fee)+' and +'+held.fans+' fans'
    $('continue').textContent='Go to booking ↗'
  }
  $('skip').textContent=fresh?'Career ↗':career.intro==='played'?'Bedroom mix':'Lesson +$50'
}
const setControls=runBoard(),desktopControls=clubBoard(),paintDecks=liveCounters($('onAir'))
const nativeApp=navigator.userAgent.includes('Electron/')
if(nativeApp){
  const windowChoice=$('source').querySelector('[value="window"]')
  windowChoice.hidden=windowChoice.disabled=true
  $('useWindow').hidden=true
  $('detect').nextElementSibling.textContent='Choose a clean master input.'
  $('sourceHelp').textContent='VirtualDJ finds your FLX10 or Nightshift Master. For a different recording input, list devices below.'
}
let playerControls=setControls
const lengths=rememberedTimes()
function openDesktop(pair,drill,record){
  if(session||pending)return
  const inLobby=page==='booking'
  const paid=inLobby&&ranked&&!pair
  mountShelf(career.label.items)
  if(record)pair=fromShelf(record)
  openBooth({drill,room,sideKey,paid,unlocked:career.unlocked,held:reserved(career),pair,
    payAt:(id,minutes)=>payRange(career,id,minutes,'club'),
    lengths,style:$('mode').value,
    lengthChanged:(scored,practice,n)=>{
      if(inLobby&&scored===ranked&&(scored||!practice)){$('length').value=n;lobby()}
    },
    launch:player=>{
      leavePlanning();endCheck();selectedGuest=null;coachingId=''
      const plan=player.options
      $('mode').value=plan.style
      goGigs(plan.paid,plan.room,'club',plan.sideKey)
      queueMicrotask(()=>begin(false,'',false,player))
    }
  })
}
$('decksLink').onclick=()=>openDesktop()
const gestures=crowdPads(render)
const lights=lightDesk({s:career,save,warn,playing:()=>!!session})
const output=showOutput({rack:lights.rack,view:setView,warn,auto:()=>lens.key('0'),tick:()=>{
  if(now()-last>(document.hidden?.029:.062))frame(true,false)
}})
const lens=viewfinder({output,lighting:lights.open,career,get:()=>({room:screen===8?8:venues.indexOf(screen),seconds:session?.waiting?0:session?.time||0,camera:cam,playing:!!session,editing:page==='editing'}),render,warn,save,setView,refresh:()=>{if(page==='home'&&!session)showScreen(8,{},cam)}})
function setView(n,automatic=false){
  if(!automatic&&screen!==8)lens.manual()
  const names=screen===8?homeShots:angles
  cam=(n+names.length)%names.length;render.view(cam)
  $('fan').hidden=cam!==6||page==='editing';nextFan=0
  document.body.classList.toggle('footwork',fullDancer&&cam===6)
  document.body.classList.toggle('deckLook',cam===8)
  $('camera').textContent=(lens.enabled?'Auto':'0'+(cam+1))+' · '+names[cam]
}
function showScreen(n,opts={},camera=0){
  screen=n;crowdInfo={};lens.reset();pace.reset()
  const partner=n!==8&&page==='booking'?guestFor($('source').value)?.key:null
  lights.close()
  const venue=n===8?8:venues.indexOf(n)
  if(n===8)output.close()
  lights.rack.enter(venue,career.lighting[venue],!!opts.editing)
  const tour=ranked&&page==='booking'?onRoute(career,venue):null
  const seats=ranked&&page==='booking'&&n!==8?bookingCast(career,venue,partner):null
  if(page==='booking'&&venue===room&&sideKey)opts={sideStage:sideKey,...opts}
  roster=render.load(n,{tour,cityPass:career.street.display&&career.street.parts===255?(career.street.foil===255?2:1):0,tapes:career.series.tapes,rack:lights.rack,mat:career.study.mat,look:career.look,name:career.name,property:career.address,shows:career.shows,personalCover:framedRecord(career,opts.property??career.address),card:pinnedCard(career,opts.property??career.address),posterId:career.frames[opts.property??career.address],posterKey:career.frameEditions[opts.property??career.address],photo:career.roll.find(f=>f.id===career.projectors[opts.property??career.address])?.image,records:career.active.includes('crate')?[...new Set([...career.records,1,2,3])]:career.records,souvenirs:career.souvenirs,arrangement:career.arrangement,seed:roomSeed,guests:seats?.reserved||[],locals:seats?.locals,cohost:partner||(ranked&&career.plan===4?'ren':''),relay:!!partner,gear:gear(career,ranked&&n!==8,partner),trophies:career.shows.filter(x=>x>0).length,...opts})
  setView(camera,true)
}
function navigate(to){
  page=to
  for(const name of ['home','editing','booking','visiting'])document.body.classList.toggle(name,to===name)
  document.body.classList.remove('clean')
  $('base').hidden=to!=='home';$('lobby').hidden=to!=='booking'
  $('homeLink').hidden=to!=='booking'
  $('visit').hidden=to!=='visiting'
}
function goHome(){
  if(session||pending)return
  coachingId='';prepGoal=null;selectedGuest=null;navigate('home');badge();showScreen(8);$('camera').hidden=false
  window.scrollTo(0,0)
}
function edit(key,pick,back){
  if(session||pending)return
  navigate('editing');editor.open(key,pick,back)
}
editor=designer({lighting:lights.open,s:career,render,save,goHome,warn,preview:o=>{
  $('camera').hidden=o.section==='artist'
  const id=o.section==='stage'?venues[o.previewRoom??room]:8
  showScreen(id,o,screen===id&&o.section!=='artist'?cam:0)
}})
function select(n,key=n===room?sideKey:''){
  if(session||pending)return
  sideKey=sideStage(n,key)?.key||''
  room=n;showScreen(venues[n],{},screen===8?0:cam);lobby()
}
function goGigs(scored,index,source,stageKey){
  if(pending||session)return
  if(scored&&career.intro==='new'){finishBedroom(career,false);save()}
  if(page!=='booking')$('mixOptions').open=false
  prepGoal=null;ranked=scored;navigate('booking')
  $('length').options[0].hidden=$('length').options[0].disabled=ranked
  $('length').value=lengths.get(ranked)
  let src=source||$('source').value
  if((nativeApp&&src==='window')||(src==='live'&&$('source').value==='vdj'))src='vdj'
  if(scored||src==='demo'||selectedGuest)coachingId=''
  $('source').value=scored&&src==='demo'?'club':src
  roomSeed=ranked?7821+career.night*109:7821
  select(index??(ranked?nextRoom(career):room),stageKey)
  window.scrollTo(0,0)
}
function gigAction(src,locked,pair,duration){
  if(locked)return 'Gig locked'
  if(src==='vdj')return pending?'Finding audio…':pair?'Start B2B':ranked?'Start gig':'Start practice'
  if(src==='club')return pending?'Opening…':'Set up decks ↗'
  if(pending)return pair?(src==='arcade'?'Rendering guest…':'Opening input…'):'Checking signal…'
  if(src==='arcade')return pair?'Play B2B · '+duration+'s set ↗':(ranked?'Play gig':'Play decks')+' · '+duration+'s ↗'
  if(src==='demo')return 'Play soundcheck ↗'
  if(src==='file')return 'Choose a set ↗'
  if(src==='window')return 'Share DJ audio ↗'
  if(!$('device').value)return 'Select input ↗'
  return pair?'Listen for guest ↗':ranked?'Start gig':'Start practice'
}
function lobby(){
  if(page!=='booking')return
  const r=gigLocation(rooms,room,sideKey),locked=ranked&&room>career.unlocked,src=feedKind($('source').value)
  const virtual=$('source').value==='vdj'
  const game=src==='arcade',generated=src==='demo'||game,pair=guestFor(src)
  $('coachStop').hidden=!coachingId
  $('pairOpen').hidden=!!coachingId||src==='club'
  $('setLink').hidden=!!coachingId||src==='club'
  const following=builder.ready(room,src)
  $('setLink').textContent=following?'Plan on ✓':'Set builder'
  $('setLink').classList.toggle('paired',following)
  $('pairOpen').textContent=pair?'B2B · '+acts[pair.key].name+(pair.short?' · closer':' · 3 tracks'):'Back-to-back'
  $('pairOpen').classList.toggle('paired',!!pair)
  $('rep').textContent=career.rep+' REP'
  $('free').classList.toggle('active',!ranked);$('career').classList.toggle('active',ranked)
  $('timeLabel').textContent=ranked?'Booking':'Target'
  $('lengthRow').hidden=generated||!ranked&&!['window','live'].includes(src);$('recordRow').hidden=$('patternRow').hidden=!game;$('styleRow').hidden=generated
  $('mixOptions').hidden=$('styleRow').hidden&&$('pairOpen').hidden&&$('setLink').hidden
  $('mixOptionsTitle').textContent=pair?'B2B · '+acts[pair.key].name:following?'Set plan on':!generated&&$('mode').value==='blend'?'Long blends':'Mix options'
  $('free').setAttribute('aria-pressed',String(!ranked))
  $('career').setAttribute('aria-pressed',String(ranked))
  $('planOpen').hidden=!ranked||locked
  $('planOpen').textContent=supportsTrial(career.trial,src)?trials[career.trial].name:career.plan?plans[career.plan].title:virtual?'Gig options ↗':'Plan gig ↗'
  $('venue').textContent=r.name
  const art=r.art??room
  if($('venueThumb').dataset.room!==String(art)){
    $('venueThumb').replaceChildren(venueArt(art));$('venueThumb').dataset.room=art
  }
  $('venueLink').setAttribute('aria-label','Change venue · '+r.name)
  $('venueLink').disabled=pending
  $('venueNote').textContent=ranked?'Cellar 04 opens with Sublevel. Pier 19 opens with Freight 9.':'All ten stages are open for practice.'
  const coming=ranked&&!locked?bookingCast(career,room,pair?.key).friends:[]
  $('venueInfo').textContent=coming.length?coming.map(k=>regulars[k].name).join(' + ')+'   ·   Front row':r.city+'   ·   '+roster+' guests'
  $('promoterArc').hidden=generated
  if(!generated)energyBrief($('promoterArc'),r.target)
  $('brief').textContent=r.host+'   /   '+r.brief
  const enabled=i=>recordOwned(career,i,!!gear(career,ranked,pair?.key).crate)
  $('record').replaceChildren(...records.map((v,i)=>{
    const opt=new Option(v.name+(!enabled(i)?' · shop':''),i)
    opt.disabled=!enabled(i);return opt
  }))
  const personal=loadedSong(career)
  if(career.label.items.length){
    const own=el('optgroup');own.label='My records'
    for(const r of career.label.items)own.append(new Option(r.title+' · '+r.bpm+' BPM',r.id))
    $('record').prepend(own)
  }
  $('record').value=personal?.id??(enabled(career.arrangement)?career.arrangement:0)
  const duration=Math.round(pair?128*60/acts[pair.key].bpm:personal?128*60/personal.bpm:lengthOf(false,+$('record').value))
  $('go').textContent=gigAction($('source').value,locked,pair,duration)
  $('vdjClockNote').hidden=!virtual||!!pair||locked
  if(game&&personal&&!locked)$('brief').textContent+='  /  '+personal.title+' · '+(pair?'Radio edit in '+acts[pair.key].key+' at '+acts[pair.key].bpm+' BPM':recordStage(personal)+' · 32-bar edit')
  if(!coachingId||game)prepGoal=null
  if(coachingId){
    const unit=byLesson[coachingId]
    $('brief').textContent=game?'Practice four cues with the playable pads. The pattern works on timing. Use your own decks for the full technique.':prepGoal?headline(prepGoal)+'. Press B as the incoming record starts.':unit.transfer
    $('patternRow').hidden=$('recordRow').hidden=true
    if(game&&!pending)$('go').textContent='Play pattern · 32s ↗'
  }
  $('go').disabled=locked||pending
  let goal='Free play   ·   No pay or REP'
  if(ranked){
    const gate=venueGate(career)
    const road=room===career.unlocked&&gate?(gate.left?career.rep+'/'+gate.need+' REP':gate.need+' REP ✓')+' → '+rooms[gate.next].name:
      career.shows[room]>=3?'Resident':career.shows[room]+' / 3 rebookings'
    goal=locked?'Next · '+rooms[gate.next].name+'  /  '+gateText(career):src==='demo'?'Soundcheck · Practice only':
      game||+$('length').value<5?'Open decks · Up to '+dollars(showcasePay(room))+' · No rebooking':
      payRange(career,room,+$('length').value,src)+' full fee · 5 min + '+r.pass+' pts to rebook'
    $('venueLink').title=road
  }
  const run=career.series.active
  $('currentRoute').hidden=!ranked||!run
  if(ranked&&run)$('currentRoute').textContent=(currentStop(career)===room?run.name+' · Stop '+(1+run.shows.length)+'/3':'On tour · Next at '+rooms[currentStop(career)].name)+' ↗'
  const held=ranked&&reserved(career)
  const pageStory=!locked&&ranked&&storyPage(career,room)
  const wanted=pageStory?pendingStory(career,room):null
  $('storyLobby').hidden=!pageStory
  if(pageStory){
    const status=wanted?(supportedStory(wanted.goal,src)?storyTarget(room,pageStory.steps.length,wanted.goal,guestMode(src,$('pattern').value),$('pattern').value):'Change input for request'):pageStory.steps.length===2?'Postcard':'Invitation'
    $('storyLobby').textContent=regulars[chapters[room].person].name+' · '+status+' ↗'
  }
  const requirements=[wanted?.goal?.key,ranked&&career.trial].filter(k=>k&&trials[k]?.requires)
  const needs=src==='window'||src==='live'?(!offDJ&&requirements.length?'Connect deck data':requirements.includes('layered')&&!midi.connected()&&!$('readParts').checked?'Enable stem readings or MIDI':''):''
  $('storySetup').hidden=!needs
  if(needs)$('storySetup').textContent=needs+' in Inputs for this challenge ↗'
  $('calendarStatus').hidden=!held
  if(held)$('calendarStatus').textContent=matchesGig(held,room,pair?.key)?'✓ '+held.name+'  ·  +'+dollars(held.fee)+' / +'+held.fans+' fans':'This gig releases '+held.name+'. Review date ↗'
  $('goal').textContent=src==='window'&&!locked&&!ranked?'Share only the VirtualDJ window with audio · ASIO may require Live input':goal
  if(coachingId)$('goal').textContent='Cue Lab   /   '+byLesson[coachingId].name+'   ·   Free practice'
  ;[...$('venues').children].forEach((b,index)=>{
    const {venue:i,key,name,type}=stageList[index],active=room===i&&key===sideKey
    b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))
    const shut=ranked&&career.unlocked<i
    b.classList.toggle('locked',shut)
    b.firstChild.textContent=shut?i===career.unlocked+1?'Next':'Locked':ranked&&career.shows[i]>=3?'Resident':ranked&&career.shows[i]?'★ '+career.shows[i]+'/3':'0'+(i+1)+(key?'B':'')
    b.setAttribute('aria-label',name+' · '+type+(shut?' · Locked':''))
  })
}
function launchOffer(o,stageKey=''){
  selectedGuest=o.partner?{key:o.partner,short:false}:null
  let input=$('source').value
  if(input==='demo')input='club'
  if(['club','file'].includes(input)&&o.partner)input='arcade'
  goGigs(true,o.room,input,stageKey)
  if(o.partner)guestPanel.open(selectedGuest,feedKind(input))
}
const circuit=tourBook({s:career,save,refresh:()=>{if(page==='home')showScreen(8,{},cam)},
  practice:(id,stageKey)=>{coachingId='';selectedGuest=null;goGigs(false,id,'arcade',stageKey)},
  career:(id,stageKey)=>{
    const offer=reserved(career)
    if(offer?.room===id){launchOffer(offer,stageKey);return}
    selectedGuest=null;goGigs(true,id,$('source').value,stageKey)
  },ear:id=>lab.open(id)
})
function openStop(id,choose){
  const held=reserved(career)
  if(!choose&&held?.room===id){launchOffer(held);return}
  selectedGuest=null
  let src=$('source').value
  if(src==='demo')src='club'
  if(choose&&['club','file'].includes(src))src='arcade'
  goGigs(true,id,src)
  if(choose)guestPanel.open(null,feedKind(src))
}
let beforeFilm=null
const reel=afterparty({
  enter:()=>{
    beforeFilm={camera:cam,screen,ranked}
    ranked=false;lights.rack.hideMedia=true
  },
  venue:(run,i)=>{
    const guest=run.shows[i].partner
    showScreen(venues[run.stops[i]],{sideStage:run.shows[i].sideKey||'',tour:run,name:run.artist,cohost:guest,guests:[],relay:false})
    energy=.51;render.reset()
  },
  angle:n=>setView(n,true),
  still:()=>lens.still,
  leave:()=>{
    lights.rack.hideMedia=false
    ranked=beforeFilm.ranked
    showScreen(beforeFilm.screen,{},beforeFilm.camera)
    beforeFilm=null
  }
})
const route=routeUI({s:career,save,film:reel.open,openGig:openStop,ear:id=>lab.open(id),refresh:()=>{
  if(page==='booking')select(room)
  if(page==='home')showScreen(8,{},cam)
}})
$('currentRoute').onclick=()=>route.open()
const friends=storyDesk({s:career,save,practice:r=>reads.begin(r),
  launch:(id,choice)=>{
    const game=choice==='free'||choice==='guided'
    if(game)$('pattern').value=choice==='free'?'free':career.pattern==='free'?'guide':career.pattern||'guide'
    const held=reserved(career)
    selectedGuest=held?.room===id&&held.partner?{key:held.partner,short:false}:null
    goGigs(true,id,game?'arcade':choice)
  },
  refresh:()=>{
    badge();life?.refreshBook()
    if(page==='home'&&!session)showScreen(8,{},cam)
    if(page==='booking'&&!session)select(room)
  }
})
$('storyLobby').onclick=()=>friends.open(room)
$('storySetup').onclick=()=>$('setup').click()
const dates=calendarUI({s:career,guestbook:()=>friends.open(),route:()=>route.open(),booklet:()=>circuit.open(),save:()=>{save();lobby()},launch:launchOffer})
$('calendarStatus').onclick=()=>dates.open()
$('dates').onclose=()=>lobby()
const booth=boothWindow({s:career,setGain,settings:()=>({still:lens.still,soft:lens.soft})})
const journal=journalUI({s:career,save,booth:()=>booth.open(),learn:id=>lab.open(id),again:r=>{
  if(r.type==='decks'){goGigs(false,r.room,'demo',r.sideKey||'');builder.open();return}
  selectedGuest=null;coachingId=r.type==='pattern'?r.focus:''
  if(r.type==='freestyle')$('pattern').value='free'
  if(r.type==='arcade')$('pattern').value=career.pattern==='free'?'guide':career.pattern||'guide'
  goGigs(false,r.room,isAudio(r.type)?r.type:'arcade',r.sideKey||'')
}})
const school=mentorClub({s:career,save,refresh:()=>{if(page==='home'&&!session)showScreen(8,{},cam);if(page==='booking'&&!session)select(room)},
  learn:id=>lab.open(id),practice:(id,src)=>{coachingId=id;selectedGuest=null;goGigs(false,room,src)},mix:id=>studio.select(id),
  preview:()=>{selectedGuest=null;coachingId='';goGigs(false,room,'demo');setView(8)}
})
function leavePlanning(){
  for(const id of ['academy','mentors','journal','pairPicker','pairRecap','report']){
    if($(id).open)$(id).close()
  }
}
const builder=setDesk({s:career,notify:lobby,context:()=>({room,minutes:+$('length').value,source:feedKind($('source').value),ranked:ranked&&page==='booking'}),
  launch:(plan,{source,ranked:booked,reference,player})=>{
    leavePlanning()
    if(reference||page!=='booking'||plan.room!==room||source==='file')selectedGuest=null
    coachingId=''
    if(player){
      endCheck();selectedGuest=null
      goGigs(booked,plan.room,booked?'arcade':'demo')
      queueMicrotask(()=>begin(false,'',false,player))
      return
    }
    goGigs(booked,plan.room,source)
    $('length').value=plan.minutes;lobby()
    if(reference){
      queueMicrotask(()=>{selected=reference;begin(false,'',true)})
    }
  },
  hardware:config=>prepStudio(studyPairs[0],(id,card)=>{
    config.close();leavePlanning()
    selectedGuest=null;coachingId=id;goGigs(false,room,'live')
    if(card){prepGoal={...card,names:[]};lobby()}
  },config)
})
$('setLink').onclick=builder.open
const lab=academy({s:career,planner:builder.open,save,read:r=>reads.begin(r),setGain,mentors:school.open,journal:()=>journal.open(),studio:id=>studio.select(id),practice:(id,src)=>{
  $('report').close()
  selectedGuest=null;coachingId=id
  goGigs(false,room,src)
}})
reads=floorReads({s:career,save,menu:()=>lab.rooms(),mix:id=>studio.select(id),
  enter:r=>{
    endCheck();selectedGuest=null;coachingId='';ranked=false;navigate('read')
    showScreen(venues[r.room],{guests:[r.key],cohost:'',relay:false},6)
    lights.rack.controller.reset();render.reset();lens.manual()
    energy=.19;beat=body=0
    $('setup').disabled=true
  },reset:()=>render.beginSlot(),report:()=>render.report(),focus:r=>{render.followGuest(r.key);setView(6)},
  leave:()=>{$('setup').disabled=false;goHome()},
  practice:(r,source)=>{coachingId=r.skill;goGigs(false,r.room,source)}
})
studio=mixRoom({s:career,save,learn:id=>lab.open(id),mentors:school.open,enter:performer=>{
  selectedGuest=null;coachingId='';ranked=false;navigate('mix')
  const guest=regulars[performer]
  const opts=guest?{name:guest.name,performer,look:{...career.look,artist:{...career.look.artist,...guest,beard:guest.beard??0,logo:0,
    face:guest.taste%5,height:(guest.taste+1)%5,art:guest===regulars.zig?3:0,piercing:0,detail:guest.taste%5,phones:1}}}:{}
  showScreen(venues[room],opts,guest?5:0);lights.rack.controller.reset();render.reset()
  beat=body=0;energy=.2
  $('setup').disabled=true
},leave:()=>{
  $('setup').disabled=false;goHome()
},hardware:(id,card)=>{
  selectedGuest=null;coachingId=id;goGigs(false,room,'live')
  if(card){prepGoal={...card,names:[]};lobby()}
}})
$('coachStop').onclick=()=>{coachingId='';lobby()}
const shop=shopping({s:career,save,goHome,edit,gigLength:()=>lengths.get(true)})
setupTours(career,shop,navigate,showScreen,goHome)
const hang=hangout({s:career,showScreen,navigate,goHome,start:begin,save})
movie=filmEditor({s:career,save,setGain,settings:()=>({still:lens.still,soft:lens.soft})})
pressRoom=recordDesk({s:career,save,setGain,video:movie.open,mix:id=>studio.select({single:id}),refresh:()=>{
  if(page==='home'&&!session)showScreen(8,{},cam)
  if(page==='booking'&&!session)lobby()
},play:(id,booked,src)=>{
  if($('report').open)$('report').close()
  selectedGuest=null;coachingId=''
  const held=reserved(career)
  if(booked&&held?.room===id&&held.partner&&src!=='club')selectedGuest={key:held.partner,short:false}
  goGigs(booked,id,src)
  if(src==='club')openDesktop(null,'',career.label.selected)
}})
$('recordsLink').onclick=()=>pressRoom.open()
life=lifeUI({s:career,book:id=>openStop(id,false),guestbook:friends.open,record:pressRoom.open,route:()=>route.open(),save,learn:lab.open,mentors:school.open,album:lens.pictures,tour:()=>circuit.open(),journal:()=>journal.open(),goHome,visit:hang.open,street:(...args)=>city.open(...args),onRestore:()=>{
  $('pattern').value=career.pattern||'guide'
  room=2;sideKey='';ranked=false;roomSeed=7821;goHome()
},refresh:()=>{badge();lobby()},warn})
const quietMenus=new Set(['shop','checkout','phone','guestbook','dates','plans','homeExtras','handbook','venuePicker','itinerary','circuit','lens'])
city=nightLine({s:career,save,setGain,warn,settings:()=>({still:lens.still,soft:lens.soft}),
  canListen:()=>!pending&&!session&&!checking&&!booth.current()&&!movie.active()&&!studio.active()&&!reads.active()&&!reel.active()&&
    ['home','booking','editing','visiting'].includes(page)&&[...document.querySelectorAll('dialog[open]')].every(d=>quietMenus.has(d.id)),
  refresh:()=>{if(page==='home'&&!session)showScreen(8,{},cam)},
  canOpen:()=>page==='home'&&!pending&&!session&&!document.querySelector('dialog[open]'),
  launch(kind,id,back){
    if(kind==='shop'){
      shop.open(id)
      $('shop').addEventListener('close',()=>{
        if(!['tour','fitting'].includes($('shop').returnValue))back()
      },{once:true})
    }else if(kind==='practice'){
      selectedGuest=null;coachingId='';goGigs(false,id,selectedLive('demo'))
    }else if(kind==='booking')openStop(id,false)
    else if(kind==='visit')hang.open(id)
    else if(kind==='duo')guestPanel.open({key:id,short:false},selectedLive('arcade'),true)
    else if(kind==='friend')life.openFriend(id,true)
    else if(kind==='story')friends.open(id)
    else if(kind==='press')pressRoom.open()
    else if(kind==='archive')journal.open()
    else if(kind==='radio')lab.open()
    else if(kind==='mentor')school.open(id)
    else if(kind==='dates')dates.open()
  }})
$('cityLink').onclick=()=>city.open()
const handbook=fieldGuide({s:career,state:()=>({
  busy:pending||!['home','booking'].includes(page),run:session||studio.active()||reads.active(),
  mode:session?.player?.desktop?'club':reads.active()?'reads':studio.active()?'mix':session?.warmup&&session.live?'liveGuest':session?.warmup&&session.game?'guest':session?.game?'game':'audio'
}),launch:(kind,id)=>{
  if(session||pending||studio.active()||reads.active()||!['home','booking'].includes(page))return
  if(kind==='club'){openDesktop();return}
  if(['demo','window','live','vdj','file'].includes(kind)){
    selectedGuest=null;coachingId='';goGigs(false,room,kind);return
  }
  if(kind==='city'){if(page!=='home')goHome();city.open()}
  else if(kind==='pals'){if(page!=='home')goHome();life.openPhone('friends')}
  else if(kind==='tour')circuit.open()
  else if(kind==='config')$('setup').click()
  else if(kind==='guest')$('guestLink').click()
  else if(kind==='people')friends.open()
  else if(kind==='journal')journal.open()
  else if(kind==='studio')studio.select()
  else if(kind==='set')builder.open()
  else if(kind==='record')pressRoom.open()
  else if(kind==='mentor')school.open(id)
  else if(kind==='reads')lab.rooms()
  else if(kind==='lab')lab.open(id)
}})
$('plans').onclose=()=>{if(ranked&&page==='booking'&&!session)select(room)}
stageList.forEach(r=>{
  const b=el('button');b.title=r.name
  b.append(el('span'),venueArt(r.art),el('b',r.name),el('small',r.type))
  b.onclick=()=>select(r.venue,r.key);$('venues').append(b)
})
// Dismiss the picker before a selected action opens its own screen or dialog.
for(const [trigger,id] of [['moreLink','homeExtras'],['venueLink','venuePicker']]){
  const dialog=$(id)
  $(trigger).onclick=()=>{
    dialog.showModal()
    dialog.querySelector('.active, .extraGrid button')?.focus({preventScroll:true})
  }
  dialog.addEventListener('click',e=>{
    if(e.target.closest('button')){dialog.close();return}
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
  },true)
}
$('mode').addEventListener('change',lobby)
$('planOpen').onclick=()=>life.showPlans(room)
$('guestLink').onclick=()=>guestPanel.open(null,'window',true)
$('pairOpen').onclick=()=>guestPanel.open(selectedGuest,feedKind($('source').value))
$('artistLink').onclick=()=>edit('artist')
$('careerMap').onclick=()=>circuit.open(nextRoom(career))
const careerSource=()=>['window','live','vdj','arcade'].includes($('source').value)?$('source').value:'club'
const selectedLive=fallback=>['live','vdj','window'].includes($('source').value)?$('source').value:fallback
$('gigsLink').onclick=()=>goGigs(false,2,selectedLive('demo'))
$('homeLink').onclick=goHome
$('continue').onclick=()=>career.intro==='new'?begin(true):reserved(career)?launchOffer(reserved(career)):currentStop(career)!=null?openStop(currentStop(career),false):goGigs(true,nextRoom(career),careerSource())
$('skip').onclick=()=>career.intro==='new'?goGigs(true,0,careerSource()):begin(true)
$('camera').onclick=()=>setView(cam+1)
const resolution=$('quality'),cap=$('frameCap')
try{
  const value=localStorage.getItem('nightshift.cap')
  if([...cap.options].some(o=>o.value===value))cap.value=value
}catch{}
cap.onchange=()=>{
  pace.reset()
  try{localStorage.setItem('nightshift.cap',cap.value)}catch{}
}
try{
  const value=localStorage.getItem('nightshift.resolution')
  if([...resolution.options].some(o=>o.value===value))resolution.value=value
}catch{}
resolution.onchange=()=>{
  quality=+resolution.value;render.resolution(quality)
  try{localStorage.setItem('nightshift.resolution',resolution.value)}catch{}
}
$('quality').onchange();goHome()
$('career').onclick=()=>goGigs(true,nextRoom(career))
$('free').onclick=()=>goGigs(false,room)
$('length').onchange=()=>{lengths.set(ranked,false,+$('length').value);lobby()}
$('source').onchange=()=>{
  const src=$('source').value
  if(['demo','club'].includes(src))coachingId=''
  if(!guestFor(src))selectedGuest=null
  if(src==='vdj'){$('device').value='';$('probe').hidden=true}
  if(src==='demo'&&ranked)goGigs(false,room)
  else select(room)
}
$('pattern').replaceChildren(...patternsMenu.map(([id,title])=>new Option(title,id)))
$('pattern').value=career.pattern||'guide'
$('pattern').onchange=()=>{career.pattern=$('pattern').value;save();lobby()}
$('record').onchange=()=>{
  const value=$('record').value,take=recordById(career,value)
  career.label.selected=take?.id||''
  if(!take)career.arrangement=+value
  save();lobby()
}
$('keepClips').checked=false
function inputIssue(at,message){
  const area=$(at).closest('[role="tabpanel"]')
  const title=$(area.getAttribute('aria-labelledby')).textContent
  $('issue').textContent=title+' · '+message
}
const inputTabs=Array.from($('config').querySelectorAll('[role="tab"]'))
function inputPage(active,focus=false){
  if(active!==0&&checking)endCheck()
  if(active!==2)$('flxPanel').open=false
  inputTabs.forEach((tab,i)=>{
    tab.tabIndex=active===i?0:-1
    tab.setAttribute('aria-selected',String(active===i))
    $(tab.getAttribute('aria-controls')).hidden=active!==i
  })
  $('config').querySelector('.inputGrid').scrollTop=0
  $('config').scrollTop=0
  feedStatus()
  if(focus)inputTabs[active].focus({preventScroll:true})
}
inputTabs.forEach((tab,i)=>{
  tab.onclick=()=>inputPage(i)
  tab.onkeydown=e=>{
    const n=inputTabs.length
    const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key]
    if(!Number.isInteger(next))return
    e.preventDefault();e.stopPropagation();inputPage(next,true)
  }
})
function feedStatus(){
  const src=session?.src||$('source').value,fx=src==='live'&&$('device').value===masterInput
  const virtual=session?!!session.virtual:src==='vdj'
  const missing=!virtual&&src==='live'&&!$('device').value
  const offer=!session&&!$('vdjPage').hidden&&missing
  $('useWindow').setAttribute('aria-pressed',src==='window')
  $('useMaster').setAttribute('aria-pressed',fx&&!virtual)
  $('useDJ').setAttribute('aria-pressed',virtual)
  $('useDJTab').setAttribute('aria-pressed',virtual||offer)
  $('useDJTab').textContent=virtual||offer?'✓ VirtualDJ':'Use VirtualDJ'
  $('vdjMusic').hidden=!!session
  const label=virtual||offer?session?.virtual||'VirtualDJ · Auto':
    fx?'VirtualDJ Master FX':src==='window'?'VirtualDJ window':
    src==='live'?$('device').selectedOptions[0]?.textContent:src==='lesson'?'Bedroom mix':$('source').selectedOptions[0]?.textContent
  $('feedSummary').textContent=missing&&!offer?'Choose audio for your set':(session?.waiting?'Listening':session?'Playing':'Source')+'  /  '+label
  const launch=!session&&!pending&&(virtual||offer||src==='window'||src==='live'&&!missing)&&
    (page==='home'||page==='booking'&&(!ranked||room<=career.unlocked))
  $('inputStart').hidden=!launch
  $('inputStart').dataset.auto=String(offer)
  $('inputStart').textContent=page==='home'?'Choose gig':guestFor('live')?'Start B2B':src==='window'?'Share audio':ranked?'Start gig':'Start practice'
  $('finishInputs').classList.toggle('primary',!launch)
  $('deviceNote').textContent=session?'Finish this set to change audio sources. You can still connect VirtualDJ data and MIDI.':
    virtual?'Start your set, then play a track in VirtualDJ. The clock waits for music.':
    fx?'Enable Nightshift Master on the MASTER bus in VirtualDJ. Requires the separate Windows add-on.':
    src==='window'?'Ready for Free play or a gig. The set clock waits for music.':
    src==='live'||!$('device').hidden?'Choose a clean master feed. Check that cue and voice stay out.':''
}
$('setup').onclick=()=>{
  $('issue').textContent=''
  $('rigTest').hidden=$('replayOptions').hidden=$('feedActions').hidden=!!session
  inputPage(0);$('config').showModal()
}
function chooseVirtualDJ(){
  if(session||pending)return
  endCheck()
  $('source').value='vdj';$('issue').textContent=''
  $('device').value='';$('probe').hidden=true
  feedStatus();lobby()
}
$('useDJ').onclick=$('useDJTab').onclick=chooseVirtualDJ
$('finishInputs').onclick=()=>{if($('inputStart').dataset.auto==='true')chooseVirtualDJ()}
$('inputStart').onclick=()=>{
  if(session||pending||$('inputStart').hidden)return
  if($('inputStart').dataset.auto==='true')chooseVirtualDJ()
  endCheck();$('config').close()
  if(page==='home'){
    const booked=career.intro!=='new'
    if(booked&&reserved(career))launchOffer(reserved(career))
    else goGigs(booked,booked?nextRoom(career):room,$('source').value)
  }else if(page==='booking')$('go').click()
}
$('useWindow').onclick=()=>{
  if(checking||session||pending)return
  $('source').value='window';$('issue').textContent=''
  $('device').value='';$('probe').hidden=true
  feedStatus();lobby()
}
$('dropClips').onclick=()=>{
  if(!session?.replay)return
  session.replay.finish(true);session.replay=null
  $('dropClips').hidden=true;warn('Replays stopped. All live clips discarded.')
}
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>warn('Fullscreen unavailable'))}
let checking=0,checkSerial=0
function endCheck(){
  if(!checking)return
  checkSerial++
  clearInterval(checking);checking=0;stopAudio()
  $('listen').textContent='Check level for 20s';$('useDJ').disabled=$('useWindow').disabled=$('isolate').disabled=$('useMaster').disabled=$('device').disabled=false;$('detect').disabled=false
  $('reading').textContent='Stopped';$('meter').value=0
  feedStatus()
}
routeCheck({ready:()=>!pending&&!session&&!checking&&!studio.active()&&!reads.active(),endCheck,choose:src=>{
  if(page==='booking'){$('source').value=src;select(room)}
  else if(page==='home')goGigs(false,room,src)
  else $('source').value=src
}})
$('config').addEventListener('close',()=>{endCheck();if(!session&&!pending)lobby()})
$('listen').onclick=async()=>{
  if(checking){endCheck();return}
  if(session||pending||!$('device').value)return
  $('useDJ').disabled=$('useWindow').disabled=$('isolate').disabled=$('useMaster').disabled=$('device').disabled=true;$('detect').disabled=true;$('listen').textContent='Stop check';$('reading').textContent='Opening…'
  $('issue').textContent='';checking=-1
  const serial=++checkSerial
  try{
    await startAudio('live',$('device').value,()=>{})
    if(!checking||serial!==checkSerial)return
    const start=now()
    $('deviceNote').textContent='Play the master. Then stop it and play only in cue. The meter should drop to silence during cue.'
    checking=setInterval(()=>{
      const s=readAudio(now()-start,.05,'live')
      const db=Math.round(20*Math.log10(Math.max(.00001,s.level)))
      $('meter').value=clamp(db+72,0,72)
      $('reading').textContent=s.lost?'Input lost':db<-72?'Silent':db+' dBFS'
      if(now()-start>=20)endCheck()
    },50)
  }catch(e){if(serial===checkSerial){endCheck();inputIssue('probe','Check failed. '+e.message)}}
}
$('detect').onclick=async()=>{
  try{
    $('issue').textContent='';$('useDJ').disabled=$('useWindow').disabled=$('useMaster').disabled=$('isolate').disabled=$('detect').disabled=true;const list=await inputs()
    if(session||pending||!$('config').open)return
    const previous=$('device').value
    $('device').replaceChildren(new Option('Choose a music input',''))
    for(const dev of list)$('device').add(new Option(dev.label||'Unknown device',dev.deviceId))
    $('device').add(new Option('Nightshift Master · VirtualDJ FX',masterInput))
    $('device').hidden=false
    if(list.some(d=>d.deviceId===previous)||previous===masterInput)$('device').value=previous
    $('probe').hidden=!$('device').value
    feedStatus();lobby()
  }catch(e){inputIssue('probe','Audio unavailable. '+e.message)}
  finally{$('useDJ').disabled=$('useWindow').disabled=$('useMaster').disabled=$('isolate').disabled=$('detect').disabled=false}
}
$('useMaster').onclick=()=>{
  if(checking||session||pending)return
  $('device').hidden=false;$('device').value=masterInput;$('device').onchange()
}
$('device').onchange=()=>{
  const v=$('device').value
  if(v||$('source').value==='vdj')$('source').value='live'
  $('issue').textContent=''
  $('probe').hidden=!v;$('reading').textContent='Ready'
  feedStatus();lobby()
}
function audible(){return decks.active(now())}
const usingFX=()=>$('deckMethod').value==='fx'
const instructions=$('vdjState').textContent
let deckIssue=''
$('deckMethod').onchange=()=>{
  if(offDJ)return
  $('oscSetup').hidden=usingFX()
  $('vdjState').textContent=usingFX()?'For deck data, turn on Nightshift Master beta 2 on the MASTER bus.':instructions
}
function showConnections(n){
  if(!offDJ||!$('config').open||n<lastDeckView)return
  lastDeckView=n+.23
  const ds=decks.active(n),clock=decks.clock
  const timing=n-clock.at<1.65?clock.bpm.toFixed(1)+' BPM from OS2L. ':''
  if(usingFX()){
    $('vdjState').textContent=deckIssue||(n-decks.last>1.6?'Waiting for the local Master FX deck link…':'Master FX connected · '+ds.length+' on air. No OSC or MIDI needed.')
  }else $('vdjState').textContent=bridgeLost?'Local server disconnected. Check the launcher.':timing+
    (n-decks.last>2.5?'Waiting for deck readings on OSC 48275 / return 48276.':ds.length?'Receiving deck data · '+ds.length+' on air':'Connected · no on-air decks reported.')
  const list=$('deckList')
  list.replaceChildren(...ds.map(d=>{
    const name=[d.get_artist,d.get_title].filter(Boolean).join(' — ')||'On air'
    const row=group('deckSignal',el('strong',name),el('small',deckSummary(d)))
    if($('readParts').checked)row.append(el('small',partsSummary(d),'partReadout'))
    if(Number.isFinite(d.get_level)){
      const bar=el('meter');bar.max=1;bar.value=clamp(d.get_level)
      bar.setAttribute('aria-label','Deck '+d.id+' signal')
      row.append(bar)
    }
    return row
  }))
}
$('vdj').onclick=()=>{
  $('issue').textContent=''
  $('readParts').disabled=$('deckMethod').disabled=!offDJ
  if(offDJ){offDJ();offDJ=null;decks.clear();$('deckList').replaceChildren();$('vdj').textContent='Connect deck data';$('vdjState').textContent=usingFX()?'FX deck link disconnected. Audio can continue separately.':'Disconnected. OSC 48275 / return 48276 · OS2L 127.0.0.1:48274';return}
  $('vdj').textContent='Disconnect deck data'
  $('vdjState').textContent='Waiting for VirtualDJ on OSC 48275 / return 48276 and OS2L 127.0.0.1:48274.'
  bridgeLost=false;lastDeckView=0
  if(usingFX()){
    deckIssue=''
    $('vdjState').textContent='Connecting to Nightshift Master on this PC…'
    offDJ=connectDeckLink(m=>{
      deckIssue=m.issue||''
      decks.read(m,now())
    },$('readParts').checked)
    return
  }
  offDJ=connectDJ(m=>{
    bridgeLost=!!m.lost;decks.read(m,now())
    if(m.oscReady===false||m.beatPort===false)inputIssue('vdjState','A connection port is busy. Check 48274 and 48276.')
  },$('readParts').checked)
}
const deckTest=rigCheck({ready:()=>!pending&&!session&&!studio.active()&&!reads.active(),clock:now,decks,linked:()=>!!offDJ,stopCheck:endCheck})
function controllerMotion(m){
  deckTest.input(m)
  lastMidiAt=now();if(!m.monitorOnly)consoleFeed.touch(m,lastMidiAt)
  lastMidi=(m.deck?'Deck '+m.deck+' / ':'')+m.label
  if(session?.live&&!session.warmup&&!session.waiting){
    const ds=audible(),heard=ds.some(d=>d.id===m.deck)
    session.log.control(session.time,m,heard)
    session.awards?.touch(session.time,m,ds)
    session.booth?.motion(session.time,m,m.deck===0?!!ds.length:heard)
  }
}
$('file').onchange=()=>{selected=$('file').files[0];if(selected)begin()}
$('go').onclick=()=>{
  const src=$('source').value
  if(src==='club'){openDesktop();return}
  if(src==='file'){$('file').value='';$('file').click();return}
  if(src==='live'&&!$('device').value){$('setup').click();return}
  begin()
}
async function begin(lesson=false,friend='',reference=false,player=null){
  if(session||pending||checking)return
  if(!player&&!lesson&&$('source').value==='club'){openDesktop();return}
  if(!player&&!lesson&&nativeApp&&$('source').value==='window'){
    $('source').value='vdj';lobby()
  }
  paintDecks([],0)
  $('floorCount').removeAttribute('title');$('signal').removeAttribute('title')
  playerControls=player?.desktop?desktopControls:setControls
  const src=player?.desktop?'club':player?'decks':lesson?'lesson':feedKind($('source').value),booked=ranked&&!lesson&&src!=='demo',id=lesson?0:room
  const minutes=player?.options?.minutes??player?.run?.minutes??+$('length').value,style=$('mode').value
  if(booked&&id>career.unlocked)return
  const virtual=src==='live'&&$('source').value==='vdj'?virtualStandby():null
  const pick=player?null:guestFor(src),relay=pick?new Relay(pick,src!=='arcade'):null
  const kit=gear(career,booked,relay?.key)
  const skill=!player&&!booked&&!lesson&&!relay&&byLesson[coachingId]||null
  const game=src==='arcade'||lesson?new Performance(id,{single:loadedSong(career),inputOffset:loadOffset(),lesson:lesson||!!skill,drill:!!skill,guest:relay,routine:skill?.pads||visits[friend]?.pads,pattern:$('pattern').value,deck:kit.deck,record:recordOwned(career,career.arrangement,!!kit.crate)?career.arrangement:0,visit:booked?career.shows[id]:0}):null
  clearTimeout(alertTimer);$('alert').textContent=''
  pending=true;city.listen();lobby();$('visit').inert=$('lobby').inert=$('base').inert=true;$('setup').disabled=true
  try{
    await startAudio(src,src==='file'?selected:$('device').value,finish,game,relay,{player,virtual,allowQuietWindow:true,crowdRoom:skill||lesson?-1:venues[id]})
    virtual?.controller.signal.throwIfAborted()
    const duration=player?.run.duration??game?.duration??(src==='demo'?32:src==='file'&&!booked&&fileDuration()?fileDuration():minutes*60)
    virtual?.close()
    const coach=game||src==='demo'?null:new MixCoach(skill?.id,src==='window'||src==='live'||!!player)
    const trial=new Technique(booked?career.trial:'',src)
    const storyCue=booked?guestCue(career,id,src,game):null
    const request=storyCue&&pendingStory(career,id)
    const task=storyCue?regulars[chapters[id].person].name+' · '+storyTarget(id,storyPage(career,id).steps.length,request.goal,guestMode(src,$('pattern').value),$('pattern').value):''
    $('bonusGoal').hidden=!trial.key&&!task;$('bonusGoal').textContent=[trial.label,task].filter(Boolean).join('  /  ')
    const known=render.report().regulars?.map(p=>p.key)||[]
    const arrivals=booked?bookingCast(career,id,relay?.key).friends.filter(k=>known.includes(k)):[]
    const book=Object.fromEntries(Object.entries(career.crowdBook).filter(([key])=>known.includes(key)))
    const onAirRecords=booked&&!game&&career.label.items.length&&['live','window','club'].includes(src)?new OnAirRecords(career):null
    const listeners=booked?new Listeners(book,game?game.single?musicToken(game.single.id):vinylCode(game.record):src==='file'?musicToken(selected?.name):''):null
    let replay=null
    if(['window','live'].includes(src)&&$('keepClips').checked){
      $('keepClips').checked=false
      replay=await armReplay()
      if(!replay)warn('Short replay is unavailable in this browser. Markers and coaching are still active.')
    }
    $('dropClips').hidden=!replay
    const waiting=!relay&&['live','window'].includes(src)?new SoundStart():null
    session={player,src,arrivals,skill,onAirRecords,prep:skill&&coach?prepGoal:null,coach,waiting,replay,friend,trial,storyCue,task,relay,listeners,warmup:!!relay,live:src==='window'||src==='live',booked,id,minutes,started:now(),time:0,duration,log:new SetLog(id,duration,style),lastSample:0,game,kit,timeline:new Timeline()}
    session.venue=gigLocation(rooms,id,sideKey)
    if(coach&&isAudio(src)){
      session.booth=new BoothTape(id,src,session.venue.key)
      session.awards=new SetAwards(booked,duration)
    }
    cheers.clear()
    if(coach&&!skill&&!player?.desktop)session.follow=player?.follow||builder.follow(id,src,reference)
    if(coach&&(!player||player.desktop)&&!booked)session.arc=new OpenArc(rooms[id].target)
    reportReturn=page;reportRoom=id
    lights.rack.controller.reset();render.reset();crowdInfo={};lens.reset()
    pace.reset();beat=0;body=0;tapTempo=0;taps=[];energy=.24;rate=game?.bpm||120;$('moment').textContent=''
    $('visit').hidden=$('lobby').hidden=$('base').hidden=$('homeLink').hidden=true;$('show').hidden=false;$('mix').hidden=session.live;document.body.classList.add('playing')
    $('device').disabled=$('detect').disabled=$('probe').hidden=true
    $('tap').hidden=!!player||game||src==='demo';nextText=0
    $('bands').hidden=!kit.monitor
    $('bands').replaceChildren(...['LOW','MID','HIGH'].map(name=>group('band',el('span',name),el('i'))))
    controllerUI.start(relay?null:game)
    guestPanel.start(relay);guide.reset(session);mini.availability(session)
    session.virtual=virtual?.name
    $('forceStart').hidden=!waiting||!!virtual
    $('forceStart').disabled=false
    $('changeAudio').hidden=!waiting
    if(waiting){$('end').textContent='Cancel';$('bonusGoal').hidden=true;$('tap').hidden=true}
    if(relay){$('bonusGoal').hidden=true;render.opener(true)}
    if(player)playerControls.start(player)
    if(coach)watchAudio(()=>frame(false))
    if(lesson&&!friend)setView(1)
  }catch(e){
    const cancelled=virtual?.controller.signal.aborted
    if(player){player.close();playerControls.finish()}
    stopAudio();session=null;controllerUI.start(null)
    if(!cancelled)warn('Could not start audio. '+e.message)
  }finally{
    virtual?.close()
    pending=false;$('visit').inert=$('lobby').inert=$('base').inert=false;$('setup').disabled=false;lobby()
    if(virtual?.edit)editAudio()
  }
}
function editAudio(){
  if(session||pending)return
  $('source').value='live';$('device').value='';$('probe').hidden=true
  lobby();$('setup').click()
}
$('changeAudio').onclick=async()=>{
  if(!session?.waiting)return
  await finish()
  editAudio()
}
// Preserve long real takes against accidental navigation or a reload.
// Ending the set normally always opens the report immediately.
window.addEventListener('beforeunload',event=>{
  if(!session?.coach||session.waiting||session.warmup||session.time<30)return
  event.preventDefault();event.returnValue=true
})
async function finish(){
  if(!session||session.closing)return
  const player=session.player
  if(player){session.closing=true;await player.stop();session.time=player.state.t}
  const playedSet=player?.end()
  if(player){player.close();playerControls.finish()}
  lights.close();handbook.close()
  const {src,skill,onAirRecords,prep,arm,coach,friend,trial,storyCue,booked,minutes,id,log,duration,game,timeline,relay,waiting,warmup,listeners,awards}=session
  cheers.clear()
  const time=src==='file'?Math.max(session.time,audioTime()):session.time
  const follow=session.follow
  const savedBooth=session.booth?.finish(time,coach?.marks)
  const floor=render.report(),lesson=src==='lesson',r=session.venue
  if(session.arc&&time>0){Object.assign(log,session.arc.scale(time));log.duration=time}
  gestures.finish()
  const clips=session.replay?.finish(warmup||!!waiting);$('forceStart').hidden=$('changeAudio').hidden=true
  $('dropClips').hidden=true
  session=null;stopAudio();controllerUI.start(null);guestPanel.start(null);guide.reset(null);mini.availability(null);$('mix').hidden=false
  document.body.classList.remove('playing','clean');$('show').hidden=true;navigate(reportReturn)
  $('device').disabled=false;$('detect').disabled=false;$('probe').hidden=!$('device').value
  if(waiting){lobby();warn('Stopped before the first track. Your booking is unchanged.');return}
  if(warmup){
    select(id);warn('Guest warm-up ended. Your booking is still available.');return
  }
  const report=game?game.report():log.report(),score=report.score
  const complete=time>=duration-.45&&log.time>=duration*.88
  const terms=awards?.terms()
  const short=duration<minMusic
  const played=(!playedSet||!playedSet.error&&playedSet.done>=playedSet.required)&&(game?game.played:log.steady>=duration*.35)
  if(terms)terms.complete=complete&&(played||terms.locked&&!playedSet)&&terms.music>=duration*.88
  const eligible=booked&&!short&&!!terms&&terms.music>=minMusic-1e-6&&(terms.complete||terms.locked)
  const stipend=booked&&short&&complete&&played?showcase(career,id,score):0
  const prior=eligible?previousTake(career,id,game?.free?'freestyle':src):null
  const single=game?.single?.id||onAirRecords?.chosen
  const win=settle(career,{id,sideKey:r.key,eligible,score,terms,single,kind:src,minutes,metrics:report.metrics,floor,played:game?.played,freestyle:game?.free,trial,storyCue,partner:relay?.key,listeners})
  const accomplished=lesson&&complete&&game.played
  const visit=friend?hang.finish(game,accomplished):null
  const bonus=accomplished&&!visit?finishBedroom(career,true):0
  if(lesson)setView(0)
  if(win||accomplished||stipend)save()
  $('by').textContent=(visit?visit.name+' / Bedroom':lesson?'Zig / Bedroom':r.host+' / '+r.name)+' · '+stamp(time)+(src==='demo'?' · soundcheck':player?.desktop?' · desktop decks':player?' · two-deck set':game?.free?' · freestyle':game?' · timing game':' · audio analysis')
  $('points').textContent=score+'/100'
  $('verdict').textContent=skill?skill.name:visit?visits[friend].title:lesson?accomplished?'First tape done':'Bedroom practice':win?(win.passed?'You’re rebooked':'Try another night'):'Promoter notes'
  const next=!!win?.next||accomplished&&!visit
  $('next').hidden=!next;$('next').textContent=lesson?(career.history.length?'To gigs ↗':'First gig ↗'):'Next gig ↗'
  $('reportPhone').hidden=!win
  $('reportHome').hidden=lesson
  $('visitBack').hidden=!visit
  $('back').textContent=visit?'Back to '+visit.name:lesson?'Home':'Gigs'
  $('back').classList.toggle('primary',!next)
  const invite=win?.next?'Unlocked · '+rooms[career.unlocked].name:win?.passed&&id===7?'The festival wants you back.':win?.passed?objective(career):''
  const homeResult=accomplished?(bonus?'Your first home mix earned $50. ':'')+'Head to '+rooms[career.unlocked].name+' or check your texts.': 'Play at least two of four cues and finish the bedroom mix for your first bonus.'
  $('outcome').textContent=skill?(game?'Pad timing practice. ':'Cue Lab practice. ')+skill.transfer:visit?visit.copy:lesson?homeResult:win?(win.next||win.passed?invite:'Aim for '+r.pass+' at '+r.name+' to rebook.'):
    booked?(game?.free?'Practice result. Play in at least four phrases and finish the mix.':game?'Practice result. Finish the slot, attempt '+game.targets.length/2+' cues in time and match at least one.':'Practice result. Complete the booking with a steady audio input to earn reputation.'):src==='demo'?'Soundcheck · Practice only':'Free play'
  if(playedSet&&!booked)$('outcome').textContent='Free mix'
  if(booked&&short)$('outcome').textContent=stipend?'Open decks · +'+dollars(stipend)+' · Choose 10 min or longer to rebook.':'Open decks · Complete a short set to earn a fee.'
  else if(booked&&!win)$('outcome').textContent='Practice · Rebook with 5 min of music, '+r.pass+' points'+(playedSet?' and a handoff':'')+'.'+(terms?.tips?' You kept your tips.':'')
  if(win?.early)$('outcome').textContent='Rebooked · Paid for time played.'+(win.next?' Unlocked '+rooms[career.unlocked].name+'.':'')
  $('receipts').replaceChildren()
  if(win){
    const target=shoppingGoal(career)
    const line=target?target.name+' · '+(target.cost>career.credits?dollars(target.cost-career.credits)+' to go':'Ready in Shop'):dollars(career.credits)+' in wallet'
    $('receipts').append(el('strong','+'+win.rep+' REP  /  +'+dollars(win.cash+(win.tips||0))+'  /  +'+win.fans+' fans  ·  '+line))
    for(const perk of win.perks)$('receipts').append(el('small',perk))
    if(win.visit){
      const v=win.visit
      const message=v.complete?'View postcard':v.retry?'Try again':v.next?'Final invitation':v.wait?'View request':'New invitation'
      const btn=button(message+' · '+chapters[id].title+' ↗',()=>friends.open(id),'routeInvite')
      btn.id='storyReceipt';$('receipts').append(btn)
      if(v.review)report.notes.push({tag:'Guestbook · '+regulars[v.from].name,t:v.when,copy:v.review})
    }
    const take=recordById(career,single)
    if(take)$('receipts').append(button(recordStage(take)+' · View record ↗',()=>pressRoom.open(take.id),'routeInvite'))
    if(win.passed&&(career.shows[id]===1||win.newPrint))$('receipts').append(button((win.newPrint?r.name+' print earned':'Poster earned')+' · Career map ↗',()=>circuit.open(id,win.sideKey),'posterEarn'))
    if(win.passed&&career.shows[id]===3)$('receipts').append(el('small','Residency earned · Future fee +$60'))
    const finished=career.series.archive[0]
    const justEnded=finished?.shows[2]?.night===win.night
    if(justEnded||career.series.active||canDesign(career)&&win.passed&&career.shows[id]===1){
      const label=justEnded?victory(finished)?'Tour complete · View cassette ↗':'Tour recap ↗':career.series.active?'My tour · Next stop ↗':'Plan a tour ↗'
      $('receipts').append(button(label,()=>route.open(justEnded?'past':'book'),'routeInvite'))
    }
  }
  const names=game?.free?['Arc','Phrases','Timing','Variety']:game?['Timing','Streak','Cues','Variety']:['Arc','Flow','Groove','Changes']
  if(trial.key)report.notes.push({tag:'Mix challenge',t:trial.when??null,copy:trial.done?trials[trial.key].name+' completed.'+(eligible?'':' Finish a booking to collect the bonus.'):trial.gap||trials[trial.key].tip})
  if(!lesson&&log.time>1){
    if(floor.best){
      const {t,kind,lead,n}=floor.best
      report.notes.unshift({tag:'Floor reaction',t,copy:lead+' led the response to the '+cues[kind].toLowerCase()+'. '+n+' of '+floor.guests+' guests reacted.'})
    }
    if(floor.calls)report.notes.push(callNote(floor.calls))
    const traffic=floor.traffic
    if(traffic?.hook){
      const {kind,t,n}=traffic.hook
      report.notes.push({tag:'Back to the floor',t,copy:'The '+cues[kind].toLowerCase()+' got a response at the '+traffic.spot+'. '+(n===1?'One guest came back.':n+' trips back to the floor followed this kind of change.')})
    }
    const other=floor.highlights?.filter(m=>m.kind!==floor.best?.kind&&m.lead!==floor.best?.lead).sort((a,b)=>b.n-a.n)[0]
    if(other)report.notes.push({tag:'Another crowd',t:other.t,copy:other.lead+' took over on the '+cues[other.kind].toLowerCase()+'. '+other.n+' guests reacted.'})
    report.notes.push({tag:'Dance floor',t:null,copy:'On average, '+floor.moving+'% of the simulated crowd was dancing while the music played.'})
  }
  for(const p of win?.friends||[])report.notes.push({tag:regulars[p.key].name+' · Front row',t:p.t??null,copy:visitNote(p)})
  for(const p of floor.regulars||[])if(p.recognized)report.notes.push({tag:'Returning fan',t:p.recognized.t,copy:p.recognized.copy+'.'})
  if(relay){
    const hint=report.notes.find(n=>n.tag==='Try next'&&n.copy.includes('confirm a clear handoff'))
    if(hint)hint.copy='Your warm-up changeover was separate. During your own set, try a second transition and carry the kick through it.'
    report.notes.push(relay.note())
  }
  if(prep)report.notes.push(evaluatePlan(prep,arm,coach.transfers?.items))
  const tip=coach?.report(report.notes)
  const detail=summarize(coach,prior,report,names)
  if(follow?.reference)$('outcome').textContent='Reference mix · This playback is for listening. The result stays out of your career and practice journal.'
  const focus=skill?.id||tip||recommend(report.notes,report.metrics,game&&!game.free)
  $('reportPractice').replaceChildren(el('small',skill?'Revisit the ear test':'Suggested ear test'),button('Cue Lab · '+byLesson[focus].name+' ↗',()=>lab.open(focus)))
  const type=game?.drill?'pattern':game?.free?'freestyle':src==='lesson'?'arcade':src
  const arc=getArc(log.phases)
  const advice=isAudio(src)?energyAdvice(id,arc):''
  let savedTake=null
  $('study').replaceChildren()
  if(src!=='demo'){
    $('study').append(scoringGuide(id,type,arc,advice,report.shape))
    if(!follow?.reference&&!lesson&&(game?game.hits||game.slots.size:coach.pulse>=6)){
      const lead=floor.best
      const entry=addTake(career,{room:id,sideKey:r.key,type,paid:!!win,night:win?.night||career.night,seconds:time,score,ratings:report.metrics,focus,arc,
        floor:floor.moving,markers:coach?.marks.map(m=>m.t),at:lead?.t,lead:lead?lead.lead+' · '+cues[lead.kind]:'',
        advice:advice||report.notes.find(n=>['Level change','Headroom','Grid','Pad timing','Pacing','Try next'].includes(n.tag))?.copy})
      if(entry){
        savedTake=entry
        save()
        const logButton=button('Mix journal · #'+entry.num+' ↗',()=>journal.open(entry),'journalLink')
        $('study').append(logButton)
      }
    }
  }
  if(skill){
    const goal=markRehearsal(career,skill.id,src,{complete,hits:game?.hits,pulse:coach?.pulse,marks:coach?.marks.length})
    if(goal)save()
    const w=teachers[skill.id],p=status(career,skill.id)
    $('study').append(button((p.signed?'Slipmat':p.ready?'Workshop question':goal?'Workshop · practice done':'Workshop')+'  ·  '+w.name+' ↗',()=>school.open(w.id),'journalLink'))
  }
  $('boothOffer').replaceChildren()
  if(savedBooth&&time>=4){
    const file=playedSet?.file||(src==='file'?selected:null)
    const open=button('Booth replay ↗',()=>{pauseTake();booth.open(savedBooth,file,clips?.clips)},'duoLink')
    open.id='boothReport'
    $('boothOffer').append(open)
  }
  const top=report.notes.filter(n=>n.tag==='Floor reaction')
  report.notes=[...top,...report.notes.filter(n=>n.tag!=='Floor reaction').sort((a,b)=>(a.t??Infinity)-(b.t??Infinity))]
  const jump=openReview(timeline,floor,report.notes,time,src==='file'?selected:playedSet?.file||null,clips,coach?.transfers?.items,id=>lab.open(id),
    isAudio(src)?{trace:coach?.trace,tempo:coach?.tempo,skill:focus,markers:coach?.marks.map(m=>m.t)||[],note:savedTake?q=>addComparison(savedTake,q,save):null}:null)
  const jumpToCue=jump&&((...args)=>{$('tabTimeline').click();jump(...args)})
  const flairNotes=awardSummary(awards,jumpToCue)
  const planNotes=followReview(follow,time,i=>{pauseTake();builder.openAt(playedSet?.run.steps[i]?.i??i)},timeline,jumpToCue)
  if(playedSet?.desktop)planNotes.push(...clubResult(playedSet,(pair,drill)=>{pauseTake();$('report').close();openDesktop(pair,drill)},jumpToCue))
  else if(playedSet)planNotes.push(...boothResult(playedSet,i=>{pauseTake();builder.openAt(i,playedSet.run.script)},jumpToCue))
  $('notes').replaceChildren()
  for(const n of report.notes){
    const li=el('li','');li.append(el('b',(n.t==null?'':stamp(Math.max(0,n.t))+' · ')+n.tag),document.createTextNode(n.copy));$('notes').append(li)
  }
  $('tracks').textContent=report.tracks.length?(game?'Record · ':'On air · ')+report.tracks.join(' / '):''
  reportName=lesson?'Bedroom':r.name
  reportText=['Nightshift / '+career.name,...['by','verdict','points','outcome'].map(id=>$(id).textContent),
    ...flairNotes,
    ...[...$('receipts').children].filter(n=>!n.classList.contains('routeInvite')).map(n=>n.classList.contains('posterEarn')?'Tour poster earned · '+r.name:n.textContent),
    report.metrics.map((n,i)=>names[i]+' '+n).join('  /  '),
    ...(report.breakdown||[]).map(({weight,tip},i)=>names[i]+' · '+weight+'% · '+tip),
    ...detail,...planNotes,...floorText(floor,timeline.points),...(report.shape?[report.shape]:[]),...textIndex(coach?.transfers?.items,coach?.trace),...(isAudio(src)?['Average energy by third · '+arc.map(x=>x==null?'—':x+'%').join(' / ')+'   ·   Brief '+rooms[id].target.map(x=>Math.round(x*100)+'%').join(' / '),advice].filter(Boolean):[]),
    'Cue Lab / '+byLesson[focus].name+' — '+byLesson[focus].transfer,
    ...[...$('notes').children].map(n=>n.firstChild.textContent+' — '+n.lastChild.textContent),$('tracks').textContent].join('\r\n\r\n')
  reportView(report,playedSet,names,advice,jumpToCue)
  $('config').close();$('report').showModal();$('report').scrollTop=0;badge()
  if(win){selectedGuest=null;roomSeed=7821+career.night*109;select(room)}else lobby()
}
// A dialog's close event can arrive a frame later. Drop private review
// clips as soon as the report closes, including Escape and practice links.
new MutationObserver(()=>{
  if($('report').open)return
  releaseReport()
  closeReview();followReview(null,0);$('study').querySelector('.runResults')?.remove();selected=null;$('file').value=''
}).observe($('report'),{attributes:true,attributeFilter:['open']})
$('save').onclick=()=>{
  const link=el('a','');link.href=URL.createObjectURL(new Blob([reportText],{type:'text/plain'}))
  link.download='Nightshift-'+reportName+'-'+Date.now()+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
$('visitBack').onclick=()=>{$('report').close();goHome()}
$('back').onclick=()=>$('report').close()
$('next').onclick=()=>{$('report').close();roomSeed=7821+career.night*109;goGigs(true,career.unlocked,reportReturn==='home'?careerSource():$('source').value)}
$('reportHome').onclick=()=>{$('report').close();goHome()}
$('reportPhone').onclick=()=>{$('report').close();goHome();life.openPhone('feed')}
$('forceStart').onclick=()=>{if(!session?.virtual)session?.waiting?.start()}
$('end').onclick=finish
$('tap').onclick=()=>{
  const n=now();if(n-taps.at(-1)>1.6)taps=[]
  taps.push(n);taps=taps.slice(-7)
  if(taps.length>2){tapTempo=clamp(60*(taps.length-1)/(n-taps[0]),50,210);beat=Math.round(beat)}
}
window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||['SELECT','TEXTAREA'].includes(e.target.tagName)||e.target.tagName==='INPUT'&&e.target.type!=='range'||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='?'&&!e.repeat){e.preventDefault();handbook.open();return}
  if(session?.player&&playerControls.key(e)){e.preventDefault();return}
  if(!e.repeat&&gestures.key(e)){e.preventDefault();return}
  if(!e.repeat&&lights.key(e)){e.preventDefault();return}
  if(reads.key(e)||studio.key(e)||guestPanel.key(e)||controllerUI.key(e)||e.repeat)return
  if(lens.key(e.key.toLowerCase())||guide.key(e.key.toLowerCase())){e.preventDefault();return}
  if(cam===6&&['ArrowLeft','ArrowRight'].includes(e.key)&&e.target.type!=='range'){
    render.followGuest(e.key==='ArrowLeft'?-1:1);nextFan=0;e.preventDefault()
  }
  if('123456789'.includes(e.key)&&!$('camera').hidden&&+e.key<=(screen===8?4:9))setView(+e.key-1)
  if(e.key.toLowerCase()==='v'&&!$('fan').hidden)$('fanFrame').click()
  if(e.key.toLowerCase()==='h')document.body.classList.toggle('clean')
  if(e.key==='Escape'){
    if(document.body.classList.contains('clean'))document.body.classList.remove('clean')
    else if(page==='booking'&&$('mixOptions').open){$('mixOptions').open=false;$('mixOptionsTitle').focus()}
    else if(editor.active())editor.cancel()
    else if(!session&&['booking','visiting'].includes(page))goHome()
  }
  if(e.code==='KeyT'&&session&&!session.game&&session.src!=='demo')$('tap').click()
})
function hud(q,s,ds,t,n,kind,tempo){
  const f=crowdInfo||{},mix=!!q.game,lesson=q.src==='lesson'
  const where=lesson?'Bedroom':q.venue.name
  const desktop=q.player?.desktop
  $('clock').textContent=desktop?where+'   ·   '+stamp(t)+' / '+stamp(q.duration):where+'   /   '+stamp(t)+(q.player||q.booked||mix||q.src==='demo'?' of '+stamp(q.duration):'')+'   ·   '+(s.lost?'Signal lost':q.player?.byEar?'By ear':kind==='Listening'?'Finding beat':Math.round(tempo)+' BPM · '+kind)
  $('reaction').textContent=s.lost?'Check input':!s.pulse?'Waiting for music':q.friend?visits[q.friend].title:lesson?'Bedroom mix':q.log.waiting&&!(s.listening?.flow>.42)?'Holding breath':f.event&&f.line?f.event:
    q.log.response.status?q.log.response.status:s.response?.carry>.55&&s.response.change>.38?'Groove holding':
    f.lit>roster*.58?'Full floor':f.moving>roster*.62?'In the groove':energy<.24?'Listening':'Bopping'
  $('floorCount').textContent=desktop?(f.moving??0)+' / '+roster+' dancing':q.friend?(f.moving?'Dancing together':'Listening together'):lesson?'Try four cues · Q, W, D, F':(f.moving??0)+' / '+roster+' dancing'+(f.lead&&s.pulse&&f.moving?'   ·   '+f.lead+' are moving most':'')
  if(!desktop&&!lesson&&!q.friend&&s.pulse&&f.screens+f.lights>=Math.max(2,roster*.038)){
    $('floorCount').textContent=[f.moving+' / '+roster+' dancing',f.screens===1?'One phone up':f.screens?f.screens+' phones up':'',f.lights===1?'One light stick':f.lights?f.lights+' light sticks':''].filter(Boolean).join('  ·  ')
  }
  if(!desktop&&cam===7&&f.spot){
    const details=[f.coming?f.coming+' heading in':'',f.leaving?f.leaving+' taking a break':'',f.edge?f.edge+' at the '+f.spot:''].filter(Boolean)
    if(details.length)$('floorCount').textContent=f.moving+' / '+roster+' dancing   ·   '+details.join('   ·   ')
  }
  $('song').textContent=(q.src==='demo'?'Soundcheck · ':'')+(s.cue||(q.live?ds.map(d=>[d.get_artist,d.get_title].filter(Boolean).join(' — ')).filter(Boolean).join(' + ')||q.virtual||(q.src==='window'?'Window audio':$('device').selectedOptions[0]?.textContent):selected?.name||''))
  if(q.game?.single)$('song').textContent=q.game.single.title+'  /  '+blocks[Math.min(7,Math.max(0,Math.floor(q.game.beat(t)/16)))]+'  ·  '+s.cue
  if(q.live)paintDecks(ds,n)
  $('fill').style.width=Math.round(energy*100)+'%'
  if(q.kit.monitor)for(const [i,band] of Array.from($('bands').children).entries())band.lastChild.style.width=Math.round(100*clamp([s.thump,s.melody,s.shimmer][i]||0))+'%'
  const rms=q.coach?.current?Math.sqrt(q.coach.current):s.level
  $('signal').textContent=desktop?'Energy '+Math.round(energy*100)+'%':'Energy '+Math.round(energy*100)+'%  ·  '+(q.src==='demo'?'Simulated':q.game?.free?'Freestyle':q.game?'Timing game':rms?Math.round(20*Math.log10(rms))+'\u00a0dBFS':'—')+(q.live&&n-lastMidiAt<2?'  ·  '+lastMidi:'')
  if(desktop){
    $('signal').title=rms?Math.round(20*Math.log10(rms))+' dBFS':''
    $('floorCount').title=f.lead&&f.moving?f.lead+' are moving most':''
  }
  $('moment').textContent=!s.pulse?'Check your music source in Inputs.':lesson?'Play each cue as the moving line enters the green zone.':
    f.line|| (q.booked&&career.plan===5?'Beat Ren’s score · '+rivalScore(career,q.id):t<q.log.until?q.log.reaction:'')
}
$('fanHello').onclick=()=>{
  if($('fanHello').dataset.id==='circle')return setView(4)
  render.followGuest($('fanHello').dataset.id);setView(6)
}
$('previousGuest').onclick=()=>{render.followGuest(-1);nextFan=0}
$('nextGuest').onclick=()=>{render.followGuest(1);nextFan=0}
$('fanFrame').onclick=()=>{
  fullDancer=!fullDancer;render.fanFrame(fullDancer)
  $('fanFrame').setAttribute('aria-pressed',String(fullDancer))
  $('fanFrame').textContent=fullDancer?'Close up · V':'Full body · V'
  document.body.classList.toggle('footwork',fullDancer&&cam===6)
}
const likes={break:'breakdowns',return:'bass returns',peak:'big peaks',blend:'long blends',transition:'deck changes',
  swap:'bass swaps',drums:'drum fills',vocal:'vocal hooks',melody:'melodies',mashup:'mashups'}
function fanPanel(f){
  $('fanName').textContent=f.name
  $('fanType').textContent=f.role+' · '+f.taste
  $('fav').textContent='Likes '+f.favorites.slice(0,2).map(k=>likes[k]||cues[k].toLowerCase()).join(' and ')+'.'
  $('move').textContent=f.recognition||f.activity+(f.kind?' · '+cues[f.kind]:f.half?' · Half time':'')
  $('dancing').style.width=f.energy+'%'
  for(const [i,id] of ['legAccent','armAccent','topAccent'].entries()){
    $(id).style.transform='scaleX('+clamp(f.accents?.[i]||0).toFixed(3)+')'
  }
}
function listenForStart(q,s,ds,t,n,dt){
  if(q.virtual&&s.lost&&recordingEnded()&&!document.querySelector('dialog[open]')&&!q.reconnecting){
    // The original USB stream is permanently ended. Re-arm only during
    // soundcheck, before any scoring, and keep the same venue and length.
    q.reconnecting=true
    queueMicrotask(async()=>{
      if(session!==q||!q.waiting)return
      const clips=!!q.replay
      await finish()
      if(page==='booking'&&!session&&!pending){
        if(clips)$('keepClips').checked=true
        await begin()
      }
    })
    return
  }
  if(q.waiting.read(s,dt)){
    q.waiting=null;q.started=n;q.time=q.lastSample=0
    beginSlot();lights.rack.controller.reset();render.reset();crowdInfo={};nextText=0
    $('forceStart').hidden=$('changeAudio').hidden=true;$('end').textContent='End set';$('tap').hidden=false
    if($('config').open)feedStatus()
    $('bonusGoal').hidden=!q.trial.key&&!q.task
    guide.reset(q);return
  }
  if(n<=nextText)return
  nextText=n+.12;hud(q,s,ds,0,n,'Listening',0)
  if(q.virtual){
    $('fill').style.width=Math.round(100*clamp((20*Math.log10(Math.max(.0001,s.level||0))+72)/72))+'%'
    $('clock').textContent=q.venue.name+'  ·  00:00'+(q.booked?' / '+stamp(q.duration):'')+'  ·  Paused'
    $('reaction').textContent=s.lost&&t>1.5?'Check audio':'Play your first track'
    $('floorCount').textContent=q.virtual+'  ·  '+(q.booked?'Score paused':'Free play')
    $('song').textContent=''
    $('signal').textContent=s.lost?(t>1.5?'Input lost':'Connecting…'):s.level>.0001?Math.round(20*Math.log10(s.level))+' dBFS':'Listening'
    $('moment').textContent=s.lost&&t>1.5?'Reconnect your master or change audio.':q.waiting.heard>0?'Music detected…':
      t>12?'Still quiet? Check the channel fader and master, or change audio.':'Bring up a track in VirtualDJ. The clock starts automatically.'
    return
  }
  $('clock').textContent=q.venue.name+'  /  Clock paused'
  $('reaction').textContent=s.lost?'Check input':'Ready when you are'
  $('floorCount').textContent=q.booked?q.minutes+' minute booking  ·  Score paused':'Free play  ·  Listening for audio'
  $('moment').textContent=q.waiting.hint(t,q.src,s)
  $('forceStart').disabled=!!s.lost
}
function handoff(q,n){
  pace.reset();q.warmup=false;q.started=n;q.time=q.lastSample=0
  q.replay?.capture(0,'opener');q.booth?.mark(0,'opener')
  beginSlot();render.opener(false);render.beginSlot()
  guestPanel.start(null);controllerUI.start(q.game);guide.reset(q)
  $('bonusGoal').hidden=!q.trial.key&&!q.task
  tapTempo=0;taps=[];nextText=0
}
function guestFrame(q,s,ds,t,n){
  const r=q.relay
  if(q.live)r.update({t,now:n,decks:ds,off:decks.silent(n),signal:hasSignal(s),match:guestEstimate()})
  else r.updateGame(guestState())
  if(n>nextText){
    nextText=n+.083;hud(q,s,ds,t,n,'Guest',r.bpm);guestPanel.draw(r)
    $('clock').textContent=q.venue.name+'  /  Warm-up  ·  Score paused'
    $('song').textContent=r.mode==='wait'?'Cue the guest mix on one deck':r.act.name+'  /  '+r.act.tracks[r.track]
    $('reaction').textContent=!s.pulse?'Soundcheck':crowdInfo.event&&crowdInfo.line?crowdInfo.event:crowdInfo.moving>roster*.57?'Floor is warm':'Opening set'
    $('signal').textContent='Energy '+Math.round(energy*100)+'%  ·  '+(s.lost?'Signal lost':s.level?Math.round(20*Math.log10(s.level))+' dBFS':'Waiting for music')
  }
  if(r.done)handoff(q,n)
  return r.drain()
}
function frame(paint=true,reschedule=paint){
  const n=now()
  city.listen()
  if(session?.player){
    const bus=session.player,state=bus.state
    if(paint)playerControls.paint(n)
    if(bus.error||session.closing||state.waiting>=0||state.hold||!state.ready){
      last=n
      if(bus.error&&!session.closing)finish()
      if(reschedule)requestAnimationFrame(()=>frame())
      return
    }
  }
  if(movie?.active()||(booth.current()||city.current())&&!session){
    last=n
    if(reschedule)requestAnimationFrame(()=>frame())
    return
  }
  if(!paint&&(!session?.coach||!needsSample(n-last,document.hidden)))return
  if(!paint&&lights.rack.visible())paint=true
  if(paint){
    const active=session||studio.active()||reads.active()||reel.active()
    const onStage=active||page==='editing'||lights.rack.visible()||document.body.classList.contains('clean')
    const rate=reel.active()||studio.active()||session&&screen===8?0:onStage?+cap.value:document.querySelector('dialog[open]')?12:30
    if(!pace.due(n,rate)){
      if(!active){
        if(reschedule)requestAnimationFrame(()=>frame())
        return
      }
      paint=false
    }
  }
  const dt=clamp(n-last,0,.25);last=n
  showConnections(n)
  if(midi.connected())monitor.update(n,audible())
  let lift=0,goal=.55,tempo=120,s=null,events=[],ended=false,guestFrameNow=false,audibleForPanel=[]
  const practice=reel.active()?reel.step(dt):reads.active()?reads.frame(n,dt,crowdInfo):studio.frame(n,dt,crowdInfo)
  if(practice){
    s=practice.s;tempo=practice.bpm;events=practice.events
    goal=practice.paused?0:s.energy
    beat=practice.c.a;body=beat/(tempo>151?2:1)
    lift=events.length?.81:0
  }else if(session){
    const q=session,t=q.player?q.player.state.t:q.live?n-q.started:audioTime()
    q.time=q.waiting?0:t
    const gap=Math.max(0,t-q.lastSample);q.lastSample=t
    guestFrameNow=q.warmup||!!q.waiting
    s=readAudio(t,dt,q.src,q.warmup?null:q.game)
    const live=q.live,ds=q.player?q.player.readDecks(n):live?audible():[],primary=ds.find(d=>d.get_bpm),clock=decks.clock
    audibleForPanel=ds
    if(q.player){s.events=q.player.drain();s.board=playerControls.feed();s.cue=ds.map(d=>d.get_title).join(' + ')||q.player.run.name}
    else if(live)s.board=consoleFeed.live(n,ds)
    else if(s.layers)s.board=boothFeed(s.layers.x,!s.layers.bass&&!s.layers.breaking,s.layers.bass&&!s.layers.breaking)
    else if(q.warmup&&q.game){
      const g=guestState()
      s.board=boothFeed(g.share,!g.swapped,g.swapped)
    }
    let kind=s.kind
    if(q.warmup&&q.game){
      tempo=q.relay.bpm;beat=guestState().beat;body=beat;kind='Guest mix'
    }else if(q.src==='demo'||q.game){
      tempo=q.game?.bpm||120;beat=t*tempo/60;body=beat/(tempo>151?2:1)
    }else if(q.player){
      const track=primary?.get_bpm?primary:null
      tempo=track?.get_bpm||s.bpm||rate
      kind=track?'Set grid':s.kind
      if(track&&Number.isFinite(track.get_beatpos)){
        const phase=track.get_beatpos-beat
        beat+=(phase-Math.round(phase))*.22
      }
    }else if(live&&n-clock.at<1.65){
      kind='OS2L';tempo=clock.bpm
      const phase=(n-clock.at)*tempo/60
      beat+=(phase-beat-Math.round(phase-beat))*.29
    }else if(primary?.get_bpm>0){
      tempo=+primary.get_bpm;kind='Deck'
      if(Number.isFinite(primary.get_beatpos)){
        const phase=primary.get_beatpos+(n-primary.at)*tempo/60
        beat+=(phase-beat-Math.round(phase-beat))*.16
      }
    }else if(tapTempo&&n-taps.at(-1)<45){tempo=tapTempo;kind='Tapped'}
    else {tempo=s.bpm||rate;if(s.onset&&s.bpm)beat+=(Math.round(beat)-beat)*.19}
    if(q.waiting){
      goal=s.energy;listenForStart(q,s,ds,t,n,dt)
    }else if(q.warmup){
      events=guestFrame(q,s,ds,t,n);goal=s.energy;lift=events.length?.85:0
      if(q.warmup&&live&&q.relay.sound&&!q.relay.ended&&(kind==='Estimated'||kind==='Listening')){
        tempo=q.relay.bpm
        const phase=q.relay.beat-dt*tempo/60
        beat+=(phase-beat-Math.round(phase-beat))*.21
      }
    }else{
    if(gap>.3)q.log.update(t,gap-.3,{lost:true})
    if(!q.player||gap>0)q.log.update(t,Math.min(.3,gap),s,ds)
    if(s.listening)s.response=q.log.frame
    if((live||q.player)&&s.pulse&&!s.lost){
      q.trial.observe(ds,q.log)
      q.storyCue?.observe(ds,q.log)
    }
    q.follow?.hear(t,hasSignal(s),ds)
    q.onAirRecords?.hear(t,hasSignal(s),ds)
    if(q.arc&&!s.lost&&q.log.time>0)q.arc.measure(t,Math.min(.3,gap),s.energy)
    events=q.log.drain();goal=s.energy;lift=q.log.lift
    if(q.replay)for(const e of events)q.replay.capture(t,e.kind)
    if(q.coach){q.coach.step(t,n,s,ds,events,tempo,kind);guide.display(q,t,s,ds)}
    if(q.listeners)s.recognition=q.listeners.hear(t,s.pulse&&!s.lost,ds,events)
    // A hello is purely visual. Keep it out of the musical event stream.
    if(q.arrivals.length&&s.pulse&&!s.lost){
      q.doorAt??=t
      const elapsed=t-q.doorAt
      if(elapsed>=1.5&&elapsed<7){
        s={...s,arrival:{friends:q.arrivals,elapsed:elapsed-1.5}}
      }
    }
    if(q.game)controllerUI.update(t)
    if(n>nextText){nextText=n+.11;hud(q,s,ds,t,n,kind,tempo)}
    q.boothClock=kind
    ended=q.player?q.player.state.ended:(q.booked||q.game||q.src==='demo')&&t>=q.duration
    }
  }else if(screen===8){
    goal=.23
  }else{
    s=demo(n);events=rehearsalCues(n-dt,n);goal=s.energy;lift=Math.max(0,1-Math.abs(n%32-19)/2)*.55
  }
  if(!practice&&session?.src!=='demo'&&!session?.game){
    rate=tempo;beat+=dt*tempo/60
    const speed=tempo>151?2:1
    body+=dt*tempo/60/speed
    const phase=beat-body*speed
    body+=(phase-Math.round(phase))*.18/speed
  }
  energy+=(goal-energy)*(1-Math.exp(-dt*3))
  const visibleEvents=pace.lights(n,paint,events,dt)
  if(paint){
    if(!reel.active())lens.direct(beat,energy,visibleEvents,!!s?.pulse&&!s.lost&&!session?.waiting,crowdInfo.circle)
    lights.rack.label.set(recordOnAir(career,session,audibleForPanel,hasSignal(s)),beat)
    gestures.enable(session)
    crowdInfo=render.draw(beat,body,energy,lift,n,dt,tempo,s,events,visibleEvents,pace.elapsed)
    gestures.paint(crowdInfo.call,body,s)
    lens.expose();output.draw(n);reel.draw(n)
  }else crowdInfo=render.listen(body,energy,dt,tempo,s,events)
  if(session?.src==='demo'||session?.src==='arcade')hearFloor(s?.pulse&&!s.lost,events,crowdInfo,body,tempo)
  if(session?.coach)mini.update(n,session,s,audibleForPanel,energy,crowdInfo.moving,roster)
  if(session&&!guestFrameNow){
    const q=session,moving=crowdInfo.moving/Math.max(1,roster)
    if(q.awards){
      const prior=q.awards.tips
      q.awards.step(q.time,s,audibleForPanel,events,moving,()=>q.log.grade().score,n,!q.player||q.player.performed)
      if(q.awards.tips>prior){collectTips(career,q.awards.tips-prior);save()}
      cheers.draw(q)
    }
    q.booth?.sample(q.time,n,s,audibleForPanel,events,tempo,q.boothClock,moving,beat)
    q.timeline.add(q.time,energy,moving,!s.lost,crowdInfo.byTaste)
    if(q.trial.key||q.task){
      const moves=q.game?s.events||[]:s.lost?[{kind:'lost'}]:events
      if(q.trial.key)q.trial.update(q.time,dt,tempo,moves,moving,s.pulse&&!s.lost)
      const extra=q.storyCue
      if(extra?.key)extra.update(q.time,dt,tempo,moves,moving,s.pulse&&!s.lost)
      const line=extra?.key?regulars[chapters[q.id].person].name+' · '+extra.label:q.task
      const label=q.trial.key&&extra?.key===q.trial.key?line:[q.trial.label,line].filter(Boolean).join('  /  ')
      if($('bonusGoal').textContent!==label)$('bonusGoal').textContent=label
    }
  }
  const guests=s?.arrival?.friends
  const recall=session&&(crowdInfo.recognition||(guests&&cam!==6?
    {key:guests[0],copy:guests.map(k=>regulars[k].name).join(' + ')+(guests.length===1?' is here':' are here')}:null))
  if(recall){
    if($('fanHello').dataset.id!==recall.key||$('fanHello').hidden||$('fanHello').dataset.message!==recall.copy){
      $('fanHello').dataset.message=recall.copy
      $('fanHello').dataset.id=recall.key;$('fanHello').textContent=recall.copy+'  ·  Fan cam ↗'
      $('fanHello').hidden=false
    }
  }else if(session&&crowdInfo.circle&&crowdInfo.circle.age<12&&cam!==4&&!guestFrameNow){
    const c=crowdInfo.circle
    if($('fanHello').dataset.id!=='circle'||$('fanHello').hidden){
      $('fanHello').dataset.id='circle'
      $('fanHello').textContent=c.name+' · '+cues[c.kind]+' · Dance circle ↗'
      $('fanHello').hidden=false
    }
  }else if(!$('fanHello').hidden)$('fanHello').hidden=true
  if(crowdInfo.focus&&n>nextFan){nextFan=n+.137;fanPanel(crowdInfo.focus)}
  if(ended)finish()
  if(reschedule)requestAnimationFrame(()=>frame())
}
frame()
