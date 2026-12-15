import {matchPair,mapOverlap,hz} from './crate-match.js'
const {round,abs,max,min}=Math
const median=v=>v.length?(v=v.slice().sort((a,b)=>a-b),(v[v.length>>1]+v[(v.length-1)>>1])/2):null
const longest=(rows,yes)=>{
  let streak=0,start,best=null
  for(const w of rows){
    if(!yes(w)){streak=0;continue}
    if(!streak)start=w
    streak+=2
    if(!best||streak>best.beats)best={t:(start.t+w.t)*.5,beats:streak}
  }
  return best
}
const present=(w,k)=>w.level[k]>.135&&w.upper.confidence[k]>.30
const together=w=>present(w,0)&&present(w,1)
const overlap=w=>w.bottom.every((x,k)=>x>.28&&x>w.level[k]*.65&&w.low.confidence[k]>.32)
const quiet=w=>w.bottom[0]+w.bottom[1]<.31&&together(w)&&Math.max(...w.level)>.26
const owns=(w,k)=>w.bottom[k]>.29&&w.bottom[k]>1.65*w.bottom[1-k]&&w.low.confidence[k]>.38

function lowRegion(rows,step){
  const usable=rows.filter(w=>w.low.fit>.44&&Math.max(...w.bottom)>.2)
  if(usable.length<8||!usable.some(w=>owns(w,0))||!usable.some(w=>owns(w,1)))return null
  const double=longest(rows,overlap),dip=longest(rows,quiet)
  // Choose the final sustained change of ownership, ignoring an isolated hit.
  const runs=[]
  for(const [i,w] of rows.entries()){
    const id=owns(w,0)?0:owns(w,1)?1:-1
    if(id<0)continue
    if(runs.at(-1)?.id===id){runs.at(-1).end=i;runs.at(-1).hits++}
    else runs.push({id,start:i,end:i,hits:1})
  }
  const solid=runs.filter(v=>v.hits>=2)
  const b=solid.findLast(v=>v.id===1),a=solid.findLast(v=>v.id===0&&v.end<b?.start)
  if(!a||!b)return null
  const from=rows[a.end],to=rows[b.start]
  const switchBeat=(from.beat+to.beat)*.5
  const t=(from.t+to.t)*.5
  const problem=dip?.beats>=4?'dip':double?.beats>=4?'both':Math.abs(switchBeat-32)>4?'placement':'clear'
  return {double,dip,problem,t,beat:switchBeat,spread:Math.max(1,Math.round((to.t-from.t)/step/2))}
}

function readTime(windows,step,entry){
  const shared=windows.filter(together)
  if(shared.length<3)return null
  const nearest=round(entry)
  const errors=shared.map(r=>1000*(r.offset-nearest)*step)
  const count=Math.max(1,Math.ceil(errors.length*.3))
  const first=median(errors.slice(0,count)),last=median(errors.slice(-count))
  const width=median(errors.map(x=>abs(x-median(errors))))
  const changes=abs(first-last)>20
  for(const [i,w] of shared.entries())w.ms=round(errors[i])
  return {t:shared[errors.length>>1].t,first:round(first),last:round(last),change:changes,
    ms:round(median(errors)),spread:round(width),beats:errors.length*2,
    peak:shared[errors.reduce((k,v,i)=>abs(v)>abs(errors[k])?i:k,0)].t}
}

export function diagnose(heard,refs,pair,models=matchPair(heard,refs,pair.bpm)){
  const ok=models.map(m=>!!m)
  const status=ok.every(Boolean)?'matched':'missing'
  const initial={status,ok,duration:heard.sound.length/hz}
  if(status==='missing')return initial
  const [a,b]=models
  const step=60/pair.bpm
  if((b.offset-a.offset)/hz<step*4)return {...initial,status:'order'}
  if((b.offset-a.offset)/hz>step*171)return {...initial,status:'gap'}
  const map=mapOverlap(heard,refs,models,pair.bpm)
  const {bAt,entry,windows}=map
  const certain=models.every(v=>v.margin>=.06&&v.sure>=7)
  const average=median(windows.filter(w=>w.upper.power>1e-10).map(w=>w.upper.power))
  const bass=median(windows.filter(w=>w.low.power>1e-10).map(w=>w.low.power))
  const inside=windows.filter(w=>w.beat>=0&&w.beat<=160-entry)
  const silent=longest(inside,w=>w.upper.power<average*.003&&w.low.power<bass*.006)
  const mismatch=longest(inside,w=>w.upper.fit<.16&&!present(w,0)&&!present(w,1))
  const alignment=readTime(windows,map.beat,entry)
  const exchange=lowRegion(windows,map.beat)
  const issue=silent?.beats>=4?'silence':mismatch?.beats>=6?'lost':!alignment?'short':
    !certain?'phrase':!exchange||exchange.spread>3&&exchange.problem==='clear'?'exchange':''
  const stable=certain&&!['silence','lost','short'].includes(issue)
  const timing=issue==='silence'||issue==='lost'?null:alignment
  const low=stable&&issue!=='exchange'?exchange:null
  const level=map.gain?.every(x=>x>0)?round(20*Math.log10(map.gain[1]/map.gain[0])*10)/10:null
  const phrase=stable?round(entry)-96:null
  const compact=windows.map(w=>({t:w.t,a:w.level[0],b:w.level[1],lowA:w.bottom[0],lowB:w.bottom[1],
    ms:w.ms??null,problem:quiet(w)?'dip':overlap(w)?'both':''}))
  return {...initial,stable,entry,bAt,phrase,timing,level,low,issue,trouble:issue==='silence'?silent:mismatch,readings:compact,
    start:max(0,bAt),end:min(initial.duration,bAt+(160-entry)*step)}
}
