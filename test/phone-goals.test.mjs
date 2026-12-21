import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,finishBedroom} from '../public/career.js'
import {offers,book} from '../public/calendar.js'
import {beginSeries,recordShow} from '../public/series.js'
import {rooms,repNeeded,award} from '../public/engine.js'
import {nextGoal} from '../public/phone-goals.js'

function makeCareer(){
  const s=newCareer()
  finishBedroom(s,false)
  s.unlocked=2;s.rep=186;s.night=3
  s.shows[0]=s.shows[1]=1
  return s
}

test('a brand new career offers a preview without skipping the lesson',()=>{
  const s=newCareer(),before=structuredClone(s)
  const goal=nextGoal(s)
  assert.equal(goal.kind,'map')
  assert.equal(goal.title,rooms[0].name)
  assert.deepEqual(s,before)
})

test('the destination and the setup shortcut follow the real unlock rules',()=>{
  const s=makeCareer(),g=nextGoal(s)
  assert.equal(g.title,'Sunbreak')
  assert.equal(g.room,2)
  assert.equal(g.gate.left,0)
  assert.equal(g.line,'5 min · 70+ at Sublevel')
  for(let i=0;i<rooms.length-1;i++){
    s.unlocked=i
    s.rep=repNeeded[i]-1
    s.shows.fill(0)
    const a=nextGoal(s)
    assert.equal(a.art,i+1)
    assert.equal(a.room,i===1?0:i)
    assert.equal(a.gate.left,1)
    assert.equal(a.gate.pass,rooms[i].pass)
    s.shows[i]=1
    assert.match(nextGoal(s).line,/Rebooked/)
    assert.equal(award(s,0,1).unlocked,i+1)
    s.shows[i]=0
    s.rep=repNeeded[i]+1
    assert.equal(nextGoal(s).gate.left,0)
    assert.equal(award(s,i,rooms[i].pass-1).unlocked,i)
    assert.equal(award(s,i,rooms[i].pass).unlocked,i+1)
  }
})

test('a calendar reservation takes precedence over a tour, including stop zero',()=>{
  const s=makeCareer()
  s.shows[2]=1
  assert.ok(beginSeries(s,{name:'Last train west',budget:0,code:0,stops:[0,2,1]},0))
  assert.equal(nextGoal(s).kind,'tour')
  assert.equal(nextGoal(s).room,0)
  for(const o of offers(s)){
    assert.ok(book(s,o.id))
    const before=structuredClone(s),goal=nextGoal(s)
    assert.equal(goal.kind,'booking')
    assert.equal(goal.room,o.room)
    assert.equal(goal.title,o.name)
    assert.equal(goal.line,o.condition)
    assert.deepEqual(s,before)
  }
  book(s,'')
  recordShow(s,0,87,'')
  assert.equal(nextGoal(s).room,2)
  assert.equal(nextGoal(s).label,'Tour stop 2 / 3')
})

test('festival first, then nearest residency, then tours',()=>{
  const s=makeCareer()
  s.unlocked=7;s.shows.fill(2);s.shows[7]=0
  assert.equal(nextGoal(s).room,7)
  s.shows[7]=1
  assert.equal(nextGoal(s).kind,'residency')
  assert.equal(nextGoal(s).room,0)
  s.shows.fill(3)
  assert.equal(nextGoal(s).kind,'tours')
  assert.equal(nextGoal(s).room,undefined)
})
