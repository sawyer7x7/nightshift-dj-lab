import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,nextRoom,bookingPay,playedFee,collectTips,settle,showcase,equipment} from '../public/career.js'
import {rooms,venueGate} from '../public/engine.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {SetAwards} from '../public/awards.js'
import {listeningVersion} from '../public/master-context.js'
import {venueChoices,sideStage,stageChoice,location} from '../public/side-stages.js'

const good={pulse:true,rhythm:.9,energy:.45,listening:{v:listeningVersion,upper:.7,flow:.72}}
function play(q,seconds,score=70,s=good,performed=true){
  let t=q.previous||0
  const grade=()=>score
  for(let i=0;i<seconds*4;i++)q.step(t+=.25,s,[],[],.8,grade,t,performed)
  return q
}
const booking=(s,id,score,terms,minutes=10)=>settle(s,{id,eligible:true,score,terms,kind:'live',minutes})
test('The paid clock needs five minutes of received music and 70. Missing time, silence and pauses do not count',()=>{
  const q=new SetAwards(true,600)
  play(q,80,99,{pulse:false})
  play(q,15,99,{...good,lost:true})
  q.step(125,good,[],[],1,()=>100,125)
  play(q,299.75,95)
  assert.equal(q.music,299.75);assert.equal(q.lock,null);assert.ok(q.progress()<1)
  play(q,.25,69);assert.equal(q.lock,null)
  play(q,1,70)
  assert.deepEqual(q.lock,{t:426,score:70,seconds:301})
  assert.equal(q.progress(),1)
  play(q,1,20)
  assert.equal(q.lock.score,70)
})
test('Small musical rests pause paid time without erasing a good crowd streak. Broken input resets it',()=>{
  const q=new SetAwards(true,600)
  play(q,12)
  q.step(12.06,{...good,pulse:false},[],[],.8,()=>74)
  assert.equal(q.music,12);assert.equal(q.streak,12)
  q.step(12.12,{...good,lost:true},[],[],.8,()=>74)
  assert.equal(q.streak,0);assert.equal(q.music,12)
})
test('A first desktop handoff can qualify immediately. Live controllers work without a deck feed',()=>{
  const q=play(new SetAwards(true,600),300,71,good,false)
  assert.equal(q.lock,null);assert.ok(q.needsHandoff)
  play(q,.25,71)
  assert.equal(q.lock.score,71)
  assert.equal(play(new SetAwards(true,600),300).lock.t,300)
  assert.equal(play(new SetAwards(false,600),300).lock,null)
})
test('An early exit keeps the rebooking, real final score and tips. They survive export without double payment',()=>{
  const s=newCareer(),q=play(new SetAwards(true,600),300)
  assert.equal(q.lock.t,300)
  assert.ok(q.tips>0)
  collectTips(s,q.tips)
  assert.equal(s.credits,40+q.tips)
  const gig=booking(s,0,62,q.terms())
  assert.ok(gig.passed&&gig.early&&gig.next)
  assert.equal(gig.cash,105);assert.equal(gig.score,62)
  assert.equal(s.rep,70);assert.equal(s.best[0],62)
  assert.equal(s.credits,40+105+q.tips)
  assert.equal(s.shows[0],1);assert.equal(s.unlocked,2)
  const restored=parseSave(exportSave(s))
  for(const key of ['tips','flair','seconds','rep','cash','early','score'])assert.equal(restored.history[0][key],gig[key])
  assert.equal(restored.credits,s.credits)
  assert.equal(restored.ledger.reduce((sum,line)=>sum+line.amount,40),s.credits)
})
test('A short showcase and incomplete unearned slots cannot consume a career date or unlock a venue',()=>{
  const s=newCareer()
  assert.equal(showcase(s,0,80),35)
  assert.equal(s.night,1);assert.equal(s.rep,0)
  for(const terms of [{music:299,locked:true},{music:330,locked:false},{music:NaN,locked:true}]){
    assert.equal(booking(s,0,96,terms),null)
  }
  assert.equal(booking(s,2,89,{music:600,complete:true}),null)
  assert.equal(s.credits,75);assert.equal(s.history.length,0)
})
test('Both opening gigs lead to Sublevel, then one earned rebooking per stop. Old careers retain their rooms',()=>{
  for(const first of [0,1]){
    const s=newCareer()
    assert.equal(s.unlocked,1);assert.equal(nextRoom(s),0)
    assert.equal(venueGate(s).next,2)
    for(const id of [first,2,3,4,5,6,7]){
      booking(s,id,70,{complete:true,music:600})
      assert.equal(s.unlocked,Math.min(7,id===first?2:id+1))
      if(id!==7)assert.equal(nextRoom(s),s.unlocked)
    }
    assert.equal(venueGate(s),null)
    assert.equal(parseSave(exportSave(s)).unlocked,7)
  }
  const old={...newCareer(),unlocked:0}
  assert.equal(loadCareer(old).unlocked,1)
  assert.equal(loadCareer({...old,unlocked:5}).unlocked,5)
})
test('Longer sets pay their own full fee. Only played time counts toward early income',()=>{
  const s=newCareer()
  for(const [n,cash] of [[10,240],[30,535],[60,1015]]){
    const p=bookingPay(s,0,n,'live')
    assert.equal(p.total,cash);assert.equal(p.finish,3*n)
    assert.equal(playedFee(p,{music:n*30},n),Math.round((cash-p.finish)/2))
    assert.equal(playedFee(p,{music:n*60-.6},n),cash-p.finish)
    assert.equal(playedFee(p,{complete:true,music:n*60},n),cash)
    assert.equal(booking(newCareer(),0,70,{complete:true,music:n*60},n).cash,cash)
  }
})
test('Print stand, booking desk and road cases stack independently and never change skill or REP',()=>{
  const s=newCareer();s.credits=2000
  const base=bookingPay(s,0,10,'live').total
  for(const [key,amount] of [['screenprint',35],['agency',42],['flightcase',65]]){
    const prev=bookingPay(s,0,10,'live')
    assert.ok(equipment(s,key,true))
    assert.equal(bookingPay(s,0,10,'live').total-prev.total,amount)
  }
  assert.equal(s.credits,370)
  const result=booking(s,0,70,{complete:true,music:600})
  assert.equal(result.cash,base+142)
  assert.equal(s.rep,70);assert.equal(result.score,70)
  assert.ok(bookingPay(s,7,60,'live').earnings.cash>142)
})
test('Ten stages share eight promoter slots. A location never bypasses the career gate',()=>{
  const venues=venueChoices(rooms),s=newCareer()
  assert.equal(rooms.length,8);assert.equal(new Set(venues.map(v=>v.art)).size,10)
  assert.deepEqual(venues.filter(v=>v.venue<=s.unlocked).map(v=>v.name),['Velvet Room','Skyline FM'])
  for(const [key,id,stage] of [['cellar',2,1],['pier',5,6]]){
    const scene=location(rooms,id,key)
    assert.equal(scene.stage,stage);assert.equal(stageChoice(stage,key),key)
    assert.equal(scene.host,rooms[id].host);assert.deepEqual(scene.target,rooms[id].target)
    assert.equal(sideStage(0,key),undefined);assert.equal(location(rooms,0,key),rooms[0])
    assert.equal(stageChoice(0,key),'')
  }
})
