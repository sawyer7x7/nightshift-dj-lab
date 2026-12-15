import test from 'node:test'
import assert from 'node:assert/strict'
import {matchClock,FileMarks,reviewMarks} from '../public/report-marks.js'

test('recording shift moves only original marks and can restore clipped times',()=>{
  const m=new FileMarks([10,42,80,150],110)
  const n={t:65,title:'A fixed annotation'}
  m.own.push(n)
  assert.deepEqual(m.visible().map(v=>v.t),[10,42,65,80])
  m.align({at:10,inFile:27.3})
  assert.deepEqual(m.visible().map(v=>v.t),[27.3,59.3,65,97.3])
  m.align({at:80,inFile:30})
  assert.deepEqual(m.visible().map(v=>v.t),[30,65,100])
  m.remove(m.visible()[0])
  m.align()
  assert.deepEqual(m.visible().map(v=>v.t),[10,42,65])
})
test('two anchors align drift without compounding and reject implausible movement',()=>{
  const m=new FileMarks([50,550,1050],1100)
  const a={at:50,inFile:61},b={at:1050,inFile:1063}
  m.align(a,b);m.align(a,b)
  assert.deepEqual(m.visible().map(v=>v.t),[61,562,1063])
  assert.match(m.describe(),/1.002000/)
  assert.match(m.align(a,{at:51,inFile:62}),/20/)
  assert.match(m.align(a,{at:1050,inFile:901}),/3%/)
  assert.deepEqual(m.visible().map(v=>v.t),[61,562,1063])
  assert.ok(matchClock({at:NaN,inFile:3}).error)
})
test('report brings deck changes and low trades alongside manual marks without track names',()=>{
  const t=reviewMarks([.4,35],[{t:22,from:{id:2,title:'Hidden'},to:{id:4},trades:[12],swaps:1,delta:4}])
  assert.deepEqual(t.map(v=>v.title),['Marker 1','Low trade D2 → D4','Handoff D2 → D4','Marker 2'])
  assert.equal(t[2].skill,'level')
})
