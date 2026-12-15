import {test} from 'node:test'
import assert from 'node:assert/strict'
import {drills,BoothLesson} from '../public/club-lessons.js'
import {tracks} from '../public/club-crate.js'
import {loadCareer} from '../public/career.js'

function exercise(kind){
  const lesson=new BoothLesson(kind)
  const [a,b]=drills[kind].pair.map((cut,id)=>({cut,id,tempo:tracks[cut].bpm,mask:15,
    beat:96,low:.5,playing:true,active:15,level:.02,air:id?0:.02,phone:false,fx:-1,wet:.45}))
  let time=0
  const tick=(seconds=1)=>{
    for(let i=0;i<seconds*20;i++){
      const snapshot=JSON.stringify([a,b])
      lesson.sample({started:true,t:time+=.05,decks:[a,b],monitor:.6})
      assert.equal(JSON.stringify([a,b]),snapshot,'Lessons must never change playback')
    }
  }
  return {lesson,a,b,tick}
}

test('four-bar and 16-bar challenges require continuous audible overlap and a real swap',()=>{
  for(const kind of ['blend','long']){
    const {a,b,tick,lesson}=exercise(kind)
    tick()
    b.phone=true;b.tempo=a.tempo;tick(1.2)
    b.phone=false;b.low=0;tick()
    assert.equal(lesson.marks.length,3)
    b.air=.01;tick(4);b.beat+=.43;tick(1);b.beat-=.43
    tick(4);assert.equal(lesson.marks.length,3)
    tick(kind==='long'?30:5)
    assert.equal(lesson.marks.length,4)
    a.low=0;b.low=.5;tick()
    a.air=0;tick(3)
    assert.ok(lesson.done)
    assert.equal(lesson.summary().progress,6)
  }
})

test('vocal layer must have an active vocal and backing before it counts',()=>{
  const {lesson,a,b,tick}=exercise('layer')
  tick();a.mask=7;b.mask=8;tick()
  b.tempo=a.tempo;b.air=.02;b.active=1
  tick(3);assert.equal(lesson.marks.length,2)
  b.active=8;tick()
  a.mask=6;b.active=9;b.mask=9;tick()
  b.mask=15;tick()
  a.air=0;tick(3)
  assert.ok(lesson.done)
})

test('double time requires the actual ratio and an audible echo send',()=>{
  const {lesson,a,b,tick}=exercise('double')
  tick();b.phone=true;b.tempo=155;tick(2)
  assert.equal(lesson.marks.length,1)
  b.tempo=172;tick(2)
  b.phone=false;a.fx=0;a.wet=0;tick()
  assert.equal(lesson.marks.length,2)
  a.wet=.4;tick();a.air=0;b.air=.01;tick(3)
  assert.ok(lesson.done)
})

test('manual matching distinguishes an assisted attempt and measures timing',()=>{
  const {lesson,a,b,tick}=exercise('ears')
  tick();b.synced=true;b.phone=true;tick()
  assert.equal(lesson.marks.length,1)
  b.synced=false;tick()
  b.tempo=a.tempo;b.beat+=.4;tick(4);assert.equal(lesson.marks.length,3)
  b.beat-=.4;tick(3);b.phone=false;b.low=0;tick()
  b.air=.022;tick(9);b.low=.5;a.low=0;tick();a.air=0;tick(3)
  assert.ok(lesson.done)
  assert.match(lesson.summary().advice,/assistance/)
})
test('desktop and planned sets retain the right source in career history',()=>{
  const s=loadCareer({version:3,history:['club','decks'].map(kind=>({id:0,kind,metrics:[59,80,72,81]}))})
  assert.deepEqual(s.history.map(g=>g.kind),['club','decks'])
})
