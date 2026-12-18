import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,settle} from '../public/career.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {blocks,addresses,friends,walker,distance} from '../public/city-map.js'
import {helloLines,pickVisitor,sawSet,streetVisits} from '../public/street-greetings.js'
import {rememberFans} from '../public/fans.js'
import {rooms} from '../public/engine.js'

const backup=s=>parseSave(exportSave(s))
const gig={eligible:true,id:0,kind:'club',minutes:30,played:true,score:81,metrics:[80,81,82,81]}
const fan={key:'nate',favorite:'swap',t:41,reactions:1}
const oldSave=(key='nate')=>{
  const s=newCareer()
  s.night=3
  s.history=[{night:2,id:2,metrics:[],friends:[{key,t:41,kind:'swap'}]}]
  return backup(s)
}

test('a listener can recall a logged floor moment even without a front-row invitation',()=>{
  let s=newCareer()
  assert.equal(sawSet(s,'nate'),null)
  settle(s,{...gig,floor:{regulars:[fan]}})
  s=backup(s)
  assert.equal(s.history[0].friends,undefined)
  assert.deepEqual(sawSet(s,'nate'),{night:1,room:rooms[0].name,kind:'swap'})
  assert.match(helloLines(s,'nate').line,/Velvet Room/)
  assert.match(helloLines(s,'nate').replies[1][1],/bass swap/)
  assert.equal(sawSet(s,'ren'),null)
  // A newer visit without a timestamp supersedes a previous observation.
  settle(s,{...gig,floor:{regulars:[{...fan,t:undefined}]}})
  s=backup(s)
  assert.equal(sawSet(s,'nate').night,2)
  assert.equal(s.crowdBook.nate.lastMoment,undefined)
  assert.doesNotMatch(helloLines(s,'nate').replies.flat().join(' '),/bass swap/)
})

test('older guest lists, incomplete saves, invitations and unrelated gigs stay distinct',()=>{
  let s=oldSave()
  assert.deepEqual(sawSet(s,'nate'),{night:2,room:'Sublevel',kind:'swap'})
  assert.equal(sawSet(s,'constructor'),null)
  s.history[0].friends=[];s.hearts.nate=3;s.together.nate=2
  assert.equal(sawSet(s,'nate'),null)
  s.crowdBook.nate={visits:1,last:1,lastMoment:'swap',moves:{vocal:2}}
  s=backup(s)
  assert.equal(sawSet(s,'nate').room,undefined)
  assert.doesNotMatch(JSON.stringify(helloLines(s,'nate')),/Sublevel|bass swap/)
  s.crowdBook.nate.last=s.night
  s.history=[null,{night:s.night,id:2,friends:[{key:'nate'}]},{night:1,id:'constructor',friends:[{key:'nate'}]}]
  assert.equal(sawSet(s,'nate'),null)
})

test('each regular has two short casual topics, personal replies and a distinct repeat greeting',()=>{
  const openers=new Set()
  for(const key of friends){
    const s=newCareer()
    for(const night of [1,2]){
      s.night=night
      const {line,replies}=helloLines(s,key)
      openers.add(line)
      assert.equal(replies.length,2)
      for(const [choice,reply] of replies){
        assert.ok(choice.length>1&&choice.length<=24)
        assert.ok(reply.length>4&&reply.length<95)
      }
    }
    const repeat=oldSave(key)
    rememberFans(repeat,[{...fan,key}],null,1)
    rememberFans(repeat,[{...fan,key}],null,2)
    const first=helloLines(repeat,key).line
    repeat.night++
    const next=helloLines(repeat,key).line
    assert.notEqual(first,next);assert.match(first,/Sublevel/);assert.match(next,/Sublevel/)
  }
  assert.equal(openers.size,16)
})

test('the visitor is local, prioritizes real attendance and skips people already spoken to',()=>{
  for(const [area,b] of blocks.entries())for(const key of b.people){
    const s=oldSave(key)
    assert.equal(pickVisitor(s,area).key,key)
    assert.notEqual(pickVisitor(s,area,new Set([key]))?.key,key)
    s.neighborhood.entries=[{night:s.night,key}]
    assert.notEqual(pickVisitor(s,area)?.key,key)
    s.neighborhood.entries=[];s.bonds[key]=[{night:s.night,reply:0}]
    assert.notEqual(pickVisitor(s,area)?.key,key)
  }
  const s=newCareer(),counts=[0,0,0]
  for(let i=0;i<101;i++){
    s.night=12+i
    for(let level=0;level<3;level++){
      s.hearts.nate=level?1:0
      s.crowdBook=level===2?{nate:{visits:1,last:s.night-3}}:{}
      const pick=pickVisitor(s,1)
      assert.deepEqual(pickVisitor(s,1),pick)
      if(pick?.key==='nate')counts[level]++
    }
  }
  assert.ok(counts[0]>0&&counts[0]<counts[1]&&counts[1]<counts[2]&&counts[2]<101)
})

function street(s,area){
  const visits=streetVisits(s),points=addresses(area),hero=walker()
  visits.enter(area,points)
  const run=(seconds,busy=false,still=false,hold=false)=>{
    for(let i=0;i<seconds*60;i++)visits.step(1/60,hero,busy,still,hold)
    return visits.current()
  }
  return {visits,points,hero,run}
}

test('all eight guests can walk over, wait for a reply, and return without moving the player or changing a save',()=>{
  for(const [area,b] of blocks.entries())for(const key of b.people){
    const s=oldSave(key),before=structuredClone(s)
    const {visits,points,run,hero}=street(s,area)
    const original=structuredClone(points)
    assert.equal(run(15,true),null)
    assert.equal(run(4),null)
    const person=points.find(p=>p.key===key)
    let moving=false
    for(let n=0;n<600;n++){
      const prev={x:person.x,z:person.z}
      const visitor=run(1/60)
      if(visitor?.phase==='approach'){
        assert.ok(distance(prev,person)<.03)
        assert.ok(distance(person,hero)>1)
        moving||=visitor.body.step>0
      }
      if(visitor?.phase==='hello')break
    }
    assert.ok(moving)
    const hello=visits.current()
    assert.equal(hello.phase,'hello')
    assert.equal(hello.key,key);assert.ok(distance(hero,hello.body)<1.7)
    assert.equal(run(20,false,false,true).phase,'hello')
    visits.respond(8);assert.equal(hello.phase,'hello')
    visits.respond(1);assert.equal(hello.phase,'answer')
    assert.match(hello.line,/bass swap/)
    visits.respond(0);assert.match(hello.line,/bass swap/)
    assert.equal(run(13),null)
    assert.deepEqual(hero,walker());assert.deepEqual(s,before)
    assert.deepEqual(points,original)
    visits.enter(area,points)
    assert.equal(run(100),null)
  }
})

test('movement, menu interruptions, distance and reduced motion respect the street controls',()=>{
  const {visits,points,run,hero}=street(oldSave(),1)
  const original=structuredClone(points)
  hero.x=17;assert.equal(run(11),null)
  hero.x=0
  assert.equal(run(5.2).phase,'approach')
  assert.equal(run(5,true),null);assert.deepEqual(points,original)
  assert.equal(run(10,false,true).phase,'hello')
  visits.dismiss();assert.equal(run(.1,false,true),null)
  assert.deepEqual(points,original)
  const other=street(oldSave(),1)
  other.run(5.4)
  other.visits.interrupt('nate')
  assert.deepEqual(other.points,original)
  assert.notEqual(other.run(10)?.key,'nate')
})

test('one greeting per block, a real cooldown, two per night and fresh chances next night',()=>{
  const s=oldSave()
  for(const {people:[key]} of blocks)rememberFans(s,[{...fan,key}],null,2)
  const {visits,run}=street(s,1)
  assert.equal(run(9).key,'nate')
  visits.enter(0,addresses(0))
  assert.equal(run(68),null)
  assert.equal(run(18).key,'zig')
  visits.enter(2,addresses(2))
  assert.equal(run(110),null)
  s.night++;rememberFans(s,[{...fan,key:'mila'}],null,3)
  visits.enter(2,addresses(2))
  assert.equal(run(12).key,'mila')
})
