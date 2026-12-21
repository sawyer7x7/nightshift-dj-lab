import test from 'node:test'
import assert from 'node:assert/strict'
import {Performance} from '../public/arcade.js'
import {deckMix,equalPower,setFader} from '../public/layers.js'
import {Technique,supportsTrial,trials} from '../public/trials.js'
import {loadCareer,newCareer,settle} from '../public/career.js'
import {Timeline,moments} from '../public/review.js'

test('a gradual melody blend leaves bass ownership separate and lets two extra layers stay in',()=>{
  const g=new Performance(0,{pattern:'free'})
  const tap=(k,at)=>assert.ok(g.tap(k,(at-.25)/2))
  tap('blend',2);tap('vocal',6);tap('swap',9);tap('drums',12)
  assert.equal(deckMix(g,6).x,.25)
  assert.equal(deckMix(g,8).bass,0)
  const both=deckMix(g,14)
  assert.deepEqual([both.x,both.bass,both.vocal,both.drums],[.5,1,true,true])
  tap('break',16);tap('vocal',19)
  const mid=deckMix(g,20)
  assert.equal(mid.vocal,false)
  assert.equal(mid.breaking,true)
  assert.equal(g.sample(10).bass,.07)
  assert.equal(g.events.at(-1).off,true)
  tap('return',22);tap('transition',26)
  assert.equal(deckMix(g,25).peak,true)
  assert.equal(deckMix(g,26).x,0)
  for(let i=0;i<=10;i++){
    const [l,r]=equalPower(i/10)
    assert.ok(Math.abs(l*l+r*r-1)<1e-6)
  }
})
test('manual crossfader needs a sustained blend or full handoff, and later pad action takes over',()=>{
  const g=new Performance(1,{pattern:'free'})
  let applied
  g.applyFade=x=>{applied=x}
  setFader(g,.5,1);assert.equal(applied,.5)
  assert.equal(g.sample(1).events.length,0)
  assert.equal(g.sample(2).events.length,0)
  assert.equal(g.sample(5.1).events[0].kind,'blend')
  assert.equal(g.sample(7.1).events.length,0)
  setFader(g,2,9);assert.equal(g.sample(9).events[0].kind,'transition')
  assert.equal(g.slots.size,2)
  g.tap('transition',11.9)
  assert.equal(deckMix(g,24).x,0)
  setFader(g,.8,12.5)
  assert.equal(deckMix(g,25).x,.8)
  const lesson=new Performance(0,{lesson:true})
  setFader(lesson,.5,1);assert.equal(lesson.manual,undefined)
})
test('technique bonuses depend on the source and the order of the moves. No score inflation',()=>{
  const tick=(q,t,...k)=>q.update(t,.1,120,k.map(kind=>({kind,strength:1})),.8,true)
  const a=new Technique('release','arcade')
  tick(a,0,'break');tick(a,1,'return')
  assert.equal(a.done,false)
  tick(a,2,'break');tick(a,4,'return')
  assert.equal(a.done,true)
  const b=new Technique('bass','live')
  tick(b,1,'swap');assert.equal(b.done,false)
  tick(b,2,'blend')
  b.update(3,.1,120,[{kind:'lost'}],0,false)
  tick(b,4,'swap');assert.equal(b.done,false)
  tick(b,6,'blend','swap');assert.ok(b.done)
  assert.ok(!supportsTrial('bass','file'))
  assert.ok(!supportsTrial('layered','file'))
  assert.ok(!supportsTrial('release','demo'))
  for(const [key,v] of Object.entries(trials)){
    const q=new Technique(key,'arcade'),s=newCareer()
    for(const [i,part] of v.path.entries())tick(q,i*8,part[0])
    if(!v.path.length)for(let i=0;i<90;i++)tick(q,i/10)
    assert.ok(q.done,key)
    s.trial=key
    assert.equal(loadCareer(s).trial,key)
    const g=settle(s,{id:0,kind:'arcade',score:90,played:true,eligible:true,trial:q})
    assert.equal(g.cash,95+v.fee)
    assert.equal(s.rep,90)
    assert.equal(s.trial,'')
  }
})
test('long reviews retain both ends, mark missing audio and pick the strongest distinct moments',()=>{
  const t=new Timeline()
  for(let i=0;i<3600*10;i++)t.add(i/10,.5,.88,i<10000||i>10300)
  assert.ok(t.points.length<=1800)
  assert.ok(t.points[0].t<4&&t.points.at(-1).t>3596)
  assert.ok(t.points.some(p=>!p.ok))
  const top=moments({highlights:[{t:2,kind:'blend',n:5},{t:6,kind:'blend',n:8}]},[{tag:'Swap',t:4,copy:'Trade'}])
  assert.deepEqual(top.map(v=>v.t),[4,6])
})
