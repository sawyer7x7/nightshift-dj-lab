import test from 'node:test'
import assert from 'node:assert/strict'
import {Performance} from '../public/arcade.js'
import {tapPattern,placeTap,tapAudio,assess,padOffset} from '../public/tap-trainer.js'

test('the drills count an intro, silent beats, downbeats and a true half-time section',()=>{
  const gap=tapPattern('gap',120)
  assert.equal(gap.targets[0].at,2)
  assert.equal(gap.targets.length,20)
  assert.equal(gap.targets.filter(q=>q.silent).length,8)
  assert.equal(tapPattern('bars').targets.length,8)
  const flip=tapPattern('double',111)
  assert.equal(flip.bpm,160);assert.equal(flip.targets.length,24)
  assert.equal(flip.targets[9].at-flip.targets[8].at,.75)
  assert.equal(flip.targets[17].at-flip.targets[16].at,.375)
})
test('rendered groove really goes silent for two bars and returns on beat one',()=>{
  const rate=24000
  const audio=tapAudio(tapPattern('gap',120),rate)
  assert.equal(audio.length,12*rate)
  assert.ok(audio.subarray(0,rate*6).some(x=>Math.abs(x)>.18))
  assert.ok(audio.subarray(rate*6,rate*10).every(x=>x===0))
  assert.ok(audio.subarray(rate*10).some(x=>Math.abs(x)>.25))
  assert.ok(audio.every(x=>Number.isFinite(x)&&Math.abs(x)<=.66))
})
test('a stable group of taps is required before offering any offset',()=>{
  const plan=tapPattern('pulse')
  assert.equal(placeTap(plan,1),null)
  assert.equal(assess(plan).suggested,null)
  for(const q of plan.targets){
    assert.ok(placeTap(plan,q.at+.083))
    assert.equal(placeTap(plan,q.at+.088),null)
  }
  assert.equal(assess(plan).suggested,83)
  assert.equal(assess(plan,3).suggested,null)
  for(const [i,q] of plan.targets.entries())q.ms=i%2?105:-97
  assert.equal(assess(plan).suggested,null)
  const gap=tapPattern('gap')
  for(const q of gap.targets)placeTap(gap,q.at+(q.silent?.069:0))
  assert.match(assess(gap).text,/69 ms later/)
  assert.equal(assess(gap).suggested,null)
})
test('pad adjustment changes the press judgment without scheduling a note into the past',()=>{
  assert.equal(padOffset(6444),170);assert.equal(padOffset('bad'),0)
  const p=new Performance(0,{lesson:true,inputOffset:152})
  p.tap('blend',4.152)
  assert.ok(Math.abs(p.targets[0].error)<.0001);assert.equal(p.targets[0].points,100)
  assert.ok(p.events[0].at>p.beat(4.152))
  const free=new Performance(0,{pattern:'free',inputOffset:151})
  free.tap('blend',60*8/free.bpm+.151)
  assert.ok(free.freeActions[0].quality>.9999)
})
