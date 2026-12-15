import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Audience} from '../public/audience.js'
import {layout} from '../public/dancers.js'
import {Floor,walking} from '../public/floor.js'
import {bodyParts} from '../public/motion.js'
import {SetLog} from '../public/engine.js'

const signal={pulse:true,energy:.58,bass:1,shimmer:.63,rhythm:.9}
test('rear walkways clear the other guest centers across eight venues and varied nights',()=>{
  for(let room=0;room<8;room++)for(let n=0;n<17;n++){
    const places=layout(room,7821+n*109)
    const a=new Audience(places,room,7869+n*109)
    assert.ok(a.floor.routes.length>0)
    for(const w of a.floor.routes){
      assert.ok(w.distance>1.4)
      assert.ok(Math.abs(w.x)<10)
      const origin=places[w.i]
      for(const [i,point] of places.entries()){
        if(i===w.i)continue
        const dx=point.x-w.x
        const dz=Math.min(0,point.z-origin.z)
        assert.ok(Math.hypot(dx,dz)>.57)
      }
    }
    if([0,1,6].includes(room))assert.ok(a.floor.routes.every(w=>places[w.i].z+w.distance<8.3))
  }
})
test('walking supports a planted foot in world space, turns, and returns to the same spot',()=>{
  for(const rate of [20,47,91])for(const height of [.89,1.067]){
    const layout=[{x:1,z:3,row:5,angle:.29}]
    const floor=new Floor(layout,[{poseSeed:.41,timing:.015}],1),w=floor.routes[0]
    const pose=bodyParts()
    for(const inbound of [false,true]){
      const start=inbound?w.distance:0
      floor.depart(w,0,inbound,null)
      let foot=null,last=start,planted=0
      for(let i=0;i<(w.duration+1.3)*rate;i++){
        floor.travel(w,i/rate)
        const {step,gait,offset,heading}=w
        assert.ok(inbound?offset<=last:offset>=last)
        assert.ok(Math.abs(offset-last)<1.35/rate)
        last=offset
        if(gait<1)continue
        walking(pose,w,{s:height,stance:.15,shoulder:.2})
        const k=Math.floor(step)%2
        const z=offset+height*pose.ankles[k].z*Math.cos(heading)
        if(foot?.k===k){assert.ok(Math.abs(foot.z-z)<1e-6);planted++}
        foot={k,z}
      }
      assert.ok(planted>=45)
      assert.equal(w.mode,inbound?'floor':'edge')
      assert.equal(w.offset,inbound?0:w.distance)
    }
    assert.equal(floor.report().returns,1)
  }
})
test('resting guests respond to their own taste and come back only after walking',()=>{
  const a=new Audience(layout(1,7821),1,7869)
  const route=a.floor.routes.find(w=>w.mode==='edge')
  const p=a.people[route.i],kind=p.taste.favorites[0]
  for(let i=0;i<40;i++)a.update(i/15,.58,1/30,120,signal)
  p.lastHit={at:a.t,t:1.27,kind}
  a.update(2.74,.58,1/30,120,signal)
  assert.equal(route.mode,'in');assert.equal(a.report().traffic.hook,null)
  for(let i=0;i<420;i++)a.update(3+i/15,.58,1/30,120,signal)
  assert.equal(route.mode,'floor')
  assert.deepEqual(a.report().traffic.hook,{kind,t:1.27,n:1})
  a.reset();assert.equal(a.report().traffic.arrivals,0);assert.equal(a.report().traffic.hook,null)
})
test('paired footwork follows reactions and stops on silence without creating new DJ events',()=>{
  const a=new Audience(layout(4,7821),4,7869)
  for(let i=0;i<120;i++)a.update(i/15,.58,1/30,120,signal)
  for(let i=0;i<66;i++)a.update(8+i/15,.75,1/30,120,signal,i?[]:[{kind:'swap',t:4}])
  assert.ok(a.people.filter(p=>p.echo).length>0)
  const hits=a.people.reduce((sum,p)=>sum+(p.reactions||0),0)
  assert.equal(hits,a.report().best.n)
  assert.equal(a.report().highlights.length,1)
  assert.ok(a.report().traffic.pairs>0)
  for(let i=0;i<150;i++)a.update(13+i/15,0,1/30,120,{pulse:false})
  assert.equal(a.stats.moving,0);assert.ok(a.people.every(p=>!p.echo))
})
test('repeated releases produce a single tip and a pacing observation, with no inference across missing sound',()=>{
  for(const gap of [true,false]){
    const log=new SetLog(0,240,'open')
    for(let j=0;j<2400;j++){
      const t=j/10
      log.update(t,.1,gap&&t>=99&&t<104?{lost:true}:{...signal,bass:t%48>=28&&t%48<32?0:1})
    }
    const report=log.report()
    assert.equal(report.notes.filter(n=>n.tag==='Return').length,1)
    assert.match(report.notes.find(n=>n.tag==='Return').copy,/5 bass returns/)
    const trend=report.notes.find(n=>n.tag==='Pacing')
    if(gap)assert.equal(trend,undefined)
    else {assert.match(trend.copy,/48 seconds apart/);assert.equal(trend.t,224)}
    assert.deepEqual(log.report(),report)
  }
})
