import test from 'node:test'
import assert from 'node:assert/strict'
import {ResponseGate} from '../public/room-sound.js'
import {renderCheers,cheersRate} from '../public/cheers.js'

test('The cheer follows a group reaction and waits between gestures',()=>{
  const g=new ResponseGate()
  const room={total:24,moving:16,responding:5}
  const cut=[{kind:'transition'}]
  assert.equal(g.step(0,true,cut,room),undefined)
  assert.equal(g.step(.3,true,[],room),undefined)
  assert.equal(g.step(.45,true,[],{...room,responding:0}),undefined)
  const r=g.step(.7,true,[],room)
  assert.ok(r.applause&&r.power>0&&r.power<=1)
  assert.equal(g.step(2,true,cut,room),undefined)
  assert.equal(g.step(3,true,[],room),undefined)
  g.step(6,true,cut,room);g.step(6.1,false,[],room)
  assert.equal(g.step(6.8,true,[],room),undefined)
  g.step(7,true,[{kind:'return'}],room)
  assert.equal(g.step(7.66,true,[],room).applause,false)
})
test('Rendered crowd audio stays bounded, stereo and fades out in a small bar and on the main stage',()=>{
  for(const size of [0,1])for(const applause of [true,false]){
    const [a,b]=renderCheers(41,size,applause)
    assert.equal(a.length,b.length)
    assert.ok(a.length<=cheersRate*4)
    let energy=0,width=0,peak=0
    for(let i=0;i<a.length;i++){
      energy+=a[i]**2;width+=(a[i]-b[i])**2
      peak=Math.max(peak,Math.abs(a[i]),Math.abs(b[i]))
    }
    assert.ok(Math.sqrt(energy/a.length)>.012)
    assert.ok(width/energy>.02)
    assert.ok(peak<.93)
    assert.equal(Math.abs(b.at(-1)),0);assert.equal(Math.abs(a[0]),0)
  }
})
