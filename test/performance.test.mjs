import {test} from 'node:test'
import assert from 'node:assert/strict'
import {FramePace} from '../public/frame-pace.js'
import {dancers} from '../public/dancers.js'
import * as T from '../public/vendor/three.module.min.js'

test('pacing at mixed screen refresh rates never repeats or drops a lighting cue',()=>{
  for(const hz of [60,75,120,144,165])for(const fps of [0,12,30,60]){
    const pace=new FramePace()
    const seen=[],heard=[]
    let count=0
    for(let i=0;i<hz*8;i++){
      const t=i/hz,draw=pace.due(t,fps),events=i%9===1?[{kind:'swap',t}]:[]
      const show=pace.lights(t,draw,events,1/hz)
      heard.push(...events)
      if(draw){
        seen.push(...show);count++
        if(i>0)assert(pace.elapsed<=1/(fps||hz)+1/hz+.002)
      }
    }
    seen.push(...pace.lights(8,true,[],1/hz))
    assert.deepEqual(seen,heard)
    assert(Math.abs(count-(fps||hz)*8)<=1)
    pace.lights(8.1,false,[{kind:'swap'}],1/hz)
    assert.deepEqual(pace.lights(9,true,[],1/hz),[])
  }
})
test('the same mix at 30 and 120 fps has the same audience and reports every event once',()=>{
  const audio={pulse:true,energy:.75,bass:.87,shimmer:.54}
  const counts=[]
  function perform(fps){
    const crowd=dancers(new T.Scene(),0)
    const pace=new FramePace()
    let paints=0
    for(let i=0;i<960;i++){
      const at=i/120,b=at*2,draw=pace.due(at,fps)
      const cue=i%190===21?[{kind:i<400?'swap':'vocal',t:at,strength:1}]:[]
      const show=pace.lights(at,draw,cue,1/120)
      if(draw){
        paints++
        crowd.update(b,.74,.76,pace.elapsed,120,audio,show,'gig',null,cue,1/120)
      }else crowd.audience.update(b,.74,1/120,120,audio,cue)
    }
    counts.push(paints)
    return crowd.report()
  }
  assert.deepEqual(perform(30),perform(0))
  assert.deepEqual(counts,[240,960])
})
test('a tight camera culls offscreen bodies while preserving face and clothing data on return',()=>{
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(53,16/9,.06,120)
  const crowd=dancers(scene,4,{cohost:'ren'})
  const audio={pulse:true,energy:.61,bass:.82,shimmer:.56}
  let i=0
  const move=cam=>crowd.update(++i/30,.68,.88,1/60,120,audio,[],'gig',cam)
  move()
  const cast=scene.children.filter(m=>m.span)
  const heads=cast.find(m=>m.geometry.attributes.profile)
  const vest=cast.find(m=>m.geometry.attributes.printSetting)
  const garment=vest.geometry.attributes.garment,originalCuts=garment.array.slice()
  assert.ok(new Set(originalCuts.slice(0,vest.count)).size>=7)
  const attributes=[vest.geometry.attributes.printSetting,...heads.geometry.paint]
  const fixed=[...attributes].map(a=>a.array.slice())
  const total=heads.count
  assert.equal(vest.count,total)
  assert.equal(attributes.length,6)
  assert.ok(new Set(Array.from({length:total},(_,j)=>attributes[0].getW(j))).size>=7)
  const colors=cast.map(m=>m.instanceColor?.array.slice()),faces=heads.geometry.attributes.profile.array.slice()
  assert(total>200)
  for(let j=0;j<16;j++){
    const x=Math.sin(j*2.9)
    cam.position.set(x+1.08,2.62,-6.18);cam.lookAt(0,2.28,-7.89)
    move(cam)
    assert(heads.count<total/5)
    assert.equal(vest.count,heads.count)
    assert.equal(garment.updateRanges[0].count,vest.count)
    assert.deepEqual(garment.array.slice(vest.count-2,vest.count),originalCuts.slice(total-2,total))
    for(const a of attributes){
      assert(a.array.every(Number.isFinite))
      assert.equal(a.updateRanges[0].count,4*heads.count)
    }
    for(let h=0;h<2;h++){
      const at=(heads.count-2+h)*4,k=(total-2+h)*4
      for(const [j,a] of attributes.entries()){
        const row=a.array.slice(at,at+4),src=fixed[j].slice(k,k+4)
        if(j===1)src[2]=row[2] // eyelid aperture
        if(j===3)continue // gaze and brow lift
        if(j===4)row.set(src.slice(0,3)) // smile, voice and vowel
        assert.deepEqual(row,src)
      }
      assert.deepEqual(heads.geometry.attributes.profile.array.slice(at,at+4),faces.slice(k,k+4))
    }
    cam.position.set(x*9,3,0);cam.lookAt(0,1,-4);move(cam)
  }
  move()
  assert.equal(heads.count,total)
  assert.deepEqual(attributes[0].array,fixed[0])
  assert.deepEqual(garment.array,originalCuts)
  assert.deepEqual(attributes[5].array,fixed[5])
  assert.deepEqual(heads.geometry.attributes.profile.array,faces)
  for(const [j,m] of cast.entries()){
    assert.deepEqual(m.instanceColor?.array,colors[j])
    assert(m.instanceMatrix.array.every(Number.isFinite))
  }
})
