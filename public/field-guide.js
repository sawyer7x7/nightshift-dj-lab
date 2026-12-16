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
  ['Night Line',[['WASD / arrows','Walk · hold Shift to run'],['E','Meet or enter'],['G','Dance'],['R','Street radio'],['M / T','City map / tape'],['C','Change view']]],
  ['Booth replay',[['← →','Step a bar or two seconds'],['M','Tag to retry'],['Shift + M','Tag to keep'],['Space','Answer in Listen first']]],
  ['Set builder · Play here',[['Q','Ride fader'],['W','Trade bass'],['E','Carry or release hook'],['R','Cut'],['F / S','Start / Sync'],['[ ]','Nudge 0.05 beat'],['Z / X','Hooks A / B'],['U','Cue both / master'],[', .','Crossfader'],['Space','Pause practice']]],
  ['Live B2B · closer',[['B','Start a blend count'],['M','Mark your bass trade']]],
  ['Desktop decks',[['A / D','Play left / right'],['Q / E','Return to cue'],['S / F','Sync left / right'],['Z / X','Cut bass'],['W','Swap bass'],['U / I','Headphone cue'],['L','Split cue'],['O','Hide tempo, count and waveforms'],['N','Mark a moment'],[', .','Move fader'],['M / R','Change view / gear'],['K','Next three tracks'],['Pin','Favorite controls on both decks'],['Tab','Reveal hidden tools'],['Shift + V','Performance · Esc to return'],['Space','Pause set']]],
  ['Read the floor',[['Z X C','Private cue 1, 2 or 3'],['Space','Pause or resume'],['Enter','Play selected take'],['Esc','All requests']]]
]
const pages=['Start here','Practice path','VirtualDJ','Controls']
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
      const last=s.journal[0]
      area.append(cards,last?
        group('bookNext',copy('Last take · '+rooms[last.room].name,byLesson[last.focus].transfer),link(byLesson[last.focus].name,'lab',last.focus)):
        group('bookNext',copy('Playing with a guest?','Try a three-track opener and mix out of the last record, in the game or on your decks.'),link('Back-to-back','guest')))
      area.append(group('bookNext',copy('Mix without hardware','Start in Mix. Count to 16 twice. Trade the bass on one. M shows the detailed controls.'),link('Desktop decks','club')))
      area.append(group('bookNext',copy('Try a short set','Choose Try a short set → Play here. Blend three originals, inspect your fader moves and replay one change.'),link('Set builder','set')))
      area.append(group('bookNext',copy('Hear the switch','In Mix journal, open Booth replay → Try Trade places. Spot the bass exchange by ear and compare both decks.'),link('Mix journal','journal')))
      area.append(group('bookNext',copy('Collect the city','Walk to Zig or use the map. Earn eight parts by ear, then arrange your own four-bar loops into a practice track.'),link('Explore city','city')))
      area.append(group('bookNext',copy('Meet a regular','Take two return dates in one room. Choose what to play and keep the signed postcard.'),link('Guestbook','people')))
      area.append(group('bookNext',copy('Make a record','Write a hook. Leave eight bars for the next DJ, then rehearse it in Mix room or press a demo for your gigs. Open Video to cut a music video by phrase.'),link('Records','record')))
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
      area.append(group('bookSetup',
        copy('01  /  Get the master only','Play a record in VirtualDJ. Try window audio first. For ASIO or silent capture, use a clean record feed. On Windows you can also enable the optional Nightshift Master add-on on the master bus, then choose Use Master FX. Check that cue and talkback stay out.'),
        copy('02  /  Add deck context','In Inputs, choose OSC or Master FX beta 2. Try Guided deck check to verify titles, tempo and on-air changes. Use MIDI only if the FLX10 can share. Leave your mapping in place.'),
        copy('03  /  Try a short take','Choose a room, press Start and select only the VirtualDJ window with audio, or your tested live input. The clock waits for music. Use Mini above your decks, or play a recording.'),
        copy('04  /  Listen back','Set the first beat with B and mark a handoff with M. For live replay, enable short replays in Inputs before starting. Clips clear when you close the report.')))
      area.append(group('bookLinks',link('Inputs','config',null,true),link('Window','window'),link('Live input','live'),link('Recording','file'),link('B2B','guest')))
      area.append(el('p','Tempo, energy and simulated crowd reactions are coaching estimates. Check the sound in your headphones.','bookIntro'))
    }
    function controls(){
      const groups=group('bookKeys')
      const first=mode==='club'?keys.findIndex(k=>k[0]==='Desktop decks'):mode==='reads'?keys.length-1:mode==='liveGuest'?5:mode==='mix'?3:mode==='guest'?4:mode==='game'?2:0
      for(const [title,data] of [keys[first],...keys.filter((v,i)=>i!==first)]){
        const cell=group('bookMap',el('small',title))
        for(const [k,name] of data)cell.append(group('',el('kbd',k),el('span',name)))
        groups.append(cell)
      }
      area.append(groups,el('p','Press ? for this guide. Keyboard shortcuts work when this window has focus. The top volume controls game playback. Optional crowd sound is under Inputs. In a gig, press J for an unscored eight-count gesture. See what the room does on five. Try the moves in Customize → Artist.','bookIntro'))
    }
    function show(i){
      if(!run)selected=i
      for(const [n,b] of [...nav.children].entries())b.setAttribute('aria-pressed',i===n)
      area.replaceChildren()
      ;[start,path,inputs,controls][i]()
      panel.scrollTop=0
    }
    for(const [i,label] of pages.entries())nav.append(action(label,()=>show(i)))
    show(initial);panel.showModal()
    panel.scrollTop=0
  }
  $('brand').onclick=()=>open()
  return {open,close:()=>panel.close()}
}
