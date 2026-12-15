import {layout} from './floor-layout.js'
import {Audience} from './audience.js'
import {BoothTape,fps} from './booth-tape.js'
import {practiceDemo,runPlan} from './run-plan.js'
import {SetMixer} from './set-mixer.js'
import {RunSound} from './run-sound.js'
import {printTrack} from './single-print.js'
import {ScanMeter} from './scan-meter.js'
import {waveFile} from './run-wave.js'
// An actual instrument render. Give the student a deliberately late outgoing
// low cut in the first mix, and a clean one with a hook over the second.
export function exampleShow(rate=32000,progress=()=>{}){
  const run=runPlan(practiceDemo()),mixer=new SetMixer(run.script,rate),deck=new RunSound(run,[])
  const tape=new BoothTape(run.room,'decks'),meter=new ScanMeter(rate)
  const take=[],audience=new Audience(layout(0,3741),0,3789)
  for(const [i,s] of run.steps.entries()){
    progress(s.cut.title)
    mixer.load(i,printTrack(s.cut.song,0,rate,true))
  }
  progress('Mixing three originals')
  mixer.command('go');mixer.command('ride')
  const frames=Math.round(rate/fps)
  const both=()=>[new Float32Array(frames),new Float32Array(frames)],out=both(),monitor=both()
  const seen=new Set()
  let beat=0
  while(!mixer.stopped){
    const t=mixer.time
    if(t===32)mixer.command('low',1)
    if(t===34)mixer.command('low',0)
    if(t===43){mixer.command('ride');mixer.command('trade');mixer.command('roll')}
    if(t===63.625)mixer.command('roll')
    const before=mixer.frame
    mixer.render(out,monitor)
    const n=mixer.frame-before
    meter.push(out[0].subarray(0,n),out[1].subarray(0,n))
    const pcm=new Int16Array(n*2)
    for(let j=0;j<n;j++){
      pcm[2*j]=Math.round(32767*out[0][j]);pcm[2*j+1]=Math.round(32767*out[1][j])
    }
    take.push(pcm)
    deck.state=mixer.state()
    const ds=deck.readDecks(t),events=deck.drain()
    for(const row of deck.state.rows){
      if(row.dual>7.5&&!seen.has('b'+row.j)){seen.add('b'+row.j);events.push({kind:'blend'})}
      if(row.trade!=null&&!seen.has('l'+row.j)){seen.add('l'+row.j);events.push({kind:'swap',t:row.trade})}
      if(deck.state.out===row.j&&!seen.has('o'+row.j)){seen.add('o'+row.j);events.push({kind:'transition'})}
    }
    const j=Math.max(0,meter.count-1),m=meter.data
    const main=Math.sqrt(m.power[j]),low=Math.sqrt(m.low[j]),high=Math.sqrt(m.bright[j])
    const s={pulse:main>.0016,level:main,energy:m.energy[j],peak:m.peak[j],lowShare:Math.min(1,low/(main+.0001)),highShare:Math.min(1,high/(main+.0001)),thump:Math.min(1,low*6),shimmer:Math.min(1,high*12)}
    const speed=ds[0]?.get_bpm
    const pulse=speed||120
    s.bass=s.thump*1.4
    const floor=audience.update(beat,s.energy,1/fps,pulse,s,events.map(e=>({t,strength:1,...e})))
    tape.sample(t,t,s,ds,events,speed,'Set grid',floor.moving/floor.total,beat)
    beat+=(speed||120)/60/fps
  }
  const q=tape.finish(mixer.time,[{t:32.25}])
  return {q,file:waveFile(take,rate,'Nightshift - Trade places.wav')}
}
