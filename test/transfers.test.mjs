import test from 'node:test'
import assert from 'node:assert/strict'
import {Transfers,transitionGuide,transitionStats,transitionTitle} from '../public/transfers.js'
const a={id:1,is_audible:true,get_title:'Echoes',get_bpm:120}
const b={id:2,is_audible:true,get_title:'Stars',get_bpm:121}
const grid={diff:1,half:false,ms:135,beats:.27}
function fixture(){
  const changes=new Transfers()
  let n=0
  return {changes,run(seconds,ds,level=.1,events=[]){
    for(let i=0;i<Math.round(seconds*20);i++){
      ++n;const t=n/20
      changes.step(t,{level,pulse:level>0},ds,i===0?events:[],grid)
    }
  }}
}
test('Measured overlap uses clean solo sections for the change in master level',()=>{
  const {run,changes}=fixture()
  run(3,[a]);run(4,[a,b],.1,[{kind:'swap'},{kind:'mashup'}]);run(6,[b,a],.35);run(3,[b],.2)
  assert.equal(changes.items.length,1)
  const m=changes.items[0]
  assert.equal(m.blend,10);assert.equal(m.from.title,'Echoes');assert.equal(m.to.title,'Stars')
  assert.ok(Math.abs(m.delta-6.02)<.01)
  assert.equal(m.swaps,1);assert.equal(m.combo,true)
  assert.ok(m.split);assert.equal(transitionGuide(m).lesson,'level')
  assert.match(transitionStats(m),/\+6.0 dB/);assert.match(transitionTitle(m),/D1 · Echoes/)
})
test('Reversed fade, three decks, a private feed, metadata loss, silence and short flickers stay out of the recap',()=>{
  for(const mid of [[a,b,{...a,id:3}],[a,{...b,is_audible:false}],[],null]){
    const {run,changes}=fixture()
    run(3,[a]);run(1,[a,b]);run(1,[a])
    run(1,mid||[a,b],mid?.length?.18:0);run(1,[b]);run(.2,[a]);run(2,[b])
    assert.equal(changes.items.length,0)
  }
})
test('Cut with little solo context keeps level unknown. Long exchanges cap at 120 entries',()=>{
  const {run,changes}=fixture()
  run(.5,[a]);run(.9,[b])
  assert.equal(changes.items.length,1)
  assert.equal(changes.items[0].delta,null)
  assert.equal(transitionGuide(changes.items[0]).lesson,'phrase')
  for(let i=0;i<203;i++)run(.86,[i%2?b:a])
  assert.equal(changes.items.length,120)
  assert.equal(changes.items[119].i,204)
})
test('Exercise recommendations distinguish speed, phase, double time, stem layering and EQ',()=>{
  const {run,changes}=fixture()
  run(2,[a]);run(8,[a,b]);run(3,[b])
  const m=changes.items[0]
  assert.equal(transitionGuide(m).lesson,'drift')
  assert.equal(transitionGuide({...m,tempo:.1}).lesson,'phase')
  assert.equal(transitionGuide({...m,half:true}).lesson,'half')
  assert.equal(transitionGuide({...m,split:false,parts:1}).lesson,'stems')
  assert.equal(transitionGuide({...m,split:false}).lesson,'phrase')
  assert.equal(transitionGuide({...m,split:false,swaps:1}).lesson,'bass')
})
