import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,settle,loadCareer,fee} from '../public/career.js'
import {parseSave,exportSave} from '../public/savefile.js'
import {beginSeries,currentStop,receipts,seriesLock,victory} from '../public/series.js'
function touring(){
  return Object.assign(newCareer(),{intro:'played',unlocked:7,credits:400,night:15,shows:Array(8).fill(1),rep:1140})
}
const booking=(s,id,score=85,partner)=>settle(s,{kind:'live',eligible:true,id,score,partner,metrics:[84,91,80,77]})
const choice={name:'Orbit',stops:[0,2,7],budget:1,code:3}
test('tour access, stop order and optional charges are gated by the chosen production',()=>{
  assert.equal(beginSeries(newCareer(),choice,60),false)
  const s=touring()
  assert.equal(beginSeries(s,{...choice,stops:[0,2,1]},60),false)
  assert.equal(beginSeries(s,{...choice,stops:[2,2,7]},60),false)
  assert.equal(beginSeries(s,{...choice,name:'  '},60),false)
  assert.equal(beginSeries(s,choice,0),false)
  s.shows[7]=0
  assert.ok(seriesLock(s,3))
  assert.equal(beginSeries(s,choice,60),false)
  assert.equal(s.credits,400)
  s.shows[7]=1
  assert.equal(beginSeries(s,choice,60),true)
  assert.equal(s.credits,340);assert.equal(s.ledger[0].amount,-60)
  assert.equal(beginSeries(s,choice,60),false)
  assert.equal(s.credits,340)
})
test('an unrelated gig, an unplayed slot and an incomplete practice take leave the route alone',()=>{
  const s=touring()
  beginSeries(s,choice,60)
  booking(s,1,95)
  for(const data of [{kind:'demo'},{kind:'arcade',played:false},{kind:'live',eligible:false}]){
    settle(s,{kind:'live',eligible:true,id:0,score:92,...data})
  }
  assert.equal(currentStop(s),0)
  assert.equal(s.series.active.shows.length,0)
  booking(s,0)
  assert.equal(currentStop(s),2)
  const v=parseSave(exportSave(s))
  assert.deepEqual(v.series,s.series)
  v.series.active.stops[1]=6
  assert.equal(loadCareer({...v,series:{active:{...v.series.active,stops:[1,2,7]}}}).series.active,null)
})
test('the three-stop festival circuit pays after the shows and never adjusts the promoter score',()=>{
  const s=touring(),other=touring()
  beginSeries(s,choice,60)
  for(const id of choice.stops){
    const total=s.credits,base=fee(s,id)
    const a=booking(s,id),b=booking(other,id)
    assert.deepEqual(a.metrics,b.metrics);assert.equal(a.score,b.score);assert.equal(s.rep,other.rep)
    assert.equal(a.cash,b.cash+30+(id===7?140:0))
    assert.equal(a.cash,base+30+(id===7?140:0))
    assert.equal(s.credits,total+a.cash)
    assert.equal(a.fans,b.fans+15)
  }
  const archive=s.series.archive[0]
  assert.ok(victory(archive));assert.equal(currentStop(s),null)
  assert.deepEqual(receipts(archive),{revenue:90,outlay:60,bonus:140,net:170,fans:45})
  assert.deepEqual(parseSave(exportSave(s)).series,s.series)
  assert.equal(s.series.tapes[3].number,1)
  assert.equal(booking(s,7).cash,fee(s,7)-60)
})
test('all four tour goals can be completed with DIY, with a B2B required on Double bill',()=>{
  const s=touring()
  for(const [code,scores,guest,pass] of [[0,[90,90,45],false,true],[1,[90,90,93],false,false],[1,[90,90,45],true,true],[2,[81,82,82],false,false],[2,[80,82,84],false,true],[3,[85,90,69],false,false],[3,[80,80,80],false,true]]){
    assert.ok(beginSeries(s,{...choice,budget:0,code},0))
    choice.stops.forEach((id,i)=>booking(s,id,scores[i],guest&&i===1?'zig':''))
    assert.equal(victory(s.series.archive[0]),pass)
  }
  assert.equal(s.series.tapes.filter(Boolean).length,4)
  const again=parseSave(exportSave(s))
  assert.equal(again.series.archive.length,7)
  assert.equal(again.series.tapes[1].shows[1].partner,'zig')
})
