import {rooms} from './engine.js'
import {matchRate,position,sign} from './prep-plan.js'
import {span,fullTitle,harmonic,harmonyNames,techniques} from './set-model.js'

export const trimSeconds=v=>position(v).replace(/\.000$/,'').replace(/(\.\d+?)0+$/,'$1')
export function onClock(seconds){
  const n=Math.max(0,Math.round(seconds))
  return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
}
export const countLabel=n=>n===1?'1 track':n+' tracks'
export function targetAt(room,x){
  const [a,b,c]=rooms[room].target
  const u=Math.max(0,Math.min(1,x))
  return u<=.5?a+(b-a)*2*u:b+(c-b)*(2*u-1)
}
const only=(k,...args)=>args.includes(k)
const tips={
  drift:'Ease B in over the first half. Check the kicks again midway and clear one bassline if they stack.',
  trade:'Bring in B with its lows down. Exchange the low EQs together at the midpoint. Listen for a single solid kick.',
  stem:'Loop a clean hook from A over B’s drums. Release it at the midpoint and trade the lows. Check the isolation in headphones.',
  cut:'Use a phrase ending or a short break. Set B on its first downbeat. Cut as A finishes and count the new pulse.'
}
export function handoff(a,b,next=null){
  const known=!!(a.bpm&&b.bpm)
  const {f,rate}=known?matchRate(a.bpm,b.bpm):{f:1,rate:1}
  const diff=Math.abs(rate-1)
  const key=harmonic(a.key,b.key)
  const preferCut=!known||diff>.08||key==='outside'&&diff>.035
  const auto=preferCut?'cut':diff>.035||key==='outside'||f!==1?'trade':'drift'
  let method=b.method==='auto'?auto:b.method
  const request=b.bars||(method==='drift'?16:8)
  const fits=known?[32,16,8].filter(n=>n<=request&&n*240/a.bpm<=span(a)*.5+.00001&&n*240/(b.bpm*f)<=span(b)*.5+.00001):[]
  const warnings=[]
  if(!known)warnings.push('Add both BPMs to plan a timed overlap.')
  else if(diff>.18&&method!=='cut')warnings.push('The rate change exceeds 18%. Use a break or a cut here.')
  else if(!fits.length&&method!=='cut')warnings.push('Too little room to overlap safely. Leave at least half of each record free for the next move.')
  if(!known||diff>.18||!fits.length)method='cut'
  const bars=method==='cut'?0:fits[0]
  if(bars&&bars<request)warnings.push('Shortened to '+bars+' bars to keep the overlaps separate.')
  const speed=bars?rate:1,seconds=bars?240*bars/a.bpm:0
  const used=seconds*speed
  // Bring B back to its own tempo after the overlap with a linear rate ramp.
  // A half-record overlap can still leave room for a gradual tempo return.
  const free=span(b)-used-(next?handoff(b,next).seconds:0)
  const rampSource=bars&&Math.abs(speed-1)>1e-7?Math.max(0,Math.min(free,8*240/b.bpm)):0
  const ramp=2*rampSource/(1+speed)
  if(bars&&f!==1)warnings.push(f===2?'Count two A beats for every B beat.':'Count one A beat for every two B beats.')
  if(bars&&key==='outside')warnings.push('The keys are apart. Preview both hooks or keep the overlap percussive.')
  if(bars&&diff>.0003)warnings.push('Plain playback shifts B by '+sign(12*Math.log2(speed))+' semitones. Check key lock on your decks.')
  if(bars&&!ramp&&diff>.0003)warnings.push('No space between these blends to return gently. Shorten one overlap.')
  if(bars&&diff>.08)warnings.push('That is a wide tempo move. Try a cut if the groove sounds strained.')
  if(method==='stem')warnings.push('Play here can carry a hook from a Nightshift record. For a local file, use the stem controls in VirtualDJ.')
  return {key,f,known,method,bars,seconds,speed,used,ramp,rampSource,
    duration:seconds+ramp+span(b)-used-rampSource,aCue:a.cue+span(a)-seconds,bCue:b.cue,
    aSwap:a.cue+span(a)-seconds*.5,bSwap:b.cue+used*.5,
    tip:tips[method],warnings}
}
export function schedule(plan){
  const steps=[]
  let duration=0,estimated=0
  for(const [i,cut] of plan.tracks.entries()){
    const move=i?handoff(plan.tracks[i-1],cut,plan.tracks[i+1]):null
    const at=duration-(move?.seconds||0),focus=at+(move?.seconds||0)*.5
    const until=at+(move?.duration??span(cut))
    if(!cut.length&&!cut.end)estimated++
    steps.push({i,cut,move,at,focus,until})
    duration=until
  }
  for(const item of steps){
    const t=(item.focus+(steps[item.i+1]?.focus??duration))*.5
    item.target=targetAt(plan.room,t/(duration||1))*10
    item.delta=item.cut.energy?item.cut.energy-item.target:null
  }
  return {steps,duration,estimated,remaining:plan.minutes*60-duration}
}
export function moveName(m){
  return !m?'Opener':techniques[m.method]+(m.bars?' · '+m.bars+' bars':'')
}
export function rateLabel(m){
  if(!m?.bars)return 'Original tempo'
  return (Math.abs(m.speed-1)>.0001?'B '+sign((m.speed-1)*100)+'%':'Same tempo')+(m.f!==1?' · '+(m.f===2?'2 to 1':'1 to 2'):'')
}
export function cueLine(m){
  return m?'A '+trimSeconds(m.aCue)+'  →  B '+trimSeconds(m.bCue)+(m.bars?'  ·  '+(m.method==='drift'?'Check':'Swap')+' on bar '+(1+m.bars/2):'  ·  On one'):''
}
function pairCost(a,b){
  const shift=a.bpm&&b.bpm?Math.abs(Math.log(matchRate(a.bpm,b.bpm).rate)):null
  const key=harmonic(a.key,b.key)
  const pace=b.method==='cut'?.3:shift===null?1.5:Math.min(5.5,shift*29)
  const music=only(b.method,'cut','stem')?.1:key==='outside'?1.7:key==='unknown'?.55:key==='same'?0:.16
  return pace+music+(a.artist&&a.artist===b.artist&&a.title===b.title?5:0)
}
// Two-pass local optimization starts with the supplied order. Each swap must
// improve a named, finite cost. Pins never move. Decisions are suggestions.
export function suggest(plan){
  const cuts=plan.tracks,n=cuts.length,order=cuts.map((_,i)=>i)
  const links=cuts.map(a=>cuts.map(b=>pairCost(a,b)))
  const targets=cuts.map((_,i)=>targetAt(plan.room,(i+.5)/n)*10)
  function cost(){
    let c=0
    for(let pos=0;pos<n;pos++){
      const id=order[pos],t=cuts[id]
      c+=t.energy?Math.abs(t.energy-targets[pos])*1.5:0
      if(pos)c+=links[order[pos-1]][id]
    }
    return c
  }
  let low=cost()
  for(let loop=0;loop<4;loop++){
    let moved=false
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const a=order[i],b=order[j]
      if(cuts[a].pin||cuts[b].pin)continue
      order[i]=b;order[j]=a
      const value=cost()
      if(value<low-.005){low=value;moved=true}
      else{order[i]=a;order[j]=b}
    }
    if(!moved)break
  }
  return order.map(i=>cuts[i])
}
export function timingLabel(remaining){
  if(Math.abs(remaining)<.5)return 'On time'
  return onClock(Math.abs(remaining))+(remaining>0?' to fill':' over')
}
export function cueSheet(plan){
  const {steps,duration,estimated,remaining}=schedule(plan)
  const room=rooms[plan.room]
  const lines=['NIGHTSHIFT   /   '+plan.name,room.name+'   ·   '+plan.minutes+' min   ·   '+countLabel(steps.length)+'   ·   Plan '+onClock(duration)+'   ·   '+timingLabel(remaining),room.brief,
    'These are rehearsal cues. Confirm the downbeat, gain and key in headphones. Adjust for the room.',
    'Overlaps count four-beat bars on A. Start B at the printed tempo change, then ease it back after the blend.']
  if(estimated)lines.push(estimated+' missing lengths use four-minute placeholders.')
  for(const {i,cut:t,move:m,at} of steps){
    lines.push('','─'.repeat(62),onClock(at)+'   '+String(i+1).padStart(2,'0')+'   '+fullTitle(t),
      [t.bpm?(t.estimate?'≈':'')+t.bpm+' BPM':'BPM ?',t.key||'Key ?',t.energy?'Energy '+t.energy+'/10':'Energy ?',trimSeconds(t.cue)+' – '+(t.end||t.length?trimSeconds(t.end||t.length):'04:00 estimated')].join('   ·   '))
    if(m){
      lines.push(moveName(m)+'   /   '+rateLabel(m)+'   /   '+harmonyNames[m.key],cueLine(m))
      if(m.bars)lines.push('Midpoint   A '+trimSeconds(m.aSwap)+'   B '+trimSeconds(m.bSwap))
      lines.push(m.tip,...m.warnings)
    }
    if(t.note)lines.push('Remember   '+t.note)
  }
  lines.push('','Afterwards','Which transition felt most natural? When did the room need a change?','Mark one moment to repeat. Change just one thing and listen again.')
  return lines.join('\r\n')+'\r\n'
}
