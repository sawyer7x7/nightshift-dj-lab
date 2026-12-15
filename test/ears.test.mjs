import test from 'node:test'
import assert from 'node:assert/strict'
import {syllabus,drill,initialAdjustment,goal,accepted,answer,completeSkill,feedback,describeError,progress,recommend} from '../public/lessons.js'
import {arrange,earClip,clipSetting} from '../public/ear-audio.js'
import {newCareer,loadCareer} from '../public/career.js'
import {Performance,padById} from '../public/arcade.js'

test('all exercises have two audible alternatives and a reachable correction at all difficulties',()=>{
  for(const unit of syllabus){
    assert.equal(unit.pads.length,4)
    for(const id of unit.pads)assert.ok(padById[id])
    for(const tier of [0,1,2]){
      const q=drill(unit.id,tier,2145643531+tier)
      const reference=clipSetting(q,q.correct),other=clipSetting(q,1-q.correct)
      assert.equal(goal(q),reference)
      assert.equal(initialAdjustment(q),other)
      assert.equal(accepted(q,reference),true)
      assert.equal(accepted(q,other),false)
      assert.ok(describeError(q).length>5)
      assert.ok(feedback(q,other).length>10)
      assert.ok(!feedback(q,other).includes('undefined'))
      assert.equal(accepted(q,NaN),false)
      const [min,,step]=unit.range
      const index=(reference-min)/step
      assert.ok(Math.abs(Math.round(index)-index)<1e-6)
      const correct=earClip(q,reference,12000),fault=earClip(q,other,12000)
      assert.equal(correct.frames,fault.frames)
      assert.notEqual(correct.left[1100],undefined)
      let delta=0,power=0,max=0
      for(let i=0;i<correct.frames;i++){
        for(const ch of ['left','right']){
          const a=correct[ch][i],b=fault[ch][i]
          power+=a*a
          max=Math.max(max,Math.abs(a),Math.abs(b))
          delta+=(a-b)**2
        }
      }
      assert.ok(max<.6&&max>.05,unit.id+' bounded audio')
      assert.ok(Math.sqrt(power/(correct.frames*2))>.01)
      assert.ok(Math.sqrt(delta/(correct.frames*2))>.001,unit.id+' alternatives must differ')
      assert.equal(Math.abs(correct.left.at(-1)),0)
    }
  }
})
test('the repair aligns each rim or slow kick to the reference at all tempos',()=>{
  for(const id of ['phase','half','drift'])for(let n=0;n<32;n++){
    const q=drill(id,n%3,n*991875)
    const grid=arrange(q,goal(q))
    for(const e of grid.events.filter(x=>x.lane===1&&x.draw)){
      assert.equal(e.b%1,0)
      if(id==='half')assert.equal(e.b%2,0)
    }
    assert.ok(arrange(q).events.some(e=>e.draw&&e.lane===1&&e.b%1!==0))
  }
})
test('reward for each skill once even when replaying other tiers or restoring a career',()=>{
  let s=newCareer()
  const start=s.credits
  for(const u of syllabus)for(const d of [0,1,2,1]){
    const q=drill(u.id,d,4564154)
    assert.equal(completeSkill(s,q,goal(q)),null)
    assert.equal(answer(s.ears,q,1-q.correct),true)
    assert.equal(answer(s.ears,q,q.correct),false)
    assert.equal(completeSkill(s,q,initialAdjustment(q)),null)
    assert.equal(completeSkill(s,q,goal(q)).first,d===0)
    assert.equal(completeSkill(s,q,goal(q)),null)
    s=loadCareer(JSON.parse(JSON.stringify(s)))
  }
  assert.deepEqual(Object.values(s.ears.units),syllabus.map(()=>({tries:4,correct:0,fixed:7})))
  assert.equal(s.credits,start+80);assert.equal(s.rep,0)
  assert.equal(s.night,1);assert.equal(s.ledger.length,8)
  assert.deepEqual(progress({level:8,units:{phase:{tries:-2,correct:10,fixed:'7'}}}),progress())
})
test('the follow-up patterns are independent 64-beat guided exercises',()=>{
  for(const unit of syllabus){
    const game=new Performance(4,{drill:true,lesson:true,routine:unit.pads,pattern:'free'})
    assert.equal(game.duration,32)
    assert.equal(game.free,false)
    for(const t of game.targets)game.tap(t.id,t.at*60/game.bpm)
    assert.equal(game.hits,4)
    assert.equal(game.report().score,100)
  }
  assert.equal(recommend([{tag:'Grid'}],[42,50],false),'drift')
  assert.equal(recommend([{tag:'Swap'}],[42,50],false),'bass')
  assert.equal(recommend([{tag:'Stems'}],[42,50],false),'stems')
})
