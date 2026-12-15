import {test} from 'node:test'
import assert from 'node:assert/strict'
import {workshops,status,studyRoom,markRehearsal,signRecord,fitMat} from '../public/workshops.js'
import {loadCareer,newCareer,contacts} from '../public/career.js'
import {byPair} from '../public/pair-music.js'
import {byLesson} from '../public/lessons.js'

test('all eight mentors require a corrected ear drill, a handoff and a listening decision',()=>{
  const s=newCareer(),before=structuredClone(s)
  assert.equal(new Set(workshops.map(w=>w.id)).size,8)
  assert.equal(new Set(workshops.map(w=>w.mentor)).size,8)
  for(const {id,mentor,pair,answer,choices} of workshops){
    assert.ok(byLesson[id]&&byPair[pair]&&contacts[mentor]&&choices[answer])
    assert.equal(fitMat(s,id),false)
    assert.equal(signRecord(s,id,answer),false)
    if(!s.pairBadges.includes(pair))s.pairBadges.push(pair)
    assert.equal(status(s,id).booth,'pair')
    assert.equal(signRecord(s,id,answer),false)
    s.ears.units[id].fixed=4
    assert.equal(status(s,id).ready,true)
    assert.equal(signRecord(s,id,1-answer),false)
    assert.equal(signRecord(s,id,answer),true)
    assert.equal(signRecord(s,id,answer),false)
    assert.equal(s.hearts[mentor],1)
    assert.equal(fitMat(s,id),true)
    assert.equal(status(s,id).playing,true)
    assert.deepEqual(loadCareer(s).study,s.study)
  }
  for(const key of ['fans','rep','credits','night','best','shows','unlocked','owned','active'])assert.deepEqual(s[key],before[key])
  assert.ok(fitMat(s,''))
  assert.equal(s.study.mat,'')
})
test('one practice path is enough, with evidence from that source only',()=>{
  const s=newCareer(),id='phase'
  s.ears.units[id].fixed=1
  assert.equal(markRehearsal(s,id,'arcade',{complete:false,hits:4}),false)
  assert.equal(markRehearsal(s,id,'arcade',{complete:true,hits:2}),false)
  assert.equal(markRehearsal(s,id,'demo',{pulse:28,marks:2}),false)
  assert.equal(status(s,id).ready,false)
  assert.equal(markRehearsal(s,id,'arcade',{complete:true,hits:3}),true)
  assert.equal(status(s,id).booth,'pads')
  assert.equal(status(s,'drift').booth,'')
  for(const src of ['window','live','file']){
    assert.equal(markRehearsal(s,id,src,{pulse:15.98,marks:2}),false)
    assert.equal(markRehearsal(s,id,src,{pulse:17,marks:0}),false)
    assert.equal(markRehearsal(s,id,src,{pulse:16,marks:1}),true)
    assert.equal(status(s,id).booth,src)
    assert.deepEqual(loadCareer(s).study,s.study)
  }
  s.hearts.ren=5
  assert.ok(signRecord(s,id,0))
  assert.equal(s.hearts.ren,5)
})
test('unknown workshops and unsigned slipmats are filtered on restore',()=>{
  assert.deepEqual(studyRoom({signed:['stems','stems','bogus'],mat:'phase',practice:{bass:'demo',phrase:'file',other:'live'}}),
    {signed:['stems'],mat:'',practice:{phrase:'file'}})
  assert.deepEqual(loadCareer({version:2}).study,studyRoom())
  assert.equal(signRecord(newCareer(),'toString',0),false)
  assert.equal(markRehearsal(newCareer(),'constructor','live',{pulse:21,marks:8}),false)
})
