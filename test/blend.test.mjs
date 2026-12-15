import test from 'node:test'
import assert from 'node:assert/strict'
import {BlendSession,studioReward} from '../public/blend-session.js'
import {pairs,stems,practiceMaster,beatsInLoop} from '../public/pair-music.js'
import {newCareer,loadCareer} from '../public/career.js'

test('all four handoffs require a sustained match, a blend, a trade, a hook and a finish',()=>{
  let s=newCareer()
  const initial=s.credits
  for(const p of pairs)for(const mode of ['guide','blind']){
    const a=new BlendSession(p,mode)
    let t=0
    const step=n=>{for(let i=0;i<n*10;i++)a.tick(t+=a.step/10)}
    step(10)
    assert.equal(a.phase,0);assert.equal(studioReward(s,a),0)
    const offset=a.clock(t).delta
    a.rate(t,a.target)
    assert.ok(Math.abs(a.clock(t).delta-offset)<1e-6,'tempo adjustment cannot change the current position')
    step(2);a.nudge(t,-offset)
    assert.equal(a.clock(t).locked,true)
    step(5);assert.equal(a.phase,1)
    a.fade(t,.54);step(11);assert.equal(a.phase,1,'the cue mix is private')
    a.monitor='master';step(9);assert.equal(a.phase,2)
    a.trade(t);a.trade(t);step(6);assert.equal(a.phase,2,'pending trade may be cancelled')
    a.trade(t);step(9);assert.equal(a.phase,3)
    assert.ok(a.firstSwap.distance<1e-6)
    a.toggle(t,1,3);step(5);assert.equal(a.phase,3)
    a.toggle(t,0,3);step(5);assert.equal(a.phase,4)
    assert.ok(a.fighting>1)
    a.fade(t,1);step(5);assert.equal(a.done,true)
    assert.deepEqual(a.hit.length,5)
    assert.ok(a.drain().some(x=>x.kind==='swap'))
    assert.equal(studioReward(s,a),mode==='guide'?15:0)
    assert.equal(studioReward(s,a),0)
    s=loadCareer(JSON.parse(JSON.stringify(s)))
    assert.equal(s.rep,0)
  }
  assert.equal(s.credits,initial+60)
  assert.deepEqual(s.pairBadges,pairs.map(p=>p.id))
})
test('nudge and phase assist work backwards and across the phrase loop without altering tempo',()=>{
  const m=new BlendSession(pairs[3],'guide',true)
  m.nudge(0,-65);m.align(0)
  assert.equal(m.clock(0).delta,0)
  assert.equal(m.clock(0).locked,false)
  m.rate(0,80,true);assert.equal(m.clock(8000).locked,true)
  m.nudge(8000,1)
  assert.equal(m.clock(8001).locked,false)
  assert.equal(m.clock(8001).ms,0)
  m.align(8001)
  assert.equal(m.clock(8001).locked,true)
})
test('open mixes measure manual control timing without requiring the lesson order',()=>{
  const m=new BlendSession(pairs[0],'free')
  m.fade(0,.5)
  m.tick(.1)
  m.toggle(.15,0,1);m.tick(.4)
  m.toggle(.45,1,1);m.tick(.5)
  assert.ok(m.weak>0)
  assert.ok(m.firstSwap.gap>.29)
  assert.equal(m.done,false)
  assert.ok(m.results().find(r=>r[2].includes('between low controls')))
})
test('the stereo records have four independent audible stems, downbeat starts and bounded headroom',()=>{
  for(const p of pairs)for(const side of [0,1]){
    const loop=stems(p,side,16000)
    assert.equal(loop.trace.length,1024)
    assert.equal(loop.frames,Math.round(beatsInLoop*16000*60/p.bpm))
    for(const channels of loop.lanes){
      assert.equal(channels.length,2)
      for(const c of channels)assert.ok(c.some(n=>Math.abs(n)>.05))
    }
    const {left,right,bpm}=practiceMaster(p,side,16000)
    assert.equal(bpm,p.bpm/(side?p.ratio||1:1))
    assert.notDeepEqual(left,right)
    assert.ok(left.subarray(0,1600).some(n=>n>.2))
    assert.ok(left.every(n=>Math.abs(n)<.89))
  }
})
