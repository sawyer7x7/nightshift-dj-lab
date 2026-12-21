import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,settle,fee,loadCareer,respond,equipment,publish,price,products,gear,finishBedroom,canPlan,objective,rank,snapshot,restore} from '../public/career.js'
import {normalizeLook,fields,defaults} from '../public/look.js'
import {Performance,records,padById} from '../public/arcade.js'
const result={id:0,score:93,kind:'arcade',eligible:true,played:true,metrics:[88,91,100,83],floor:{best:{kind:'blend',lead:'House dancers',n:9,t:7},moving:79}}
test('can play or skip the home lesson, earn the allowance once, no REP, or start with an external set',()=>{
  const s=newCareer()
  assert.ok(objective(s).includes('bedroom'))
  assert.equal(finishBedroom(s,false),0);assert.equal(s.intro,'skipped')
  assert.equal(finishBedroom(s,true),50);assert.equal(finishBedroom(s,true),0)
  assert.equal(s.intro,'played');assert.equal(s.rep,0)
  const t=newCareer()
  settle(t,{...result,kind:'file'})
  assert.equal(t.intro,'skipped');assert.equal(t.unlocked,2)
})
test('old saves keep 5- and 8-venue progress, and invalid fields default',()=>{
  const a=loadCareer({rep:201,best:[65,79,76,0,0],shows:[1,2,1,0,0],unlocked:3})
  assert.deepEqual(a.best,[65,0,79,76,0,0,0,0]);assert.equal(a.unlocked,4)
  const b=loadCareer({rep:80,best:[80,0,0,0,0,0,0,0],shows:[1,0,0,0,0,0,0,0],unlocked:1})
  assert.equal(b.rep,80);assert.equal(b.shows[0],1);assert.equal(b.unlocked,1)
  assert.equal(normalizeLook({artist:{hair:829}}).artist.hair,defaults.artist.hair)
  assert.equal(loadCareer(null).credits,40)
})
test('all customization controls persist, presets copy independently and do not rewind career',()=>{
  const a=newCareer();a.name='DJ ABC';a.version=2 // existing unrestricted wardrobe is grandfathered
  for(const [key,group] of Object.entries(fields))for(const [id,[,choices]] of Object.entries(group))a.look[key][id]=choices.length-1
  snapshot(a,0)
  const loaded=loadCareer(JSON.parse(JSON.stringify(a)))
  assert.deepEqual(loaded.look,a.look);loaded.name='New DJ';loaded.look.artist.shirt=0
  settle(loaded,result)
  assert.equal(restore(loaded,0),true);assert.equal(loaded.name,'DJ ABC')
  assert.deepEqual(loaded.look,a.look);assert.equal(loaded.rep,93)
})
test('shop prices, mutually exclusive decks, unequip, bought crate and affordable management',()=>{
  const s=newCareer()
  assert.ok(canPlan(s,1));assert.equal(canPlan(s,3),false)
  assert.equal(equipment(s,'gold',true),false)
  assert.equal(equipment(s,'crate',true),false)
  s.credits=180
  assert.equal(equipment(s,'crate',true),true);assert.equal(gear(s).crate,true)
  assert.equal(canPlan(s,1),false);assert.equal(equipment(s,'crate',true),false)
  assert.equal(s.credits,10);s.arrangement=2
  equipment(s,'crate');assert.equal(s.arrangement,0)
  for(let i=0;i<7;i++)settle(s,{...result,id:s.unlocked})
  assert.equal(equipment(s,'pro',true),true);assert.equal(gear(s).deck,2)
  equipment(s,'mini');assert.equal(gear(s).deck,0);assert.equal(s.active.includes('pro'),false)
  const old=s.credits;equipment(s,'pro');assert.equal(gear(s).deck,2);assert.equal(s.credits,old)
})
test('messages, choices, plans, social posts and challenges are local, single-use and never buy points',()=>{
  const s=newCareer(),fresh=newCareer()
  const msg=s.messages[0]
  assert.ok(respond(s,msg.id,0));assert.equal(respond(s,msg.id,0),false)
  assert.ok(canPlan(s,3));s.plan=3
  const g=settle(s,result),ordinary=settle(fresh,result)
  assert.equal(s.rep,fresh.rep);assert.equal(s.unlocked,fresh.unlocked)
  assert.ok(g.cash>ordinary.cash&&g.fans>ordinary.fans)
  assert.deepEqual(s.promises,{});assert.equal(s.plan,0)
  const d=s.drafts[0];assert.ok(publish(s,d.id,'thanks','A night at Velvet'))
  assert.equal(publish(s,d.id,'thanks'),false);assert.equal(s.feed[0].body,'A night at Velvet')
  assert.equal(s.feed[0].from,'me');assert.equal(s.hearts.host0,2)
  const b=loadCareer(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(b.feed,s.feed);assert.equal(b.hearts.zig,3)
  assert.equal(b.history[0].best.kind,'blend');assert.equal(b.history[0].moving,79)
  settle(b,result)
  assert.ok(respond(b,b.messages.find(m=>m.from==='vinyl').id,0))
  assert.equal(price(b,products.find(x=>x.id==='crate')),125)
})
test('no reward for a locked gig, idle play, demo or interrupted booking. No expenses or broken promises either',()=>{
  for(const invalid of [{played:false},{id:2},{kind:'demo'},{eligible:false},{kind:'lesson'}]){
    const a=newCareer();a.plan=1;respond(a,a.messages[0].id,1)
    const before=structuredClone(a)
    assert.equal(settle(a,{...result,...invalid}),null);assert.deepEqual(a,before)
  }
})
test('career runs from first night to eight residencies, branches and ongoing play',()=>{
  let s=newCareer()
  for(let i=0;i<8;i++){
    const prev=fee(s,i)
    for(let j=0;j<3;j++){
      s=loadCareer(JSON.parse(JSON.stringify(s)))
      assert.ok(settle(s,{...result,id:i}))
    }
    assert.equal(s.shows[i],3);assert.equal(fee(s,i),prev+60)
  }
  assert.equal(rank(s),'Scene icon');assert.ok(objective(s).includes('Eight residencies'))
  assert.ok(s.messages.some(m=>m.reply==='end'))
  for(let i=0;i<120;i++)settle(s,result)
  assert.ok(s.messages.length<=100&&s.feed.length<=48&&s.history.length<=60&&s.drafts.length<=12)
})
test('each playable gig across all records is winnable by responding in time, and silent autoplay earns zero',()=>{
  for(const [record,{bpm}] of records.entries())for(let id=0;id<8;id++){
    const a=new Performance(id,{record,visit:id}),none=new Performance(id,{record})
    assert.equal(a.duration,128*60/bpm)
    for(const c of a.targets){
      const t=(c.at-.32)*60/bpm
      assert.ok(padById[c.id]);assert.ok(a.tap(c.id,t));assert.equal(a.tap(c.id,t+.001),false)
      assert.equal(a.sample(t).events.length,0)
      assert.equal(a.sample((c.at+.02)*60/bpm).events[0].kind,c.id)
    }
    assert.equal(a.report().score,100);assert.equal(a.best,8);assert.equal(a.played,true)
    none.update(none.duration);assert.equal(none.report().score,0);assert.equal(none.played,false)
  }
})
test('a wrong cue, late hit and freestyle change the sound. Echo is a gear perk with a cooldown',()=>{
  const p=new Performance(0,{lesson:true,deck:1})
  assert.equal(p.duration,32)
  p.tap('return',1);p.tap('vocal',4);p.tap('swap',12.48)
  assert.equal(p.targets[0].points,0);assert.equal(p.targets[1].points,68)
  assert.equal(p.hits,1);assert.equal(p.events.length,3)
  assert.ok(p.tap('echo',13));assert.equal(p.tap('echo',14),false)
  assert.equal(new Performance(0).tap('echo',1),false)
})
