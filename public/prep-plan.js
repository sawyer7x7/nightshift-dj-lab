export const rides={
  trade:{name:'Bass swap',lesson:'bass',tip:'Let the highs meet first. Change the low EQs together and listen for one clear kick.'},
  drift:{name:'Long blend',lesson:'drift',tip:'Listen to the first few kicks and the last few. Is the gap changing?'},
  cut:{name:'Cut on one',lesson:'phrase',tip:'Start both phrases together and move from A to B on the chosen bar. Listen for a clean ending to the old idea.'}
}
export const bound=(x,a,b)=>Math.min(b,Math.max(a,x))
export const decimals=(n,p=2)=>Number(n.toFixed(p))
export const sign=n=>(n>0?'+':'')+decimals(n,2)
export const position=t=>{
  const ms=Math.max(0,Math.round(1000*t))
  return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
export function parsePosition(raw){
  const m=/^(?:(\d{1,3}):)?(\d{1,4}(?:[.,]\d{0,3})?)$/.exec(String(raw).trim())
  if(!m||m[1]&&Number(m[2].replace(',','.'))>=60)return null
  return Number(m[1]||0)*60+Number(m[2].replace(',','.'))
}
export function beginAt(d,index,bars){
  if(index)return d.anchor
  const room=(d.end-d.anchor)*d.bpm/240
  const lead=Math.max(0,Math.floor((room-bars+.06)/4)*4-4)
  return d.anchor+lead*240/d.bpm
}
export function matchRate(a,b){
  const adjust=[1,.5,2].map(f=>({f,rate:a/(b*f)})).sort((x,y)=>Math.abs(Math.log(x.rate))-Math.abs(Math.log(y.rate)))
  return adjust[0]
}
function volume(d,seconds){
  const first=Math.floor(d.cue*d.hz),last=Math.min(d.wave.length,Math.ceil((d.cue+seconds)*d.hz))
  let e=0
  for(let i=first;i<last;i++)e+=d.wave[i]**2
  return Math.sqrt(e/Math.max(1,last-first))
}
export function planMix(decks,prefs){
  if(!decks[0]||!decks[1])return null
  const [a,b]=decks,{bars,style,trade,sync,match}=prefs
  const {f,rate}=matchRate(a.bpm,b.bpm)
  const blocked=sync&&Math.abs(rate-1)>.18
  const speed=sync&&!blocked?rate:1,bar=240/a.bpm
  const seconds=bar*bars
  const lead=Math.min(a.cue,bar),after=Math.max(0,Math.min(2*bar,(b.length-b.cue)/speed-seconds))
  const needA=seconds-(a.length-a.cue)
  const needB=seconds*speed-(b.length-b.cue)
  const fail=needA>.04?'Move A back '+Math.ceil(needA)+'s or try fewer bars.':needB>.04?'Move B back '+Math.ceil(needB)+'s or try fewer bars.':''
  const switchAt=trade*bar
  const r=[volume(a,seconds),volume(b,seconds*speed)],ref=Math.min(...r)
  const level=match&&ref>.004?r.map(v=>Math.max(.25,ref/v)):[1,1]
  const pitch=12*Math.log2(speed),slip=(b.bpm*speed*f-a.bpm)/60*seconds
  return {bars,seconds,style,trade,switchAt,speed,lead,after,bar,level,fail,blocked,pitch,slip,f,
    names:decks.map(d=>d.name),cues:[a.cue,b.cue],tempos:[a.bpm,b.bpm],
    switchCues:[a.cue+switchAt,b.cue+switchAt*speed],endCues:[a.cue+seconds,b.cue+seconds*speed]}
}
export function cross(plan,t){
  if(plan.style==='cut')return bound(.5+(t-plan.switchAt)/.022,0,1)
  const x=bound(t/plan.seconds,0,1)
  return x*x*(3-2*x)
}
export function ratios(p){
  return p.f===1?'1 to 1':p.f===2?'2 A beats to 1 B beat':'1 A beat to 2 B beats'
}
export function reference(p){
  return (p.blocked?'Kept original speed. Over 18% apart. ':'')+'B '+sign((p.speed-1)*100)+'%  ·  '+ratios(p)+'  ·  '+
    (Math.abs(p.pitch)>.005?'Pitch '+sign(p.pitch)+' semitones':'Original pitch')+
    (Math.abs(p.slip)>.01?'  ·  ~'+sign(p.slip)+' beats of drift':'')
}
export function stepName(p){
  return p.style==='cut'?'Cut to B':p.style==='trade'?'Swap bass':'Check kicks'
}
export function headline(p){
  return rides[p.style].name+'  ·  '+p.bars+' bars at '+p.tempos[0]+' BPM  ·  '+stepName(p)+' on bar '+(p.trade+1)
}
export function writeCard(p){
  return ['NIGHTSHIFT    /    Practice card',headline(p),'',
    ...p.names.map((n,i)=>(i?'B   Incoming':'A   Outgoing')+'   /   '+n+'   /   '+p.tempos[i]+' BPM'),
    'Set both cues by ear. A plays at its original speed.',reference(p),
    '','1   Start B as A reaches its cue. Count from the first beat of this phrase.',
    '    A '+position(p.cues[0])+'    B '+position(p.cues[1]),
    '2   '+stepName(p)+' at the start of bar '+(p.trade+1)+'.',
    '    A '+position(p.switchCues[0])+'    B '+position(p.switchCues[1]),
    '3   Leave B on its own by the end of bar '+p.bars+'.',
    '    A '+position(p.endCues[0])+'    B '+position(p.endCues[1]),
    '',rides[p.style].tip,'Rehearse once without looking. Play it again and try moving one cue by four bars.',
    'Times refer to each source file at its original speed. Confirm the beat grids, key and phrase starts in VirtualDJ.',
    'The preview changes pitch with speed. Key lock may sound different. RMS matching in preview only.',
    'The plan never changes your VirtualDJ cues or files.'].join('\n')
}
export function reminder(p,phrase){
  if(!phrase)return 'Press B as you bring in the next deck. '+headline(p)+'.'
  if(phrase.round>1)return 'Handoff complete? Mark it with M or press B to start a new count.'
  const to=p.trade*4-(phrase.bar-1)*4-phrase.beat+1
  const name=stepName(p)
  if(to<=-4)return 'Leave B on its own by the end of bar '+p.bars+'. Listen for space around the hook.'
  if(to<=0)return name+' now. Follow the music if the count slips.'
  return name+' in '+to+(to===1?' beat.':' beats.')+' Bar '+(p.trade+1)+' of '+p.bars+'.'
}
export function evaluatePlan(p,arm,items){
  const m=arm==null?null:items?.find(x=>x.t>=arm&&(
    x.start>=arm-2&&x.start<=arm+Math.max(2,p.bar*1.5)||
    p.style==='cut'&&Math.abs(x.t-arm-p.switchAt)<=p.bar
  ))
  let copy=headline(p)+'. '
  if(!m)return {tag:'Practice card',t:arm,copy:copy+'No matching deck change confirmed near your count. Listen for the first beat on B and the handoff. '+rides[p.style].tip}
  const goals=p.style==='cut'?p.switchAt:p.seconds
  const amount=(m.t-arm)/p.bar,delta=amount-goals/p.bar
  copy+='From your count, B took over after about '+decimals(amount,1)+' bars. '
  if(Math.abs(delta)>.65)copy+='That’s roughly '+decimals(Math.abs(delta),1)+' bars '+(delta<0?'earlier':'later')+' than planned. '
  else copy+='Close to your chosen changeover. '
  if(p.style==='trade'&&m.trades.length)copy+='First low trade near bar '+decimals(1+(m.trades[0]-arm)/p.bar,1)+'. '
  return {tag:'Practice card',t:m.t,copy:copy+'Estimated from the first handoff near your mark and the planned tempo. Check it by ear.'}
}
