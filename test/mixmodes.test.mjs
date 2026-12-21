import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,guests,respond,gear,settle,loadCareer,invite,skipChallenge,canPlan,rivalScore} from '../public/career.js'
import {Audience} from '../public/audience.js'
import {castFloor,describe} from '../public/regulars.js'
import {Performance} from '../public/arcade.js'
const gig={id:0,score:88,metrics:[90,81,94,90],eligible:true,played:true,kind:'arcade'}
test('8, 16 and 24 cue variations stay readable and winnable for all visits and settings',()=>{
  for(let room=0;room<8;room++)for(let visit=0;visit<4;visit++)for(let record=0;record<4;record++)for(const [pattern,n] of [['guide',8],['club',16],['rush',24]]){
    const game=new Performance(room,{visit,record,pattern})
    assert.equal(game.targets.length,n)
    let prev=-20
    for(const target of game.targets){
      assert.ok(target.at-prev>=4)
      prev=target.at
      const t=(target.at-.3)*60/game.bpm
      assert.equal(game.tap(target.id,t),true)
      assert.equal(game.sample((target.at+.025)*60/game.bpm).events[0]?.kind,target.id)
    }
    assert.equal(game.report().score,100)
  }
})
test('freestyle has no required move, rewards musical timing and variation, and cannot idle to a booking',()=>{
  const run=(moves,offset=0)=>{
    const p=new Performance(2,{pattern:'free'})
    assert.equal(p.targets.length,0)
    for(let i=0;i<=1280;i++){
      const tick=(i-40-offset),t=i/20
      if(tick>=0&&tick%160===0&&moves.length)p.tap(moves[tick/160%moves.length],t)
      p.sample(t)
    }
    return p
  }
  const good=run(['blend','vocal','transition','swap','drums','mashup','return','drums'])
  const idle=run([]),repeat=run(['return'],5)
  assert.equal(idle.report().score,0);assert.equal(idle.played,false)
  assert.equal(good.played,true);assert.ok(good.report().score>=84)
  assert.ok(good.report().score>repeat.report().score+20)
})
test('one optional supporter, no fee, no penalty for passing a challenge and no borrowed gear carried over',()=>{
  const s=newCareer(),start=s.credits
  assert.equal(invite(s,'zig'),false)
  assert.ok(respond(s,s.messages[0].id,0))
  assert.ok(skipChallenge(s,'zig'));assert.equal(s.hearts.zig,2);assert.equal(s.promises.zig,undefined)
  assert.ok(invite(s,'zig'));assert.equal(s.credits,start);assert.ok(guests(s).includes('zig'))
  s.hearts.ara=2;assert.ok(invite(s,'ara'))
  assert.deepEqual(guests(s),['ara']);assert.equal(gear(s,true).prism,true)
  assert.equal(gear(s).prism,undefined)
  const saved=loadCareer(JSON.parse(JSON.stringify(s)))
  assert.equal(saved.support,'ara');assert.equal(saved.credits,start)
  settle(saved,{...gig,eligible:false});assert.equal(saved.support,'ara')
  const settled=settle(saved,gig)
  assert.equal(settled.cash,95);assert.equal(saved.support,'');assert.equal(gear(saved,true).prism,undefined)
  assert.equal(saved.rep,gig.score)
})
test('battles, co-bills and support are independent of the promoter score',()=>{
  const s=newCareer()
  assert.equal(canPlan(s,5),false)
  s.hearts.ren=2
  assert.equal(canPlan(s,5),true);s.plan=5;assert.equal(invite(s,'ren'),false)
  assert.ok(guests(s).includes('ren'))
  const value=rivalScore(s,0)
  const w=settle(s,{...gig,score:value+1})
  assert.ok(w.perks.some(n=>n.includes('Ren')));assert.equal(s.duels.wins,1)
  s.plan=5;settle(s,{...gig,score:56});assert.equal(s.duels.losses,1)
  s.plan=4;assert.equal(guests(s).includes('ren'),false)
  const c=settle(s,gig)
  assert.equal(c.cash,71);assert.ok(c.perks.some(n=>n.includes('Co-bill')))
  assert.equal(s.rep,value+1+56+88)
})
test('regulars respond with the same taste that the camera shows, and can introduce themselves after the gig',()=>{
  const where=Array.from({length:10},(_,i)=>({row:0,x:i-4.5,z:-5}))
  castFloor(where,0,['zig'])
  const a=new Audience(where,0),z=where.findIndex(x=>x.key==='zig')
  assert.equal(describe(where[z],a.people[z],1,1).taste,'Hook singers')
  for(let i=0;i<150;i++)a.update(i/15,.7,1/30,128,{pulse:true,bass:1},i===28?[{kind:'vocal',t:1}]:i===49?[{kind:'swap',t:1.6}]:[])
  const floor=a.report()
  assert.ok(floor.highlights.some(h=>h.kind==='swap'));assert.ok(floor.highlights.some(h=>h.kind==='vocal'))
  assert.equal(floor.regulars.find(p=>p.key==='zig').favorite,'vocal')
  const s=newCareer()
  settle(s,{...gig,floor})
  const msg=s.messages.find(m=>m.reply==='regular')
  assert.ok(msg);assert.ok(floor.regulars.some(r=>r.key===msg.from&&r.reactions>0))
  assert.ok(respond(s,msg.id,0));assert.ok(invite(s,msg.from))
})
