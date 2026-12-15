import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fingerPoints,poseFingers,touchControl,gripFor} from '../public/hands.js'
import {followControl,playDesk} from '../public/console.js'
const lengths=v=>v.flatMap((p,j)=>j%4===0?[]:[Math.hypot(p.x-v[j-1].x,p.y-v[j-1].y,p.z-v[j-1].z)])
test('Finger segments keep their lengths across curls, spreads and moving grips',()=>{
  const points=fingerPoints(),base=lengths(poseFingers(points,1,0,0,0))
  assert.equal(base.length,14)
  for(const style of ['pad','dial','jog','fader',''])for(const k of [-1,1])for(let j=0;j<60;j++){
    const u=j/59
    const next=poseFingers(points,k,u,1-u,u*.35,style,Math.sin(Math.PI*u),1-u)
    assert.equal(next.length,19)
    lengths(next).forEach((x,i)=>assert(Math.abs(x-base[i])<1e-8))
  }
})
test('DJ hands reach only the reported side and withdraw after the last signal',()=>{
  for(const deck of [0,1,2,3,4])for(const control of ['lo','mid','hi','top','volume','pad','cross']){
    const p={phase:.4},k=deck!==0&&deck%2?-1:1
    followControl(p,{deck,control,t:4,age:.03,value:.57},4)
    assert.equal(touchControl(p,-k,4.37),0)
    assert.equal(touchControl(p,k,4.37),1)
    const q=gripFor(p,k,4.37,4.371,1)
    assert.equal(q.type,control==='pad'?'pad':['volume','cross'].includes(control)?'fader':'dial')
    assert.equal(touchControl(p,k,5.21),0)
    for(let height=0;height<6;height++){
      const wrist={x:0,y:0,z:0}
      playDesk(wrist,{look:{height},s:.89+height*.043},p,4.38,k,.94,false)
      assert(wrist.y>1&&wrist.y<1.4&&wrist.z<-.1&&wrist.z>-.96)
    }
  }
})
test('Pad index extends farther than the other fingertips and knob grips curl inward',()=>{
  for(const k of [-1,1]){
    const pad=poseFingers(fingerPoints(),k,.2,.05,.1,'pad',1,.72)
    const dial=poseFingers(fingerPoints(),k,.2,.05,.1,'dial',1,.72)
    assert(pad[3].y>pad[7].y+.023)
    assert(pad[3].y>dial[3].y+.025)
    assert(Math.abs(dial[18].x)<Math.abs(pad[18].x))
  }
})
