import {drills} from './club-lessons.js'
import {$,button,el,group} from './ui.js'
import {tracks,match,fmtTime} from './club-crate.js'
import {diagram,jacket} from './club-art.js'
import {modal,labeled,selectBox,openCrate} from './club-library.js'
import {ClubSession} from './club-live.js'
import {takesFor} from './club-notes.js'
import {rooms} from './engine.js'
import {saveAs} from './set-tools.js'

export function saveBooth(options){
  const {rig,view,pair}=options
  try{localStorage.setItem('nightshift.club.v1',JSON.stringify({rig,view,pair}))}catch{}
}
export function openBooth({room,paid,minutes,unlocked,style,launch,pair,held,drill}){
  if($('clubSetup'))return
  const box=modal('clubSetup','Desktop decks')
  let saved
  try{saved=JSON.parse(localStorage.getItem('nightshift.club.v1'))}catch{}
  const picks=pair?.slice()||(Array.isArray(saved?.pair)&&saved.pair.length===2&&saved.pair.every(k=>Number.isInteger(k)&&tracks[k])?saved.pair:[12,13])
  let rig=saved?.rig==='club'?'club':'four'
  const heading=group('cbTop',group('',el('div','NIGHTSHIFT   /   PRACTICE & CAREER','caption'),el('h2','Desktop decks')),
    el('span','Mouse + keyboard   ·   No hardware needed','cbIntro'))
  const models=group('cbModels')
  const buttons=[]
  for(const [key,name,description] of [['four','Four • Controller','FLX10 style  /  Dual layers, RGB performance pads'],['club','Link • Club players','CDJ style  /  Deck screens, cue bank, separate mixer']]){
    const b=button('',()=>{rig=key;paint()})
    b.id=key==='club'?'clubPlayers':'clubFour'
    b.append(diagram(key==='club'),group('',el('strong',name),el('small',description)),el('span','✓','cbTick'))
    buttons.push(b);models.append(b)
  }
  const lesson=selectBox('clubLesson',[['','Free mix'],...Object.entries(drills).map(([key,d])=>[key,d.name])],drill||'')
  lesson.setAttribute('aria-label','Optional practice drill')
  const play=selectBox('clubFormat',[[0,'Free play'],[1,'Career gig']],paid?1:0)
  const venue=selectBox('clubRoom',rooms.map((r,i)=>[i,'0'+(i+1)+' · '+r.name]),room)
  const time=selectBox('clubMinutes',[[2,'2 min sprint'],[10,'10 minutes'],[30,'30 minutes'],[60,'60 minutes']],minutes)
  const view=selectBox('clubView',[['rig','Detailed gear'],['mix','Large mix']],saved?.view==='mix'?'mix':'rig')
  const mode=selectBox('clubStyle',[['open','Open format'],['blend','Long blends']],style)
  const tape=el('input');tape.type='checkbox';tape.id='clubTape'
  const record=el('label','','cbRecord')
  record.append(tape,document.createTextNode('Record master WAV'))
  const fields=group('cbSettings',labeled('Session',play),labeled('Venue',venue),labeled('Length',time),labeled('Scoring',mode),labeled('Start in',view))
  const crate=group('cbPair')
  const guide=el('p','','cbAdvice')
  const terms=el('p','','cbAdvice')
  const start=button('Enter booth  ↗',()=>{
    const options={rig,pair:picks,drill:lesson.value,view:view.value,paid:!!+play.value,room:+venue.value,minutes:+time.value,tape:tape.checked,style:mode.value}
    saveBooth(options);box.close();launch(new ClubSession(options))
  },'primary')
  start.id='clubStart'
  const pairTitle=group('cbPairTitle',el('strong','Opening pair'),el('span','30 originals  ·  Choose a track to change it'),group('cbDrillPick',el('small','Optional drill'),lesson))
  const actions=group('cbActions',terms,record,start)
  function paint(){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String((rig==='club')===!!i)))
    const scored=!!+play.value
    for(const o of venue.options)o.disabled=scored&&+o.value>unlocked
    if(scored&&+venue.value>unlocked)venue.value=unlocked
    time.options[0].disabled=scored
    if(scored&&+time.value<10)time.value=10
    if(!time.value)time.value=paid?10:2
    const needed=takesFor(+time.value)
    const r=rooms[+venue.value]
    const date=held&&scored&&(held.room!==+venue.value||held.partner)?' This gig releases the reserved date for '+held.name+'.':''
    terms.textContent=(scored?'Finish with steady music and '+needed+' handoffs. '+r.pass+' points for rebooking.':'All rooms open. End anytime for promoter notes.')+date
    start.textContent=scored?'Enter gig  ↗':'Enter booth  ↗'
    crate.replaceChildren()
    picks.forEach((id,i)=>{
      const s=tracks[id]
      const b=button('',()=>openCrate({deck:i,from:picks[1-i],selected:id,choose:cut=>{picks[i]=cut;lesson.value='';paint()}}),'cbPick')
      b.id='clubPick'+i
      b.append(jacket(s),group('cbArtist',el('small','DECK '+(i+1)+'  /  '+s.genre),el('strong',s.title),el('small',s.artist+'   ·   '+fmtTime(s.seconds))),
        group('cbTempo',el('b',s.bpm+' BPM'),el('small',s.key+'  /  '+s.code)),el('span','↗','cbSwap'))
      crate.append(b)
    })
    const fit=match(tracks[picks[0]],tracks[picks[1]])
    const tip=picks[0]===picks[1]?'Double up for juggling. Load a different record to earn a handoff.':
      fit.factor!==1&&fit.close?'Half-time pair. Count the slower kick against every other beat of the faster track.':
      fit.close&&fit.related?'Blend pair. Start deck 1, sync 2, then bring in the second rhythm with the crossfader.':
      fit.close?'Rhythm pair. Trim a melody on one deck to make space before the two leads overlap.':
      'Open-format cut. Try an echo on the outgoing deck and start the next song on the one.'
    const picked=drills[lesson.value]
    guide.textContent=picked?picked.tip+'   ·   Follow the highlighted controls. Your score stays independent.':tip
    guide.classList.toggle('cbAdviceLit',!!picked)
  }
  lesson.onchange=()=>{
    const pick=drills[lesson.value]
    if(pick){picks.splice(0,2,...pick.pair);mode.value=lesson.value==='long'?'blend':'open'}
    paint()
  }
  play.onchange=venue.onchange=time.onchange=paint
  paint();box.append(heading,models,fields,pairTitle,crate,guide,actions);box.showModal()
  start.focus({preventScroll:true})
}
export function clubResult(report,open,jump){
  const {done,attempts,required,file,notes,clipping,error}=report
  const name=done+' handoff'+(done===1?'':'s')+(required?'   /   '+required+' needed':'')+'   ·   Desktop decks'
  const lines=[name]
  const head=group('runReceipt',el('strong',name))
  if(file){
    const save=button('Save my mix · WAV',()=>saveAs(file.name,file),'setAccent')
    save.id='clubSave';head.append(save)
  }
  head.append(button('Back to booth',()=>open(report.options.pair,report.options.drill)))
  const list=group('runResults',head)
  if(report.lesson){
    const l=report.lesson
    const caption=l.name+'   /   '+l.progress+' of '+l.total+' steps'
    lines.push(caption,l.advice)
    const links=group('runResultLinks',button('Try drill again',()=>open(drills[l.kind].pair,l.kind)))
    if(file&&jump&&l.steps.length)links.append(button('Last step',()=>jump(l.steps.at(-1).t,l.steps.at(-1).name)))
    list.append(group('runResult',group('',el('b',caption),el('p',l.advice)),links))
    for(const step of l.steps)lines.push(fmtTime(step.t)+'   ·   '+step.name)
  }
  if(error)list.append(el('p',error))
  if(clipping>1){
    const warning='The master hit the limiter for about '+Math.round(clipping)+' seconds. Pull down the trim on both channels and leave headroom for the next blend.'
    lines.push(warning);list.append(el('p',warning))
  }
  if(!attempts)list.append(el('p','For a handoff, let a different track lead for two seconds. Keep any silence under 2.6 seconds.'))
  for(const note of notes){
    const tag=fmtTime(note.t)+'   ·   '+tracks[note.from].title+' → '+tracks[note.to].title+'   /   '+note.section
    const links=group('runResultLinks')
    if(file&&jump)links.append(button('Listen',()=>jump(note.t,note.copy)))
    links.append(button('Practice pair',()=>open([note.from,note.to])))
    list.append(group('runResult',group('',el('b',tag),el('p',note.copy)),links))
    lines.push(tag+'   ·   '+note.copy)
  }
  $('study').prepend(list)
  return lines
}
