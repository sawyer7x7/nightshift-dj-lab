import test from 'node:test'
import assert from 'node:assert/strict'
import {FLXInput,Shortcuts} from '../public/flx-input.js'

test('14-bit controller pairs stay on their own channel and control',()=>{
  const device=new FLXInput()
  for(let ch=0;ch<4;ch++)for(const [cc,label] of [[0,'Tempo'],[4,'Trim'],[5,'Shift tempo'],[7,'High EQ'],[11,'Mid EQ'],[15,'Low EQ'],[19,'Fader']]){
    const status=176+ch
    assert.equal(device.read([status,cc+32,22]),undefined)
    const high=device.read([status,cc,60+ch]).motion
    assert.equal(high.bits,7);assert.equal(high.label,label);assert.equal(high.deck,ch+1)
    const fine=device.read([status,cc+32,123]).motion
    assert.equal(fine.bits,14);assert.equal(fine.value,((60+ch)*128+123)/16383)
  }
  for(const cc of [23,24,25,26,31]){
    const base=device.read([182,cc,127]).motion
    assert.equal(base.deck,cc===31?0:cc-22)
    assert.equal(base.label,cc===31?'Crossfader':'Color FX')
    assert.equal(device.read([182,cc+32,127]).motion.value,1)
  }
  for(const invalid of [null,[],[1,2,3],[-1,3,4],[0xb2,19,188],[0x90,13,1,5],[0xB6,40,12],[0xC1,4,126]]){
    assert.equal(device.read(invalid),undefined)
  }
})
test('shortcuts require an explicit choice and a fresh press, with no repeats on release or alternate controls',()=>{
  const device=new FLXInput(),bindings=new Shortcuts()
  const note=()=>device.read([145,60,127]).note
  assert.equal(bindings.begin('start'),false)
  assert.equal(bindings.match(note()),undefined)
  assert.equal(bindings.begin('mark'),true)
  assert.equal(bindings.capture(note()),undefined)
  assert.equal(device.read([129,60,0]),undefined)
  assert.equal(bindings.capture(note()),true)
  assert.equal(bindings.match(note()),undefined)
  assert.equal(bindings.assign(),true)
  device.read([145,60,0])
  assert.equal(bindings.match(note()),'mark')
  assert.equal(bindings.match(note()),undefined)
  assert.equal(bindings.match(device.read([144,60,127]).note),undefined)
  bindings.begin('phrase');device.read([129,60,0])
  bindings.capture(note());assert.equal(bindings.assign(),false)
  bindings.cancel()
  bindings.clear('mark');device.read([129,60,0]);assert.equal(bindings.match(note()),undefined)
  assert.equal(device.read([150,40,127]).motion,undefined)
  assert.equal(device.read([145,14,127]).motion.label,'Vocal stem')
  assert.equal(device.read([144,74,127]).motion.label,'Mix Point Link')
})
