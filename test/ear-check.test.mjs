import test from 'node:test'
import assert from 'node:assert/strict'
import {checkQuestion,planCheck,saveRound,savedChecks} from '../public/ear-check.js'
import {syllabus,goal,initialAdjustment} from '../public/lessons.js'
import {newCareer,loadCareer} from '../public/career.js'
import {arrange} from '../public/ear-audio.js'

test('Every single-clip answer corresponds to the rendered edit or the unchanged reference',()=>{
  for(const u of syllabus)for(let level=0;level<3;level++){
    const seen=new Set()
    for(const seed of [1,777]){
      for(const draw of [0,.95]){
        const r=checkQuestion(u.id,level,seed,draw),{q}=r
        seen.add(r.answer)
        assert.equal(r.setting,r.clean?goal(q):initialAdjustment(q))
        const hits=arrange(q,r.setting)
        if(['phase','half','drift','phrase'].includes(u.id)){
          const last=hits.events.filter(e=>e.lane&&e.draw!==false).at(-1)
          const b=u.id==='phase'?7:u.id==='drift'?15:u.id==='half'?18:8
          const at=u.id==='phrase'?hits.events.find(e=>e.key==='crash').b:last.b
          const sign=Math.sign((at-b)*(['drift','half'].includes(u.id)?-1:1))
          assert.equal(r.answer,1+sign)
        }
      }
    }
    assert.equal(seen.size,u.target==null?3:2)
  }
})
test('A new mix leads the next round. The following rounds include forgotten skills and avoid repeated sets',()=>{
  const s=newCareer()
  s.journal=[{num:9,focus:'stems'}]
  const plan=planCheck(s)
  assert.equal(plan[0].id,'stems')
  assert.equal(plan[0].why,'Take #9')
  assert(saveRound(s,plan.map((x,i)=>({...x,correct:i>0}))))
  const previous=plan.map(x=>x.id)
  const next=planCheck(s)
  assert(next.some(q=>!previous.includes(q.id)))
  assert(!next[0].why.startsWith('Take'))
  assert(saveRound(s,next.map(q=>({...q,correct:true}))))
  assert(planCheck(s).some(q=>q.id==='stems'))
  const seen=new Set()
  for(let j=0;j<32;j++){
    const more=planCheck(s)
    more.forEach(x=>seen.add(x.id))
    assert(saveRound(s,more.map(q=>({...q,correct:true}))))
  }
  assert.equal(s.listening.length,16)
  assert.equal(seen.size,8)
  assert(planCheck(s).every(x=>x.level===2))
  assert.equal(s.credits,180)
})
test('Checks only persist complete, distinct skill summaries',()=>{
  const valid={take:7,checks:syllabus.slice(0,4).map(x=>({id:x.id,level:0,correct:true,phrase:'not saved'}))}
  const rounds=savedChecks([{},valid,{checks:valid.checks.slice(1)},null,{checks:[...valid.checks.slice(1),valid.checks[1]]}])
  assert.equal(rounds.length,1)
  assert.equal(rounds[0].checks[0].phrase,undefined)
  assert.deepEqual(loadCareer({...newCareer(),listening:rounds}).listening,rounds)
})
