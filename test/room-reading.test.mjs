import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Audience,tastes} from '../public/audience.js'
import {Timeline} from '../public/review.js'
import {squares,activityAt,responseTable,floorText} from '../public/floor-notes.js'
import {layout} from '../public/dancers.js'

test('Displayed dancing counts sum to all dancers and stay independent through resets',()=>{
  const a=new Audience(layout(4,409),4)
  const track=new Timeline()
  let first
  for(let j=0;j<=220;j++){
    const t=j/10
    const stats=a.update(t*2,.64,.1,120,{pulse:true,bass:.79},j===49?[{kind:'swap',t}]:[])
    assert.equal(stats.byTaste.reduce((x,y)=>x+y,0),stats.moving)
    if(!j)first=Array.from(stats.byTaste)
    track.add(t,.64,stats.moving/stats.total,true,stats.byTaste)
  }
  const info=a.report(),summary=responseTable(info,track.points)
  assert.deepEqual(Array.from(track.points[0].groups),first)
  assert.equal(info.sizes.reduce((a,b)=>a+b,0),info.guests)
  assert.equal(info.best.groups.reduce((a,b)=>a+b,0),info.best.n)
  assert.equal(summary.length,tastes.length)
  const bass=summary.find(s=>s.id===2)
  assert.equal(bass.hits[0].kind,'swap')
  assert(bass.hits[0].count<=bass.size)
  assert.match(floorText(info,track.points).join(' '),/Bass heads/)
  a.beginSlot()
  assert(a.report().highlights.length===0)
  assert.equal(a.report().sizes[2],bass.size)
})
test('Hours of long sets preserve fractional activity with bounded sample count',()=>{
  const timeline=new Timeline()
  const bands=new Uint16Array(8)
  for(let t=0;t<=7200;t+=.25){
    bands.fill(0);bands[0]=Math.floor(t*4)%2
    timeline.add(t,.7,.4,true,bands)
  }
  assert(timeline.points.length<=1800)
  assert.equal(timeline.points[0].groups[0],.5)
  assert.equal(timeline.points[0].groups[1],0)
  const floor={sizes:[1,1,0,0,0,0,0,0],guests:2,highlights:[]}
  const table=responseTable(floor,timeline.points)
  assert.equal(table.length,2)
  assert(table[1].mean===0)
  assert(squares(timeline.points,7200,table[0]).every(x=>x>=0&&x<=1))
})
test('No data stays unknown, including when one side of a marker lost signal',()=>{
  const p=[{t:1,ok:true,groups:[4]},{t:2,ok:false,groups:[2]},{t:3,ok:true,groups:[0]}]
  const row={id:0,size:5}
  assert.equal(activityAt(p,2,.24,row).before,80)
  assert.equal(activityAt(p,2,.24,row).after,null)
  assert.equal(activityAt(p,3,.24,row).after,0)
  assert.equal(squares(p,4,row,4)[1],null)
  assert.deepEqual(responseTable({guests:1,sizes:[1]},p),[])
  assert.deepEqual(floorText({guests:5,sizes:[5]},[]),[])
})
