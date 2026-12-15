import {inspectTrace,readColumn,atColumn} from '../public/run-trace.js'
import {traceHint} from '../public/run-chart.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {canFinish,cleanHandoff,runPlan,available,bookingOption,practiceDemo,notesForRow} from '../public/run-plan.js'
import {setExamples,makeCut} from '../public/set-model.js'
import {SetMixer,deckPosition} from '../public/set-mixer.js'
import {playPosition} from '../public/set-render.js'
import {RunSound} from '../public/run-sound.js'
import {sketch,waveFile,transferBuffers} from '../public/run-wave.js'
const rate=8000,stereo=n=>[new Float32Array(n),new Float32Array(n)]
function music(step,seed=1){
  const [left,right]=stereo(Math.ceil(step.stop*rate)),hook=stereo(left.length)
  for(let j=0;j<left.length;j++){
    const u=j/rate
    const low=Math.sin(2*Math.PI*(seed*5+61)*u)
    const h=.19*Math.sin(2*Math.PI*(seed*240+315)*u)
    hook[0][j]=h;hook[1][j]=h*.74
    left[j]=.42*low+h;right[j]=.34*low+h*.74
  }
  return {left,right,rate,hook,hookAt:0}
}
function start(plan,opt={},preload=99){
  const run=runPlan(plan,opt),d=new SetMixer(run.script,rate)
  run.steps.slice(0,preload).forEach((s,i)=>d.load(s.j,music(s,i)))
  d.command('go');return {d,run}
}
function play(d,until){
  const n=Math.round((until-d.time)*rate)
  const wave=stereo(n),monitor=stereo(n)
  d.render(wave,monitor)
  return {wave,monitor}
}
const power=arr=>arr.reduce((x,y)=>x+y*y,0)/arr.length
function close(a,b,eps=.001){assert.ok(Math.abs(a-b)<eps,'expected '+b+' received '+a)}
test('First practice lasts a little under a minute and a half with two real handoffs',()=>{
  const run=runPlan(practiceDemo())
  assert.ok(run.duration>85&&run.duration<90)
  assert.equal(run.steps[1].at,24)
  assert.equal(run.steps[1].mid,32)
  assert.equal(run.steps[2].method,'stem')
  assert.equal(run.steps[2].j,2)
  const {script}=run
  assert.equal(script.steps.some(s=>s.file||s.cut),false)
  assert.throws(()=>runPlan(practiceDemo(),{change:3}))
  assert.throws(()=>runPlan(practiceDemo(),{paid:true}))
})
test('Every example follows the printed rate ramp and half-time conversion, including isolated changes',()=>{
  for(const plan of setExamples()){
    const r=runPlan(plan)
    for(const s of r.steps.slice(1)){
      for(let n=0;n<=100;n++){
        const dt=(s.end-s.at)*n/100
        close(deckPosition(s,dt),s.cue+playPosition(s,dt),.00001)
      }
      close(deckPosition(s,s.end-s.at),s.stop)
      const solo=runPlan(plan,{change:s.j})
      assert.equal(solo.steps.length,2);assert.equal(solo.steps[1].i,s.j)
      close(solo.from+solo.steps[1].mid,s.mid)
      assert.ok(solo.duration>=s.seconds-.00001)
    }
  }
})
test('Switching to cue on its own or both in headphones never alters any sample of the stereo master',()=>{
  const replays=[]
  for(const cue of [0,1,2]){
    const {d}=start(practiceDemo(),{change:1})
    d.command('ride');d.command('trade');d.command('hear',cue)
    const early=play(d,6)
    d.command('hear',0)
    const middle=play(d,25)
    replays.push({early,middle})
  }
  for(const i of [1,2]){
    for(const k of [0,1]){
      assert.deepEqual(replays[i].early.wave[k],replays[0].early.wave[k])
      assert.deepEqual(replays[i].middle.wave[k],replays[0].middle.wave[k])
      const m=replays[i].early.monitor[k]
      assert.ok(m.some((v,j)=>Math.abs(v-replays[0].early.monitor[k][j])>.17))
    }
  }
})
test('Ride, bass swap and hook loop work in both directions and free the old audio buffers',()=>{
  const {d,run}=start(practiceDemo())
  for(let i=1;i<=2;i++){
    const row=d.rows[i-1],s=run.steps[i]
    assert.equal(d.first.side,(i-1)%2)
    assert.equal(d.next.side,i%2)
    d.command('ride');d.command('trade')
    if(i===2)d.command('roll')
    const {wave}=play(d,s.mid+.22)
    assert.ok(wave[0].every(x=>Math.abs(x)<1))
    assert.ok(power(wave[1])>.008)
    if(i===2){d.command('roll');assert.ok(row.loop>4)}
    assert.equal(d.first.lowAim,0);assert.equal(d.next.lowAim,1)
    close(row.trade,s.mid)
    close(row.start,s.at)
    assert.ok(row.phase<.0001)
    play(d,run.steps[i-1].end+.6)
    assert.equal(d.tapes.has(i-1),false)
    assert.ok(row.clean>row.on&&row.manual>0)
    assert.ok(row.dual>s.seconds*.7)
    assert.match(notesForRow(row,run.steps).copy,/planned beat/)
  }
  play(d,run.duration+.3)
  assert.equal(d.stopped,true)
  assert.equal(d.state().next,undefined)
  close(d.time,run.duration)
})
test('An early or late launch yields an independent error even if synced afterwards',()=>{
  const {d,run}=start(practiceDemo(),{change:1,method:2})
  const s=run.steps[1]
  d.command('ride');d.command('trade')
  assert.equal(d.command('nudge',.05),false)
  play(d,s.at+.21)
  assert.equal(d.next.enabled,false)
  assert.ok(d.command('fire'))
  play(d,s.at+4.1)
  const before=d.next.position(d.time)
  d.command('pitch',1.06);close(d.next.position(d.time),before)
  d.command('nudge',.05);assert.ok(d.next.position(d.time)>before)
  assert.ok(d.row.phase>.24)
  d.command('sync')
  close(d.next.position(d.time),deckPosition(s,d.time-s.at))
  play(d,s.mid+1)
  const q=d.row
  assert.equal(q.nudges,1);assert.equal(q.match,1)
  assert.match(notesForRow(q,run.steps).copy,/late/)
})
test('An armed cut on the first beat cannot double the outgoing bass',()=>{
  const {d,run}=start(setExamples()[0],{change:2,method:1})
  assert.equal(run.steps[1].method,'cut');assert.equal(d.command('ride'),false)
  d.command('cut')
  const {wave}=play(d,run.duration+.05)
  const row=d.rows[0]
  assert.equal(d.first.side,1)
  assert.equal(d.first.lowAim,1)
  close(row.start,run.steps[1].at);close(row.on,row.start,.09)
  assert.equal(row.stack,0)
  assert.ok(power(wave[0].slice(-rate))>.02)
  assert.match(notesForRow(row,run.steps).copy,/target beat/)
})
test('A pause or a missing record freezes the clock without counting silence. A paid set cannot pause',()=>{
  const {run,d}=start(practiceDemo(),{},1)
  play(d,42);assert.equal(d.waiting,1)
  close(d.time,run.steps[1].at-.24)
  d.load(1,music(run.steps[1]));play(d,26)
  assert.equal(d.waiting,-1)
  d.command('hold')
  assert.equal(power(play(d,31).wave[0]),0);close(d.time,26)
  d.command('hold');play(d,27);close(d.time,27)
  const paid=runPlan(setExamples()[0],{paid:true})
  assert.equal(paid.duration,600)
  const pro=new SetMixer(paid.script,44100)
  pro.command('go')
  assert.equal(pro.command('hold'),false)
  assert.equal(pro.hold,false)
  assert.match(bookingOption(setExamples()[0],0),/Unlock/)
  assert.equal(bookingOption(setExamples()[0],2),'')
})
test('A stereo WAV includes precisely the submitted frames, and short clips survive sketching',async()=>{
  const arr=[new Int16Array([1,2,-32000,-7]),new Int16Array([10,-20])]
  const file=waveFile(arr,48000,'my-mix.wav'),buf=new DataView(await file.arrayBuffer())
  assert.equal(file.size,56);assert.equal(buf.getUint16(22,true),2);assert.equal(buf.getUint32(24,true),48000)
  assert.equal(buf.getUint32(40,true),12)
  assert.equal(buf.getInt16(48,true),-32000);assert.equal(buf.getInt16(54,true),-20)
  const sample=music({stop:.841})
  assert.ok(sketch(sample).some(v=>v>20))
  assert.equal(transferBuffers(sample).length,4)
  assert.equal(transferBuffers({...sample,right:sample.left}).length,3)
  assert.equal(waveFile([],44100,'test'),null)
})
test('The planner can rehearse just an attached pair, with no need to open other files',()=>{
  const plan=practiceDemo()
  plan.tracks.push(makeCut({title:'Missing file'}))
  assert.ok(available(plan).includes('Missing'))
  assert.equal(available(plan,1),'')
  assert.throws(()=>runPlan(plan))
  assert.ok(runPlan(plan,{change:2}).duration>10)
  plan.tracks[3]=Object.assign(makeCut({title:'File',length:300,bpm:118}),{file:{name:'a.wav',size:300}})
  const demo=runPlan(plan)
  assert.equal(demo.script.steps.at(-1).original,false)
  assert.equal(JSON.stringify(demo.script).includes('a.wav'),false)
})
test('Nudges start at the same sample and bend the incoming record over time',()=>{
  const {d,run}=start(practiceDemo(),{change:1})
  const s=run.steps[1]
  play(d,s.at+2)
  const before=d.next.actual(d.time)
  d.command('nudge',.05)
  close(d.next.actual(d.time),before,.000001)
  assert.ok(d.next.position(d.time)>before+.02)
  play(d,s.at+2.2)
  close(d.next.actual(d.time),d.next.position(d.time),.000001)
  d.command('nudge',-.05)
  play(d,s.at+2.6)
  close(d.next.actual(d.time),deckPosition(s,2.6))
})
test('Sync crossfades from an early launch. Audition never contaminates the master during the seek',()=>{
  const takes=[0,1,2].map(hear=>{
    const {d}=start(practiceDemo(),{method:1,change:1})
    play(d,4)
    d.command('x',.55);d.command('hear',hear);d.command('fire')
    const a=play(d,5.921)
    d.command('sync')
    const b=play(d,12)
    const delta=Math.abs(a.wave[0].at(-1)-b.wave[0][0])
    assert.ok(delta<.14)
    return b.wave
  })
  assert.deepEqual(takes[0],takes[1]);assert.deepEqual(takes[1],takes[2])
})
test('A low control alone cannot claim a handoff, nor can a brief full-level touch',()=>{
  const {d,run}=start(practiceDemo(),{change:1})
  const q=d.row
  d.command('trade')
  play(d,run.steps[1].mid+.14)
  assert.equal(q.trade,null)
  assert.equal(q.clean,null)
  d.command('x',1)
  play(d,d.time+.12)
  assert.equal(q.clean,null)
  play(d,d.time+.53)
  assert.ok(cleanHandoff(q))
  d.command('x',0);play(d,d.time+.25)
  assert.equal(q.clean,null)
  play(d,run.steps[0].end+.1)
  d.command('rescue');play(d,d.time+.56)
  assert.ok(q.clean!=null)
  assert.equal(cleanHandoff(q),false)
})
test('A silent hook cannot earn a mashup, even with both channels on air',()=>{
  for(const empty of [false,true]){
    const {d,run}=start(practiceDemo(),{change:2})
    const q=d.row
    const player=new RunSound(run,[])
    if(empty)d.tapes.get(0).hook.forEach(channel=>channel.fill(0))
    d.command('ride');d.command('trade');d.command('roll')
    play(d,run.steps[1].mid)
    player.state=d.state()
    assert.equal(player.readDecks(10).length,2)
    assert.equal(!!player.drain().some(e=>e.kind==='mashup'),!empty)
    assert.equal(q.loop>1,!empty)
    player.readDecks(10.01);assert.equal(player.drain().length,0)
    assert.equal(!!q.carry,!empty)
  }
})
test('A manually offset outgoing record counts against grid agreement even when the new deck is perfectly matched',()=>{
  const {d}=start(practiceDemo(),{change:1})
  d.first.offset=.16
  d.command('ride')
  play(d,15)
  close(d.row.phase,.32,.001)
})
test('A ten-minute plan includes exactly six finishable handoffs with two bass trades, cut and hook',()=>{
  const {d,run}=start(setExamples()[0],{paid:true},2)
  let samples=0
  for(const s of run.steps.slice(1)){
    assert.ok(canFinish(s,run.duration))
    if(s.method==='cut')d.command('cut')
    else{d.command('ride');d.command('trade');if(s.method==='stem')d.command('roll')}
    const mid=play(d,s.mid+.12)
    samples+=mid.wave[0].length
    if(s.method==='stem')d.command('roll')
    const end=play(d,run.steps[s.j-1].end+.7)
    samples+=end.wave[0].length
    assert.ok(cleanHandoff(d.rows[s.j-1]))
    assert.equal(d.tapes.size,1)
    if(run.steps[s.j+1])d.load(s.j+1,music(run.steps[s.j+1],2))
  }
  samples+=play(d,run.duration).wave[0].length
  assert.equal(samples,600*rate)
  const p=new RunSound(run,[])
  p.state=d.state()
  const result=p.end()
  assert.equal(result.done,6);assert.equal(result.required,3);assert.equal(result.notes.length,6)
  assert.ok(!canFinish({at:590,seconds:32},600))
})
test('A quarter-beat control trace is published only at the end and includes both sides of a low trade',()=>{
  const {d,run}=start(practiceDemo(),{change:1})
  d.command('ride');d.command('trade')
  play(d,17)
  assert.equal(d.state().traces,undefined)
  play(d,run.duration)
  const p=d.state().traces[0]
  assert.ok(p.points.byteLength<2500)
  const left=readColumn(p,atColumn(p,p.mid-1)),right=readColumn(p,atColumn(p,p.mid+1))
  assert.equal(left.oldLow,true);assert.equal(left.newLow,false)
  assert.equal(right.oldLow,false);assert.equal(right.newLow,true)
  assert.ok(left.x<.5);assert.ok(right.x>.5)
  const report=inspectTrace(p)
  assert.equal(report.dueling,0)
  assert.equal(report.off,0)
  close(report.trade,p.mid,p.tick+.01)
  assert.match(traceHint(p).copy,/bassline/)
})
test('A slipped beat followed by Sync leaves the correction visible in the replay',()=>{
  const {d,run}=start(practiceDemo(),{change:1,method:1})
  d.command('ride');d.command('trade')
  play(d,run.steps[1].at+.17);d.command('fire')
  play(d,14);d.command('sync')
  play(d,run.duration)
  const p=d.state().traces[0],v=inspectTrace(p)
  assert.ok(v.off>2);assert.ok(v.fixed>v.firstBad)
  assert.match(traceHint(p).copy,/came back together/)
})
test('Both low knobs come through in the replay only for the audible overlap',()=>{
  const {d,run}=start(practiceDemo(),{change:1})
  d.command('low',1);d.command('ride')
  play(d,run.steps[1].mid);d.command('low',0)
  play(d,run.duration)
  const p=d.state().traces[0],v=inspectTrace(p)
  assert.ok(v.dueling>3&&v.dueling<8)
  assert.ok(v.firstStack>p.cue)
  assert.match(traceHint(p).copy,/Both low controls/)
})
