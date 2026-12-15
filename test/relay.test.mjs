import test from 'node:test'
import assert from 'node:assert/strict'
import {Relay,hasSignal,onLoop} from '../public/relay.js'
import {acts,partnerCode,mixName,labelFor,printedBeats} from '../public/lineups.js'
import {press,encodeWave} from '../public/press.js'
import {DeckState} from '../public/deckstate.js'
import {Performance} from '../public/arcade.js'
import {Audience} from '../public/audience.js'

const a=(pos=113,title=labelFor('ren'))=>({id:1,get_title:title,get_beatpos:pos,is_audible:true,get_bpm:124})
const b={id:2,get_title:'Mixed in',get_bpm:124,is_audible:true}

test('Only the correct on-air guest can start an automatic handoff',()=>{
  const r=new Relay({key:'ren'},true)
  for(const d of [b,a(145,labelFor('vinyl')),{...a(),is_audible:false},{...a(),volume:0}]){
    r.update({t:1,decks:[d],signal:true})
    assert.equal(r.mode,'wait')
  }
  r.update({t:2,decks:[a()],signal:false});assert.equal(r.mode,'wait')
  r.update({t:3,decks:[a(70)],signal:true});assert.equal(r.track,1)
  r.update({t:4,decks:[a(133)],signal:true});assert.equal(r.track,2);assert.equal(r.ready,true)
  assert.equal(r.confirm(),false)
  assert.equal(r.drain().length,0)
})

test('Automatic change requires positive evidence, on-air music and the final record',()=>{
  const r=new Relay({key:'ren'},true)
  let t=0
  function send(decks,off=[],signal=true){for(let i=0;i<15;i++){t+=.1;r.update({t,decks,off,signal})}}
  send([a(46)]);send([b],[1]);assert.equal(r.done,false)
  send([a(125),{...b,is_audible:false}]);assert.equal(r.overlap,0)
  send([{...a(),eq_low:.1},{...b,eq_low:.62}]);assert.ok(r.overlap>1);assert.ok(r.lowTrade>0)
  send([]);send([b]);send([b],[1],false);assert.equal(r.done,false)
  send([b],[1]);assert.equal(r.done,true);assert.equal(r.by,'deck')
  assert.match(r.note().copy,/low end changed hands/)
})
test('No OSC and lost master use an explicit handoff with a minimum signal check',()=>{
  const r=new Relay({key:'zig'},true)
  assert.equal(r.confirm(),false)
  assert.equal(hasSignal({lost:true,pulse:true,level:.8}),false)
  r.manual(33,false)
  r.update({t:43,signal:true});assert.equal(r.confirm(),false)
  r.manual(43,true)
  r.update({t:45,signal:false});assert.equal(r.confirm(),false)
  for(let n=0;n<10;n++)r.update({t:46+n*.1,signal:true})
  assert.equal(r.confirm(),true);assert.equal(r.track,2);assert.equal(r.by,'manual')
})
test('The short WAV starts on the last record and deck OFF expires independently',()=>{
  const r=new Relay({key:'ren'},true)
  r.update({t:0,now:20,decks:[{...a(16,labelFor('ren',true)),at:20}],signal:true})
  assert.equal(r.beat,112)
  const decks=new DeckState()
  assert.deepEqual(decks.silent(1),[])
  decks.read({deck:1,field:'is_audible',value:false},1)
  assert.deepEqual(decks.silent(1.9),[1]);assert.deepEqual(decks.silent(2.2),[])
})
test('The playable handoff holds the loop until the incoming deck takes over',()=>{
  const r=new Relay({key:'ren'}),game=new Performance(1,{guest:r})
  assert.equal(game.bpm,124);assert.equal(game.duration,128*60/124)
  for(let beat=0;beat<321;beat+=.2)r.updateGame({beat,share:beat>305?.5:0,lowAt:310,done:false})
  assert.equal(r.done,false);assert.ok(r.overlap>7);assert.equal(onLoop(225),193)
  assert.ok(r.drain().find(e=>e.kind==='transition'))
  r.updateGame({beat:322,share:1,done:true})
  assert.equal(r.done,true)
})
test('Fresh slot clears report data while preserving dancers and positions',()=>{
  const cast=new Audience([{row:0,x:0,z:0,key:'mila',name:'Mila'}],0)
  const p=cast.people[0]
  p.reactions=4;p.strongest={kind:'swap',t:10};p.pending={};p.a=.72
  cast.highlights.push({t:1,kind:'melody',n:1})
  cast.cover=5;cast.total=8;cast.beginSlot()
  assert.equal(cast.report().best,undefined);assert.equal(cast.report().moving,0)
  assert.equal(cast.report().regulars[0].reactions,0)
  assert.equal(cast.people[0].a,.72)
})
test('Every guest mix has a stereo PCM print, clean loop points, title token and exact cuts',()=>{
  for(const key of Object.keys(acts))for(const short of [true,false]){
    const p=press(key,short,12000)
    assert.equal(p.frames,Math.round(printedBeats(short)*60*p.rate/p.bpm))
    assert.equal(p.loopEnd,p.frames);assert.ok(Math.abs(p.loopEnd-p.loopStart-32*60*p.rate/p.bpm)<1)
    for(const data of [p.left,p.right]){
      assert.equal(Math.abs(data[p.loopStart]),0);assert.equal(Math.abs(data.at(-1)),0)
      assert.ok(data.every(x=>Number.isFinite(x)&&Math.abs(x)<.89))
      assert.ok(data.some(x=>x>.7))
    }
    const {file,data}=encodeWave(p),bytes=Buffer.from(data)
    assert.equal(file,mixName(key,short));assert.deepEqual(partnerCode(file),{key,short})
    assert.equal(bytes.toString('ascii',0,4),'RIFF')
    assert.equal(bytes.readUInt32LE(4),data.byteLength-8)
    assert.equal(bytes.readUInt32LE(40),p.frames*4)
    assert.equal(bytes.readUInt16LE(22),2)
    assert.ok(bytes.includes(labelFor(key,short)))
    assert.ok(bytes.includes('cue '))
  }
})
