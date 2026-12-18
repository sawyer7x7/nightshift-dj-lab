import test from 'node:test'
import assert from 'node:assert/strict'
import {rotation,streetRadio} from '../public/street-radio.js'
import {originals,tracks} from '../public/club-crate.js'
import {addresses,walker} from '../public/city-map.js'

// Exercise the actual transport and worker cancellation with a deterministic
// audio clock. This includes late worker replies and source-ended callbacks.
function setup(t){
  const contexts=[],jobs=[],errors=[]
  const param=()=>({value:0,setTargetAtTime(n){this.value=n},setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){}})
  const node=()=>({connect(){}})
  const before={Worker:globalThis.Worker,AudioContext:globalThis.AudioContext}
  t.after(()=>{
    for(const [key,value] of Object.entries(before)){
      if(value===undefined)delete globalThis[key]
      else globalThis[key]=value
    }
  })
  globalThis.Worker=class{
    postMessage(job){this.job=job;jobs.push(this)}
    terminate(){this.closed=true}
    async finish(failed=false){
      const rows=Array.from({length:this.job.action==='stems'?8:1},()=>({rate:24000,frames:24000*8}))
      this.onmessage({data:{rows,failed}})
      await new Promise(resolve=>setImmediate(resolve))
    }
  }
  globalThis.AudioContext=class{
    constructor(){
      this.sources=[];this.gains=[];this.currentTime=0
      this.state='suspended';contexts.push(this)
    }
    async close(){this.state='closed'}
    async resume(){this.state='running'}
    async suspend(){this.state='suspended'}
    createGain(){const g={...node(),gain:param()};this.gains.push(g);return g}
    createStereoPanner(){return {...node(),pan:param()}}
    createWaveShaper(){return node()}
    createBuffer(channels,n,hz){return {duration:n/hz,copyToChannel(){}}}
    createBufferSource(){
      const source={...node(),start(at){this.began=at},stop(at){this.end=at}}
      this.sources.push(source)
      return source
    }
  }
  let level=.4
  const radio=streetRadio(()=>level,()=>{},msg=>errors.push(msg))
  return {radio,contexts,jobs,errors,volume:n=>{level=n;radio.level()}}
}

test('the station has the city song and every original once, with no user edits',()=>{
  assert.equal(rotation.length,originals+1)
  assert.deepEqual(rotation.slice(1).map(s=>s.id).sort((a,b)=>a-b),tracks.slice(0,originals).map(s=>s.id))
  assert.equal(rotation[0].title,'Last Train West')
  assert.equal(rotation[1].title,'Night Ferry')
  assert.equal(rotation[1].bpm,rotation[0].bpm)
})

test('walking across blocks and pausing for another audio activity retains the clock, layers and volume',async t=>{
  const {radio,contexts,jobs,volume,errors}=setup(t)
  radio.toggle();assert.equal(radio.state().loading,true)
  await jobs[0].finish()
  const [ac]=contexts
  assert.equal(ac.sources.length,8)
  for(const source of ac.sources){
    assert.ok(source.loop);assert.equal(source.began,ac.sources[0].began)
    assert.equal(source.end-source.began,32)
  }
  ac.currentTime=ac.sources[0].began+6
  for(const area of [1,2,3,0]){
    const points=addresses(area),person=points.find(p=>p.kind==='person')
    assert.equal(radio.walk(walker(person.x,person.z),points),person)
    radio.walk()
  }
  assert.equal(radio.state().beat,12)
  radio.allow(false);radio.allow(false)
  assert.equal(ac.state,'suspended');assert.ok(radio.state().paused)
  volume(0);assert.equal(ac.gains[0].gain.value,0)
  radio.allow(true);assert.equal(ac.state,'running')
  volume(.76);assert.equal(ac.gains[0].gain.value,.76)
  assert.equal(radio.state().at,6)
  assert.equal(ac.sources.length,8);assert.equal(contexts.length,1)
  assert.deepEqual(errors,[])
})

test('end of track uses the prepared song, a stale end cannot skip twice and the rotation wraps',async t=>{
  const {radio,contexts,jobs,errors}=setup(t)
  radio.toggle();await jobs[0].finish()
  const ac=contexts[0]
  for(let i=1;i<=rotation.length;i++){
    const job=jobs[i],next=rotation[i%rotation.length]
    assert.equal(job.job.id,next.id)
    await job.finish()
    const source=ac.sources.findLast(s=>s.onended)
    const done=source.onended
    ac.currentTime=source.end
    done();done()
    assert.equal(radio.state().song,next)
    assert.equal(radio.state().loading,false)
    assert.equal(jobs.length,i+2)
  }
  assert.deepEqual(errors,[])
  radio.stop();assert.equal(ac.state,'closed')
  assert.equal(radio.state(),null);assert.ok(jobs.at(-1).closed)
})

test('rapid skips and stopping mid-render discard stale worker replies and old clocks',async t=>{
  const {radio,contexts,jobs,errors}=setup(t)
  radio.toggle();await jobs[0].finish()
  const ac=contexts[0]
  radio.skip();radio.skip();radio.skip()
  assert.equal(jobs.length,4)
  assert.ok(jobs[1].closed&&jobs[2].closed)
  await jobs[2].finish();await jobs[1].finish(true)
  assert.equal(ac.sources.length,8)
  await jobs[3].finish()
  assert.equal(radio.state().song,rotation[3])
  assert.equal(ac.sources.length,9)
  for(const source of ac.sources.slice(0,8))assert.equal(source.end,ac.sources[8].began)
  const late=ac.sources[8].onended
  radio.stop();radio.skip();assert.equal(radio.state(),null)
  assert.ok(jobs[4].closed)
  radio.toggle();await jobs[4].finish();late()
  assert.equal(contexts[1].sources.length,0)
  await jobs[5].finish()
  assert.equal(radio.state().song,rotation[3])
  assert.equal(contexts[1].sources.length,1)
  assert.deepEqual(errors,[])
})

test('a failed preload leaves the live mix alone and a failed explicit request can be retried',async t=>{
  const {radio,contexts,jobs,errors}=setup(t)
  radio.toggle();await jobs[0].finish();await jobs[1].finish(true)
  assert.equal(errors.length,0);assert.equal(radio.state().song,rotation[0])
  radio.skip();await jobs[2].finish(true)
  assert.equal(contexts[0].state,'closed')
  assert.equal(errors.length,1);assert.equal(radio.state(),null)
  radio.toggle();await jobs[3].finish()
  assert.equal(radio.state().song,rotation[1])
})
