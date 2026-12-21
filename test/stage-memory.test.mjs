import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,settle,publish,draftText} from '../public/career.js'
import {rooms} from '../public/engine.js'
import {beginSeries} from '../public/series.js'
import {parseSave,exportSave} from '../public/savefile.js'
import {playedRoom,printCount,extraStages} from '../public/side-stages.js'
import {sawSet} from '../public/street-greetings.js'
import {gigChat} from '../public/night-out.js'
import {BoothTape,saveTape,openTape} from '../public/booth-tape.js'
import {addTake} from '../public/logbook.js'

const previous=()=>Object.assign(newCareer(),{unlocked:7,night:15,shows:Array(8).fill(1),credits:270,rep:1111,intro:'played'})
const save=s=>parseSave(exportSave(s))
const play=(s,id,sideKey,score=76,locked=true)=>settle(s,{kind:'live',id,eligible:true,sideKey,score,minutes:10,
  metrics:[78,84,71,70],terms:{music:locked?310:600,complete:!locked,locked}})
test('A rebooked stage stays with the journal, wall, Pulse, a friend and the tour even after a late score dip',()=>{
  const s=previous()
  assert.equal(printCount(s),'8 / 10 prints')
  assert.ok(beginSeries(s,{name:'Night bus',code:0,stops:[2,5,7],budget:0},0))
  for(const {key,venue:id,name} of extraStages){
    const gig=play(s,id,key,65)
    assert.ok(gig.early&&gig.newPrint&&gig.passed)
    assert.equal(s.shows[id],2)
    assert.equal(playedRoom(rooms,gig).name,name)
    const draft=s.drafts[0]
    assert.ok(draftText(draft,'thanks').includes(name))
    assert.ok(publish(s,draft.id,'clip'))
    s.frames[s.address]=id;s.frameEditions[s.address]=key
    s.history[0].friends=[{key:'zig',kind:'texture',t:28}]
    addTake(s,{room:id,sideKey:key,type:'live',paid:true,night:gig.night,score:gig.score,seconds:310,ratings:gig.metrics,focus:'phase'})
    const stored=save(s)
    for(const row of [stored.feed[0],stored.history[0],stored.journal[0],stored.series.active.shows.at(-1)]){
      assert.equal(playedRoom(rooms,row).name,name)
    }
    assert.ok(stored.series.active.shows.at(-1).passed)
    assert.equal(stored.frameEditions[s.address],key)
    assert.ok(gigChat(stored,'zig').line.includes(name))
    assert.equal(sawSet(stored,'zig').room,name)
    assert.equal(stored.feed[0].body.includes(name),true)
  }
  assert.equal(printCount(save(s)),'10 / 10 prints')
  assert.equal(play(s,5,'pier').newPrint,undefined)
  s.history=[]
  assert.deepEqual(save(s).stagePrints,['cellar','pier'])
})
test('Misses, stage mismatches and stale frame data do not award a print',()=>{
  const s=previous()
  play(s,2,'cellar',66,false)
  assert.deepEqual(save(s).stagePrints,[])
  const g=play(s,1,'pier')
  assert.equal(g.sideKey,undefined)
  s.frames[s.address]=1;s.frameEditions[s.address]='pier'
  s.stagePrints=['cellar','cellar','unknown']
  const restored=loadCareer(s)
  assert.equal(restored.frameEditions[s.address],undefined)
  assert.deepEqual(restored.stagePrints,['cellar'])
  assert.equal(playedRoom(rooms,restored.history[0]).name,rooms[1].name)
})
test('Booth files preserve optional stage details and reject a mismatched edition',()=>{
  const q=new BoothTape(2,'live','cellar')
  const music={level:.21,pulse:true,energy:.5,lowShare:.29,peak:.93,thump:.71}
  for(let i=0;i<=30;i++)q.sample(i/10,i/10,music,[],[],120,'Estimated',.5,i/5)
  const tape=saveTape(q.finish(3))
  assert.equal(openTape(tape).sideKey,'cellar')
  for(const bad of ['pier','__proto__',null,undefined]){
    assert.equal(openTape(JSON.stringify({...JSON.parse(tape),sideKey:bad})).sideKey,undefined)
  }
})
