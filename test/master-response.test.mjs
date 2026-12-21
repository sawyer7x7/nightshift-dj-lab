import test from 'node:test'
import assert from 'node:assert/strict'
import {MasterAnalyzer} from '../public/master-analyzer.js'
import {MasterContext,listeningVersion} from '../public/master-context.js'
import {SetLog} from '../public/engine.js'

const a=[.6,.2,.1,.1],b=[.1,.3,.2,.4]
const decks=(ids,t,tempo,offset=0)=>ids.map(id=>({id,is_audible:true,get_bpm:tempo,at:t,
  get_beatpos:t*tempo/60+(id===2?offset:0)}))

// These are deterministic meter frames. master-bench.mjs separately renders
// actual paired tracks to test recognition before this boundary.
function performance({route=t=>t<4?[1]:t<27?[1,2]:[2],shift=true,offset,slip=false,ride=false,controls,signal}={}){
  const log=new SetLog(2,32,'blend'),events=[]
  for(let k=1;k<=640;k++){
    const t=k/20,bpm=120+(ride?Math.max(0,Math.min(6,(t-6)/3)):0)
    const f=shift?Math.max(0,Math.min(1,(t-5)/18)):0
    const change=shift&&t>5&&t<24
    const tension=slip&&t>=8&&t<26?.9:0
    const s={pulse:true,bpm,energy:.6,rhythm:.91,bass:1,level:.1,listening:{v:listeningVersion,
      pulse:1,upper:.9,bassPresent:true,low:1,db:-20,jump:0,flow:.91-tension,shift:change?.44:0,
      motion:f,surge:0,tension,color:a.map((v,i)=>v+(b[i]-v)*f)}}
    const ds=decks(route(t),t,bpm,offset)
    controls?.(log,k,t)
    signal?.(s,t)
    log.update(t,.05,s,ds)
    events.push(...log.drain())
  }
  return {...log.report(),events,keys:events.map(e=>e.kind)}
}
test('A long change of texture at constant bass can hold the floor across a smooth tempo ride',()=>{
  for(const ride of [false,true]){
    const r=performance({ride})
    assert.deepEqual(r.keys,['blend','transition'])
    assert.ok(r.events[0].t>=19&&r.events[1].t>=28.5)
    assert.ok(r.events.every(e=>e.strength>.7))
  }
})
test('On-air flags and matching grids alone cannot buy a blend, even with a low EQ swap',()=>{
  const r=performance({shift:false,controls(log,k,t){
    if(k===120||k===200)for(const deck of [1,2])log.control(t,{deck,label:'Low EQ',value:((deck===1)===(k===120))?.6:0},true)
    if(k===225)log.control(t,{deck:2,label:'Drum stem',type:'button'},true)
  }})
  assert.deepEqual(r.keys,[])
  assert.ok(r.notes.some(n=>n.tag==='Swap'))
  assert.ok(r.notes.some(n=>n.tag==='Stems'))
})
test('A sustained second pulse affects the musical grade. Conflicting deck reports only affect naming',()=>{
  const matched=performance(),slip=performance({slip:true}),wrongGrid=performance({offset:.35})
  assert.ok(slip.score<matched.score-10)
  assert.ok(slip.notes.some(n=>n.tag==='Pulse'))
  assert.deepEqual(slip.breakdown.map(v=>v.weight),[30,25,25,20])
  assert.match(slip.breakdown[1].tip,/competing rhythms/)
  assert.doesNotMatch(matched.breakdown[1].tip,/competing rhythms/)
  assert.deepEqual(matched.breakdown,wrongGrid.breakdown)
  for(const r of [slip,wrongGrid])assert.ok(!r.keys.some(k=>k==='blend'||k==='transition'))
  assert.deepEqual(matched.metrics,wrongGrid.metrics)
  assert.equal(matched.score,wrongGrid.score)
})
test('A short rest can sit inside a blend. A longer silence or capture dropout breaks the connection',()=>{
  const gap=(duration,lost=false)=>performance({signal(s,t){
    if(t>=15&&t<15+duration){s.pulse=false;s.lost=lost}
  }})
  const brief=gap(.1)
  assert.ok(brief.keys.includes('blend')&&brief.keys.includes('transition'))
  for(const r of [gap(.35),gap(.05,true)])assert.ok(!r.keys.includes('transition'))
})
test('A sparse entrance can find its feet on the next bar. A lasting dip and crossed rhythms cannot',()=>{
  const run=flags=>performance({signal(s,t){
    if(t>=27){
      const a=s.listening
      a.flow=t>=29&&!flags.weak?.73:.19
      if(flags.gap)a.db=-32
      if(flags.clash)a.tension=.8
    }
  }})
  assert.ok(run({}).keys.includes('transition'))
  for(const key of ['gap','weak','clash'])assert.ok(!run({[key]:true}).keys.includes('transition'))
})
test('A subtle sustained upper layer over very steady drums can land. A brief flicker cannot',()=>{
  const run=limit=>performance({shift:false,signal(s,t){
    if(t>18&&t<limit)s.listening.color=[.552,.248,.1,.1]
  }})
  assert.ok(run(35).keys.includes('transition'))
  assert.ok(!run(18.75).keys.includes('transition'))
})
test('Audio without deck data recognizes a layer, never invents a specific deck handoff',()=>{
  const bare=performance({route:()=>[]}),pair=performance()
  assert.ok(bare.keys.includes('texture'))
  assert.ok(!bare.keys.includes('blend')&&!bare.keys.includes('transition'))
  assert.deepEqual(bare.metrics,pair.metrics)
})
test('On-air stem changes need an audible result. Grade is identical with and without hand movements',()=>{
  const altered=performance({controls(log,k,t){
    if(k===190)log.control(t,{deck:1,type:'button',label:'Vocal stem'},true)
    if(k===240)log.control(t,{deck:2,type:'button',label:'Instrument stem'},true)
  }})
  assert.ok(altered.keys.includes('vocal')&&altered.keys.includes('mashup'))
  assert.equal(altered.score,performance().score)
})
test('A brief low-EQ trade leaves a steady groove alone. A longer break can earn one release',()=>{
  const playing=performance({route:()=>[1],shift:false,signal(s,t){
    const cut=t>=6&&t<7.7||t>=10&&t<13||t>=14&&t<17
    s.listening.low=cut?0:1
    s.listening.bassPresent=!cut
  }})
  assert.deepEqual(playing.keys,['break','return'])
  assert.ok(playing.events[0].t>=11.9&&playing.events[1].t===13)
})
test('Slow gain changes and a 45-second low cut cannot masquerade as a blend or a bass return',()=>{
  const context=new MasterContext(),clock={value:.8,upper:.74}
  const log=new SetLog(2,60,'blend'),events=[]
  for(let i=1;i<=1200;i++){
    const t=i/20,level=.15-.07*Math.sin(t*.6)
    const s={pulse:true,level,bpm:120,rhythm:.9,bass:1,energy:.52}
    const power=level*level
    s.listening=context.sample(t,.05,s,clock,t<12?power*.6:0,...a.map(v=>v*power))
    assert.equal(s.listening.shift,0)
    assert.equal(s.listening.motion,0)
    log.update(t,.05,s,decks([1,2],t,120));events.push(...log.drain())
  }
  assert.deepEqual(events.map(e=>e.kind),['break'])
})
test('Numeric analysis is reproducible after a clock gap. A kick is optional for a pulse',()=>{
  const m=new MasterAnalyzer()
  function sample(t){
    const f=Math.round(t*50)%25
    return m.sample(t,.02,.13,0,.001,.002,f<3?.012:.0002,f<2?.006:.0001)
  }
  const start=sample(0)
  for(let i=1;i<800;i++)sample(i/50)
  const last=sample(16)
  assert.ok(Math.abs(last.bpm-120)<1)
  assert.ok(last.listening.flow>.6)
  assert.equal(last.listening.bassPresent,false)
  assert.deepEqual(sample(30),start)
  assert.deepEqual(sample(0),start)
})
