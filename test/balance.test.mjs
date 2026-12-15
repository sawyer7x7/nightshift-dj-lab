import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bodyParts,pose} from '../public/motion.js'
import {expression} from '../public/features.js'
import {tastes,Audience} from '../public/audience.js'

const build={stance:.183,torso:.427,shoulder:.211,hip:.195}
const model=()=>new Audience([{row:0,x:0}],2).people[0]
test('Chest and wrist arcs stay continuous at musical beats as stance transfers',()=>{
  for(const style of new Set(tastes.flatMap(v=>v.dance))){
    const p=Object.assign(model(),{style,old:style,weight:1,a:.91,timing:0,tracking:1,half:false})
    const out=bodyParts()
    let prev
    for(let j=-1;j<=1921;j++){
      const beat=j/240
      pose(out,p,build,beat,beat/2)
      const now=[out.x,out.y,out.z,out.roll,out.twist,out.waistTwist,out.headPitch,...out.wrist.flatMap(v=>v.toArray()),...out.ankles.flatMap(v=>v.toArray())]
      assert(now.every(Number.isFinite))
      if(prev){
        const max=Math.max(...now.map((v,k)=>Math.abs(v-prev[k])))
        assert(max<.062,style+' '+beat+' max delta '+max+' at '+now.findIndex((v,k)=>Math.abs(v-prev[k])===max))
      }
      prev=now
    }
  }
})
test('Listening and responding change expression independently of clothes',()=>{
  const p=model(),out=bodyParts()
  pose(out,p,build,1,1)
  expression(out,p,1,0)
  const brow=out.browLift
  Object.assign(p,{gesture:'sing',smile:.86,reaction:.93,started:1,turn:.9})
  pose(out,p,build,1.38,1.19)
  expression(out,p,1.19,0)
  assert(out.browLift>brow)
  assert(out.vowel>.3)
  assert(out.lookX>0)
  assert([out.aperture,out.grin,out.lookY].every(Number.isFinite))
})
test('No whole group shares exactly the same rest stance',()=>{
  const out=bodyParts()
  const watchers=new Audience(Array.from({length:40},(_,i)=>({row:1,x:i})),3)
  const hands=new Set()
  for(const p of watchers.people){
    pose(out,p,build,2,1)
    hands.add(out.wrist.map(v=>v.toArray().map(n=>n.toFixed(2))).join())
  }
  assert(hands.size>10)
})
