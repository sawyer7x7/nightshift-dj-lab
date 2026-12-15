import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {shots,width,height,columns,rows} from '../public/stock-art.js'
import {headline} from '../public/results.js'
import {BoothLesson,drills} from '../public/club-lessons.js'

test('the summary prioritizes input failures, a drill and actionable moments',()=>{
  const signal={tag:'Signal',copy:'Signal interrupted.'}
  const floor={tag:'Floor reaction',copy:'A response.'}
  const next={tag:'Try next',copy:'Leave space.'}
  const take={desktop:true,lesson:{name:'Mix',progress:1,total:6,steps:[{t:4}],advice:'Keep going.'}}
  assert.equal(headline([floor,signal],take,'Energy'),signal)
  assert.deepEqual(headline([floor],take,''),{tag:'Mix · 1/6',copy:'Keep going.',t:4})
  assert.equal(headline([floor,next],null,'Energy'),next)
  assert.equal(headline([floor],null,'Energy').tag,'Energy')
  assert.equal(headline([floor],null,''),floor)
  assert.equal(headline([],null,''),undefined)
  assert.equal(headline([],{desktop:true,attempts:0}).tag,'Try a handoff')
  assert.equal(headline([],{attempts:1,notes:[{ok:false,t:5,copy:'A gap.'}]}).t,5)
})

test('completed lessons give an actionable next mix instead of in-session controls',()=>{
  const tips=new Set()
  for(const kind of Object.keys(drills)){
    const lesson=new BoothLesson(kind)
    lesson.marks=lesson.plan.map((g,t)=>({name:g.name,t}))
    const out=lesson.summary()
    assert.ok(out.done)
    assert.match(out.advice,/Try /)
    assert.doesNotMatch(out.advice,/end for notes/)
    tips.add(out.advice)
  }
  assert.equal(tips.size,Object.keys(drills).length)
})

test('the packaged shop image has exactly one address for every stock preview',async()=>{
  const ids=shots.map(s=>s.key)
  assert.equal(new Set(ids).size,ids.length)
  assert.equal(rows,Math.ceil(ids.length/columns))
  const data=await readFile(new URL('../public/shop-previews.webp',import.meta.url))
  assert.equal(data.toString('ascii',0,4),'RIFF')
  assert.equal(data.readUInt32LE(4)+8,data.length)
  assert.equal(data.toString('ascii',8,12),'WEBP')
  const kind=data.toString('ascii',12,16)
  assert.ok(['VP8X','VP8 '].includes(kind))
  const w=kind==='VP8X'?data.readUIntLE(24,3)+1:data.readUInt16LE(26)&16383
  const h=kind==='VP8X'?data.readUIntLE(27,3)+1:data.readUInt16LE(28)&16383
  assert.equal(w,columns*width)
  assert.equal(h,rows*height)
})
