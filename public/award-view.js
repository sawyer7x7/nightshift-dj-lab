import {el,$,button} from './ui.js'
import {minMusic,targetScore} from './awards.js'
import {stamp,rooms} from './engine.js'

const key='nightshift.liveCheers.v1'
export function awardDisplay(){
  const bar=$('bookingMeter'),toast=$('floorToast'),toggle=$('showCheers')
  const progress=$('bookingEarned'),label=$('bookingStatus'),extra=$('sidePoints')
  let prior=null,next=0
  try{toggle.checked=localStorage.getItem(key)!=='off'}catch{}
  toggle.onchange=()=>{
    if(!toggle.checked)toast.hidden=true
    try{localStorage.setItem(key,toggle.checked?'on':'off')}catch{}
  }
  function clear(){
    prior=null;next=0
    toast.hidden=bar.hidden=true
  }
  function draw(q){
    const a=q.awards,t=q.time
    if(!a||t<next)return
    next=t+.2
    const live=a.paid
    const show=toggle.checked&&a.toast&&t-a.toast.t<3.6
    if(show&&prior!==a.toast){
      prior=a.toast
      const thanks=prior.tip?' · '+rooms[q.id].host+' tipped $'+prior.tip:''
      toast.replaceChildren(el('b',prior.title),el('span','+'+prior.points+' flair'+thanks))
    }
    toast.hidden=!show
    bar.hidden=!live
    if(!live)return
    bar.classList.toggle('locked',!!a.lock)
    progress.value=a.progress()
    const goal=a.needsHandoff?'Make 1 handoff':targetScore+'+ to rebook'
    const status=a.lock?'Rebooked ✓':stamp(Math.min(minMusic,a.music))+' / 05:00 · '+(a.music<8?'Aim for '+targetScore+'+':a.score+'/100 · '+goal)
    if(label.textContent!==status)label.textContent=status
    const added=[a.points?'+'+a.points+' flair':'',a.tips?'$'+a.tips+' tips':''].filter(Boolean).join(' · ')
    if(extra.textContent!==added)extra.textContent=added
  }
  return {draw,clear}
}
export function awardSummary(a,jump){
  const box=$('flairSummary')
  const controls=a?.controllerNote()
  box.replaceChildren();box.open=false;box.hidden=!a?.points&&!controls&&!a?.lock
  if(box.hidden)return []
  const title=a.points?'+'+a.points+' flair'+(a.tips?' · $'+a.tips+' tips':'')+(a.peak>=30?' · '+stamp(a.peak)+' streak':''):
    controls?'Controller check':'Booking details'
  const notes=[title]
  box.append(el('summary',title))
  if(a.points)box.append(el('p','Flair is separate from your DJ score.'+(a.tips?' Tips are already in your wallet.':'')))
  if(a.lock)notes.push('Rebooked at '+stamp(a.lock.t)+' · '+a.lock.score+'/100')
  if(controls)notes.push(controls)
  for(const line of notes.slice(1))box.append(el('p',line))
  for(const [index,row] of [...a.earned].reverse().entries()){
    const line=stamp(row.at)+' · '+row.title+' +'+row.points+(row.tip?' · $'+row.tip:'')
    notes.push(line+' / '+row.proof)
    if(index>=12)continue
    const cue=jump?button(line+' ↗',()=>{box.open=false;jump(row.at,row.proof)}):el('b',line)
    box.append(cue,el('p',row.proof))
  }
  if(a.earned.length>12)box.append(el('small','Last 12 moments · Save report includes up to 120.'))
  return notes
}
