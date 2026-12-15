import test from 'node:test'
import assert from 'node:assert/strict'
import {canVisit,completeVisit,visits} from '../public/visits.js'
import {helpers,newCareer,loadCareer,invite,line,settle,gear} from '../public/career.js'
import {regulars} from '../public/regulars.js'
import {tastes} from '../public/audience.js'
import {Performance,padById} from '../public/arcade.js'

test('visits give each of the eight friends a playable routine matching their taste',()=>{
  assert.deepEqual(Object.keys(visits).sort(),Object.keys(helpers).sort())
  for(const [id,visit] of Object.entries(visits)){
    const s=newCareer()
    assert.equal(canVisit(s,id),id==='zig')
    line(s,id,'Hey')
    assert.equal(canVisit(s,id),true)
    assert.equal(visit.pads.length,4)
    assert.ok(visit.pads.some(k=>tastes[regulars[id].taste].favorites.includes(k)))
    const game=new Performance(0,{lesson:true,routine:visit.pads,record:3,pattern:'free'})
    assert.equal(game.duration,32)
    assert.equal(game.free,false)
    assert.deepEqual(game.targets.map(c=>c.id),visit.pads)
    for(const c of game.targets){
      assert.ok(padById[c.id])
      assert.ok(game.tap(c.id,c.at*.5))
    }
    assert.equal(game.report().score,100)
    assert.equal(completeVisit(s,id,game.hits),2)
    const revived=loadCareer(JSON.parse(JSON.stringify(s)))
    assert.equal(revived.together[id],1)
    assert.equal(revived.hearts[id],2)
    assert.ok(invite(revived,id))
    assert.equal(revived.intro,'new')
    assert.equal(revived.rep,0)
    assert.equal(revived.credits,180)
  }
})

test('a visit can grow a friendship once a night and cannot consume a booking or lesson',()=>{
  let s=newCareer()
  assert.equal(completeVisit(s,'nate'),0)
  assert.equal(completeVisit(s,'zig',0),0)
  assert.equal(completeVisit(s,'zig'),1)
  assert.equal(completeVisit(s,'zig',4),0)
  s=loadCareer(s)
  assert.equal(completeVisit(s,'zig'),0)
  assert.equal(invite(s,'zig'),false)
  assert.equal(settle(s,{id:0,eligible:false,kind:'arcade',score:100,played:false}),null)
  assert.equal(completeVisit(s,'zig'),0)
  settle(s,{id:0,eligible:true,kind:'arcade',score:55,played:true})
  assert.equal(completeVisit(s,'zig',2),1)
  assert.ok(invite(s,'zig'))
  assert.equal(s.together.zig,2)
  assert.equal(s.night,2)
  assert.equal(gear(s,true).deck,0)
})
