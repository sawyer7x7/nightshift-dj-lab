import * as T from '../public/vendor/three.module.min.js'
import {Audience,tastes} from '../public/audience.js'
import {pose,bodyParts,hinge} from '../public/motion.js'
import {gestureName} from '../public/regulars.js'
import {armPole} from '../public/contact.js'
import test from 'node:test'
import assert from 'node:assert/strict'

test('Moving arm planes keep elbows continuous and wrists outside a broad torso at 120 BPM',()=>{
  const o=bodyParts(),a=new Audience([{x:0,row:0,z:0}],1),m=a.people[0],body={shoulder:.241,hip:.236,waist:.21,torso:.415,size:1.32,stance:.22}
  const vec=()=>new T.Vector3(),start=vec(),wrist=vec(),pole=vec(),elbow=vec(),actual=vec(),mid=vec(),last=[vec(),vec()]
  const mat=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion(),qi=new T.Quaternion()
  const moves=[...new Set(tastes.flatMap(t=>t.dance))]
  const all={n:0,elbow:0,fore:0,wrist:0,top:0,depth:0}
  for(const kind of [...moves,...Object.keys(gestureName)]){
   const style=moves.includes(kind)?kind:'sway',gesture=moves.includes(kind)?'':kind
   const issue={n:0,elbow:0,fore:0,wrist:0,top:0,depth:0}
   for(const intensity of [.32,.63,1])for(const side of [-1,1]){
     Object.assign(m,{style,old:style,a:intensity,tracking:1,timing:0,weight:1,gesture,dt:1/60,side,half:false,turn:.18,hand:1,reaction:gesture?intensity:0})
     for(let it=0;it<240;it++){
       const beat=it/30
       pose(o,m,body,beat,it/60)
       q.setFromEuler(e.set(o.pitch,o.twist,o.roll,'YXZ'));qi.copy(q).invert()
       for(let i=0;i<2;i++){
         const k=i*2-1,ht=body.torso-.036+Math.sin(beat*Math.PI+m.phase)*.025*m.a*k
         start.set(k*body.shoulder*.91,ht,0).applyQuaternion(q)
         wrist.copy(o.wrist[i]);wrist.y+=ht;wrist.applyQuaternion(q)
         pole.set(k*.53,-.78,.97)
         armPole(pole,k,mat.makeRotationFromQuaternion(q),start,wrist,0)
         hinge(start,wrist,pole,elbow,.318,.298)
         if(it>9){
           const gap=elbow.distanceTo(last[i])
           issue.top=Math.max(gap,issue.top)
         }
         last[i].copy(elbow)
         if(it<10)continue
         const clip=(point,pad)=>{
           if(point.y<.018||point.y>.439)return false
           const u=(point.x/(.211+pad))**2+(point.z/(.166+pad))**2
           issue.depth=Math.max(issue.depth,1-Math.sqrt(u))
           return u<1
         }
         actual.copy(elbow).applyQuaternion(qi);wrist.applyQuaternion(qi);mid.copy(actual).lerp(wrist,.5)
         issue.n++;issue.elbow+=clip(actual,.048);issue.fore+=clip(mid,.036);issue.wrist+=clip(wrist,.025)
       }
     }
   }
   for(const k of Object.keys(all))all[k]=['top','depth'].includes(k)?Math.max(all[k],issue[k]):all[k]+issue[k]
   assert.ok(issue.top<.085,kind+' changed elbow position too quickly')
  }
  assert.equal(all.n,2*230*2*3*(moves.length+Object.keys(gestureName).length))
  assert.equal(all.elbow+all.fore+all.wrist,0)
})
