import {readClock} from './scan-points.js'
import {transitionGuide} from './transfers.js'

// A report's clock starts with the player's set. A recording may include
// a count-in, a guest opener or a trim, and can have a slightly different clock.
export function reviewMarks(times=[],transfers=[]){
  const input=times.map((t,i)=>({t,title:'Marker '+(i+1),skill:'phrase'}))
  for(const row of transfers){
    const id='D'+row.from.id+' → D'+row.to.id
    input.push({t:row.t,title:'Handoff '+id,skill:transitionGuide(row).lesson})
    for(const t of row.trades||[])input.push({t,title:'Low trade '+id,skill:'bass'})
  }
  return input.filter(m=>Number.isFinite(m.t)&&m.t>=0).sort((a,b)=>a.t-b.t)
}
export function matchClock(first,other){
  const valid=v=>v&&Number.isFinite(v.at)&&Number.isFinite(v.inFile)&&v.at>=0&&v.inFile>=0
  if(!first&&!other)return {shift:0,speed:1}
  if(!valid(first)||other&&!valid(other))return {error:'Match one report mark to the current time first.'}
  let speed=1
  if(other){
    const span=other.at-first.at
    if(Math.abs(span)<20)return {error:'Use a second mark at least 20 seconds from the first. Pick one near the end for a better match.'}
    speed=(other.inFile-first.inFile)/span
    if(Math.abs(1-speed)>.03000001)return {error:'The two clocks disagree by more than 3%. Check both marks or use one shift for this take.'}
  }
  return {speed,shift:first.inFile-speed*first.at}
}
export class FileMarks{
  constructor(prior,duration){
    this.duration=duration
    this.items=prior.map((q,i)=>{
      const {t,title,skill}=typeof q==='number'?{t:q,title:'Marker '+(i+1),skill:'phrase'}:q
      return {at:t,t,title,type:'note',skill}
    }).filter(m=>Number.isFinite(m.at)&&m.at>=0)
    this.own=[]
    this.align()
  }
  align(first,other){
    const value=matchClock(first,other)
    if(value.error)return value.error
    this.first=first;this.other=other;this.clock=value
    for(const m of this.items){
      m.t=Math.round((value.shift+value.speed*m.at)*1000)/1000
      m.copy='From the report at '+readClock(m.at)+'. Check against the sound of the recording.'
    }
  }
  inRange(q){return !q.removed&&q.t>=0&&q.t<=this.duration}
  visible(){
    return [...this.own,...this.items.filter(m=>this.inRange(m))].sort((a,b)=>a.t-b.t)
  }
  remove(q){
    if(q.at!=null)q.removed=true
    else this.own=this.own.filter(m=>m!==q)
  }
  describe(){
    if(!this.first)return ''
    const {speed,shift}=this.clock
    const n=this.items.filter(m=>this.inRange(m)).length,total=this.items.filter(m=>!m.removed).length
    return 'Report shift '+(shift>0?'+':'')+(Math.round(shift*1000)/1000).toFixed(3)+'s'+(this.other?' · clock ×'+speed.toFixed(6):'')+' · '+n+' of '+total+' in range'
  }
}
