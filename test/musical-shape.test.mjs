import test from 'node:test'
import assert from 'node:assert/strict'
import {SetLog,rooms} from '../public/engine.js'
import {MusicalShape,arcFit} from '../public/musical-shape.js'

const run=(id,signal,controller=false,dt=.1,length=600)=>{
  const log=new SetLog(id,length,'open')
  for(let i=1;i<=Math.round(length/dt);i++){
    const t=i*dt
    const decks=!controller?[]:(t%56<38?[{id:1+Math.floor(t/56)%2,get_bpm:120}]:[1,2].map(n=>({id:n,get_bpm:120,eq_low:(t%56>45)===(n===1)?.15:.72})))
    const s={pulse:true,energy:.3,bass:1,level:.12,rhythm:.66,bpm:120,lowShare:.54,highShare:.12,...signal(t)}
    log.update(t,dt,s,decks)
  }
  return log.report()
}
test('Busy controller metadata does not buy points for an unchanged signal',()=>{
  const steady=()=>({})
  const audio=run(0,steady),busy=run(0,steady,true)
  assert.deepEqual(audio.metrics,busy.metrics)
  assert.equal(audio.score,busy.score)
  assert.equal(audio.metrics[3],0)
  assert.ok(busy.notes.find(n=>n.tag==='Swap'))
  assert(audio.score<75)
  const mute=run(0,()=>({energy:.6,rhythm:0,bpm:0}),true)
  assert.equal(mute.metrics[2],0)
})
test('Slow musical development and cuts both count, while half-time readings alone do not',()=>{
  const soft=t=>({lowShare:.55+.18*Math.sin(t*.047),energy:.32+.21*t/600})
  const sharp=t=>({bpm:Math.floor(t/44)%2?120:137})
  const octave=t=>({bpm:Math.floor(t/44)%2?80:160})
  assert(run(0,soft).metrics[3]>85)
  assert(run(0,sharp).metrics[3]>85)
  assert.equal(run(0,octave).metrics[3],0)
  assert.deepEqual(run(0,soft,false,.05).metrics,run(0,soft,true,.1).metrics)
})
test('Each room prefers its own intended arc to the same music in reverse',()=>{
  for(const [id,r] of rooms.entries()){
    const stage=t=>Math.min(2,Math.floor(t/200))
    const sound=(t,back)=>({energy:r.target[back?2-stage(t):stage(t)],lowShare:.57+.14*Math.sin(t/23)})
    const ideal=run(id,t=>sound(t,false)),back=run(id,t=>sound(t,true))
    assert(ideal.score>=r.pass)
    assert(ideal.metrics[0]>back.metrics[0]+8,r.name)
    assert(ideal.score>run(id,()=>({energy:.48}),true).score+10)
  }
})
test('Very short or unavailable audio cannot create artificial changes across a disconnect',()=>{
  const q=new MusicalShape()
  q.sample(0,.1,{energy:.04})
  assert.equal(q.grade(),0)
  const take=run(1,t=>t>255&&t<260?{lost:true}:{energy:t>260?.8:.4})
  assert.equal(take.metrics[3],0)
  assert(take.notes.find(n=>n.tag==='Signal'))
  assert.equal(arcFit([.3,.55,.8],[{time:20,sum:10},{time:0,sum:0},{time:20,sum:6}],.64),.64)
})
