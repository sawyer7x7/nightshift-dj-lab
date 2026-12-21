import {$,button,group,el,icon} from './ui.js'
import {byLesson} from './lessons.js'
import {status,teachers} from './workshops.js'
import {regulars} from './regulars.js'
import {rooms} from './engine.js'
import {pads} from './arcade.js'
const lessons=[
  ['phase','drift','Long blends','Lock the kicks, then listen for drift over eight bars.'],
  ['phrase','bass','Clean handoffs','Find a phrase downbeat and give the incoming record the low end.'],
  ['level','stems','Mashups','Match levels before trying a vocal over a different backing.'],
  ['release','half','Open format','Hold the count through a breakdown, then switch the feel.']
]
const accent=['#cef85a','#8ceee4','#ffa1d6','#baafff']
const keys=[
  ['Live & recordings',[['C','Mix coach'],['B','Set bar one'],['M','Mark a moment'],['T','Tap the pulse']]],
  ['View',[['1–9','Pick an angle'],['0','Auto director'],['7 · ← →','Meet a fan'],['V','Full body in fan cam'],['9','Deck cam'],['P','Photo'],['H','Hide controls'],['L','Venue lighting desk'],['Shift + 1–4','Hold lighting cue'],['Shift + 0','Resume lighting plan'],['J','Crowd gestures'],['Shift + 5–8','Clap, wave, sing back, get low']]],
  ['Playable gigs',pads.map(([,key,name])=>[key,name]).concat([[' , . ','Freestyle fader']])],
  ['Mix room',[['B / M','Cue both / master'],['J / K','Nudge B'],['W','Trade the lows'],['Z / X','Hooks A / B'],[', .','Crossfader'],['Esc','Finish practice']]],
  ['Playable B2B',[['Q','Eight-bar blend'],['W','Trade the lows'],['R','Cut across'],[', .','Blend manually']]],
  ['Night Line',[['WASD / arrows','Walk · hold Shift to run'],['E','Meet or enter'],['1 / 2','Reply or cue the next sound'],['G','Dance'],['R / X','Street radio on or off / skip track'],['N','Tonight’s invitation'],['Space','Clap, take a photo or skip a walk'],['M / T','City map / tape'],['C','Change view']]],
  ['Booth replay',[['← →','Step a bar or two seconds'],['M','Tag to retry'],['Shift + M','Tag to keep'],['Space','Answer in Listen first']]],
  ['Set builder · Play here',[['Q','Ride fader'],['W','Trade bass'],['E','Carry or release hook'],['R','Cut'],['F / S','Start / Sync'],['[ ]','Nudge 0.05 beat'],['Z / X','Hooks A / B'],['U','Cue both / master'],[', .','Crossfader'],['Space','Pause practice']]],
  ['Live B2B · closer',[['B','Start a blend count'],['M','Mark your bass trade']]],
  ['Desktop decks',[['A / D','Play left / right'],['Q / E','Return to cue'],['S / F','Sync left / right'],['Z / X','Cut bass'],['W','Swap bass'],['U / I','Headphone cue'],['L','Split cue'],['O','Hide tempo, count and waveforms'],['N','Mark a moment'],[', .','Move fader'],['M / R','Change view / gear'],['K','Next three tracks'],['Pin','Favorite controls on both decks'],['Tab','Reveal hidden tools'],['Shift + V','Performance · Esc to return'],['Space','Pause set']]],
  ['Read the floor',[['Z X C','Private cue 1, 2 or 3'],['Space','Pause or resume'],['Enter','Play selected take'],['Esc','All requests']]]
]
const pages=['Start here','Practice path','VirtualDJ','Controls','Systems']
function action(label,fn,cls=''){const b=button(label,fn,cls);b.type='button';return b}
const copy=(title,line)=>group('guideBlurb',el('strong',title),el('p',line))
export function fieldGuide({s,state,launch}){
  const panel=$('handbook')
  let selected=0
  function open(section){
    const {busy,run,mode}=state()
    const blocked=busy||run
    const initial=section??(run?3:selected)
    const close=action('×',()=>panel.close(),'x')
    close.setAttribute('aria-label','Close field guide')
    const header=group('bookTop',group('',el('div','Nightshift  /  Field guide','caption'),el('h2','Find your groove')),close)
    const nav=group('bookPages'),area=group('bookPage')
    panel.replaceChildren(header,nav,area)
    if(run)panel.append(el('div','The music keeps playing. Press Esc to return to the booth.','bookLive'))
    else if(busy)panel.append(el('div','Return home or to the gig menu to launch an activity.','bookLive'))
    function jump(id,value){
      if(blocked)return
      panel.close()
      launch(id,value)
    }
    function link(label,id,value,main=false){
      const b=action(label+' ↗',()=>jump(id,value),main?'primary':'')
      b.disabled=!!blocked;b.dataset.task=id
      return b
    }
    function tile(i,glyph,name,description,cta,id){
      const b=action('',()=>id==='setup'?show(2):jump(id),'bookTile')
      b.style.setProperty('--bookAccent',accent[i]);b.dataset.task=id
      b.disabled=id!=='setup'&&!!blocked
      b.append(icon(glyph),copy(name,description),el('span',cta+' ↗'))
      return b
    }
    function start(){
      const cards=group('bookTiles',
        tile(0,'vinyl','See a set','Hear a 32-second groove. Watch the crowd from the stage, floor or booth.','Soundcheck','demo'),
        tile(1,'learn','Learn a move','Compare two mixes by ear. Repair the weaker one, then try it on two decks.','Cue Lab','lab'),
        tile(2,'deck','Bring your music','Check your master feed and practice a set at any venue with your FLX10.','Connect VirtualDJ','setup'),
        tile(3,'date','Build a career','Start at home. Earn repeat bookings, meet the regulars and unlock eight venues.','Tour book','tour'))
      area.append(cards)
      const last=s.journal[0]
      if(last)area.append(group('bookNext',copy('Last take · '+rooms[last.room].name,byLesson[last.focus].transfer),link(byLesson[last.focus].name,'lab',last.focus)))
      const shelf=(title,rows)=>{
        const list=el('details','','bookShelf')
        list.name='guideTopic'
        list.append(el('summary',title))
        for(const [label,id,body] of rows)list.append(group('bookNext',el('p',body),link(label,id)))
        area.append(list)
      }
      shelf('Mixing tools & B2B',[
        ['Desktop decks','club','Count to 16 twice. Trade the bass on one. M opens the controller.'],
        ['Back-to-back','guest','Mix out of a guest’s third track in the game or on your decks.'],
        ['Set builder','set','Choose Try a short set → Play here. Blend three originals and inspect your fader moves.'],
        ['Mix journal','journal','Open Booth replay → Try Trade places. Listen for the bass swap.']
      ])
      shelf('City, friends & records',[
        ['Explore city','city','Tap a name or open Tonight. Play a career gig to advance the night. Three chats unlock a street show.'],
        ['Friends','pals','Pick a friend to catch up, revisit a chat or play a street show.'],
        ['Guestbook','people','Play two return dates at one venue to work toward a signed postcard.'],
        ['Records','record','Choose a booth track, try Long blend, then Save & mix.']
      ])
    }
    function path(){
      area.append(el('p','Start with four single clips in Cue Lab’s warm-up, or pick a skill here. Correct an ear test, practice in the booth, then answer your mentor to collect a signed slipmat.','bookIntro'))
      const grid=group('bookTiles')
      for(const [i,[a,b,title,line]] of lessons.entries()){
        const cell=group('bookStep',el('small','0'+(i+1)+' / '+title),el('p',line))
        cell.style.setProperty('--bookAccent',accent[i])
        for(const id of [a,b]){
          const st=status(s,id),name=regulars[teachers[id].mentor].name
          const next=st.signed?'Signed ✓':st.ready?'Ask '+name:st.ear?'Try it':'Listen'
          const b=action('',()=>jump(st.ear?'mentor':'lab',id),'bookSkill')
          b.disabled=!!blocked;b.dataset.skill=id
          b.append(el('span',byLesson[id].name),el('strong',next+' ↗'))
          cell.append(b)
        }
        grid.append(cell)
      }
      area.append(grid,group('bookLinks',link('Read the floor','reads'),link('Set builder','set'),link('Mix journal','journal'),link('Mix room','studio'),link('Workshops','mentor')))
    }
    function inputs(){
      const desktop=navigator.userAgent.includes('Electron/')
      area.append(group('bookSetup',
        copy('01  /  VirtualDJ','At a booking, choose VirtualDJ → Start gig. Allow audio if asked. Play the first track on the master to start the clock.'),
        copy('02  /  Music',desktop?'The game looks for Master FX or the FLX10 recording input. Check that cue and talkback stay out.':'Allow audio and list devices in Music if the FLX10 is hidden. You can also share the DJ window with audio.'),
        copy('03  /  Extra controls','Deck data and MIDI are optional. Press B on beat one and M at a handoff.'),
        copy('04  /  Listen back','Enable short replays under Inputs → Music before playing. Clips clear when you close the report.')))
      const links=group('bookLinks',link('VirtualDJ','vdj'),link('Inputs','config',null,true))
      if(!desktop)links.append(link('Window','window'))
      links.append(link('Live input','live'),link('Recording','file'),link('B2B','guest'))
      area.append(links,el('p','Tempo, energy and crowd reactions are estimates. Trust your ears.','bookIntro'))
    }
    function controls(){
      const first={club:'Desktop decks',reads:'Read the floor',liveGuest:'Live B2B · closer',mix:'Mix room',guest:'Playable B2B',game:'Playable gigs'}[mode]||'Live & recordings'
      const page=group('bookMap'),topic=el('select')
      topic.id='keyTopic'
      const title=el('label','Controls for')
      title.htmlFor=topic.id
      keys.forEach(([name])=>topic.add(new Option(name,name)))
      topic.value=first
      topic.onchange=()=>{
        const [,data]=keys[topic.selectedIndex]
        page.classList.toggle('keyColumns',data.length>6)
        page.replaceChildren(...data.map(([key,name])=>group('',el('kbd',key),el('span',name))))
      }
      topic.onchange()
      area.append(group('bookFilter',title,topic),page,
        el('p','Press ? for this guide. Esc returns to the game. Crowd volume is in Inputs → Game.','bookIntro'))
    }
    function map(){
      const diagram=el('nightshift-map')
      area.append(diagram)
      import('./systems.js').catch(()=>diagram.replaceWith(el('p','Reopen the game to load the systems map.')))
    }
    function show(i){
      if(!run)selected=i
      panel.classList.toggle('withSystems',i===4)
      header.querySelector('h2').textContent=i===4?'Where the music goes':'Find your groove'
      for(const [n,b] of [...nav.children].entries())b.setAttribute('aria-pressed',i===n)
      area.replaceChildren()
      ;[start,path,inputs,controls,map][i]()
      panel.scrollTop=0
    }
    for(const [i,label] of pages.entries())nav.append(action(label,()=>show(i)))
    show(initial);panel.showModal()
    panel.scrollTop=0
  }
  $('brand').onclick=()=>open()
  return {open,close:()=>panel.close()}
}
