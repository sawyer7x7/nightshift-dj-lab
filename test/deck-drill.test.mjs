import test from 'node:test'
import assert from 'node:assert/strict'
import {DeckDrill} from '../public/deck-drill.js'

function run(){
  const r=new DeckDrill()
  const a={id:2,get_bpm:120,get_title:'Opening',eq_low:.51},b={id:4,get_bpm:120,get_title:'Next',eq_low:.07}
  let time=0
  function step(decks,off=[],repeat=12,frozen=false){
    const base=time
    for(let i=0;i<repeat;i++){
      time+=.1
      const timestamps=Object.fromEntries([...off,...decks.map(d=>d.id)].map(id=>[id,frozen?base:time]))
      r.advance(time,decks,off,timestamps)
    }
  }
  return {r,a,b,step}
}
test('Deck check cannot complete on fixed readings, disappearing decks, or an unrelated cut',()=>{
  const {r,a,b,step}=run()
  step([a],[],25,true);assert.equal(r.step,0)
  step([a,b]);assert.equal(r.step,0)
  step([a]);assert.equal(r.first,2)
  step([{id:1},b]);assert.equal(r.step,1)
  step([a,b]);assert.equal(r.second,4)
  step([a,b]);a.eq_low=.1;b.eq_low=.5;step([a,b])
  assert.equal(r.step,3);assert(r.trade)
  step([b]);assert.equal(r.step,3)
  step([b],[2],16,true);assert.equal(r.step,3)
  step([b],[1]);assert.equal(r.step,3)
  step([b],[2]);assert.equal(r.step,4)
  assert.match(r.instruction()[1],/D2 → D4/)
  assert.deepEqual(r.findings()[0],['Track titles','D2 + D4'])
})
test('Optional skip preserves an honest report, restart clears checks',()=>{
  const {r,a,b,step}=run()
  r.skip();assert.equal(r.step,0)
  step([a]);step([a,b]);r.skip();step([b],[2])
  assert.equal(r.step,4)
  assert.match(r.instruction()[1],/skipped/)
  assert(!r.trade)
  const next=new DeckDrill()
  assert.equal(next.step,0)
  assert.equal(next.controls.size,0)
})
test('The check requires a real low reversal with both decks and a confirmed initial state',()=>{
  const {a,b,r,step}=run()
  step([a]);a.eq_low=.1;b.eq_low=.5;step([a,b])
  assert(!r.trade)
  a.eq_low=.5;b.eq_low=.1;step([a,b]);step([a])
  a.eq_low=.03;b.eq_low=.5;step([a,b])
  assert(!r.trade)
  a.eq_low=.5;b.eq_low=.1;step([a,b]);a.eq_low=.04;b.eq_low=.5
  step([a,b],[],1);assert(!r.trade)
  step([a,b]);assert(r.trade)
})
test('A stale low knob cannot count as a recent bass exchange even if deck flags are updating',()=>{
  const {a,b,r,step}=run()
  step([a]);step([a,b]);step([a,b])
  assert.equal(r.before,true)
  a.eq_low=.03;b.eq_low=.5
  const t=r.last
  for(let i=1;i<10;i++){
    const n=t+i*.1
    r.advance(n,[a,b],[],{2:n,4:n},{2:t+.1,4:n})
  }
  assert.equal(r.trade,false)
})
