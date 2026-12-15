import test from 'node:test'
import assert from 'node:assert/strict'
import {GuestFinder,signature} from '../public/guest-finder.js'
import {Relay} from '../public/relay.js'
import {Changeover} from '../public/changeover.js'
import {acts,starts,totalBeats,labelFor} from '../public/lineups.js'
import {press} from '../public/press.js'
import {shortcutControl} from '../public/flx-input.js'

const frame=(src,end,rate=48000,warp=v=>v)=>{
  // Independently sample the stereo render at the device rate, as a mono tap.
  const dest=new Float32Array(32768),{left:l,right:r}=src
  for(let i=0;i<dest.length;i++){
    const time=end+(i-dest.length)/rate
    const x=time*src.rate,j=Math.floor(x),w=x-j
    if(j>=0&&j<l.length-1)dest[i]=warp(((l[j]+r[j])*(1-w)+(l[j+1]+r[j+1])*w)*.5,i)
  }
  return signature(dest,null,rate)
}
function create(m,short){
  return new GuestFinder(signature(m.left,m.right,m.rate),m.bpm,short?starts[2]:0)
}
function locate(finder,m,{pos=0,time=0,speed=1,warp,rate=48000}={}){
  let matches=0
  for(let n=0;n<8;n++){
    const t=.4+n*.448,x=pos+t*speed,hit=finder.follow(frame(m,x,rate,warp),time+t,time)
    if(!hit)continue
    const actual=(hit.beat-finder.offset)*60/finder.bpm
    assert.ok(n>=2,'One loop of similar drums cannot claim a lock')
    assert.ok(Math.abs(actual-x)<.004,'Position '+actual+' versus '+x)
    matches++
  }
  assert.ok(matches>=3,'Expected a stable match')
}
test('The six stereo guest prints lock after repeated evidence at 44.1 and 48 kHz',()=>{
  for(const key of Object.keys(acts))for(const short of [false,true]){
    const m=press(key,short),finder=create(m,short)
    locate(finder,m,{rate:short?44100:48000})
    locate(finder,m,{time:10,pos:56*60/m.bpm,warp:(x,i)=>Math.tanh(x*3)*.54+.035*Math.sin(i*3.773)})
  }
})
test('Silence, invalid buffers, a different guest and unrelated music do not identify a position',()=>{
  const finder=create(press('ren',false),false),m=press('zig',true)
  assert.equal(finder.follow(new Float32Array(1300),0),null)
  assert.equal(finder.follow(new Float32Array(100),1),null)
  assert.equal(finder.follow(new Float32Array(4010),2),null)
  for(let i=1;i<18;i++)assert.equal(finder.follow(frame(m,i*.46),i*.46),null)
  let seed=4
  for(let i=0;i<10;i++){
    const noise=Float32Array.from({length:1500},()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296-.5)
    assert.equal(finder.follow(noise,10+i*.5),null)
  }
})
test('A dropped reference cannot coast indefinitely. It can reacquire at the final loop',()=>{
  const m=press('vinyl',true),finder=create(m,true),end=(totalBeats-starts[2])*60/m.bpm
  locate(finder,m,{pos:end-3.62})
  assert.equal(finder.follow(new Float32Array(1170),3.55),null)
  const looped=end-32*60/m.bpm
  for(let n=0;n<5;n++){
    const t=.75+n*.4,hit=finder.follow(frame(m,looped+t),3.62+t)
    assert.ok(hit)
    assert.ok(Math.abs(hit.beat-(192+t*m.bpm/60))<.01)
  }
  assert.equal(finder.predict(frame(m,looped+4),20),null)
})
const guest={id:1,get_title:labelFor('ren'),get_beatpos:132,get_bpm:124,is_audible:true,eq_low:.5}
const other={id:2,get_title:'My actual record',is_audible:true,eq_low:.2}
const match={beat:104,short:false}
test('Only the chosen file and a master signal allow a sound guide. A match never takes over',()=>{
  const r=new Relay({key:'ren'},true)
  for(const data of [{signal:false},{match:{...match,short:true}},{match:{beat:340}},{decks:[{...guest,get_title:labelFor('zig')}]}]){
    r.update({t:1,signal:true,match,...data});assert.equal(r.mode,'wait')
  }
  for(let i=0;i<35;i++)r.update({t:2+i*.1,signal:true,match,decks:[other],off:[1]})
  assert.equal(r.mode,'sound');assert.equal(r.canConfirm,true);assert.equal(r.done,false)
  r.update({t:5.6,signal:true,match:null})
  assert.equal(r.beat,104);assert.equal(r.sound,false)
  r.update({t:5.7,signal:false,match});assert.equal(r.confirm(),false)
  const disabled=new Relay({key:'ren',matchSound:false},true)
  disabled.update({t:0,signal:true,match});assert.equal(disabled.mode,'wait')
  r.manual(6,true);r.update({t:6.5,signal:true,match})
  assert.equal(r.mode,'manual');assert.ok(r.beat>97&&r.beat<98)
})
test('Late deck metadata wins over a WAV match without erasing a rehearsal. EQ and a mark are distinct',()=>{
  const r=new Relay({key:'ren'},true)
  r.update({t:1,signal:true,match});r.count(16)
  r.update({t:1.1,signal:true,match,decks:[guest]})
  assert.equal(r.beat,132);assert.equal(r.mode,'deck');assert.equal(r.sound,false)
  assert.equal(r.plan.bars,16)
  r.plan.mark()
  assert.match(r.plan.feedback(),/You marked/)
  for(let i=2;i<=16;i++)r.update({t:1+i*.5,signal:true,decks:[guest,other]})
  r.update({t:9.1,signal:true,decks:[{...guest,eq_low:.1},{...other,eq_low:.55}]})
  assert.ok(r.plan.eq>16&&r.plan.eq<17);assert.match(r.note().copy,/Deck data/)
  for(let i=0;i<12;i++)r.update({t:10+i*.1,signal:true,decks:[other,{...guest,id:3,get_title:labelFor('zig')}],off:[1]})
  assert.equal(r.done,false);assert.equal(r.canConfirm,false)
  for(let i=0;i<12;i++)r.update({t:12+i*.1,signal:true,decks:[other],off:[1]})
  assert.equal(r.by,'deck')
})
test('Eight to thirty-two bar guides count beats, describe a manual change and stop on lost input',()=>{
  for(const bars of [8,16,32]){
    const c=new Changeover(15,120,bars)
    assert.match(c.clock,/Bar 1 .*Beat 1/)
    for(let i=1;i<=bars*4;i++){
      c.update(15+.5*i,true)
      if(i===c.middle-3){c.mark();assert.match(c.cue,/3 beats/)}
      if(i===c.middle)assert.match(c.cue,/Trade the lows/)
    }
    assert.match(c.feedback(),/3 beats before/)
    assert.match(c.clock,/complete/)
    c.update(c.now+.4,false);c.update(c.now+.2,false);c.update(c.now+.2,true);c.mark(true)
    assert.equal(c.lost,true);assert.equal(c.eq,null)
    assert.match(c.feedback(),/interrupted/)
  }
  const c=new Changeover(1,120,999);assert.equal(c.bars,8)
  c.update(2.2,true);assert.equal(c.lost,true)
})
test('A learned FLX10 shortcut follows the active drill and never acts during a break',()=>{
  const q={live:true,coach:{},warmup:true,relay:{signal:true,last:true}}
  assert.equal(shortcutControl('phrase',q),'guestBlend')
  assert.equal(shortcutControl('mark',q),'guestBass')
  assert.equal(shortcutControl('tap',q),'tap')
  q.relay.last=false;assert.equal(shortcutControl('mark',q),null)
  q.warmup=false;assert.equal(shortcutControl('phrase',q),'phraseAnchor')
  assert.equal(shortcutControl('mark',q),'markAnchor')
  assert.equal(shortcutControl('constructor',q),null)
  q.waiting=true;assert.equal(shortcutControl('mark',q),null)
  q.waiting=false;q.live=false;assert.equal(shortcutControl('phrase',q),null)
})
test('A snapshot of pre-set EQ knobs cannot timestamp a trade',()=>{
  const c=new Changeover(0,124,8)
  c.watchEQ(.1,.55);assert.equal(c.eq,null)
  c.watchEQ(.5,.1)
  for(let i=1;i<=4;i++)c.update(i,true)
  c.watchEQ(.1,.55);assert.equal(c.eq,null)
  c.watchEQ(.5,.1);c.update(4.1,true);c.watchEQ(.1,.55)
  assert.ok(c.eq>8.4);assert.match(c.feedback(),/Deck data/)
})
