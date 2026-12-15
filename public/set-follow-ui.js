import {transitionReads} from './set-follow.js'
import {$,group,el,button} from './ui.js'
import {moveName,onClock,cueLine,rateLabel} from './set-route.js'

export function followPanel(){
  const box=$('setFollow')
  const title=el('strong'),lead=el('b'),task=el('div'),timing=el('small'),note=el('small')
  let active=null,last=-1
  const change=i=>{
    if(!active||active.waiting||active.warmup)return
    active.follow.mark(active.follow.current+i,active.time)
    update(active,active.time,true)
  }
  const prev=button('‹',()=>change(-1)),next=button('Mark first',()=>change(1))
  const auto=button('Deck link',()=>{
    if(!active)return
    active.follow.auto=!active.follow.auto
    update(active,active.time,true)
  })
  prev.title='Mark the previous track as on air now'
  prev.setAttribute('aria-label',prev.title)
  prev.id='setPrev';next.id='setNext';auto.id='setAuto'
  const controls=group('setStep',prev,next,auto)
  function reset(q){
    active=q?.follow?q:null
    box.hidden=!active
    last=-1
    if(!active){box.replaceChildren();return}
    box.replaceChildren(title,lead,task,timing,note,controls)
    controls.hidden=active.follow.reference||active.follow.internal
    auto.hidden=!active.live
    update(active,0,true)
  }
  function update(q,t,force=false){
    if(!active||q!==active||!force&&(t-last<.2&&t>=last||$('coachView').hidden))return
    last=t
    const run=active.follow
    const {track,now,next:upcoming,active:overlap,elapsed,left,unmatched}=run.state(t)
    const kind=now?.kind==='deck'||now?.kind==='booth'?'On air':run.reference?'Reference':now?'Marked':'Ready'
    title.textContent=kind+(track?' · '+(track.i+1)+'/'+run.steps.length+' '+track.cut.title:' · '+run.name)
    if(overlap){
      const swap=overlap.focus-elapsed
      lead.textContent=moveName(overlap.move)
      const action=overlap.move.method==='drift'?'Check kicks':overlap.move.method==='stem'?'Release loop and swap':'Swap bass'
      task.textContent=swap>.45?action+' in '+onClock(swap):swap>-.8?action:'Let B take over'
      timing.textContent='Ease A out · '+onClock(overlap.at+overlap.move.seconds-elapsed)+' left'
    }else{
      lead.textContent=upcoming?(track?(left<-.5?'Due · ':'In '+onClock(left)+' · '):'Start · ')+upcoming.cut.title:'Closer · '+onClock(left)+' left'
      task.textContent=upcoming?.move?moveName(upcoming.move)+' · '+rateLabel(upcoming.move):upcoming?'Mark the opener or wait for a deck title.':'Give the final phrase room to finish.'
      timing.textContent=cueLine(upcoming?.move)
    }
    note.textContent=unmatched?'No unique title match. Mark the track by hand.':(overlap||upcoming||track)?.cut.note||''
    note.hidden=!note.textContent
    next.disabled=!upcoming;prev.disabled=run.current<=0
    next.textContent=track?'Mark next ›':'Mark first ›'
    auto.textContent=run.auto?'Auto on':'Auto off'
    auto.setAttribute('aria-pressed',String(run.auto))
  }
  return {reset,update}
}
export function followReview(run,time,open,timeline,seek){
  const box=$('setReview')
  box.replaceChildren();box.hidden=!run
  if(!run)return []
  const [head,...parts]=run.lines(time)
  const text=parts.pop()
  const list=el('details')
  list.append(el('summary',head))
  const readings=transitionReads(run,time,timeline)
  const joined=[]
  for(const [i,line] of parts.entries()){
    const r=readings[i],row=group('setRecapLine',el('p',line))
    joined.push(line)
    if(r.samples){row.append(el('small',r.samples));joined.push(r.samples)}
    const buttons=group('setRow')
    if(seek){
      buttons.append(button('Inspect entry',()=>seek(r.time,r.question)))
      if(r.midpoint)buttons.append(button('Planned midpoint',()=>seek(r.midpoint,r.question)))
    }
    buttons.append(button(r.i?'Plan this transition':'Edit opener',()=>open(r.i)))
    row.append(el('small',r.question),buttons)
    list.append(row)
  }
  const back=button('Edit set ↗',()=>open())
  back.id='reviewPlan'
  box.append(group('',el('strong',run.name),back),list,el('small',text))
  return ['Set builder / '+run.name,head,...joined,text]
}
