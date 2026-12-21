import test from 'node:test'
import assert from 'node:assert/strict'
import {cueCount,pulseIn,partyClock,partyBeats,replyPattern,echoGame} from '../public/street-rhythm.js'
import {streetParties,outingLine,tonight,scheduleNight,readNightOut} from '../public/night-out.js'
import {partyMusic} from '../public/party-audio.js'
import {newCareer,bookingCast,finishNightOut,loadCareer} from '../public/career.js'
import {walkLine,walkPair} from '../public/street-walk.js'
import {walker,streetscape,animateStreet,streetSeed,blocks,distance} from '../public/city-map.js'

test('the whole reply is visible while listening and the next cue survives the handoff',()=>{
  for(const [area,show] of streetParties.entries())for(const tier of [0,1,2]){
    const game=echoGame(area,tier,show.bpm),beat=60/show.bpm
    for(const [round,mask] of game.pattern.entries()){
      const start=4+round*8
      const targets=[4,5,6,7].filter(i=>pulseIn(mask,i-4))
      for(const local of [.01,1.99,3.99,4.001]){
        const preview=game.guide((start+local)*beat)
        assert.equal(preview.mask,mask)
        assert.equal(preview.next,targets[0])
        assert.ok(Math.abs(preview.position-(local+.5)/8)<1e-7)
      }
      for(const [i,n] of targets.entries()){
        const at=(start+n)*beat
        assert.equal(game.guide(at-.03).next,n)
        assert.ok(game.tap(at-.02)?.good)
        assert.equal(game.guide(at).next,targets[i+1]??-1)
      }
    }
    assert.equal(game.guide(38*beat).next,-1)
    assert.equal(game.result().hits,game.result().total)
  }
})

test('the guide advances past a missed beat when the timing window closes',()=>{
  const game=echoGame(0,0,112),beat=60/112
  assert.equal(game.guide(0).current,-1)
  assert.equal(game.guide(beat*8+.206).next,4)
  assert.equal(game.guide(beat*8+.209).next,6)
  assert.equal(game.guide(beat*10+.21).next,-1)
  assert.equal(game.result().taps,0)
})

test('every call is followed by the same four-beat reply, on all twelve beat grids',()=>{
  const unique=new Set()
  for(const [i,show] of streetParties.entries()){
    const beat=60/show.bpm
    for(const tier of [0,1,2]){
      const game=echoGame(i,tier,show.bpm)
      unique.add(game.pattern.join(' '))
      assert.equal(game.result().total,[9,11,12][tier])
      assert.equal(game.result().total,cueCount(i,tier))
      for(let j=0;j<partyBeats;j++){
        const now=game.clock((j+.1)*beat)
        assert.equal(now.beat,j)
        const phase=now.phase
        if(phase==='echo'){
          const call=partyClock(game.pattern,j-4)
          assert.equal(call.phase,'listen')
          assert.equal(now.mask,call.mask)
          assert.equal(now.hit,call.hit)
          if(!pulseIn(now.mask,j%4))continue
          const tap=game.tap(j*beat+.073)
          assert.equal(tap.good,true)
          assert.equal(game.tap(j*beat+.081),null)
          assert.equal(game.tap(j*beat+.19),null)
        }else assert.equal(game.tap(j*beat+.08),null)
      }
      assert.equal(game.result().hits,game.result().total)
      assert.equal(game.result().extra,0)
      assert.equal(game.clock(1e6).phase,'finish')
      assert.equal(game.tap(NaN),null)
      assert.match(outingLine({party:true},game.result()),/Every echo/)
    }
  }
  assert.equal(unique.size,12)
})

test('early, late, unlit, skipped and repeated beats produce useful feedback without a DJ grade',()=>{
  const game=echoGame(0,0,112),beat=60/112
  assert.equal(game.tap(beat*7),null)
  assert.equal(game.tap(beat*8-.231).feedback,'A little early')
  assert.equal(game.tap(beat*8),null)
  assert.equal(game.tap(beat*9).feedback,'Try the lit beats')
  assert.equal(game.tap(beat*10+.216).feedback,'A little late')
  assert.equal(game.tap(beat*11).good,false)
  assert.equal(game.tap(beat*13),null)
  assert.equal(game.tap(beat*17).good,true)
  assert.deepEqual(game.result(),{hits:1,total:9,taps:5,extra:2,early:1,late:1})
  assert.match(outingLine({party:true},game.result()),/dark beats/)
  assert.match(outingLine({party:true},echoGame(1,0,128).result()),/stayed/)
  assert.equal(echoGame(0,2,112).tap(beat*8+.181).good,false)
  assert.equal(echoGame(0,0,112).tap(beat*8+.181).good,true)
})

test('four original party mixes fill forty beats with clean tails and audible, distinct stereo claps',()=>{
  const rate=22050
  for(const [i,show] of streetParties.entries()){
    const [song,reply]=partyMusic(i,1,rate)
    assert.equal(song.frames,Math.round(partyBeats*60/show.bpm*rate))
    assert.equal(reply.frames,Math.round(rate*.39))
    for(const take of [song,reply]){
      let peak=0,rms=0,diff=0
      assert.equal(take.rate,rate)
      assert.equal(take.frames,take.left.length)
      assert.equal(take.frames,take.right.length)
      for(let j=0;j<take.frames;j++){
        const a=take.left[j],b=take.right[j]
        peak=Math.max(peak,Math.abs(a),Math.abs(b));rms+=a*a+b*b;diff+=(b-a)**2
      }
      assert.ok(peak<.99&&peak>.1)
      assert.ok(Math.sqrt(rms/(2*take.frames))>.012)
      assert.ok(diff>1)
    }
    assert.equal(Math.abs(song.left.at(-1)),0)
    assert.equal(Math.abs(song.right[0]),0)
    const alternate=partyMusic(i,0,rate)[0]
    assert.notEqual(replyPattern(i,0).join(),replyPattern(i,1).join())
    let different=false
    for(let j=0;j<song.frames;j++)if(alternate.left[j]!==song.left[j]){different=true;break}
    assert.ok(different)
  }
})

test('nightly passers stay on the sidewalk, pause for a dance and resume on foot',()=>{
  const hero=walker()
  for(let area=0;area<4;area++){
    assert.notEqual(streetSeed(area,1),streetSeed(area,2))
    const crowd=streetscape(area,1,true),regular=streetscape(area,1,true)
    assert.deepEqual(crowd,regular)
    assert.equal(crowd.filter(p=>p.host).length,2)
    assert.ok(crowd.filter(p=>!p.host&&Math.abs(p.x)<6).length>=4)
    // route.offset is absolute depth in the character renderer.
    assert.ok(crowd.every(p=>!p.offset))
    const lead=crowd.find(p=>!p.host&&!p.crew)
    const fan=walker(lead.x,lead.z+1)
    const from=lead.x
    fan.dancing=true;fan.move='glide'
    for(let i=1;i<=50;i++)animateStreet(crowd,fan,i/25)
    assert.ok(lead.join>.97&&lead.gait<.02)
    assert.ok(Math.abs(lead.x-from)<.45)
    assert.equal(lead.move,'glide')
    fan.dancing=false
    for(let i=51;i<=121;i++)animateStreet(crowd,fan,i/25)
    assert.ok(lead.gait>.95&&lead.join<.03)
    assert.ok(Math.abs(lead.x-from)>1.5)
    assert.equal(lead.move,null)
    let paused=0,moved=0
    for(let i=122;i<1600;i++){
      animateStreet(crowd,hero,i/20)
      for(const p of crowd){
        assert.ok(Number.isFinite(p.angle+p.step+p.x+p.z+p.turn+p.a+p.reaction))
        if(p.crew&&p.gait<.01)paused++
        if(p.crew&&p.gait>.92)moved++
      }
    }
    assert.ok(paused>0&&moved>0)
    assert.notDeepEqual(regular,streetscape(area,2,true))
  }
})

test('walks visit unlocked doors, remember real highlights and reach the same spot at any frame rate or after a skip',()=>{
  for(const block of blocks)for(const key of block.people){
    const s=newCareer()
    s.night=8;s.unlocked=7;s.hearts[key]=3
    scheduleNight(s)
    const pick=tonight(s)
    assert.ok(block.places.some(p=>p.room===pick.walk&&p.kind==='gig'))
    assert.equal(loadCareer(s).neighborhood.slot.walk,pick.walk)
    assert.equal(finishNightOut(s,pick,{door:-1}),null)
    const skip=walkPair(pick)
    assert.equal(skip.update(.03,true),true)
    for(const fps of [12,30,60]){
      const pair=walkPair(pick)
      let frames=0
      while(!pair.update(1/fps)&&frames++<9*fps){
        assert.ok(distance(pair.lead,pair.dj)>.85)
      }
      assert.ok(frames/fps>5&&frames/fps<8)
      assert.ok(distance(pair.lead,skip.lead)<.005&&distance(pair.dj,skip.dj)<.005)
      assert.ok(pair.lead.step>12&&pair.dj.step>12)
    }
    assert.equal(finishNightOut(s,pick,{door:pick.walk}).earned,1)
    assert.equal(bookingCast(s,pick.walk).friends[0],key)
    assert.ok(walkLine(s,key))
    s.history=[{id:2,night:7,friends:[{key,kind:'swap',t:87}]}]
    assert.match(walkLine(s,key),/Sublevel.*bass swap/)
    assert.doesNotMatch(walkLine(s,key),/1:27/)
    assert.equal(loadCareer(s).neighborhood.entries[0].walk,pick.walk)
    if(pick.walk>0)assert.equal(readNightOut(s.neighborhood,8,0).entries.length,0)
  }
  const s=newCareer();s.night=2;s.hearts.nate=2
  assert.equal(tonight(s).walk,undefined)
  s.hearts.zig=1
  assert.equal(tonight(s).walk,1)
})
