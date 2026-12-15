import test from 'node:test'
import assert from 'node:assert/strict'
import {Audience} from '../public/audience.js'
import {SetLog,demo} from '../public/engine.js'
import {Vector3} from '../public/vendor/three.module.min.js'
import {bodyParts,pose,hinge} from '../public/motion.js'
import {chestRig,solveChest,kneeGuide,clothPoint,flexWeight} from '../public/spine.js'
import {CrowdCalls,responds,partAt,leadFloor,callExpression,stageCalls} from '../public/show-calls.js'
import {AnswerGate,clapBack} from '../public/answer.js'
const cast=()=>Array.from({length:72},(_,i)=>({x:i%8-3.5,z:Math.floor(i/8)-4,row:Math.floor(i/8),tasteId:i%8,angle:0,s:1,thick:1,stance:.18,hip:.17,shoulder:.203,torso:.416,look:{outfit:i%13}}))
const rig=()=>{const bodies=cast(),a=new Audience(bodies.slice(),1),dj={dj:true,thick:1};bodies.push(dj)
  for(const m of a.people)m.a=.91
  const calls=new CrowdCalls(bodies,dj)
  const tick=(beat,events=[],audio={pulse:true})=>calls.advance(beat,.73,audio,events,beat/2,a.people)
  return {a,calls,tick,bodies,dj}
}
test('Lower and upper spine meet at the ribs and carry costume seams at the hips and collar',()=>{
  const p=cast()[0],r=chestRig(),point=new Vector3()
  const q={x:.05,y:.902,z:-.05,pitch:-.42,waistTwist:.55,hipRoll:-.21,twist:-.53,roll:.27,wrist:[{x:-.07,y:.42,z:-.21},{x:.1,y:-.2,z:-.48}]}
  solveChest(r,q,p,{phase:.47,a:.88},4)
  const low=new Vector3(q.x,q.y+.011,q.z)
  const h=new Vector3(0,p.torso*.408,0)
  assert.ok(h.clone().applyQuaternion(r.low).add(low).distanceTo(h.clone().applyQuaternion(r.high).add(r.base))<1e-6)
  assert.ok(r.rise[0]>r.rise[1]&&r.forward[1]<r.forward[0])
  for(let i=0;i<48;i++){
    const x=i/48
    assert.ok(flexWeight(x)>=flexWeight(x+1/48))
    const local=new Vector3(.17,p.torso*x,.08)
    clothPoint(point,r,...local.toArray(),x)
    if(x===0)assert.ok(point.applyQuaternion(r.high).add(r.base).distanceTo(local.clone().applyQuaternion(r.low).add(low))<1e-6)
    if(x>.78)assert.ok(local.distanceTo(point)<1e-6)
  }
  const v=new Vector3()
  assert.ok(kneeGuide(v,{footYaw:[-.61,0],waistTwist:-.31},0,-1).x>.16)
  assert.ok(kneeGuide(v,{footYaw:[-.61,.61],waistTwist:.31},1,1).x<-.16)
})
test('Gestures leave identical music, dancers, reactions, movements and promoter scores intact',()=>{
  function simulate(active){
    const {a,calls,bodies}=rig(),log=new SetLog(1,32,'open')
    calls.mode(active)
    const counts=[]
    for(let i=1;i<=960;i++){
      const t=i/30,s=demo(t),beat=2*t
      log.update(t,1/30,s,[])
      const events=log.drain(),stats=a.update(beat,s.energy,1/30,120,s,events)
      counts.push([stats.moving,stats.lit,stats.hands,stats.lead])
      calls.advance(beat,s.energy,s,events,t,a.people)
      if(i%180===30)calls.ask(Math.floor(i/180)%4)
    }
    if(active){assert.ok(calls.report().manual>=4);assert.ok(calls.report().total>15)}
    else assert.equal(calls.report(),null)
    return {counts,feedback:log.report(),responses:a.report(),dance:a.people.map(m=>[m.a,m.style,m.excitement,m.friend,m.gesture])}
  }
  assert.deepEqual(simulate(true),simulate(false))
})
test('A call waits for music, is quantized to the next body pulse, backs out on silence, and cannot overlap',()=>{
  const {a,calls,tick,dj,bodies}=rig()
  tick(7.1);assert.equal(calls.ask(1),false)
  calls.mode(true);tick(7.2,[],{lost:true});assert.equal(calls.ask(1),false)
  tick(8.43);assert.equal(calls.ask(0),true);assert.equal(calls.current.start,9)
  assert.equal(calls.ask(2),false)
  const c=tick(10)
  assert.ok(dj.cue?.amount>.95)
  tick(12.92);assert.equal(c.count,0)
  tick(14);assert.ok(c.count>4)
  tick(14.12,[],{pulse:false,lost:true})
  assert.equal(calls.current,null);assert.equal(calls.report(),null)
  assert.ok(bodies.every(p=>!p.cue))
  calls.mode(false);tick(15)
  assert.equal(calls.ask(0),false)
})
test('A wave travels across the room. Singers, bass heads and groovers make independent choices',()=>{
  const early={lead:false,id:1,offset:0,delay:0},late={...early,offset:1}
  assert.equal(partAt(early,1.42),1);assert.equal(partAt(late,1.42),0)
  assert.equal(partAt(late,6),1);assert.equal(partAt(early,6),0)
  const {a}=rig()
  const pick=(taste,id,e=.72)=>{
    const m=a.people[taste]
    let votes=0
    for(let i=0;i<200;i++)votes+=+responds(m,id,e,i,false)
    return votes
  }
  assert.ok(pick(6,2)>pick(2,2))
  assert.ok(pick(2,3)>pick(0,3))
  assert.ok(pick(0,1,.24)>pick(0,1,.93))
  assert.ok(pick(5,3,.98)>pick(5,3,.18))
  assert.ok(pick(3,2)>0&&pick(3,2)<200)
})
test('Cues respect solos, phones, social gestures and hands over actual controls',()=>{
  const {a,bodies,calls,dj,tick}=rig()
  calls.mode(true);tick(2.6)
  for(let i=0;i<72;i++){
    if(i%4===0)bodies[i].solo={solo:.6}
    if(i%4===1)a.people[i].prop={amount:.31}
    if(i%4===2)bodies[i].duo={amount:.51}
  }
  calls.ask(0);tick(4)
  assert.ok(bodies.filter(p=>p.cue&&!p.dj).every(p=>bodies.indexOf(p)%4===3))
  const out=bodyParts();out.pitch=out.headPitch=0
  leadFloor(out,dj,{control:{deck:1},controlAt:1,handAt:2},2)
  assert.equal(out.wrist[0].length(),0)
  leadFloor(out,dj,{},2)
  assert.ok(out.wrist[0].distanceTo(out.wrist[1])<.071)
  tick(5);leadFloor(out,dj,{},2.5)
  assert.ok(out.wrist[0].distanceTo(out.wrist[1])>.5)
})
test('All four gestures retain finite reachable joint targets for each dancer across both bars',()=>{
  for(let id=0;id<stageCalls.length;id++){
    const {a,bodies,calls,tick}=rig()
    calls.mode(true);tick(.4);calls.ask(id)
    const r=chestRig(),out=bodyParts(),s=new Vector3(),w=new Vector3(),elbow=new Vector3(),pole=new Vector3(.4,-1,-.2)
    for(let i=0;i<165;i++){
      const b=1+i*.05
      tick(b,i===80?[{kind:'return'}]:[])
      if(i>=160)continue
      for(let j=0;j<a.people.length;j++){
        const p=bodies[j],m=a.people[j]
        if(!p.cue)continue
        pose(out,m,p,b,b/2)
        out.vowel=out.lookY=out.browLift=out.grin=0
        leadFloor(out,p,m,b/2);callExpression(out,p);solveChest(r,out,p,m,b)
        for(let k=0;k<2;k++){
          s.set((2*k-1)*(.91*p.shoulder+r.width[k]),0,r.forward[k])
          w.copy(out.wrist[k])
          hinge(s,w,pole,elbow,.318,.298)
          assert.ok(Math.abs(elbow.distanceTo(s)-.318)<.0001)
          assert.ok(Math.abs(w.distanceTo(elbow)-.298)<.0001)
        }
        assert.ok(out.y>.29&&out.y<1.65&&Number.isFinite(out.vowel+r.between.w+out.headPitch))
      }
    }
    assert.ok(calls.report().total>2)
    if(id===3)assert.equal(calls.report().best.hit,true)
  }
})
test('Auto is opt-in, spaced out and excluded from the artist’s personal results',()=>{
  const {calls,tick}=rig()
  calls.mode(true);tick(13,[{kind:'drums'}]);assert.equal(calls.current,null)
  calls.mode(true,true);tick(14,[{kind:'mashup'}]);assert.equal(calls.current.id,2)
  tick(17);tick(20);tick(25)
  assert.equal(calls.report(),null)
  tick(27,[{kind:'blend'}]);assert.equal(calls.current,null)
  tick(66,[{kind:'blend'}]);assert.equal(calls.current.id,1)
})
test('A backbeat generates at most two stereo transients, timed ahead of the listener, even for doubled tempo',()=>{
  for(const bpm of [106,123,158,192]){
    const gate=new AnswerGate(),times=[],call={id:0,start:8,started:true,count:23}
    for(let i=0;i<170;i++){
      const b=8+i*.05
      const result=gate.step(call,82,b,bpm)
      if(result)times.push(b+result.delay*bpm/(bpm>151?120:60))
    }
    assert.equal(times.length,2)
    assert.ok(Math.abs(times[0]-13)<.01&&Math.abs(times[1]-15)<.01)
    assert.equal(new AnswerGate().step(call,82,16,120),undefined)
    call.count=0;assert.equal(new AnswerGate().step(call,82,13,120),undefined)
  }
  for(const size of [.02,.5,1]){
    const [l,r]=clapBack(5365,size)
    for(const arr of [l,r]){
      assert.ok(arr.every(s=>Number.isFinite(s)&&Math.abs(s)<.84))
      assert.equal(Math.abs(arr.at(-1)),0)
      assert.ok(arr.slice(0,1800).some(v=>Math.abs(v)>.37))
    }
    assert.ok(l.some((s,i)=>Math.abs(s-r[i])>.013))
  }
})
