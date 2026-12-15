import test from 'node:test'
import assert from 'node:assert/strict'
import {matchLessons,calls,mysteryBook,evaluateCall,nextExample,saveRound} from '../public/listening-call.js'
import {renderBlend,examples} from '../public/crate-example.js'
import {pairs,practiceMaster} from '../public/pair-music.js'
import {feedback,targets,checkpoint} from '../public/crate-grade.js'
import {reduce} from '../public/crate-match.js'
import {diagnose} from '../public/crate-read.js'
import {loadCareer} from '../public/career.js'
import {status} from '../public/workshops.js'

test('mystery streaks are per pair and skip uncertain results',()=>{
  const book=mysteryBook({halo:{attempts:4,wins:6,best:11,run:200},fake:{wins:1}})
  assert.equal(book.halo.run,4)
  assert.equal(book.fake,undefined)
  assert.equal(nextExample('early',()=>0),'late')
  const take={stable:true,timing:{ms:-40},low:{problem:'both'}}
  const hit={beat:'early',low:'both'}
  assert.deepEqual(calls(take),hit)
  saveRound(book,'cherry',evaluateCall(hit,take))
  saveRound(book,'cherry',evaluateCall(hit,take,'nudge'))
  saveRound(book,'cherry',evaluateCall(hit,{timing:{ms:0}}))
  assert.deepEqual(book.cherry,{attempts:1,wins:1,run:1,best:1})
  saveRound(book,'cherry',evaluateCall({...hit,beat:'late'},take))
  assert.deepEqual(book.cherry,{attempts:2,wins:1,run:0,best:1})
  const read=loadCareer({version:3,mystery:book})
  assert.deepEqual(read.mystery,book)
})
test('an individual practice goal counts as a rehearsal, with no ear test, pay or reputation award',()=>{
  const s=loadCareer({version:3}),p={phrase:0,ms:61,steady:false,lows:'clear',at:30}
  const before=[s.credits,s.rep,s.fans]
  assert.deepEqual(matchLessons(s,p),['Phrasing','Bass swap'])
  assert.deepEqual(matchLessons(s,p),[])
  assert.deepEqual(status(loadCareer(s),'bass'),{ear:false,booth:'crate',ready:false,signed:false,playing:false})
  assert.equal(status(s,'phase').booth,'')
  assert.deepEqual([s.credits,s.rep,s.fans],before)
})
test('blindly recognize a gradual jog correction, reject an interruption and handle a small clock error',()=>{
  const pair=pairs[0],masters=[0,1].map(k=>practiceMaster(pair,k)),rate=44100
  const refs=masters.map(m=>reduce(m.left,m.right,m.rate))
  const measure=x=>diagnose(reduce(x,null,rate),refs,pair)
  const jog=measure(renderBlend(pair,masters,examples.nudge))
  assert.equal(jog.timing.change,true)
  assert.ok(Math.abs(jog.timing.first-62)<=1&&Math.abs(jog.timing.last)<=1)
  assert.equal(evaluateCall({beat:'moved',low:'clear'},jog,'nudge').hits,2)
  const full=renderBlend(pair,masters,{late:.052,lead:0})
  const factor=1.0002
  const slow=new Float32Array(Math.floor((full.length-1)*factor))
  for(let i=0;i<slow.length;i++){
    const pos=i/factor,j=Math.floor(pos)
    slow[i]=full[j]+(full[j+1]-full[j])*(pos-j)
  }
  const corrected=measure(slow)
  assert.equal(corrected.phrase,0)
  assert.ok(Math.abs(corrected.timing.ms-52)<=1)
  const step=60*rate/pair.bpm
  full.fill(0,120*step,136*step)
  const gap=measure(full)
  assert.equal(gap.issue,'silence')
  const row=checkpoint(pair,gap)
  assert.deepEqual(targets(row),[null,null,null])
  assert.equal(feedback(pair,gap,row)[0].title,'Quiet gap in the mix')
  for(let j=0;j<full.length;j++)full[j]=j<step*128?masters[0].left[j]:masters[1].left[j-Math.round(step*96)]||0
  const cut=measure(full)
  assert.equal(cut.issue,'short')
  assert.deepEqual(targets(checkpoint(pair,cut)),[null,null,null])
})
