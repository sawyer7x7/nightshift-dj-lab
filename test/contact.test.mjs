import test from 'node:test'
import assert from 'node:assert/strict'
import {Audience,tastes} from '../public/audience.js'
import {clearance,plantFeet} from '../public/contact.js'
import {BandFeel,pocketMotion} from '../public/pocket.js'
import {bodyParts,pose,hinge} from '../public/motion.js'
import {describe} from '../public/regulars.js'
import {Vector3} from '../public/vendor/three.module.min.js'

const crowd=()=>new Audience(tastes.map((_,tasteId)=>({tasteId,x:tasteId*1.7,z:0,row:0})),1,55)
function measure(band,rate=60){
  const a=crowd(),levels=a.people.map(()=>[0,0,0]),meter=new BandFeel()
  for(let k=0;k<rate*6;k++){
    const pulse=(k%Math.round(rate/2))<rate*.14
    const frame={pulse:true,thump:0,shimmer:0,melody:0,[band]:pulse?1:.06}
    meter.sample(frame,1/rate)
    a.people.forEach((p,i)=>{
      p.a=p.tracking=1
      meter.listen(p,1/rate)
      if(k>rate)describe(a.layout[i],p,k/rate,1).accents.forEach((x,j)=>levels[i][j]+=x/(5*rate))
    })
  }
  return {levels,a,meter}
}
test('At constant BPM and energy, people have different movement responses to the same kick, hat or midrange',()=>{
  for(const [band,target,listener,control] of [['thump',0,2,6],['melody',1,6,2],['shimmer',2,4,0]]){
    const {levels}=measure(band),fast=measure(band,120).levels,slow=measure(band,30).levels
    assert.ok(levels[listener][target]>levels[control][target]*1.6)
    for(let i=0;i<8;i++){
      for(let j=0;j<3;j++)if(j!==target)assert.equal(levels[i][j],0)
      assert.ok(Math.abs(fast[i][target]-slow[i][target])<.18)
    }
  }
})
test('Meter motion settles after loss without adding an event, score or invented cue',()=>{
  const {a,meter}=measure('melody'),v=bodyParts()
  for(let j=0;j<120;j++){
    meter.sample({pulse:true,lost:true,thump:1,shimmer:1,melody:1},1/60)
    for(const p of a.people)meter.listen(p,1/60)
  }
  for(const p of a.people){
    assert.ok(p.pocket.bend<.00001&&p.pocket.reach<.0001&&p.pocket.pop<.00001)
    assert.equal(p.pending,null);assert.equal(p.lastHit,undefined)
    pose(v,p,{stance:.16,hip:.155,shoulder:.21,torso:.43},4,2)
    pocketMotion(v,p,4)
    assert.ok(Number.isFinite(v.pitch))
  }
  assert.equal(a.readings.length,0)
})
test('The final ground solve respects the actual sole, hinge lengths, long and broad builds through every dance',()=>{
  const kinds=[...new Set(tastes.flatMap(t=>t.dance))]
  const start=new Vector3(),target=new Vector3(),bend=new Vector3(),pole=new Vector3()
  const out=bodyParts(),hip=.236
  let least=1,stretch=0,contactFrames=0,frames=0,peak=0
  for(const [j,kind] of kinds.entries())for(const shape of [0,1]){
    const p=crowd().people[j%8]
    const body={stance:shape?.22:.15,shoulder:shape?.241:.178,hip:shape?hip:.145,torso:.439,look:{shoeType:shape?2:0}}
    Object.assign(p,{a:1,tracking:1,style:kind,old:kind,weight:1,dt:1/60,half:false,timing:0,stride:1.13,sway:1.22})
    const band=new BandFeel()
    for(let i=0;i<240;i++){
      const b=i/30,now=i/60
      band.sample({pulse:true,melody:.6,thump:i%30<5?1:.08,shimmer:i%15<4?.91:.12},1/60)
      band.listen(p,1/60)
      pose(out,p,body,b,now)
      plantFeet(out,body,p,b)
      let low=10
      for(let n=0;n<2;n++){
        const k=n*2-1,foot=out.ankles[n],distance=foot.y-clearance(out.footPitch[n])
        least=Math.min(least,distance);low=Math.min(low,distance);peak=Math.max(peak,distance)
        const x=k*body.hip*.49
        start.set(out.x+x*Math.cos(out.waistTwist),out.y+x*Math.sin(out.hipRoll),out.z-x*Math.sin(out.waistTwist))
        target.copy(foot)
        hinge(start,target,pole.set(.17*k,.02,-1),bend,.431,.433)
        stretch=Math.max(stretch,target.distanceTo(foot))
        assert.ok(Math.abs(start.distanceTo(bend)-.431)<1e-5)
        assert.ok(Math.abs(target.distanceTo(bend)-.433)<1e-5)
      }
      if(low<.004)contactFrames++
      frames++
    }
  }
  assert.ok(least>=.0019)
  assert.equal(contactFrames,frames)
  assert.ok(stretch<.000001)
  assert.ok(peak>.128)
})
test('A change of stance carries the planted heel to the next lift before releasing it',()=>{
  const m=crowd().people[1],out=bodyParts()
  const previous=out.ankles.map(x=>x.clone()),yaw=[0,0],fixed=[false,false]
  const body={stance:.197,hip:.183,shoulder:.193,torso:.411,look:{shoeType:1}}
  const kinds=[...new Set(tastes.flatMap(t=>t.dance))]
  let speed=0,spin=0,stuck=0
  for(const old of ['strut','backStep','runner','vStep','boxRock','lace','glide','triple']){
    for(const style of kinds)for(const off of [0,1,2,3]){
      if(old===style)continue
      Object.assign(m,{style,old,dt:1/60,a:.86,side:1,half:false,timing:0,stride:1.08,tracking:1,reaction:0,contacts:null,footLock:null})
      for(let i=-10;i<108;i++){
        const b=off+i/30
        m.weight=Math.max(0,Math.min(1,i/47))
        pose(out,m,body,b,i/60)
        for(let n=0;n<2;n++){
          const dist=out.ankles[n].distanceTo(previous[n]),turn=Math.abs(out.footYaw[n]-yaw[n])
          if(i>=0){
            speed=Math.max(speed,dist)
            spin=Math.max(spin,turn)
            if(m.contacts[n].fixed&&fixed[n]){
              assert.equal(out.ankles[n].x,previous[n].x)
              assert.equal(out.ankles[n].z,previous[n].z)
              assert.equal(turn,0)
              stuck++
            }
          }
          previous[n].copy(out.ankles[n]);yaw[n]=out.footYaw[n];fixed[n]=m.contacts[n].fixed
        }
      }
    }
  }
  assert.ok(speed<.085&&spin<.15)
  assert.ok(stuck>50000)
})

test('Eight listening poses stay distinct without inventing a reaction or displacing a planted foot',()=>{
  const {a}=measure('thump'),out=bodyParts(),body={stance:.16,hip:.18,shoulder:.2,torso:.41}
  const p=a.people[0],paths=new Set()
  Object.assign(p,{a:.16,timing:0,tracking:.6})
  for(let i=0;i<8;i++){
    p.pocket.manner=i
    pose(out,p,body,4,2)
    paths.add(out.wrist.map(w=>w.toArray().map(x=>x.toFixed(2)).join(' ')).join('/'))
    assert.equal(p.reaction,0)
    assert(out.ankles.every(a=>Math.abs(a.y-.081)<.0001))
  }
  assert.equal(paths.size,8)
})
