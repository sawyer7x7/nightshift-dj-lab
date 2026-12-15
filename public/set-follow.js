import {fullTitle,leafOf,token} from './set-model.js'
import {schedule,onClock,moveName} from './set-route.js'

const normal=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const base=value=>normal(String(value??'').replace(/\.(?:mp3|m4a|wav|flac|ogg|aiff?|mp4)$/i,''))
function reference(t){
  const id=t.song?token(t):''
  const title=normal(t.title),artist=normal(t.artist)
  return {title,artist,id,names:new Set([normal(fullTitle(t)),base(leafOf(t)),id&&normal(id+' '+t.title)].filter(Boolean))}
}
// Prefer the title code of an original master, then exact normalized names.
// A substring, tempo or a deck merely loaded in cue isn't enough evidence.
function matching(index,deck){
  if(!deck?.is_audible||!deck.get_title)return -1
  const title=base(deck.get_title),artist=normal(deck.get_artist)
  const id=title.match(/\bnslp[a-f0-9]{8}\b/)?.[0].toUpperCase()
  if(!title)return -1
  const candidates=[]
  for(const [i,t] of index.entries()){
    if(t.id&&id){if(t.id===id)candidates.push(i);continue}
    if(artist&&t.artist&&artist!==t.artist)continue
    if(t.title===title||t.names.has(title))candidates.push(i)
  }
  return candidates.length===1?candidates[0]:-1
}
export function matchAudible(plan,deck){return matching(plan.tracks.map(reference),deck)}
export class SetFollow{
  constructor(plan,referenceMode=false){
    const route=schedule(plan)
    this.name=plan.name
    this.steps=route.steps
    this.length=route.duration
    this.reference=referenceMode
    this.index=plan.tracks.map(reference)
    this.current=-1
    this.entries=new Map()
    this.pending=new Map()
    this.last=-1
    this.pause=0
    this.unmatched=false
    this.auto=true
    if(referenceMode&&this.steps.length)this.mark(0,0,'reference')
  }
  mark(i,time,kind='manual'){
    if(!Number.isFinite(time)||time<0||!Number.isInteger(i)||i<0||i>=this.steps.length)return false
    if(kind==='manual'&&(this.reference||this.internal))return false
    if(kind==='manual'){
      this.pause=time+3
      // A manual correction to an earlier step supersedes later detections.
      if(i<this.current)for(const step of this.entries.keys())if(step>i)this.entries.delete(step)
    }
    this.current=i
    this.entries.set(i,{i,time,kind})
    this.pending.clear()
    return true
  }
  hear(time,sound,decks){
    if(!Number.isFinite(time)||time<0)return
    if(this.reference){
      while(this.steps[this.current+1]?.at<=time){
        const s=this.steps[this.current+1];this.mark(s.i,s.at,'reference')
      }
      return
    }
    if(!this.auto||time<this.pause||!sound||time-this.last>.65)this.pending.clear()
    this.last=time
    if(!this.auto||time<this.pause||!sound){this.unmatched=false;return}
    const seen=new Set()
    let hasTitle=false
    for(const d of decks||[]){
      if(!d.is_audible||!d.get_title)continue
      hasTitle=true
      const i=matching(this.index,d)
      if(i>=0)seen.add(i)
    }
    this.unmatched=hasTitle&&!seen.size
    for(const i of this.pending.keys())if(!seen.has(i))this.pending.delete(i)
    const eligible=[]
    for(const i of seen){
      if(i<=this.current)continue
      if(!this.pending.has(i))this.pending.set(i,time)
      if(time-this.pending.get(i)>=.65)eligible.push(i)
    }
    if(eligible.length===1)this.mark(eligible[0],this.pending.get(eligible[0]),'deck')
  }
  state(time){
    const now=this.entries.get(this.current)
    const track=this.steps[this.current]
    const next=this.steps[this.current+1]
    const delta=now?now.time-track.at:0
    const elapsed=time-delta
    const active=track?.move?.seconds&&elapsed<track.until&&elapsed<track.at+track.move.seconds?track:null
    return {track,next,now,delta,active,elapsed,left:(next?.at??this.length)-elapsed,unmatched:this.unmatched}
  }
  lines(duration){
    const due=this.steps.filter(s=>s.at<=duration).length
    const records=[...this.entries.values()].sort((a,b)=>a.time-b.time)
    const head=this.internal?'Played here · '+records.length+' of '+this.steps.length+' records on air':this.reference?'Reference playback · '+records.length+' of '+this.steps.length+' tracks':
      records.filter(e=>e.kind==='deck').length+' deck matches · '+records.filter(e=>e.kind==='manual').length+' manual marks · '+due+' planned by now'
    const detail=records.map(e=>{
      const item=this.steps[e.i],diff=Math.round(e.time-item.at)
      const label=this.reference?'Printed':e.kind==='manual'?'Marked':'On air'
      return onClock(e.time)+'   '+label+'   '+(e.i+1)+'. '+item.cut.title+'   /   '+moveName(item.move)+(this.reference?'':Math.abs(diff)<2?'   /   Within 2s of plan':'   /   '+onClock(Math.abs(diff))+(diff<0?' earlier':' later'))
    })
    const note=(this.internal?'Entry time is when a deck reached the master. A cue preview stays out of the count.':this.reference?'Listen to one change again and try it with both tracks.':'A title match shows when a track appeared on air. Timing differences and unmarked tracks do not affect your score.')+' Energy and movement compare about five seconds on either side of an entry when enough readings are available.'
    return [head,...detail,note]
  }
}
export function transitionReads(follow,time,timeline){
  const entries=[...follow.entries.values()].sort((a,b)=>a.time-b.time)
  const window=Math.max(5,3.2*(timeline?.hop||.25))
  function mean(t){
    if(t<0||t+window>time+.01)return null
    const list=timeline?.points?.filter(p=>p.t>=t&&p.t<t+window)||[]
    if(list.length<3||list.some(p=>!p.ok)||list[0].t-t>window*.4||t+window-list.at(-1).t>window*.4)return null
    return ['e','m'].map(k=>Math.round(list.reduce((n,p)=>n+p[k],0)*100/list.length))
  }
  return entries.map((e,i)=>{
    const step=follow.steps[e.i],move=step.move
    const later=entries[i+1]?.time??time
    const before=i?mean(e.time-window):null,after=later>=e.time+window?mean(e.time):null
    const samples=before&&after?'Energy '+before[0]+'% → '+after[0]+'% · Floor moving '+before[1]+'% → '+after[1]+'%':''
    const question=!move?'Listen for the first solid kick. Are you leaving headroom?':
      move.method==='cut'?'Did the old phrase end before the new downbeat?':
      move.method==='trade'?'At the low change, do you hear one clear kick or two?':
      move.method==='stem'?'Where does the old melody give the next one space?':
      'Check the kick spacing at the start and end of this blend.'
    const midpoint=move?.seconds?(follow.internal?step.at:e.time)+move.seconds*.5:null
    const show=midpoint&&midpoint<later&&entries[i-1]?.i===step.i-1
    return {i:step.i,time:e.time,samples,question,midpoint:show?midpoint:null}
  })
}
