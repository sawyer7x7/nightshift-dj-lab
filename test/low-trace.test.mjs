import test from 'node:test'
import assert from 'node:assert/strict'
import {LevelTrace,dbText,traceText} from '../public/level-trace.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<.025,a+' vs '+b)
function generate({gain=1,low=2,after=1,lost=false}={}){
  const v=new LevelTrace()
  for(let i=1;i<=320;i++){
    const mid=i>144&&i<=176,changed=i>176
    v.sample(i/32,1/32,{level:gain*(changed?after:1),lowPower:.074*gain**2*(mid?low:changed?after:1)**2,lost:mid&&lost})
  }
  return v
}
test('Distinguishes a trade in the lows from a full mix change and ignores monitor level',()=>{
  const a=generate().inspect(5),b=generate({gain:.15}).inspect(5)
  near(a.center.low,6.02);near(a.center.low,b.center.low)
  near(a.center.main,0);near(a.after.low,0)
  assert.match(a.tip,/swelled/)
  assert.match(generate({low:.22}).inspect(5).tip,/thinned/)
  assert.match(generate({low:1,after:2}).inspect(5).tip,/master changed/)
  assert.match(traceText(generate(),5),/Low end · \+6.0 dB/)
  assert.equal(dbText(null),'—')
})
test('Unavailable and unmeasurable low signals cannot be graded as a quiet bass swap',()=>{
  for(const v of [generate({lost:true}),generate({gain:0}),new LevelTrace()]){
    assert.equal(v.inspect(5).center.low,null)
    assert.equal(traceText(v,5),'')
  }
  const d=generate()
  d.sample(15,.9,{level:4,lowPower:4})
  assert.equal(d.span(14.2,15),null)
  assert.equal(d.inspect(1).after.low,null)
})
test('A one-hour slot keeps eighth-second power data. Long free play folds adjacent bins',()=>{
  const v=new LevelTrace()
  for(let i=1;i<=3600*8;i++)v.sample(i/8,.125,{lowPower:1,level:.8})
  assert.equal(v.width,.125);near(v.inspect(3000).center.low,0)
  for(let i=3600*8+1;i<=7200*8;i++)v.sample(i/8,.125,{lowPower:.5,level:.6})
  assert.equal(v.width,.25)
  near(v.span(1,120).main,.64)
  near(v.span(5000,7000).main,.36)
  near(v.inspect(3600).after.low,-3.01)
})
