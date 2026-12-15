import {deckMix} from './layers.js'
import {clamp} from './engine.js'
export const patternsMenu=[['guide','Warm-up · 8 cues'],['club','Club · 16 cues'],['rush','Rush · 24 cues'],['free','Freestyle']]
const intensity={blend:.42,swap:.65,drums:.72,transition:.6,vocal:.48,mashup:.75,break:.25,return:.91}
export function buildTargets(targets,pattern,pads,room,visit){
  if(pattern==='guide')return targets
  if(pattern==='free')return []
  const alternate=[2,4,0,1,5,3,1,0]
  const plan=targets.flatMap((c,i)=>{
    const base=i*16
    const filler={at:base+4,id:pads[(alternate[i]+room+visit)%6][0],points:null,error:null}
    const late={at:base+12,id:pads[(alternate[7-i]+room+visit+3)%6][0],points:null,error:null}
    if(filler.id===c.id)filler.id='drums'
    if(late.id===c.id)late.id='blend'
    return pattern==='rush'?[filler,c,late]:[c,late]
  })
  for(let i=1;i<plan.length;i++){
    if(plan[i-1].id==='break')plan[i].id='return'
    else if(plan[i-1].id===plan[i].id)plan[i].id=plan[i].id==='swap'?'blend':'swap'
  }
  return plan
}
export function freeTap(g,b,id,name){
  const tap=b-(g.inputOffset||0)*g.bpm/60000
  const distance=Math.abs(tap-Math.round(tap)),interval=b-g.lastFree
  const repetitive=g.freeActions.slice(-3).filter(move=>move.id===id).length
  const quality=clamp(1-distance*.94-.22*repetitive-(interval<2?.36:0))
  const at=Math.ceil(b+.13),last=deckMix(g,at)
  const off=(id==='vocal'&&last.vocal)||(id==='drums'&&last.drums)
  if(off)name+=' off'
  g.events.push({kind:id,at,strength:.51+.49*quality,off,from:last.x})
  g.slots.add(Math.min(7,Math.floor(b/16)))
  g.freeActions.push({id,b,quality});g.lastFree=b
  g.combo=quality>.69?g.combo+1:0;g.best=Math.max(g.best,g.combo)
  g.message=interval<2?'Let that move breathe':repetitive>1?'Try a different layer':quality>.79?'In the pocket · '+name:'Try closer to the beat'
  g.until=b+3.2
  return true
}
export function intensityAt(g,b){
  const last=g.events.findLast(e=>e.kind!=='echo'&&e.at<=b)
  if(!last)return .43
  const age=b-last.at
  if(last.kind==='break'&&age>=16)return .52
  const l=deckMix(g,b)
  if(l.breaking)return .25
  const level=last.off?.47:intensity[last.kind]??.5
  return clamp(level+(.56-level)*clamp((age-12)/18)+(l.drums&&last.kind!=='drums'?.036:0)+(l.blend?.021:0),.25,.96)
}
export function freeReport(g,record){
  const arc=Math.round(100*g.arcSum/Math.max(.1,g.arcTime))
  const moments=g.freeActions.length
  const timing=Math.round(100*g.freeActions.reduce((n,x)=>n+x.quality,0)/Math.max(1,moments))
  const flow=Math.round(g.slots.size/8*100),variety=Math.min(100,new Set(g.freeActions.map(e=>e.id)).size*20)
  const score=moments?Math.round(arc*.31+timing*.29+flow*.22+variety*.18):0
  const notes=[{tag:'Your mix',t:null,copy:moments+' moves in '+g.slots.size+' of 8 phrases. '+(variety<100?'Try using five different moves in the set.':'You found variety across the phrases.')}]
  if(g.inputOffset)notes.push({tag:'Pad correction',t:null,copy:'Timing includes your '+g.inputOffset+' ms pad correction.'})
  if(timing<77)notes.push({tag:'Timing',t:null,copy:'Listen for the downbeat. Leave a couple of beats between moves and avoid repeating the same trick.'})
  if(arc<80)notes.push({tag:'Energy',t:null,copy:'Compare your intensity to the opening, middle and closing targets. Blends and breakdowns ease the energy. Drops and mashups push it up.'})
  return {score,metrics:[arc,flow,timing,variety],notes,tracks:[record]}
}
