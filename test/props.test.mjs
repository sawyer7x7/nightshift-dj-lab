import test from 'node:test'
import assert from 'node:assert/strict'
import {floorProps,propBudget} from '../public/crowd-props.js'
import {Audience} from '../public/audience.js'
import {newCareer,settle,loadCareer} from '../public/career.js'

test('Handheld effects require an actual response and settle quietly without music',()=>{
  const pos=[{row:0,key:'zig'},{row:1}],guests=[{poseSeed:.09,hand:1,phase:0,timing:0,flair:1},{poseSeed:.03,phase:.05,hand:-1,elastic:1,timing:.02,flair:.81}]
  const stats={}
  floorProps(guests,pos,4,0,true,stats)
  assert.equal(stats.lights+stats.screens,0)
  for(const g of guests)g.lastHit={a:.88,at:1,kind:'vocal',t:1}
  floorProps(guests,pos,4,1.1,true,stats);floorProps(guests,pos,4,2,true,stats)
  assert.equal(stats.screens,1);assert.equal(stats.lights,1)
  assert.equal(guests[0].film.t,1)
  floorProps(guests,pos,4,2.1,false,stats);floorProps(guests,pos,4,2.7,false,stats)
  assert.equal(stats.lights+stats.screens,0)
})
test('Sizing, visible time and reset are independent of a crowd score',()=>{
  for(let room=0;room<8;room++){
    const seats=Array.from({length:242},(_,i)=>({row:i/22|0,x:i%22,z:i/22|0}))
    const a=new Audience(seats,room)
    let highest=0
    for(let t=0;t<20;t+=.1){
      const s=a.update(t*2,.73,.1,120,{pulse:true},Math.round(t*10)%20===0?[{kind:['swap','peak','blend','mashup','vocal'][Math.round(t/2)%5],strength:1,t}]:[])
      highest=Math.max(highest,s.screens+s.lights)
      assert.ok(s.screens+s.lights<=propBudget(seats.length))
    }
    assert.ok(highest>0);a.beginSlot()
    assert.ok(a.people.every(p=>!p.prop&&!p.film))
  }
})
test('A front row reaction can become one local story with time and technique, never cash',()=>{
  const night=film=>{const s=newCareer();settle(s,{id:0,eligible:true,score:87,kind:'live',metrics:[80,90,90,88],floor:{moving:77,regulars:[{key:'zig',reactions:2,favorite:'vocal',film}]}});return loadCareer(s)}
  const s=night({t:3.7,kind:'vocal',a:.95}),old=night(null)
  const memories=s.feed.filter(x=>x.moment)
  assert.equal(memories.length,1);assert.equal(memories[0].at,1)
  assert.deepEqual(memories[0].moment,{t:3.7,kind:'vocal'})
  assert.deepEqual([s.credits,s.fans,s.rep],[old.credits,old.fans,old.rep])
  memories[0].moment.kind='toString'
  assert.equal(loadCareer(s).feed.some(x=>x.moment),false)
})
test('A full wave of festival batons fits in the render batch',async()=>{
  const T=await import('../public/vendor/three.module.min.js')
  const {handProps}=await import('../public/glowsticks.js')
  const scene=new T.Scene(),fx=handProps(scene,243)
  for(const type of ['wand','phone']){
    fx.begin()
    for(let i=0;i<propBudget(243);i++){
      fx.add(new T.Matrix4(),new T.Vector3(0,1,0),{type,color:i%5,amount:1,turn:0,tilt:.13,side:1})
    }
    fx.finish()
    assert.ok(scene.children[0].count<=scene.children[0].instanceMatrix.count)
  }
})
