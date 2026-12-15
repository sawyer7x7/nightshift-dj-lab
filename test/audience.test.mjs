import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Audience,preference} from '../public/audience.js'
import {SetLog,demo,midiMessage,rehearsalCues,Analysis} from '../public/engine.js'
const full={bass:1,energy:.66,shimmer:.6,pulse:true}
const decks=[{id:1},{id:2}]
const testCrowd=(n=150)=>new Audience(Array.from({length:n},(_,i)=>({row:Math.floor(i/15),x:i%15})),1)
function run(a,seconds,signal=full,events=[],fps=30){
  for(let i=0;i<seconds*fps;i++)a.update(a.t*2,signal.energy,1/fps,120,signal,i===0?events:[])
}
const avg=(a,f)=>a.reduce((sum,p)=>sum+f(p),0)/a.length
test('each taste responds to its own cues, with human variation, onsets and release',()=>{
  for(const [id,kind] of ['break','blend','swap','transition','drums','return','vocal','mashup'].entries()){
    const a=testCrowd()
    run(a,4)
    run(a,.07,full,[{kind,t:4}])
    assert.equal(a.stats.responding,0)
    run(a,1.35)
    assert.ok(a.stats.responding>0&&a.stats.responding<a.people.length*.8)
    const primary=a.people.filter(p=>p.id===id),others=a.people.filter(p=>preference(p,kind)<.3)
    assert.ok(avg(primary,p=>p.reaction)>avg(others,p=>p.reaction)+.25,kind)
    assert.ok(new Set(a.people.filter(p=>p.charge>.2).map(p=>p.started)).size>4)
    assert.ok(new Set(a.people.map(p=>p.style)).size>=7)
    run(a,6)
    assert.equal(a.stats.responding,0)
    assert.ok(a.report().best?.kind===kind)
  }
})
test('downtempo grooves suit some guests, peak energy suits others, silence comes to rest',()=>{
  const a=testCrowd()
  const grouped=id=>avg(a.people.filter(p=>p.id===id),p=>p.a)
  run(a,8,{energy:.3,bass:.35,shimmer:.2,pulse:true})
  assert.ok(grouped(0)>grouped(5)+.14)
  run(a,8,{energy:.97,bass:1,shimmer:.76,pulse:true},[{kind:'return'}])
  assert.ok(grouped(5)>grouped(0)+.17)
  run(a,8,{energy:0,bass:0,pulse:false})
  assert.equal(a.stats.hands,0);assert.equal(a.stats.moving,0);assert.equal(a.stats.responding,0)
  assert.ok(a.people.every(p=>p.a<.03&&p.tracking<.01))
})
test('stem cues require the correct on-air deck, nearby different layers can trigger a mashup',()=>{
  const log=new SetLog(2,60,'open')
  const vocal=midiMessage([0x90,14,127]),drum=midiMessage([0x91,13,127])
  log.control(0,vocal,false);log.control(0,drum,true)
  log.update(.1,.1,full,[{id:1}]);assert.deepEqual(log.drain(),[]);assert.equal(log.notes.length,0)
  log.control(1,vocal,true);log.update(1.1,.1,full,decks)
  log.control(2,drum,true);log.update(2.1,.1,full,decks)
  assert.deepEqual(log.drain().map(x=>x.kind),['vocal','mashup'])
  assert.equal(log.notes.filter(n=>n.tag==='Possible mashup').length,1)
  assert.equal(log.notes.find(n=>n.tag==='Stems').t,1.1)
  log.control(3,midiMessage([0x90,74,127]),true)
  log.update(3.1,.1,full,decks);assert.deepEqual(log.drain(),[])
})
test('bass trade works in both orders, but needs lows and continuous evidence for both decks',()=>{
  for(const order of [1,-1])for(const bad of ['','silent','gone','one']){
    const log=new SetLog(1,120,'open')
    for(let i=0;i<75;i++){
      const a={id:1,eq_low:i<25+order*4?.5:.08},b={id:2,eq_low:i<25-order*4?.08:.5}
      log.update(i/10,.1,bad==='gone'&&i===30?{lost:true}:bad==='silent'?{...full,bass:0}:full,bad==='one'&&i>=29?[b]:[a,b])
    }
    assert.equal(log.drain().some(e=>e.kind==='swap'),!bad,bad)
  }
})
test('the soundcheck has one each of blend, swap, breakdown, return and handoff, even across frame rates',()=>{
  for(const rate of [15,29,60,120]){
    const log=new SetLog(2,32,'open'),seen=[]
    for(let i=0;i<32*rate;i++){
      log.update(i/rate,1/rate,demo(i/rate));seen.push(...log.drain())
    }
    assert.deepEqual(seen.map(e=>e.kind),['melody','blend','swap','break','return','drums','melody','transition'])
  }
  assert.equal(rehearsalCues(12.98,15.25).length,0)
  assert.equal(rehearsalCues(43.98,44.1)[0].kind,'swap')
})
test('a lasting mix texture shift is labeled without guessing a stem or a deck',()=>{
  const a=new Analysis(),log=new SetLog(1,60,'open')
  for(let i=0;i<720;i++){
    const s=a.sample(i/60,1/60,.08,.04,i>450?.08:.001,.06)
    log.update(i/60,1/60,s)
  }
  assert.deepEqual(log.drain().map(e=>e.kind),['texture'])
})
