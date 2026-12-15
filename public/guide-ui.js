import {followPanel} from './set-follow-ui.js'
import {reminder} from './prep-plan.js'
import {$,el} from './ui.js'
import {stamp,rooms,clamp} from './engine.js'
import {deltaText} from './coach.js'

export function guidance(current){
  const setPanel=followPanel()
  let pinned=false,next=0,advance=0
  function toggle(show){
    $('coachView').hidden=!show
    $('coachOpen').setAttribute('aria-pressed',String(show))
  }
  $('coachOpen').onclick=()=>{pinned=$('coachView').hidden;toggle(pinned)}
  $('coachHide').onclick=()=>{pinned=false;toggle(false)}
  $('markAnchor').onclick=()=>{
    const q=current()
    if(!q?.coach||q.warmup||q.waiting)return
    const mark=q.coach.bookmark(q.time)
    if(!mark)return
    q.replay?.capture(mark.t,'mark',mark.tag)
    const total=q.coach.marks.length
    $('markCount').textContent=stamp(mark.t)+' saved   ·   '+total+'/12'
    $('markAnchor').disabled=total>=12
  }
  $('phraseAnchor').onclick=()=>{
    const q=current()
    if(!q?.coach||q.waiting||q.warmup)return
    const elapsed=q.live?Math.max(0,performance.now()/1000-q.started):q.time
    if(q.coach.count.setFirst(elapsed)&&q.prep)q.arm=elapsed
    advance=0
  }
  $('phraseLength').onchange=()=>{current()?.coach?.count.size(+$('phraseLength').value);advance=0}
  $('countOff').onclick=()=>{const q=current();q?.coach?.count.clear();if(q)q.arm=null;advance=0}
  function renderCount(count,t){
    const snap=count.read(t)
    $('countOff').hidden=$('phrasePips').hidden=!snap
    $('phraseAnchor').textContent=snap?'B · New one':'B · Set the one'
    if(!snap){$('phraseGuide').textContent=count.paused||'Tap B on beat 1 of a phrase · 4/4';return}
    const label=snap.left<=4?snap.left+(snap.left===1?' beat':' beats')+' to one':snap.guess?'est.':'4/4'
    $('phraseGuide').textContent='Bar '+snap.bar+'/'+snap.bars+'  ·  Beat '+snap.beat+'  ·  '+label
    for(const [i,dot] of Array.from($('phrasePips').children).entries())dot.classList.toggle('bright',i+1===snap.beat)
  }
  function reset(q){
    setPanel.reset(q?.player?null:q)
    next=advance=0
    $('phraseLength').disabled=!!q?.prep
    if(q?.prep)$('phraseLength').value=q.prep.bars
    if(q?.coach){q.coach.count.size(+$("phraseLength").value);renderCount(q.coach.count,0)}
    $('coachOpen').hidden=!q?.coach||q.warmup||!!q.waiting
    $('markAnchor').disabled=false
    $('markCount').textContent='0/12 marks'
    $('coachTitle').textContent=q?.skill?.name||'Mix coach'
    toggle(!$('coachOpen').hidden&&!q.player&&(pinned||!!q.skill||!!q.follow))
    for(const id of ['coachMeter','coachData','coachTip'])$(id).textContent=''
  }
  function display(q,t,s,decks){
    if($('coachView').hidden)return
    if(q.follow&&!q.player)setPanel.update(q,t)
    if(t>=advance){renderCount(q.coach.count,t);advance=t+.046}
    if(t<next)return
    next=t+.2
    const {signal,sub,tip}=q.coach.lines(t,s,decks)
    const arc=$('coachArc'),level=Math.round(100*q.log.average)
    const targets=rooms[q.id].target,phase=Math.min(2,Math.floor(3*t/q.duration))
    const known=q.booked||q.src==='file'||!!q.player
    const center=Math.round(100*targets[phase])
    arc.firstElementChild.textContent=known?['Opening','Middle','Close'][phase]+' · '+level+'% avg / aim '+center+'%':
      'Brief · '+targets.map(x=>Math.round(x*100)+'%').join(' → ')+' · open length'
    const [band,read]=arc.lastElementChild.children
    band.hidden=!known;band.style.left=clamp(center-10,0,80)+'%'
    read.style.left=clamp(level,0,100)+'%'
    $('coachMeter').textContent=signal
    $('coachData').textContent=sub
    $('coachTip').textContent=q.prep&&s.pulse?reminder(q.prep,q.coach.count.read(t)):tip
  }
  function key(k){
    if($('coachOpen').hidden)return false
    if(k==='c'){$('coachOpen').click();return true}
    if(k==='b'){toggle(true);$('phraseAnchor').click();return true}
    if(k==='m'){toggle(true);$('markAnchor').click();return true}
    return false
  }
  return {reset,display,key}
}
export function summarize(coach,prior,report,names){
  const area=$('coachSummary'),summary=coach?.summary()
  const last=deltaText(prior,report.score,report.metrics,names)
  area.replaceChildren()
  if(last)area.append(el('b',last))
  if(summary)area.append(el('strong',summary.source),el('small',summary.detail))
  return [last,summary?.source,summary?.detail].filter(Boolean)
}
