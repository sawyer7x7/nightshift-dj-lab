import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,streetReply,finishNightOut,settle,bookingCast,respond} from '../public/career.js'
import {blocks,friends} from '../public/city-map.js'
import {castFloor} from '../public/regulars.js'
import {layout} from '../public/floor-layout.js'
import {canVisit,completeVisit} from '../public/visits.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {cueCount} from '../public/street-rhythm.js'
import {tonight,later,scheduleNight,readNightOut,nightLabel,nightDetail,frontRow,friendsPresent,visitNote,readAttendance} from '../public/night-out.js'

const backup=s=>parseSave(exportSave(s))
const gig={eligible:true,id:0,kind:'club',minutes:30,played:true,score:81,metrics:[80,81,82,81]}
const earnings=s=>[s.credits,s.fans,s.rep,s.unlocked,s.best,s.shows,s.ledger]
const outcome=p=>p.walk!=null?{door:p.walk}:p.party?{hits:4,total:cueCount(p.area,p.tier)}:{pose:1}

test('one quiet invitation follows the first real connection and survives a change of plans',()=>{
  let s=newCareer()
  assert.equal(tonight(s),null)
  assert.equal(streetReply(s,'zig',0,1).earned,1)
  const first=tonight(s)
  assert.equal(first.key,'zig')
  assert.equal(first.title,'Photo walk')
  assert.ok(first.line)
  streetReply(s,'vinyl',0,0)
  assert.deepEqual(tonight(s),first)
  assert.equal(later(s,{...first,key:'vinyl'}),false)
  assert.equal(later(s,first),true)
  s=backup(s)
  assert.equal(tonight(s),null)
  assert.equal(tonight(s,true).key,'zig')
  assert.equal(later(s,first),false)
  for(const args of [{eligible:false},{kind:'lesson'},{kind:'demo'},{kind:'arcade',played:false}]){
    assert.equal(settle(s,{...gig,...args}),null)
  }
  assert.equal(s.night,1)
  assert.equal(tonight(s),null)
  assert.equal(finishNightOut(s,first,{pose:3}),null)
  const before=structuredClone(earnings(s))
  const out=finishNightOut(s,first,{pose:1})
  assert.equal(out.earned,1)
  assert.equal(s.hearts.zig,2)
  assert.deepEqual(earnings(s),before)
  assert.equal(s.messages.at(-1).seen,true)
  assert.equal(tonight(s,true),null)
  const replay=tonight(s,true,true)
  assert.equal(replay.replay,true)
  assert.equal(replay.pose,1)
  const saved=backup(s)
  assert.equal(finishNightOut(saved,replay,{pose:0}),null)
  assert.equal(saved.hearts.zig,2)
  assert.equal(saved.neighborhood.entries.length,1)
  assert.equal(canVisit(saved,'zig'),true)
  assert.equal(saved.lastVisit,0)
  assert.equal(settle(saved,gig).score,81)
  assert.equal(saved.night,2)
  assert.equal(finishNightOut(saved,first,{pose:0}),null)
  assert.ok(tonight(saved))
})

test('answering a text or hosting a friend can start the first photo walk',()=>{
  const s=newCareer()
  assert.ok(respond(s,s.messages.find(m=>m.from==='zig'&&m.reply).id,0))
  assert.equal(s.neighborhood.slot.key,'zig')
  const another=newCareer()
  assert.equal(completeVisit(another,'zig'),1)
  assert.equal(another.neighborhood.slot.key,'zig')
})

test('a long career reaches every host, rotates all four parties and has quiet nights',()=>{
  let s=newCareer()
  const events=[],hosts=new Set(),quiet=[]
  for(let i=1;i<=38;i++){
    assert.equal(s.night,i)
    const p=tonight(s)
    if(!p)quiet.push(i)
    else{
      assert.deepEqual(tonight(backup(s)),p)
      assert.ok(p.name&&p.line&&p.title)
      assert.ok(blocks[p.area].people.includes(p.key))
      if(p.party){events.push(p.title);hosts.add(p.key)}
      const result=finishNightOut(s,p,outcome(p))
      assert.equal(nightLabel(result.entry),p.title)
      assert.ok(nightDetail(result.entry))
      assert.ok(s.hearts[p.key]<=5)
      assert.equal(tonight(s),null)
    }
    settle(s,gig)
    s=backup(s)
  }
  assert.deepEqual(events.slice(0,4),['Canal Jam','Sunset Steps','Orbit Club','Needle Drop'])
  assert.deepEqual(events.slice(0,8),events.slice(4,12))
  assert.deepEqual(hosts,new Set(friends))
  assert.deepEqual(quiet,[1,5,11,17,23,29,35])
  assert.equal(s.neighborhood.entries.length,24)
  for(const [i,e] of s.neighborhood.entries.entries())if(i)assert.ok(e.night<s.neighborhood.entries[i-1].night)
})

test('a migrated career starts on its own night, no backfill and no imaginary points',()=>{
  const raw=newCareer()
  delete raw.neighborhood
  Object.assign(raw,{night:3,credits:313,rep:186,unlocked:2})
  const s=loadCareer(raw)
  const p=tonight(s)
  assert.equal(p.title,'Canal Jam')
  assert.equal(p.key,'nate')
  assert.deepEqual(s.neighborhood.entries,[])
  const total=cueCount(p.area,p.tier)
  for(const hits of [Infinity,-1,total+1,'1',.9])assert.equal(finishNightOut(s,p,{hits,total}),null)
  assert.equal(finishNightOut(s,p,{hits:1,total:13}),null)
  assert.equal(finishNightOut(s,p,{hits:0,total}).earned,1)
  assert.match(nightDetail(s.neighborhood.entries[0]),/circle/)
  assert.equal(s.credits,313)
  assert.equal(s.rep,186)
  const e=s.neighborhood.entries[0]
  const bad=[false,{},null,{...e,key:'__proto__'},{...e,key:'constructor'},{...e,night:4},{...e,night:0},
    {...e,area:3},{...e,party:false},{...e,tier:3},{...e,total:999},{...e,hits:'5'},e,e]
  assert.deepEqual(readNightOut({slot:e,entries:bad},3),s.neighborhood)
  assert.deepEqual(readNightOut({slot:{...e,night:NaN},entries:{}},3),{slot:null,entries:[]})
  assert.equal(tonight(backup(s)),null)
})

test('every venue seats the friends on the bill before overflow and never duplicates a partner',()=>{
  const s=newCareer()
  s.unlocked=7
  for(const f of friends)s.hearts[f]=3
  for(let night=2;night<=26;night++){
    s.night=night;scheduleNight(s)
    const outing=tonight(s)
    if(outing)finishNightOut(s,outing,outcome(outing))
    for(let id=0;id<8;id++){
      for(const partner of ['',friends[night%8]]){
        const pick=frontRow(s,id,partner,[...friends,'zig','no-one'])
        if(outing&&outing.key!==partner)assert.equal(pick.friends[0],outing.key)
        assert.equal(pick.friends.length,night%2?1:2)
        assert.ok(!pick.reserved.includes(partner))
        assert.ok(!pick.locals.includes(partner))
        const places=layout(id,night*99+5)
        const cam=castFloor(places,id,pick.reserved,partner,pick.locals)
        const all=places.filter(x=>x.key)
        assert.equal(all.length,pick.reserved.length)
        assert.deepEqual(new Set(all.map(x=>x.key)),new Set(friends.filter(f=>f!==partner)))
        for(const f of pick.friends)assert.ok(cam.some(i=>places[i].key===f&&places[i].row===0))
      }
    }
  }
  s.plan=4
  const co=bookingCast(s,0)
  assert.ok(![...co.locals,...co.reserved].includes('ren'))
})

test('attending a night out adds no grade, cash or booking bonus and only actual guests are remembered',()=>{
  const alone=newCareer(),met=newCareer()
  streetReply(met,'nate',0,1)
  finishNightOut(met,tonight(met),{pose:0})
  const floor={regulars:[{key:'nate',favorite:'swap',t:20.3,reactions:1}]}
  const a=settle(alone,gig),b=settle(met,{...gig,floor})
  assert.equal(a.score,b.score)
  assert.equal(a.cash,b.cash)
  assert.equal(a.fans,b.fans)
  assert.deepEqual(earnings(alone),earnings(met))
  assert.equal(a.friends,undefined)
  assert.deepEqual(b.friends,[{key:'nate',kind:'swap',t:20}])
  const guest=backup(met).history[0].friends[0]
  assert.equal(visitNote(guest),'Loved the bass swap at 0:20')
  assert.deepEqual(friendsPresent(['nate'],[]),[])
  assert.deepEqual(friendsPresent(['zig'],floor.regulars),[])
  assert.deepEqual(readAttendance([null,{key:'__proto__'}]),[])
  assert.deepEqual(readAttendance([{key:'nate',kind:'gap',t:0},{key:'nate',kind:'__proto__'}]),[{key:'nate'}])
  assert.equal(visitNote(readAttendance([{key:'nate',kind:'swap',t:-10}])[0]),'In the front row')
})
