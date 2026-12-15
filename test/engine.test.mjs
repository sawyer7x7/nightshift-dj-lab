import test from 'node:test'
import assert from 'node:assert/strict'
import {Analysis,SetLog,award,demo,midiMessage,rooms} from '../public/engine.js'
import {decode,query,parser} from '../protocol.mjs'
test('OS2L handles arbitrary boundaries, escaped braces and adjacent messages',()=>{
 const beats=[],read=parser(b=>beats.push(b))
 for(const c of ' {"evt":"btn","name":"{}"}{"evt":"beat","bpm":127.4,"pos":123}{"evt":"beat","bpm":0,"pos":124}')read(c)
 assert.deepEqual(beats,[{bpm:127.4,pos:123}])
 assert.throws(()=>read('{'+'.'.repeat(33000)))
})
test('OSC requests are limited to known deck queries, with padded replies',()=>{
 const b=query(2,'get_bpm')
 assert.equal(b.length%4,0);assert.equal(b.toString().split('\0')[0],'/vdj/query/deck/2/get_bpm')
 assert.throws(()=>query(2,'play'));assert.throws(()=>query(5,'get_bpm'))
 const string=s=>{const buf=Buffer.alloc((s.length+4)&~3);buf.write(s);return buf}
 const f=Buffer.alloc(4);f.writeFloatBE(132.5)
 assert.deepEqual(decode(Buffer.concat([string('/vdj/deck/3/get_bpm'),string(',f'),f])),{deck:3,field:'get_bpm',value:132.5})
 assert.equal(decode(Buffer.concat([string('/vdj/deck/1/get_title'),string(',s'),string('Night')])).value,'Night')
 assert.equal(decode(Buffer.from([5,10,3])),undefined)
})
test('FLX10 recognizes channels, stem presses, high bytes and ignores releases',()=>{
 assert.equal(midiMessage([0x91,14,127]).label,'Vocal stem')
 assert.equal(midiMessage([0x90,74,127]).deck,1)
 assert.equal(midiMessage([0x91,14,0]),undefined)
 assert.equal(midiMessage([0xb3,15,120]).label,'Low EQ')
 assert.equal(midiMessage([0xb6,31,117]).deck,0)
 assert.equal(midiMessage([0xb0,51,127]),undefined)
})
test('32-second demonstration has an actual return at 18s',()=>{
 const log=new SetLog(1,32,'open')
 for(let i=0;i<32*60;i++)log.update(i/60,1/60,demo(i/60))
 const notes=log.report().notes.filter(n=>n.tag==='Return')
 assert.equal(notes.length,1);assert.equal(notes[0].t,18)
})
test('regular synthetic beats, from hip-hop to jungle, estimate tempo within 3 BPM',()=>{
 for(const bpm of [85,120,125,135,174]){
   const detector=new Analysis()
   for(let i=0;i<1600;i++){
     const beat=Math.exp(-9*((i/60*bpm/60)%1))
     detector.sample(i/60,1/60,.06+.15*beat,.13*beat,.01)
   }
   assert.ok(Math.abs(bpm-detector.bpm)<3)
 }
})
const good={energy:.56,bass:1,pulse:true}
test('disconnection is excluded from gap scoring, silence after music is scored',()=>{
 const log=new SetLog(0,60,'open')
 for(let t=0;t<150;t++)log.update(t/10,.1,t<50?good:{lost:true})
 assert.equal(log.gaps,0)
 for(let t=150;t<220;t++)log.update(t/10,.1,{pulse:false,energy:0,bass:0})
 assert.equal(log.gaps,1);assert.equal(log.moves,0)
 assert.ok(log.report().notes.some(n=>n.tag==='Signal'))
})
test('cue-only controls cannot produce feedback, and a long mix can',()=>{
 const log=new SetLog(1,30,'blend'),button=midiMessage([0x90,14,127])
 log.control(0,button,false);assert.equal(log.notes.length,0)
 log.control(1,button,true)
 for(let i=0;i<130;i++)log.update(i/10,.1,good,[{id:1,get_title:'One',get_beatpos:1,get_bpm:124},{id:2,get_title:'Two',get_beatpos:1.4,get_bpm:124}])
 log.update(13,.1,good,[{id:2}])
 assert.deepEqual(log.report().tracks,['One','Two'])
 for(const tag of ['Blend','Grid','Stems','Handoff'])assert.ok(log.notes.some(n=>n.tag===tag),tag)
 const cuts=new SetLog(1,30,'open')
 for(let i=0;i<130;i++)cuts.update(i/10,.1,good,[{id:1,get_beatpos:1,get_bpm:124},{id:2,get_beatpos:1.4,get_bpm:124}])
 assert.equal(cuts.notes.some(n=>n.tag==='Grid'),false)
})
test('career requires a rebooking and adequate reputation. Repeat gigs count',()=>{
 assert.equal(rooms.length,8)
 let state={rep:0,shows:rooms.map(()=>0),unlocked:0,best:rooms.map(()=>0)}
 state=award(state,0,60);assert.equal(state.unlocked,0)
 for(let i=0;i<rooms.length;i++){
   state=award(state,i,90)
   assert.equal(state.unlocked,Math.min(i+1,7));assert.equal(state.shows[i],1)
 }
 state=award(state,1,85);assert.equal(state.shows[1],2);assert.equal(state.best[1],90)
})
test('repeat bookings at an earlier room can finish a reputation goal',()=>{
 let state={rep:0,shows:rooms.map(()=>0),unlocked:0,best:rooms.map(()=>0)}
 state=award(state,0,62)
 state=award(state,1,65)
 assert.equal(state.unlocked,1)
 state=award(state,0,80)
 assert.equal(state.unlocked,2)
 assert.equal(state.shows[0],2)
})
test('low EQ swaps need evidence of two audible decks and returning bass',()=>{
 const log=new SetLog(2,30,'blend')
 for(let i=0;i<85;i++)log.update(i/10,.1,good,[{id:1,eq_low:i<15?.5:.12},{id:2,eq_low:i<21?.12:.5}])
 assert.equal(log.notes.filter(n=>n.tag==='Swap').length,1)
})
test('10, 30 and 60 minute bookings stay bounded over all eight rooms',()=>{
 for(let id=0;id<rooms.length;id++)for(const minutes of [10,30,60]){
   const log=new SetLog(id,minutes*60,'open')
   for(let i=0;i<minutes*600;i++)log.update(i/10,.1,demo(i/10))
   assert.ok(log.report().notes.length<=7)
   assert.ok(log.time>=minutes*60-.1)
   assert.ok(log.report().score>=0&&log.report().score<=100)
 }
})
