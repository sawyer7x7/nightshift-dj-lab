import {pairs} from './pair-music.js'
import {targets} from './crate-grade.js'
import {group,el,button} from './ui.js'

export const options={
  beat:{early:'B early',locked:'Together',late:'B late',moved:'Timing shifted'},
  low:{dip:'Bass gap',clear:'One bass',both:'Two basses'}
}
const amount=n=>Number.isSafeInteger(n)&&n>=0?Math.min(9999,n):0
export function mysteryBook(raw){
  const book={}
  for(const p of pairs){
    const value=raw?.[p.id],attempts=amount(value?.attempts),wins=Math.min(attempts,amount(value?.wins))
    const best=Math.min(wins,amount(value?.best)),run=Math.min(best,amount(value?.run))
    book[p.id]={attempts,wins,best,run}
  }
  return book
}
export function nextExample(before,r=Math.random){
  const list=['early','late','nudge','both','dip','aligned'].filter(k=>k!==before)
  return list[Math.floor(r()*list.length)]
}
// Actual recordings are compared to measured evidence only. A random example
// is checked against its design so an uncertain measurement can't cost a run.
export function calls(r){
  const time=r.timing
  const beat=!time?null:time.change||time.spread>12?'moved':time.ms< -25?'early':time.ms>25?'late':'locked'
  const low=!r.low||!r.stable?null:r.low.problem==='placement'?'clear':r.low.problem
  return {beat,low}
}
export function evaluateCall(guess,r,example=''){
  const heard=calls(r)
  if(example){
    const beat=({late:'late',early:'early',nudge:'moved'})[example]||'locked'
    const low=example==='dip'||example==='both'?example:'clear'
    if(heard.beat!==beat||heard.low!==low)return null
  }
  let hits=0,total=0
  const lines=[]
  for(const key of ['beat','low']){
    const correct=heard[key],mine=guess[key]
    if(!correct||!Object.hasOwn(options[key],mine)||!Object.hasOwn(options[key],correct))continue
    total++
    if(correct===mine)hits++
    lines.push(options[key][mine]+(mine===correct?' ✓':' → '+options[key][correct].toLowerCase()))
  }
  return total?{hits,total,lines}:null
}
export function saveRound(book,id,score){
  if(!Object.hasOwn(book,id)||!score||score.total!==2)return
  const p=book[id],win=score.hits===2
  p.attempts=amount(p.attempts+1)
  if(win)p.wins=amount(p.wins+1)
  p.run=win?amount(p.run+1):0
  p.best=Math.max(p.best,p.run)
}
export function matchLessons(s,p){
  const done=targets(p),added=[]
  for(const [i,id] of ['phrase','phase','bass'].entries()){
    if(!done[i]||s.study.practice[id]||s.study.signed.includes(id))continue
    s.study.practice[id]='crate'
    added.push(['Phrasing','Beatmatching','Bass swap'][i])
  }
  return added
}

export function callPanel(mystery,player,done){
  const answers={},form=group('calls')
  const reveal=button('Reveal notes ↗',()=>done(answers),'primary')
  reveal.id='callReveal'
  function refresh(){reveal.disabled=!answers.beat||!answers.low||!player.heard()}
  refresh()
  const prompt=el('small','Play the mix and choose one answer in each row. Use the reference as often as you want.')
  const remember=()=>{
    prompt.textContent='You can replay the mix, then lock in your choices.'
    refresh()
  }
  player.mask(remember)
  for(const key of ['beat','low']){
    const choices=group('crateRow',el('b',key==='beat'?'Beat alignment':'Low end'))
    for(const [id,label] of Object.entries(options[key])){
      const b=button(label,()=>{
        answers[key]=id
        for(const v of choices.querySelectorAll('button'))v.setAttribute('aria-pressed',String(v===b))
        refresh()
      })
      b.dataset.call=id;b.setAttribute('aria-pressed','false')
      choices.append(b)
    }
    form.append(choices)
  }
  const menu=group('crateRow callFinish',prompt,button('Skip to notes',()=>done(null)),reveal)
  const question=el('p',mystery?'Listen for a second attack against the reference. Is B early, late, together or changing? Does the bass hold, double up or thin out?':'Make a call before checking the measurements. This is an ear exercise. It has no effect on your results.')
  return group('callBody',question,player.view,form,menu)
}
