import {sampleLibrary} from './press.js'

export const exercises={
  pulse:['Lock in','Tap every beat for four bars. Keep listening through the offbeat hats.'],
  gap:['Missing drums','Tap 8 beats, hold the same pulse through 8 silent beats, then stay with the next 4.'],
  bars:['Find the one','Tap only beat 1 of each bar. Count four beats between taps for 8 bars.'],
  double:['Change gears','Tap 8 fast beats, 8 half-speed beats and 8 fast beats. Follow the kick.']
}
export function tapPattern(mode,rate=124){
  const bpm=mode==='double'?160:Math.min(180,Math.max(70,Number(rate)||124))
  const duration={pulse:16,gap:20,bars:32,double:32}[mode]||16
  const step=60/bpm,events=[],targets=[]
  for(let beat=-4;beat<duration;beat++){
    const silent=mode==='gap'&&beat>=8&&beat<16
    const half=mode==='double'&&beat>=8&&beat<24
    const target=beat>=0&&(mode==='bars'?beat%4===0:!half||beat%2===0)
    const section=beat<0?'Count in':silent?'Hold the count':mode==='gap'&&beat>=16?'Return':mode==='bars'?'Downbeats':half?'80 BPM':mode==='double'?'160 BPM':'Groove'
    const event={beat,at:(beat+4)*step,target,half,silent,section}
    events.push(event)
    if(target)targets.push({...event,window:Math.min(.31,step*(half?.8:.46))})
  }
  return {mode,bpm,step,events,targets,time:(4+duration)*step}
}

export function tapAudio(plan,rate=32000){
  const out=new Float32Array(Math.ceil(plan.time*rate))
  const sound=sampleLibrary(rate)
  function hit(at,key,n,amp,dur=0){
    const sample=sound(key,n,dur),start=Math.round(at*rate)
    for(let i=0,l=Math.min(out.length-start,sample.length);i<l;i++)out[start+i]+=sample[i]*amp
  }
  const {step,mode}=plan
  for(const {beat:b,at,half,silent} of plan.events){
    if(silent)continue
    if(b<0){
      hit(at,'rim',b===-4?87:80,.49)
      hit(at,'hat',0,.18)
      continue
    }
    const count=half?(b-8)/2:b
    if(half&&b%2===1){hit(at,'open',0,.10);continue}
    const beat=step*(half?2:1),root=[33,29,36,31][Math.floor(count/4)%4]
    hit(at,'kick',1,.82)
    if((count%4===0||b===24&&mode==='double')){
      hit(at,'rim',90,.27)
      if(mode!=='pulse')for(const n of [12,19,26])hit(at,'ep',root+n,.098,.73*beat)
    }
    if(count%2)hit(at,'clap',1,.23)
    if(!half)hit(at+.508*beat,'hat',0,.133)
    if(mode!=='pulse'){
      hit(at+.76*beat,'shaker',0,.062)
      hit(at+.46*beat,'bass',root+(count%4===3?7:0),.31,.32*beat)
    }
    if(mode==='bars'&&count%8===7)for(const [i,pitch] of [62,58,55].entries())hit(at+beat*(.32+i*.22),'tom',pitch,.14)
  }
  for(let i=0;i<out.length;i++){
    const remaining=mode==='gap'&&i<rate*12*step?12*rate*step-i:out.length-i
    out[i]=mode==='gap'&&i>=rate*12*step&&i<rate*20*step?0:Math.tanh(out[i])*.66*Math.min(1,remaining/(rate*.035))
  }
  return out
}
export function placeTap(plan,t){
  if(!Number.isFinite(t))return null
  const goal=plan.targets.find(q=>Math.abs(t-q.at)<=q.window)
  if(!goal||goal.ms!=null)return null
  goal.ms=Math.round((t-goal.at)*1000)
  return goal
}
const median=a=>{
  if(!a.length)return null
  const b=[...a].sort((x,y)=>x-y),n=b.length
  return Math.round((b[Math.floor(n/2)]+b[Math.floor((n-1)/2)])/2)
}
export const sign=n=>n>0?'+'+n:String(n)
export function assess(plan,extra=0){
  const played=plan.targets.filter(q=>q.ms!=null)
  const all=played.map(q=>q.ms),center=median(all),spread=median(all.map(n=>Math.abs(n-center)))
  const steady=all.length>=Math.ceil(plan.targets.length*.75)&&spread<=38&&extra<=2
  const suggested=plan.mode==='pulse'&&steady&&Math.abs(center)<=170?center:null
  const raw=played.filter(q=>Math.abs(q.ms)<=60).length
  const close=played.filter(q=>Math.abs(q.ms-center)<=60).length
  let text=''
  if(played.length<plan.targets.length*.55)text='Try a slower run. Count four clicks first, then start your taps with the kick.'
  else if(plan.mode==='gap'){
    const quiet=played.filter(q=>q.silent),base=median(played.filter(q=>q.beat<8).map(q=>q.ms))
    const drift=median(quiet.slice(-3).map(q=>q.ms))
    const moved=drift-base
    text=quiet.length<5||base==null?'Stay with the same count even after the drums drop out.':
      Math.abs(moved)<36?'Your last silent beats stayed close to the opening groove. Try a different tempo.':
      'You were '+Math.abs(moved)+' ms '+(moved<0?'earlier':'later')+' near the end of the break. Try counting “one and two and” to keep the eighth notes steady.'
  }else if(plan.mode==='double'){
    const slow=played.filter(q=>q.half).length
    text=slow+' of 8 slow beats found. '+(extra>2?'Try tapping every other fast beat in the middle section.':'Keep the fast pulse in your head while your hand follows the slower kick.')
  }else if(plan.mode==='bars'){
    text=extra>1?'Tap once every four kicks. Count through the drum fill without speeding up.':'Try the same count over a full song. Check if the next phrase starts where you expected.'
  }else text=all.length>=12&&spread<=38?'Your taps clustered together. Try the silent break to check your internal pulse.':'Listen through the hats. Tap the kick evenly for all four bars before adjusting any delay.'
  return {played:played.length,total:plan.targets.length,raw,close,center,spread,suggested,extra,text}
}
export const offsetKey='nightshift.padOffset'
export function padOffset(value){
  const n=Number(value)
  return Number.isFinite(n)?Math.max(-170,Math.min(170,Math.round(n))):0
}
export function loadOffset(){
  try{return padOffset(localStorage.getItem(offsetKey))}catch{return 0}
}
