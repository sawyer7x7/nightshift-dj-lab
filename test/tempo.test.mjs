import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Analysis,estimateTempo} from '../public/engine.js'

test('steady kick estimates stay within 1 BPM from 16 to 120 frames per second',()=>{
  for(const bpm of [83,94,112,120,123,124,126,128,135,148,168,174]){
    for(const fps of [16,24,30,48,60,120]){
      const a=new Analysis()
      for(let i=0;i<fps*18;i++){
        const t=i/fps
        a.sample(t,1/fps,.1,.011+.2*Math.exp(-21*(t%(60/bpm))),.05,.04)
      }
      assert.ok(Math.abs(a.bpm-bpm)<1,bpm+' at '+fps+' fps read as '+a.bpm)
    }
  }
})
test('elapsed intervals tolerate missing kicks and uneven render timing',()=>{
  for(const bpm of [94,112,124,128,168])for(const jitter of [0,.015,.036]){
    const beats=Array.from({length:24},(_,i)=>i*60/bpm+jitter*Math.sin(7.31*i)).filter((_,i)=>i%7!==4)
    assert.ok(Math.abs(estimateTempo(beats)-bpm)<.7)
  }
  assert.equal(estimateTempo([0,.5,1,1.5]),0)
  assert.equal(estimateTempo([0,.5,1,1.5,2,2.5,5,5.5]),0)
})
test('a clear open-format cut locks to the new speed and silence clears the clock',()=>{
  for(const to of [83,94,108,128,142,175]){
    const a=new Analysis(),fps=60
    const end=8+5*60/to
    for(let i=0;i<fps*end;i++){
      const t=i/fps,phase=t<8?t%.5:(t-8)%(60/to)
      a.sample(t,1/fps,.1,.011+.2*Math.exp(-21*phase),.05,.04)
    }
    assert.ok(Math.abs(a.bpm-to)<2.1,to+' read as '+a.bpm)
    a.sample(end+6,6,0,0,0,0)
    assert.equal(a.bpm,0)
  }
})
