import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {hinge,pose,step,bodyParts} from '../public/motion.js'
import {dancers} from '../public/dancers.js'
import {tastes,Audience,random} from '../public/audience.js'
import {defaults,fields} from '../public/look.js'
const V=(...a)=>new T.Vector3(...a)
test('two-bone solver keeps segment lengths on unreachable and singular targets',()=>{
  const r=random(77)
  for(let i=0;i<1000;i++){
    const from=V(r(),r(),r()),to=i%10?V(r(),r(),r()):from.clone()
    const pole=i%2?V(1,-.8,.72):to.clone().sub(from)
    const joint=hinge(from,to,pole,V(),.318,.298)
    assert.ok(Math.abs(from.distanceTo(joint)-.318)<1e-6)
    assert.ok(Math.abs(to.distanceTo(joint)-.298)<1e-6)
  }
})
test('all 38 dances plant feet at downbeats, no foot teleports at the loop seam',()=>{
  const styles=new Set(tastes.flatMap(t=>t.dance))
  assert.equal(styles.size,38)
  for(const kind of styles)for(const side of [-1,1])for(const k of [-1,1]){
    const f=[],g=[]
    step(f,kind,0,k,side);step(g,kind,8-1e-6,k,side)
    assert.ok(f.every((v,i)=>Math.abs(v-g[i])<.0001))
    for(let i=1;i<=960;i++){
      step(g,kind,i/120,k,side)
      if(i%120===0)assert.ok(g[1]<.0001)
      assert.ok(g[1]>=0&&g[1]<.19)
      assert.ok(g.every((v,index)=>Math.abs(v-f[index])<.03),kind+' at '+i)
      f.splice(0,5,...g)
    }
  }
})
test('clapping hands meet at the beat and open half a beat later',()=>{
  const a=new Audience([{row:0,x:0}],1),p=a.people[0]
  Object.assign(p,{gesture:'clap',phase:0,reaction:1,flair:1,timing:0,half:false})
  const out=bodyParts(),body={stance:.18,hip:.195,shoulder:.213}
  pose(out,p,body,1,1)
  assert.ok(out.wrist[0].distanceTo(out.wrist[1])<.105)
  pose(out,p,body,1.5,1.25)
  assert.ok(out.wrist[0].distanceTo(out.wrist[1])>.44)
})
test('outfit combinations and all venues fit dynamic mesh capacities with finite joint transforms',()=>{
  const r=random(9471)
  for(let i=0;i<26;i++){
    const scene=new T.Scene(),look=structuredClone(defaults)
    for(const [k,[,choices]] of Object.entries(fields.artist))look.artist[k]=Math.floor(r()*choices.length)
    const crowd=dancers(scene,i%9,{look,seed:i*531})
    assert.ok(scene.children.length<=16)
    for(let n=0;n<3;n++){
      const s=crowd.update(n*2,.87,.9,.16,120,{energy:.97,pulse:true,bass:1},n===0?[{kind:'return',strength:1}]:[],i%9===8?'artist':'gig')
      assert.equal(crowd.count,s.total)
      for(const obj of scene.children)assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
    }
    if(i%9!==8)assert.ok(crowd.count>10)
  }
})
test('all step patterns keep a load-bearing foot on the floor',()=>{
  for(const style of new Set(tastes.flatMap(t=>t.dance)))for(const side of [-1,1]){
    const a=[],b=[]
    for(let i=0;i<=480;i++){
      step(a,style,i/120,-1,side);step(b,style,i/120,1,side)
      assert.ok(Math.min(a[1],b[1])<.00001)
    }
  }
})
test('Hair and jewelry settle at different frame rates and reattach when the clock resets',async()=>{
  const {followHead,hang}=await import('../public/secondary.js')
  for(const fps of [15,24,60,120]){
    const body={},out={headYaw:0,headRoll:0,headPitch:0,twist:0,pitch:0,roll:0,x:0,z:0}
    followHead(body,out,0)
    for(let i=1;i<fps*5;i++){
      const t=i/fps
      out.headRoll=t<2?Math.sin(t*Math.PI*4)*.31:-.1
      out.headPitch=t<2?Math.sin(t*Math.PI*2)*.38:.2
      out.x=t<2?.16*Math.cos(t*Math.PI*4):0
      followHead(body,out,t)
      const v=hang(new T.Vector3(),0,0,0,.33,out.hairSide,out.hairDepth)
      assert.ok(Math.abs(v.length()-.33)<1e-6)
      assert.ok(Math.abs(out.hairSide)<=.49&&Math.abs(out.hairDepth)<=.38)
    }
    assert.ok(Math.abs(out.hairSide-.056)<.001&&Math.abs(out.hairDepth+.104)<.001)
    followHead(body,out,0)
    assert.equal(body.swing.vx,0)
  }
})
