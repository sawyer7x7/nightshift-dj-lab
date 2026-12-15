import test from 'node:test'
import assert from 'node:assert/strict'
import {SoundStart} from '../public/downbeat.js'
import {addTake,readLog,energyAdvice,getArc,lengthPay,related} from '../public/logbook.js'
import {rooms} from '../public/engine.js'
import {newCareer,loadCareer,settle} from '../public/career.js'

test('Live clock ignores silent devices, lost feeds and isolated noise. Gaps after the start still count',()=>{
  const start=new SoundStart()
  for(let i=0;i<300;i++)assert.equal(start.read({level:0,pulse:false},.1),false)
  const music={level:.12,pulse:true}
  assert.equal(start.read(music,2),false)
  for(let i=0;i<20;i++)assert.equal(start.read({level:.002,pulse:true},.04),false)
  for(let i=0;i<4;i++)assert.equal(start.read(music,.1),false)
  assert.equal(start.read({...music,lost:true},.1),false)
  for(let i=0;i<4;i++)assert.equal(start.read(music,.1),false)
  assert.equal(start.read(music,.1),true)
  assert.equal(start.read({level:0,pulse:false},.1),true)
  assert.equal(start.read({lost:true},.1),true)
  const quiet=new SoundStart()
  quiet.start()
  assert.equal(quiet.read({lost:true},.1),false)
  assert.equal(quiet.read({level:0,pulse:false},.1),true)
})
const take={room:0,paid:false,seconds:81,ratings:[30,70,80,60],score:60,focus:'phase',type:'window',memo:'  Try the swap two bars later. ',at:22,arc:[45,63,23],markers:[30,33,52],flag:'retry'}
test('Journal restores the last 40 takes, bounded notes, marker times and no file, tracks or audio',()=>{
  const s=newCareer()
  assert.equal(addTake(s,{...take,seconds:11}),null)
  for(let i=0;i<42;i++)addTake(s,{...take,file:'Private recording',tracks:['secret'],audio:[1,2,3]})
  const next=loadCareer(JSON.parse(JSON.stringify(s)))
  assert.equal(next.journal.length,40)
  assert.equal(next.journal[0].num,42);assert.equal(next.journal.at(-1).num,3)
  assert.deepEqual(next.journal[0].markers,take.markers)
  assert.equal(next.journal[0].memo,take.memo.trim())
  assert.equal(next.journal[0].flag,'retry')
  assert.doesNotMatch(JSON.stringify(next.journal),/secret|Private recording|audio/)
  const entries=readLog([null,{}, {...take,room:8},{...take,focus:'constructor'}, {...take,type:'demo'},{...take,markers:[1,-3,999,'',null],memo:'x'.repeat(300)}])
  assert.equal(entries.length,1);assert.equal(entries[0].memo.length,220);assert.deepEqual(entries[0].markers,[1,0,81])
})
test('Practice compares the same source and venue. Paid trends also require matching length',()=>{
  const s=newCareer()
  for(const change of [{},{seconds:15},{type:'file'},{room:1},{paid:true},{paid:true,seconds:600},{paid:true}])addTake(s,{...take,...change})
  assert.deepEqual(related(s,s.journal[0]).map(v=>v.num),[7,5])
  assert.deepEqual(related(s,take).map(v=>v.num),[2,1])
})
test('Opening, middle and closing recommendations ignore unobserved sections',()=>{
  assert.deepEqual(getArc([{sum:15,time:30},{sum:.1,time:.3},{sum:0,time:0}]),[50,null,null])
  const goals=rooms[0].target.map(v=>Math.round(100*v))
  assert.equal(energyAdvice(0,goals),'')
  assert.equal(energyAdvice(0,[goals[0],null,null]),'')
  assert.match(energyAdvice(0,[99,null,null]),/Opening/)
  assert.match(energyAdvice(0,[null,null,2]),/Closing/)
})
test('Long bookings increase pay alone. Only a won venue can provide a keepsake for an owned home',()=>{
  const outcomes=[]
  for(const minutes of [10,30,60]){
    const s=newCareer()
    const result=settle(s,{kind:'live',id:0,score:87,eligible:true,minutes,metrics:[90,88,82,88]})
    s.frames={[s.address]:0,missing:0}
    const restored=loadCareer(JSON.parse(JSON.stringify(s)))
    assert.deepEqual(restored.frames,{[s.address]:0})
    assert.equal(restored.history[0].minutes,minutes)
    restored.frames[restored.address]=1
    assert.deepEqual(loadCareer(restored).frames,{})
    outcomes.push(result)
  }
  const [quick,club,full]=outcomes
  assert.equal(club.cash-quick.cash,135);assert.equal(full.cash-quick.cash,345)
  for(const name of ['score','fans','passed','metrics'])assert.deepEqual(full[name],quick[name])
  for(const kind of ['arcade','demo','pattern'])assert.equal(lengthPay(60,kind),0)
})
