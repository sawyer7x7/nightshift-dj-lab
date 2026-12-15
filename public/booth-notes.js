import {getFrame,fps} from './booth-tape.js'
import {waveFile} from './run-wave.js'
const {abs,round,max,min,ceil}=Math
const valid=Number.isFinite
export const clipStart=m=>m.t-m.lead
export function clipFor(list,t){
  let got=null
  for(const c of list||[]){
    const at=clipStart(c)
    if(t<at||t>=at+c.length/c.rate)continue
    if(!got||abs(t-c.t)<abs(t-got.t))got=c
  }
  return got
}
export function clipAudio(c){
  const raw=new Int16Array(2*c.length)
  for(let i=0;i<c.length;i++)raw[2*i]=raw[2*i+1]=c.samples[i]
  return waveFile([raw],c.rate,'Temporary clip · '+c.title)
}
export function evidenceNotes(q,t){
  if(!valid(t))return []
  const center=getFrame(q,t)
  if(!center||center.lost)return []
  const span=center.bpm?min(4,240/center.bpm):2
  const frames=max(1,round(span*fps)),mid=round(t*fps)
  let none=0,split=0,grids=0,longest=0,open=0
  const before=[],after=[],volA=[],volB=[]
  for(let j=mid-frames;j<mid+frames;j++){
    const f=getFrame(q,j/fps)
    if(!f||f.lost||!f.pulse){open=0;continue}
    if(valid(f.moving))(j<mid?before:after).push(f.moving)
    if(valid(f.db))(j<mid?volA:volB).push(10**(f.db/10))
    if(f.diff!=null){
      grids++
      if(f.diff>.2)split++
    }
    if(f.decks.length!==2||!f.decks.every(d=>valid(d.low))){open=0;continue}
    if(f.decks.every(d=>d.low>=.42))open++;else open=0
    longest=max(longest,open)
    if(f.decks.every(d=>d.low<=.16))none++
  }
  const out=[],duration=n=>(n/fps).toFixed(1)+' s'
  if(longest>=6)out.push('Both low EQs up · '+duration(longest))
  else if(none>=6)out.push('Both lows down · '+duration(none))
  if(grids>=5&&split>=grids*.4)out.push('Grids >0.2 beat apart · '+duration(split))
  const enough=(a,b)=>min(a.length,b.length)>=ceil(.72*frames)
  const mean=a=>a.reduce((a,b)=>a+b,0)/a.length
  if(enough(volA,volB)){
    const shift=10*Math.log10(mean(volB)/mean(volA))
    out.push('Level '+(shift>=.05?'+':'')+(abs(shift)<.05?0:shift).toFixed(1)+' dB')
  }
  if(enough(before,after)){
    const diff=round(100*(mean(after)-mean(before)))
    out.push('Dancing '+(diff>0?'+':'')+diff+' pts')
  }
  if(out.length)out.unshift('Around this marker · ±'+span.toFixed(1)+' s')
  return out
}
