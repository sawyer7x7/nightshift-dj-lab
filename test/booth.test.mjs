import test from 'node:test'
import assert from 'node:assert/strict'
import {ConsoleFeed,boothFeed,channelOrder,followControl,playDesk} from '../public/console.js'
import {Phrases} from '../public/phrases.js'
import {MixCoach} from '../public/coach.js'
import {gridDifference} from '../public/timing.js'

test('Deck view follows faders, EQ, crossfader and stems. Cue movement is visual only. Stale hands release',()=>{
  const sim=new ConsoleFeed()
  const data=[{id:1,is_audible:true,volume:.68,eq_low:.49,get_level:.8},{id:2,is_audible:false,volume:.84,eq_low:.49,get_title:'Cue'}]
  sim.touch({deck:1,label:'Low EQ',value:.08},1)
  sim.touch({deck:0,label:'Crossfader',value:.38},1.05)
  sim.touch({deck:2,label:'Fader',value:.91},1.09)
  const panel=sim.live(1.11,data)
  assert.equal(panel.x,.38);assert.equal(panel.channels[0].lo,.08)
  assert.equal(panel.channels[1].volume,.91);assert.equal(panel.channels[1].on,false)
  assert.equal(panel.channels[1].lo,undefined);assert.equal(panel.channels[1].get_title,undefined)
  assert.equal(data[0].eq_low,.49)
  assert.equal(sim.live(1.52,data).channels[0].lo,.49)
  sim.touch({deck:2,type:'button',label:'Vocal stem',value:1},2)
  assert.equal(sim.live(2.1,data).hand.control,'pad')
  assert.equal(sim.live(3.11,data).hand,null)
  assert.equal(sim.live(11,data).x,undefined)
  assert.deepEqual(channelOrder(0),[1,2]);assert.deepEqual(channelOrder(2),[3,1,2,4])
  assert.equal(boothFeed(.65,false,true).channels[1].lo,.5)
  assert.equal(boothFeed(.65,false,true).channels[0].lo,.05)
})
test('Encoder messages sustain the reach and move only the hand on that side of the console',()=>{
  const p={s:1,look:{height:3}},actor={}
  followControl(actor,{control:'volume',t:3,age:0,deck:1,value:.5},3)
  followControl(actor,{control:'volume',t:3.1,age:0,deck:1,value:.1},3.1)
  assert.equal(actor.controlAt,3)
  const a={x:.47,y:1.4,z:-.21},b={...a}
  playDesk(b,p,actor,3.26,1,.94,false);assert.deepEqual(b,a)
  playDesk(b,p,actor,3.26,-1,.94,false);assert.ok(b.x<0&&b.z<-.25)
  const before={...b};playDesk(b,p,actor,6,-1,.94,false);assert.deepEqual(b,before)
})
test('Player chooses the one. Four-beat bar counts wrap correctly on three lengths',()=>{
  const pulse={pulse:true}
  for(const size of [8,16,32]){
    const count=new Phrases(size),speed=124
    count.advance(0,speed,'Deck',pulse)
    assert.equal(count.read(0),null);assert.equal(count.setFirst(.1),true)
    let t
    for(let j=0;j<=size*16;j++){
      t=.1+j/4*60/speed
      count.advance(t,speed,'Deck',pulse)
      const n=count.read(t)
      assert.equal(n.bar,Math.floor(j/16)%size+1)
      assert.equal(n.beat,Math.floor(j/4)%4+1)
    }
    assert.equal(count.read(t).round,2)
    count.advance(t+.12,171,'Deck',pulse)
    assert.equal(count.read(t+.12),null)
    assert.match(count.paused,/Tempo changed/)
  }
})
test('Brief silence can ride the prior rate. A lost feed or expired rate asks for a new one',()=>{
  const count=new Phrases()
  count.advance(0,120,'Listening',{pulse:true})
  assert.equal(count.setFirst(0),false)
  count.advance(.1,120,'Tapped',{pulse:true});assert.equal(count.setFirst(.1),true)
  count.advance(.6,0,'Listening',{pulse:false})
  assert.equal(count.read(.6).beat,2);assert.equal(count.read(.6).guess,true)
  count.advance(1.19,0,'Listening',{pulse:false});count.advance(1.79,0,'Listening',{pulse:false})
  count.advance(2.08,0,'Listening',{pulse:false});assert.equal(count.read(2.08),null)
  count.advance(2.14,88,'Deck',{pulse:true});count.setFirst(2.14)
  count.advance(2.2,88,'Deck',{lost:true});assert.equal(count.read(2.2),null)
})
test('Markers retain the chosen count, grid direction tracks nearest beat and the count never scores',()=>{
  const m=new MixCoach(),s={pulse:true,level:.16,energy:.78,kind:'OS2L',bpm:120}
  m.step(0,0,s,[],[]);m.count.setFirst(0)
  for(let i=1;i<=68;i++)m.step(i/16,i/16,s,[],i===64?[{kind:'transition'}]:[])
  assert.match(m.bookmark(4.25).copy,/bar 3 of 16, beat 1/)
  const notes=[];assert.equal(m.report(notes),'');assert.ok(notes.some(n=>n.tag==='Phrase count'))
  const a={id:1,get_bpm:120,get_beatpos:9.98},b={id:2,get_bpm:120,get_beatpos:15.04}
  assert.equal(gridDifference([a,b]).ahead,2)
  assert.equal(gridDifference([b,a]).ahead,2)
  assert.equal(gridDifference([a,{...b,get_beatpos:14.47}]).ahead,undefined)
})
