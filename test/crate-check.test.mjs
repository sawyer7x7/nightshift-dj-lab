import assert from 'node:assert/strict'
import test from 'node:test'
import {promptAt} from '../public/crate-count.js'
import {pairs,practiceMaster} from '../public/pair-music.js'
import {checkpoint,feedback,targets,savedCheckpoints,storeCheck} from '../public/crate-grade.js'
import {reduce} from '../public/crate-match.js'
import {renderBlend,examples} from '../public/crate-example.js'
import {diagnose} from '../public/crate-read.js'

test('exercise guides count A bars through the double time pair',()=>{
  assert.equal(promptAt(95.99).left,1)
  assert.equal(promptAt(96).bar,25)
  assert.match(promptAt(128).action,/Swap/)
  assert.equal(promptAt(160).action,'B solo')
  assert.match(promptAt(192).title,/ready/)
})
test('short saved practice summaries exclude raw audio and unknown records',()=>{
  const sample={id:'halo',phrase:0,ms:12,steady:true,lows:'clear',at:32,name:'my recording.wav',samples:new Int16Array(300)}
  const s={checkpoints:[]}
  for(let i=0;i<40;i++)storeCheck(s,sample)
  assert.equal(s.checkpoints.length,24)
  assert.equal('samples' in s.checkpoints[0],false)
  assert.equal('name' in s.checkpoints[0],false)
  assert.equal(savedCheckpoints([{id:'__proto__'},null,{id:'no'}]).length,0)
  assert.deepEqual(targets(s.checkpoints[0]),[true,true,true])
})
test('no timing assessment on silence',()=>{
  const blank=reduce(new Float32Array(80000),null,44100)
  const result=diagnose(blank,[blank,blank],pairs[0])
  assert.equal(result.status,'missing');assert.equal(checkpoint(pairs[0],result),null)
})
for(const [i,pair] of pairs.entries()){
  test(pair.name+' matched at native tempo from music only',()=>{
    const music=[0,1].map(k=>practiceMaster(pair,k))
    const refs=music.map(m=>reduce(m.left,m.right,m.rate))
    function measure(params){
      const samples=renderBlend(pair,music,params)
      const result=diagnose(reduce(samples,null,44100),refs,pair)
      assert.equal(result.status,'matched')
      const row=checkpoint(pair,result)
      assert.equal(feedback(pair,result,row).length,3)
      return row
    }
    const take=measure([examples.late,examples.dip,examples.both,examples.aligned][i])
    assert.equal(take.phrase,0)
    assert.ok(Math.abs(take.ms-(i===0?75:0))<2)
    assert.equal(take.lows,['clear','dip','both','clear'][i])
    assert.deepEqual(targets(take),[true,i!==0,i===0||i===3])
    if(i===0){
      const early=measure({late:-.062,entry:95})
      assert.equal(early.phrase,-1);assert.ok(Math.abs(early.ms+62)<2)
      const single=diagnose(refs[0],refs,pair)
      assert.deepEqual(single.ok,[true,false])
    }
  })
}
