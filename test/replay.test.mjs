import test from 'node:test'
import assert from 'node:assert/strict'
import {ClipTray} from '../public/replay.js'
import {localChange} from '../public/review.js'

test('a mark uses the preceding five seconds in order across wrap plus seven after',()=>{
  const tray=new ClipTray(10)
  const put=(a,b)=>tray.write(Int16Array.from({length:b-a},(_,i)=>i+a))
  put(0,36);put(36,53);put(53,85)
  tray.capture(8.5,'mark')
  put(85,123);put(123,168)
  assert.equal(tray.finish().clips.length,1)
  const clip=tray.clips[0]
  assert.deepEqual(Array.from(clip.samples),Array.from({length:120},(_,i)=>35+i))
  assert.equal(clip.length,120);assert.equal(clip.lead,5)
  assert.ok(tray.ring.every(n=>!n))
  tray.clear()
  assert.ok(clip.samples.every(n=>!n))
  assert.equal(tray.clips.length,0)
  tray.capture(1,'mark');put(40,53)
  assert.equal(tray.clips.length,0)
})
test('manual markers and automatic clips have independent limits even in long sets',()=>{
  const tray=new ClipTray(10)
  tray.write(Int16Array.from([2,3,4,5,6]))
  for(let i=0;i<1000;i++){
    for(const k of ['vocal','melody','drums','opener','mark','transition','swap','mashup','return','unrecognized'])tray.capture(i*2,k)
    tray.write(new Int16Array([9]))
  }
  assert.equal(tray.finish().clips.length,18)
  assert.equal(tray.clips[0].lead,.5)
  assert.equal(tray.clips[0].length,75)
  const empty=new ClipTray(8000)
  empty.capture(0,'mark')
  assert.equal(empty.finish().clips.length,0)
})
test('review comparison requires actual audio observations on both sides',()=>{
  const points=[{t:1.4,e:.3,m:.4,ok:true},{t:2.6,e:.8,m:.9,ok:true}]
  assert.match(localChange(points,2),/30% → 80%.*40% → 90%/)
  points[0].ok=false
  assert.equal(localChange(points,2),'')
})
