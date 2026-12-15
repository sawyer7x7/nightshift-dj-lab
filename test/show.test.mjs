import test from 'node:test'
import assert from 'node:assert/strict'
import {Director} from '../public/director.js'
import {partnerDance,meetPartner,turnTogether} from '../public/duos.js'
import {readRoll,frameLimit,validFrame} from '../public/album.js'
import {random} from '../public/audience.js'
test('Director respects manual framing and waits out silence and rapid events',()=>{
  const cuts=new Director()
  assert.equal(cuts.cue(0,.9,[{kind:'peak'}]),null)
  cuts.auto=true
  assert.equal(cuts.cue(0,.8,[],false),null)
  assert.equal(cuts.cue(0,.52),0)
  assert.equal(cuts.cue(7.11,.87,[{kind:'swap'}]),null)
  assert.equal(cuts.cue(8.01,.72),4)
  let last=8.01,shot=4,count=0
  for(let i=242;i<3000;i++){
    const b=i/30,angle=cuts.cue(b,.93,[{kind:'peak'}])
    if(angle!=null){
      assert.ok(b-last>=7.75)
      assert.ok(Math.abs(b-Math.round(b/4)*4)<.13)
      assert.notEqual(angle,shot)
      count++;last=b;shot=angle
    }
  }
  assert.ok(count>=9)
  assert.equal(cuts.cue(0,.4),0)
})
test('Photo import rejects unbounded, external or invalid image references',()=>{
  for(const bad of [null,1,'','data:image/jpeg;base64,/9j/','data:image/jpeg;base64,/9j/'+('Z'.repeat(frameLimit)),'https://example.com/test.jpg','data:text/plain,test']){
    assert.equal(validFrame(bad),false)
    assert.deepEqual(readRoll([{id:'shot-23',at:1,room:0,image:bad}]),[])
  }
})
test('Nearby dance partners share a world-space hand target across different angles and builds',()=>{
  const rand=random(71)
  const toWorld=(p,w)=>[p.x+p.s*(w.x*Math.cos(p.angle)+w.z*Math.sin(p.angle)),w.y*p.s,p.z+p.s*(-w.x*Math.sin(p.angle)+w.z*Math.cos(p.angle))]
  for(let i=0;i<250;i++){
    const actors=[0,1].map(index=>({angle:rand()*1.4-.7,s:.89+rand()*.22,x:index*(.76+.3*rand())-.5,z:rand()*.32-4}))
    const friends=[0,1].map(j=>({friend:1-j,poseSeed:i%2?.185:.34,echo:{start:0,to:4}}))
    assert.equal(partnerDance(actors,friends,2),1)
    const hit=actors.map((p,j)=>{
      const w={x:.2,y:.6,z:-.2}
      const out={twist:0,headYaw:0,headRoll:0,headPitch:0,roll:0,pitch:0,mouth:.7}
      turnTogether(out,p)
      assert.ok(Math.abs(out.twist)<.56)
      assert.equal(meetPartner(w,p,j?-1:1),1)
      return toWorld(p,w)
    })
    assert.ok(Math.abs(hit[0][1]-hit[1][1])<1e-6)
    assert.ok(Math.abs(hit[0][2]-hit[1][2])<1e-6)
    assert.ok(Math.abs(hit[0][0]-hit[1][0]-(i%2?-.062:-.134))<1e-6)
    friends[0].route={away:true}
    assert.equal(partnerDance(actors,friends,2),0)
    assert.equal(actors[1].duo,null)
    friends[0].route={away:false}
    actors[1].x=5;assert.equal(partnerDance(actors,friends,2),0)
  }
})
