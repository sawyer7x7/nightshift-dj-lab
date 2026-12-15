import test from 'node:test'
import assert from 'node:assert/strict'
import {cleanPlan,ShowPlan,applyCue} from '../public/show-plan.js'
import {newCareer,loadCareer} from '../public/career.js'

test('the lighting desk stores four separate cues per venue and accepts owned looks only',()=>{
  const s=newCareer()
  const a=s.lighting[0].cues
  assert.equal(s.lighting.length,8)
  a[0].palette=3;a[0].mural=7;a[0].beams=1;a[0].dimmer=350
  a[1].mural=-1
  a[2].screen=70
  assert.equal(s.lighting[1].cues[2].screen,0)
  s.closet.push('stage.mural.7')
  const result=loadCareer(s)
  assert.deepEqual(result.lighting[0].cues[0],{palette:0,mural:7,beams:4,dimmer:65,screen:0})
  assert.equal(result.lighting[0].cues[2].screen,70)
  const original={mural:8,palette:1,beams:0}
  assert.deepEqual(applyCue(original,result.lighting[0].cues[1]),{...original,dimmer:85,screen:0})
  assert.equal(original.dimmer,undefined)
  assert.deepEqual(cleanPlan(s,{grid:-1,cues:[null,4],trigger:'2'}),cleanPlan(s))
})
function start(values={}){
  const show=new ShowPlan()
  show.set(cleanPlan(newCareer(),{enabled:true,...values}))
  return show
}
test('automatic light cues follow sustained energy at boundaries and resist flutter',()=>{
  const m=start()
  assert.equal(m.step(0,.14,.03),0)
  assert.equal(m.step(2,.39,2),0)
  assert.equal(m.step(3,.57,1),0)
  assert.equal(m.step(4.01,.56,.2),1)
  assert.equal(m.step(6,.95,.96),1)
  assert.equal(m.step(8,.9,.4),2)
  assert.equal(m.step(11,.65,2),2)
  assert.equal(m.step(13,.47,.7),2)
  assert.equal(m.step(16,.47,1),1)
  assert.equal(m.step(0,.1,.5),0)
})
test('an accent follows the selected event for four beats with cooldown and gentle mode suppresses it',()=>{
  const m=start({grid:16,trigger:2})
  const tick=(b,kind,soft=false)=>m.step(b,.48,.25,[{kind}],soft)
  assert.equal(tick(0,'swap',true),1)
  assert.equal(tick(1,'vocal'),1)
  assert.equal(tick(2.3,'swap'),1)
  assert.equal(tick(3),3)
  assert.equal(tick(6.96,'swap'),3)
  assert.equal(tick(7),1)
  assert.equal(tick(8,'swap'),1)
  assert.equal(tick(11,'swap'),3)
})
test('manual cues stay locked, work with auto off, and can be released',()=>{
  const m=start({enabled:false})
  assert.equal(m.step(.4,.91,1),-1)
  assert.equal(m.fire(5),false)
  assert.ok(m.fire(2))
  assert.equal(m.step(2,.12,1),2)
  assert.ok(m.fire(3))
  assert.equal(m.step(3,.9,1),2)
  assert.equal(m.step(4,.9,1),3)
  assert.equal(m.step(12,.1,1),3)
  assert.ok(m.fire(-1))
  assert.equal(m.step(13,.5,1),-1)
  m.preview=0
  assert.equal(m.step(14,.8,1),0)
  m.set(null)
  assert.equal(m.step(16,.8,1),-1)
  assert.equal(m.fire(0),false)
})
