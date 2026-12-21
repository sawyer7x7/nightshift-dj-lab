// Offline regression check for the live judge. No user recordings or devices.
// The 2048-sample window approximates the browser's analyser. The live path
// shares all code downstream of these five band powers.
import {fft} from './public/crate-match.js'
import {SetLog} from './public/engine.js'
import {cutRecord} from './public/club-press.js'
import {tracks,crates} from './public/club-crate.js'
import {MasterAnalyzer} from './public/master-analyzer.js'
import {pathToFileURL} from 'node:url'

const size=2048
const window=Float64Array.from({length:size},(_,i)=>{
  const a=i*2*Math.PI/size
  return .42-.5*Math.cos(a)+.08*Math.cos(a*2)
})
export function inspect(mono,rate,{hz=34,room=2,decks=()=>[],control=()=>{}}={}){
  const x=new Float64Array(size),y=new Float64Array(size),mag=new Float64Array(size/2)
  const master=new MasterAnalyzer(),events=[],log=new SetLog(room,mono.length/rate,'blend')
  const energy=new Float64Array(5)
  let peakConflict=0,unsettled=0,last=0
  for(let j=1;j/hz<=mono.length/rate;j++){
    const t=j/hz,start=Math.floor(t*rate)-size
    let sum=0
    for(let k=0;k<size;k++){
      const v=mono[start+k]??0
      sum+=v*v;x[k]=window[k]*v/size
    }
    y.fill(0);fft(x,y,false);energy.fill(0)
    for(let k=1;k<mag.length&&k*rate/size<11000;k++){
      const f=k*rate/size
      mag[k]=.22*mag[k]+.78*Math.sqrt(x[k]*x[k]+y[k]*y[k])
      energy[f<155?0:f<560?1:f<=1900?2:f<=5100?3:4]+=mag[k]*mag[k]
    }
    const frame=master.sample(t,t-last,Math.sqrt(sum/size),...energy)
    peakConflict=Math.max(peakConflict,frame.listening.tension||0)
    if(frame.listening.tension>.42)unsettled+=t-last
    control(log,t,last)
    log.update(t,t-last,frame,decks(t))
    events.push(...log.drain());last=t
  }
  return {...log.report(),events,peakConflict,unsettled}
}

// Replay the same 56-beat blend at matched and diverging rates. The two
// on-air flags have no track, tempo or grid hints, even in the drift case.
export function comparePair(from,to,offset=.06,ride=false){
  const rate=32000,bpm=tracks[from].bpm
  const render=id=>cutRecord(id,rate,{stems:false})
  const a=render(from),b=render(to)
  const mono=new Float32Array(Math.floor(96*60*rate/bpm))
  const dry=(p,i)=>(p.left[i]+p.right[i])*.5
  const first=Math.round(96*60*rate/a.bpm)
  function pass(delta){
    // For a tempo ride both records follow the same accelerating clock.
    // Ramp from beat 12 to 76 and hold the final rate through the exit.
    function position(beat){
      const ramp=Math.min(64,Math.max(0,beat-12))
      return ride?beat+delta*(ramp*ramp/128+Math.max(0,beat-76)):beat
    }
    const speed=ride?1:1+delta
    for(let i=0;i<mono.length;i++){
      const beat=position(i*bpm/60/rate)
      const w=Math.min(1,Math.max(0,(beat-16)/56))
      const outgoing=ride&&delta?Math.round(beat*60*rate/bpm):i
      const second=Math.floor((96+beat*speed)*60*rate/b.bpm)
      mono[i]=dry(a,outgoing+first)*Math.sqrt(1-w)+dry(b,second)*Math.sqrt(w)
    }
    return inspect(mono,rate,{decks(t){
      const beat=position(t*bpm/60)
      return (beat<16?[1]:beat>=72?[2]:[1,2]).map(id=>({id,is_audible:true}))
    }})
  }
  return [pass(0),pass(offset)]
}
// Add a negative control with --rides. The same pairs as --subtle change
// tempo together. A tempo change alone should not silence the room.
function compare(label,trials,ride=false){
  let clean=0,slip=0,preferred=0
  const award=r=>r.events.some(e=>e.kind==='blend'||e.kind==='transition')
  const rows=[]
  for(const [a,b,rate] of trials){
    const [aligned,changed]=comparePair(a,b,rate,ride)
    clean+=Number(award(aligned));slip+=Number(award(changed))
    preferred+=Number(aligned.score>changed.score)
    rows.push({from:tracks[a].ref,to:tracks[b].ref,rate:rate*100+'%',matched:aligned.score,changed:changed.score,
      matchedPraise:award(aligned),changedPraise:award(changed),conflictSeconds:Math.round(changed.unsettled)})
  }
  console.table(rows)
  console.log(label+' · Matched praise '+clean+'/'+trials.length+(ride?' · Ride praise ':' · Drift praise ')+slip+'/'+trials.length+
    (ride?'':' · Higher matched grade '+preferred+'/'+trials.length))
  // Keep this a diagnostic. A spectral estimate is not a ground-truth label.
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const groups=crates.map((_,i)=>i*5)
  if(process.argv.includes('--rides')){
    compare('Joint tempo rides',groups.flatMap(i=>[.03,.06].flatMap(rate=>[[i+1,i+2,rate],[i+3,i,-rate]])),true)
  }else if(process.argv.includes('--cross')){
    compare('Between styles',groups.flatMap(i=>[[i+4,(i+6)%tracks.length,.02],[(i+5)%tracks.length,i+2,-.02]]))
  }else if(process.argv.includes('--subtle')){
    compare('Small tempo differences',groups.flatMap(i=>[[i+1,i+2,.02],[i+3,i,-.02]]))
  }else{
    const trials=[[10,11],[11,13],[13,14],[14,12],[8,9],[15,17],[21,24],[2,3],[25,29]].map(([a,b])=>[a,b,.06])
    if(process.argv.includes('--all')){
      for(const i of groups)trials.push([i,i+3,-.06],[i+4,i+1,-.06],[i+2,i+1,-.06])
    }
    compare('Six percent drift',trials)
  }
}
