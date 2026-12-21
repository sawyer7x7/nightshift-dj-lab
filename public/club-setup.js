import {times,setTimes} from './set-times.js'
import {rememberPair,recallPair} from './club-shelf.js'
import {drills} from './club-lessons.js'
import {$,button,el,group} from './ui.js'
import {tracks,match,fmtTime} from './club-crate.js'
import {diagram,jacket,mixDiagram} from './club-art.js'
import {modal,labeled,selectBox,openCrate} from './club-library.js'
import {ClubSession} from './club-live.js'
import {takesFor} from './club-notes.js'
import {rooms} from './engine.js'
import {venueChoices} from './side-stages.js'
import {saveAs} from './set-tools.js'

export function saveBooth(options){
  const {rig,view,pair}=options
  try{localStorage.setItem('nightshift.club.v1',JSON.stringify({rig,view,pair:rememberPair(pair),compact:1}))}catch{}
}
export function openBooth({room,sideKey='',paid,lengths=setTimes(),lengthChanged,unlocked,payAt,style,launch,pair,held,drill}){
  if($('clubSetup'))return
  const box=modal('clubSetup','Desktop decks')
  let saved
  try{saved=JSON.parse(localStorage.getItem('nightshift.club.v1'))}catch{}
  const picks=pair?.slice()||recallPair(saved?.pair)
  let rig=saved?.rig==='club'?'club':'four'
  let view=saved?.compact&&saved?.view==='rig'?'rig':'mix'
  const heading=group('cbTop',el('h2','Desktop decks'))
  const models=group('cbModels')
  models.setAttribute('aria-label','Deck layout')
  const buttons=[]
  for(const [key,id,name,tip] of [
    ['mix','clubMix','Mix','Large waveforms and essential controls · M'],
    ['four','clubFour','Controller','Four channels, two deck layers and RGB pads'],
    ['club','clubPlayers','Club players','Separate players and a four-channel mixer']]){
    const b=button('',()=>{
      view=key==='mix'?'mix':'rig'
      if(view==='rig')rig=key
      paint()
    })
    b.id=id;b.dataset.layout=key;b.title=tip
    b.append(key==='mix'?mixDiagram():diagram(key==='club'),el('strong',name),el('span','✓','cbTick'))
    buttons.push(b);models.append(b)
  }
  const lesson=selectBox('clubLesson',[['','Free mix'],...Object.entries(drills).map(([key,d])=>[key,d.name])],drill||'')
  lesson.setAttribute('aria-label','Optional practice drill')
  const play=selectBox('clubFormat',[[0,'Free play'],[1,'Career gig']],paid?1:0)
  play.setAttribute('aria-label','Session')
  heading.append(play)
  const places=venueChoices(rooms)
  const selected=places.findIndex(r=>r.venue===room&&r.key===sideKey)
  const venue=selectBox('clubRoom',places.map((r,i)=>[i,r.name]),selected<0?room:selected)
  const time=selectBox('clubMinutes',times.map(n=>[n,n+' min']),lengths.get(paid,drill))
  const mode=selectBox('clubStyle',[['open','Open format'],['blend','Long blends']],style)
  const tape=el('input');tape.type='checkbox';tape.id='clubTape'
  const record=el('label','','cbRecord')
  record.append(tape,document.createTextNode('Record WAV'))
  const fields=group('cbSettings',labeled('Venue',venue),labeled('Time',time),labeled('Scoring',mode),labeled('Practice',lesson))
  const crate=group('cbPair')
  const guide=el('p','','cbAdvice')
  const terms=el('p','','cbAdvice')
  const start=button('Enter booth  ↗',()=>{
    const {venue:room,key:sideKey}=places[+venue.value]
    const options={rig,pair:picks,drill:lesson.value,view,paid:!!+play.value,room,sideKey,minutes:+time.value,tape:tape.checked,style:mode.value}
    lengths.set(options.paid,options.drill,options.minutes)
    saveBooth(options);box.close();launch(new ClubSession(options))
  },'primary')
  start.id='clubStart'
  const pairTitle=group('cbPairTitle',el('strong','Tracks'),el('span',tracks.length+' in crate'))
  const actions=group('cbActions',terms,record,start)
  function paint(){
    buttons.forEach(b=>b.setAttribute('aria-pressed',String((view==='mix'?view:rig)===b.dataset.layout)))
    const scored=!!+play.value
    for(const o of venue.options)o.disabled=scored&&places[+o.value].venue>unlocked
    if(scored&&places[+venue.value].venue>unlocked)venue.value=unlocked
    time.options[0].disabled=scored
    time.value=lengths.get(scored,lesson.value)
    const needed=takesFor(+time.value)
    const id=places[+venue.value].venue,r=rooms[id]
    const date=held&&scored&&(held.room!==id||held.partner)?' · Releases '+held.name+' reservation':''
    const base=payAt?.(id,+time.value)
    terms.textContent=scored?(base?base+'  ·  ':'')+'5 min + '+r.pass+' pts + 1 handoff · '+needed+' for full pay'+date:''
    terms.title=scored?'Rebook after a handoff and five minutes of music at 70+. Finish all scheduled handoffs for the full fee.':''
    start.textContent=scored?'Enter gig  ↗':'Enter booth  ↗'
    crate.replaceChildren()
    picks.forEach((id,i)=>{
      const s=tracks[id]
      const b=button('',()=>openCrate({deck:i,from:picks[1-i],selected:id,choose:cut=>{picks[i]=cut;lesson.value='';paint()}}),'cbPick')
      b.id='clubPick'+i;b.title='Change deck '+(i+1)+' · '+s.genre+' · '+s.key+' · '+fmtTime(s.seconds)
      b.append(jacket(s),group('cbArtist',el('small','Deck '+(i+1)),el('strong',s.title),el('small',s.artist)),
        group('cbTempo',el('b',s.bpm+' BPM'),el('small',s.code)),el('span','↗','cbSwap'))
      crate.append(b)
    })
    const fit=match(tracks[picks[0]],tracks[picks[1]])
    const tip=picks[0]===picks[1]?'Load another track for a handoff':fit.factor!==1&&fit.close?'Half time':
      fit.close&&fit.related?'Blend pair':fit.close?'Rhythm pair':'Open format'
    const picked=drills[lesson.value]
    pairTitle.lastChild.textContent=tip+'   ·   '+tracks.length+' in crate'
    guide.hidden=!picked
    guide.textContent=picked?.tip||''
  }
  lesson.onchange=()=>{
    const pick=drills[lesson.value]
    if(pick){picks.splice(0,2,...pick.pair);mode.value=lesson.value==='long'?'blend':'open'}
    paint()
  }
  time.onchange=()=>{
    const scored=!!+play.value
    if(lengths.set(scored,lesson.value,+time.value))lengthChanged?.(scored,lesson.value,+time.value)
    paint()
  }
  play.onchange=venue.onchange=paint
  paint();box.append(heading,models,fields,pairTitle,crate,guide,actions);box.showModal()
  start.focus({preventScroll:true})
}
export function clubResult(report,open,jump){
  const {done,attempts,required,file,notes,clipping,error}=report
  const name=done+' handoff'+(done===1?'':'s')+(required?'   /   '+required+' for full pay':'')+'   ·   Desktop decks'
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
