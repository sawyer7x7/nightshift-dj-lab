import test from 'node:test'
import assert from 'node:assert/strict'
import {beat16,setBeat,livePosition} from '../public/beat-count.js'
import {ClubMixer} from '../public/club-mixer.js'
import {tracks,match} from '../public/club-crate.js'
import {Changes,onAir,takesFor} from '../public/club-notes.js'
import {waveFile} from '../public/run-wave.js'
import {BoothTape} from '../public/booth-tape.js'
import {supportsTrial} from '../public/trials.js'
import {isAudio,lengthPay} from '../public/logbook.js'

const rate=16000
const pair=n=>[new Float32Array(n),new Float32Array(n)]
const rms=buf=>Math.sqrt(buf.reduce((v,x)=>v+x*x,0)/buf.length)
function sample(id,seconds=6,level=.093){
  const frames=rate*seconds
  const parts=Array.from({length:4},(_,j)=>{
    const p=new Int16Array(2*frames)
    for(let i=0;i<frames;i++){
      const val=Math.round(32767*level*Math.sin(2*Math.PI*(60+j*160)*i/rate))
      p[2*i]=val;p[2*i+1]=j===3?-val:val
    }
    return p
  })
  return {rate,id,frames,parts,gain:1}
}
function render(m,n){
  const a=pair(128),b=pair(128)
  const master=new Float32Array(n),monitor=new Float32Array(n)
  for(let off=0;off<n;off+=128){
    const len=Math.min(128,n-off)
    const main=len===128?a:pair(len),cue=len===128?b:pair(len)
    m.render(main,cue)
    master.set(main[0],off);monitor.set(cue[0],off)
  }
  return {master,monitor,state:m.state()}
}
function booth(n=20){
  const m=new ClubMixer(rate,n)
  m.load(0,sample(12));m.load(1,sample(13))
  return m
}
const close=(a,b,tolerance=.0001)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)

test('PFL is audible on the local output and silent at the gig, recording and deck log',()=>{
  const m=booth()
  m.command('play',1);m.command('phone',1);m.command('monitor',0,1)
  const {master,monitor,state}=render(m,rate)
  assert.equal(rms(master),0);assert.ok(rms(monitor)>.08)
  assert.equal(state.t,0);assert.equal(state.started,false)
  assert.deepEqual(onAir(state),[])
  m.command('play',0)
  const alone=booth();alone.command('play',0)
  assert.deepEqual(render(m,rate).master,render(alone,rate).master)
  assert.deepEqual(onAir(m.state()).map(x=>x.id),[0])
})

test('transport pause holds audio time, all deck positions and recording length',()=>{
  const m=booth(1.041)
  m.command('play',0)
  render(m,rate/2)
  m.command('hold')
  const before=m.state(),held=render(m,rate)
  assert.equal(held.state.t,before.t)
  assert.equal(held.state.decks[0].beat,before.decks[0].beat)
  assert.equal(rms(held.master)+rms(held.monitor),0)
  m.command('hold')
  const done=render(m,rate)
  assert.equal(done.state.t,1.041);assert.equal(done.state.ended,true)
  assert.equal(rms(done.master.slice(-7200)),0)
  assert.equal(m.command('play',1),false)
})

test('sync schedules a beat on the audio clock and follows leader pitch changes',()=>{
  const m=booth()
  m.command('play',0);render(m,4897)
  m.command('sync',1);m.command('play',1)
  assert.equal(m.state().decks[1].waiting,true)
  let {decks:[a,b]}=render(m,rate*2).state
  assert.equal(b.tempo,a.tempo)
  close(a.beat-b.beat,1,.0002)
  m.command('tempo',0,126.4)
  const shifted=render(m,rate).state
  assert.equal(shifted.decks[1].tempo,126.4)
  close(shifted.decks[0].beat-shifted.decks[1].beat,1,.0002)
  m.command('nudge',1,.125)
  close(m.state().decks[0].beat-m.state().decks[1].beat,.875,.0002)
  m.command('align',1)
  close(m.state().decks[0].beat-m.state().decks[1].beat,1)
  assert.equal(match(tracks[0],tracks[28]).factor,2)
  assert.equal(match(tracks[28],tracks[0]).factor,.5)
})

test('Sync enables the grid, recovers slips on another tap, and follows the same clock across a fade',()=>{
  const m=booth()
  m.command('quantize')
  m.command('play',0);render(m,3907);m.command('play',1);render(m,3721)
  m.command('sync',1)
  const a=m.rows[0].view,b=m.rows[1].view
  assert.ok(m.v.quantize&&b.synced)
  assert.equal(b.leader,0)
  const aligned=()=>close(a.beat-b.beat,Math.round(a.beat-b.beat),.0002)
  aligned()
  m.command('nudge',1,-.125)
  m.command('sync',1);assert.ok(b.synced);aligned()
  m.command('seek',1,3.73);aligned()
  m.command('scrub',1,.15);m.command('release',1);aligned()
  m.command('x',0,1);render(m,2447)
  m.load(2,sample(14));m.command('play',2);m.command('vol',2,1)
  m.command('tempo',0,123.4);render(m,3203);aligned()
  assert.equal(b.tempo,123.4);assert.equal(b.leader,0)
  m.command('sync',1);assert.equal(b.synced,false)
  m.command('tempo',0,129);assert.equal(b.tempo,123.4)
})

test('a quantized hot cue plays through to the exact beat, follows tempo, and cancels on Cue',()=>{
  const m=booth()
  const a=m.rows[0].view,b=m.rows[1].view
  m.command('tempo',0,120);m.command('play',0);m.command('sync',1);m.command('play',1)
  b.hot[0]=6;b.hot[1]=9
  m.command('x',0,1);render(m,2000)
  m.command('hot',1,0)
  assert.ok(b.queued&&!b.waiting)
  assert.ok(rms(render(m,2000).master)>.045)
  close(b.beat,.5)
  m.command('tempo',0,100)
  render(m,4800);close(a.beat,1);close(b.beat,1)
  render(m,1);close(b.beat,6+100/60/rate,.000001)
  assert.equal(b.queued,false)
  render(m,2301);m.command('hot',1,0);m.command('hot',1,1)
  assert.equal(m.rows[1].pending.beat,9)
  m.command('cue',1);render(m,rate)
  assert.equal(b.beat,0);assert.ok(!b.queued&&!b.waiting&&!b.playing)
})

test('a synced launch just before a kick waits for it, even during a tempo change',()=>{
  const m=booth(),b=m.rows[1].view
  m.command('tempo',0,120);m.command('play',0);render(m,7800)
  m.command('sync',1);m.command('play',1)
  assert.equal(m.rows[1].delay,200)
  m.command('tempo',0,100);assert.equal(m.rows[1].delay,240)
  render(m,265);close(m.rows[0].view.beat-b.beat,1,.00001)
  assert.ok(!b.waiting)
  m.command('cue',1);render(m,4000);m.command('play',1)
  assert.ok(b.waiting);m.command('cue',1);render(m,5900)
  assert.equal(b.beat,0);assert.ok(!b.waiting&&!b.playing)
})

test('sync keeps half and double time grids sample accurate with a cue stored between beats',()=>{
  for(const [a,b,k] of [[0,28,2],[28,0,.5]]){
    const m=new ClubMixer(rate,20)
    m.load(0,sample(a));m.load(1,sample(b))
    m.command('play',0);render(m,3107)
    m.rows[1].view.hot[0]=2.29
    m.command('sync',1);m.command('hot',1,0)
    const expected=m.rows[0].view.tempo*k
    const error=()=>{
      const delta=m.rows[0].view.beat*k-m.rows[1].view.beat
      close(delta,Math.round(delta),expected/(60*rate))
    }
    render(m,rate);error()
    assert.equal(m.rows[1].view.tempo,expected)
    assert.equal(m.rows[1].view.hot[0],2.29)
    m.command('hot',1,0);render(m,rate);error()
  }
})

test('pressing Sync on the only playing deck never pulls it toward a stopped deck',()=>{
  const m=booth(),a=m.rows[0].view,b=m.rows[1].view
  m.command('play',0);render(m,2912)
  const beat=a.beat,tempo=a.tempo
  m.command('quantize');m.command('sync',0)
  assert.ok(m.v.quantize&&a.synced)
  assert.equal(a.tempo,tempo);assert.equal(a.beat,beat)
  m.command('play',1)
  assert.equal(a.beat,beat);assert.equal(a.tempo,tempo)
  assert.ok(b.waiting);assert.equal(b.leader,0)
  render(m,rate)
  close(a.beat-b.beat,1,.0001)
  // Cue the old master, then bring it back over the track now on air.
  m.command('cue',0);m.command('x',0,1);render(m,2480)
  const before=b.beat
  m.command('play',0)
  assert.equal(b.beat,before);assert.ok(a.waiting)
  assert.equal(a.leader,1);assert.equal(b.leader,-1)
  render(m,rate);close(b.beat-a.beat,Math.ceil(before),.0001)
})

test('restarting a manual leader via a hot cue leaves its live partner untouched',()=>{
  const m=booth(),a=m.rows[0].view,b=m.rows[1].view
  m.command('play',0);m.command('sync',1);m.command('play',1)
  render(m,2150);m.command('play',0);render(m,2410)
  const before=b.beat
  a.hot[1]=4
  m.command('hot',0,1)
  assert.equal(b.beat,before);assert.equal(a.leader,1);assert.ok(a.waiting)
  render(m,rate);close(a.beat-b.beat,3,.0001)
  m.command('tempo',1,127.7);assert.equal(a.tempo,127.7)
})

test('tapping the other side of a linked pair can correct its drift without a circular clock',()=>{
  const m=booth(),a=m.rows[0].view,b=m.rows[1].view
  m.command('play',0);m.command('sync',1);m.command('play',1)
  render(m,3456)
  const before=b.beat
  m.command('nudge',0,.125);m.command('sync',0)
  close(a.beat,before);assert.equal(b.beat,before)
  assert.equal(a.leader,1);assert.equal(b.leader,-1)
  m.command('tempo',1,121);render(m,rate)
  close(a.beat,b.beat);assert.equal(a.tempo,121)
})

test('a pitch move through a half-time boundary keeps the same ratio and beat',()=>{
  const m=new ClubMixer(rate,20)
  m.load(0,sample(12));m.load(1,sample(2))
  const a=m.rows[0].view,b=m.rows[1].view
  m.command('play',0);render(m,3001)
  m.command('sync',1);m.command('play',1)
  render(m,rate);assert.equal(b.tempo,122)
  assert.equal(match(tracks[12],tracks[2],126).factor,.5)
  m.command('tempo',0,126);render(m,rate)
  assert.equal(b.tempo,126);close(a.beat-b.beat,1,.0001)
})

test('key lock holds a note near its original pitch as the transport speeds up',()=>{
  const frequency=keys=>{
    const m=booth()
    m.command('solo',0,1)
    if(keys)m.command('keys',0)
    m.command('tempo',0,tracks[12].bpm*1.1);m.command('play',0)
    const {master,state}=render(m,rate*3)
    close(state.decks[0].beat,3*tracks[12].bpm*1.1/60)
    let count=0
    for(let i=rate;i<master.length;i++)if(master[i]>0&&master[i-1]<=0)count++
    return count/2
  }
  close(frequency(false),242,1);close(frequency(true),220,3)
})

test('loading cannot replace playing or held vinyl and loops retain a stable beat',()=>{
  const m=booth()
  m.command('play',0);render(m,800)
  assert.equal(m.load(0,sample(6)),false)
  m.command('loop',0,2)
  const {state}=render(m,rate*10)
  close(state.decks[0].beat,((10.05*122/60)%2))
  m.command('loop',0,2);m.command('play',0)
  m.command('scrub',0,.25)
  assert.equal(m.load(0,sample(7)),false)
  m.command('release',0)
  close(m.state().decks[0].beat,state.decks[0].beat+.25)
  assert.ok(m.load(0,sample(6)))
  assert.equal(m.state().decks[0].cut,6)
})

test('hot cues, quantized seeks and resets are applied on the selected deck only',()=>{
  const m=booth()
  m.command('seek',1,3.32);m.command('setHot',1,0)
  assert.equal(m.state().decks[1].hot[0],3)
  m.command('quantize');m.command('seek',1,2.26);m.command('setCue',1)
  m.command('hot',1,0)
  assert.equal(m.state().decks[1].beat,3)
  m.command('cue',1);close(m.state().decks[1].beat,2.26)
  m.command('resetHot',1,0)
  assert.equal(m.state().decks[1].hot[0],0)
  assert.equal(m.state().decks[0].beat,0)
})

test('stem controls, equalizer cuts, fader sides and all beat effects change audible samples',()=>{
  const m=booth()
  m.command('play',0)
  const full=render(m,4000).master
  m.command('solo',0,0)
  const drums=render(m,4000).master
  assert.ok(rms(drums)<rms(full)*.65)
  m.command('low',0,0)
  const highpass=render(m,4000).master
  assert.ok(rms(highpass)<rms(drums)*.5)
  m.command('reset',0);m.command('x',0,1)
  assert.equal(m.state().decks[0].mask,15)
  assert.ok(rms(render(m,4000).master.slice(-1200))<.00001)
  m.command('side',0,2)
  assert.ok(rms(render(m,4000).master)>.11)
  for(let i=0;i<8;i++){
    const active=booth(),dry=booth()
    for(const bus of [active,dry]){
      bus.command('play',0);render(bus,rate/2)
    }
    active.command('wet',0,.7);active.command('fx',0,i)
    const processed=render(active,rate*2).master
    assert.ok(processed.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
    const delta=render(dry,rate*2).master.map((v,j)=>processed[j]-v)
    assert.ok(rms(delta)>.01,'FX '+i+' should change the signal')
  }
})

test('four loaded decks mix on the audio clock and stay within the safety ceiling',()=>{
  const m=new ClubMixer(48000,5)
  for(let j=0;j<4;j++){
    m.load(j,sample(11+j,5,.25))
    m.command('play',j);m.command('vol',j,1);m.command('trim',j,1)
  }
  m.command('x',0,.5)
  const {state,master}=render(m,48000)
  assert.equal(onAir(state).length,4)
  assert.ok(state.attenuated)
  assert.ok(master.every(x=>Math.abs(x)<1))
  for(const d of state.decks)close(d.beat,d.tempo/60)
})

test('short layers, duplicate titles, silence and real handoffs stay distinct',()=>{
  const c=new Changes()
  const part=(id,cut)=>({id,cut,playing:true,beat:8,tempo:122,air:.032})
  let t=0
  const hear=(n,...decks)=>{
    for(let i=0;i<n*20;i++)c.sample({t:t+=.05,decks,started:true,headline:decks[0]?.id})
  }
  const a=part(0,12),b=part(1,13),dup=part(2,12)
  hear(3,a);hear(2.6,dup);hear(1,b,a);hear(3,a)
  assert.equal(c.done,0)
  hear(10,a,b);hear(3,b)
  assert.equal(c.done,1);assert.ok(c.log[0].overlap>9)
  hear(4);hear(3,a)
  assert.equal(c.done,1);assert.equal(c.log.length,2);assert.equal(c.log[1].ok,false)
  assert.deepEqual([10,30,60].map(takesFor),[2,6,12])
  assert.ok(isAudio('club'));assert.equal(lengthPay(30,'club'),350)
  assert.ok(supportsTrial('layered','club'))
  assert.equal(new BoothTape(0,'club').source,'club')
})

test('local tape writes the correct stereo RIFF length with Blob chunks',async()=>{
  const data=new Int16Array([0,11,-99,303])
  const file=waveFile([new Blob([data]),new Blob([data])],44100,'Set.wav')
  const header=new DataView(await file.arrayBuffer())
  assert.equal(header.getUint32(40,true),16)
  assert.equal(file.size,60)
  assert.equal(header.getInt16(58,true),303)
})

test('split cue isolates each ear, preserves stereo master and returns to stereo with PFL off',()=>{
  const bus=booth(),dry=booth()
  const main=pair(128),out=pair(128),reference=pair(128)
  const listen=n=>{
    for(let i=0;i<n;i++){
      bus.render(main,out)
      dry.render(reference,pair(128))
      assert.deepEqual(main,reference,'split cue must leave the stereo mix untouched')
    }
  }
  bus.command('monitor',0,.5)
  bus.command('split')
  bus.command('phone',1)
  bus.command('play',1)
  listen(40)
  assert.equal(bus.state().split,true)
  assert.equal(bus.state().started,false)
  assert.ok(rms(out[0])>.02)
  assert.equal(rms(out[1]),0,'no cue leaks to the master ear')
  for(const m of [bus,dry])m.command('play',0)
  bus.command('play',1)
  listen(45)
  assert.ok(rms(out[0])<.00001,'the master is absent in the cue ear')
  for(let i=0;i<128;i++)close(out[1][i],(main[0][i]+main[1][i])*.5)
  bus.command('play',1)
  listen(35)
  assert.ok(out.every(v=>rms(v)>.02))
  bus.command('monitor',0,1)
  listen(40)
  assert.ok(rms(out[0])>.02&&rms(out[1])<.00001)
  bus.command('phone',1)
  listen(45)
  for(let ch=0;ch<2;ch++)for(let i=0;i<128;i++)close(out[ch][i],main[ch][i],.00001)
  assert.notDeepEqual(out[0],out[1])
  bus.command('split')
  assert.equal(bus.state().split,false)
})

test('16-count wraps on the next downbeat, including the grid before a cue',()=>{
  for(let start=-64;start<=1024;start+=16){
    const row=Array.from({length:16},(_,i)=>i+1)
    for(const fraction of [0,.0001,.5,.999]){
      assert.deepEqual(row.map((_,i)=>beat16(start+i+fraction)),row)
    }
    assert.equal(beat16(start+16),1)
  }
  assert.equal(beat16(15.99999999999),1)
  assert.equal(beat16(64,1),16)
  for(const value of [NaN,null,undefined,Infinity,-Infinity,'4'])assert.equal(beat16(value),null)
  assert.equal(setBeat(20,8,0),null)
  assert.equal(setBeat(20,8,NaN),null)
  assert.equal(setBeat(null,8,122),null)
  assert.equal(beat16(setBeat(2.25,2.25,126)),1)
  assert.equal(beat16(setBeat(1.875,2.25,120)),16)
  assert.equal(beat16(setBeat(10.25,2.25,120)),1)
})
test('Independent counters follow all four audio transports through hold, cue, jog and looping',()=>{
  const m=new ClubMixer(rate,30)
  for(let id=0;id<4;id++)m.load(id,sample(12+id,14))
  const counts=()=>m.state().decks.map(d=>beat16(d.beat))
  for(let i=0;i<4;i++){
    m.command('tempo',i,120)
    m.command('seek',i,[15,5,9,13][i])
  }
  assert.deepEqual(counts(),[16,6,10,14])
  m.command('play',0);m.command('play',3)
  render(m,rate*.55)
  assert.deepEqual(counts(),[1,6,10,15])
  m.command('hold')
  render(m,rate)
  assert.deepEqual(counts(),[1,6,10,15])
  m.command('hold')
  m.command('scrub',1,-3);m.command('release',1)
  assert.deepEqual(counts(),[1,3,10,15])
  m.command('cue',1)
  m.command('loop',0,4)
  render(m,rate*2)
  assert.deepEqual(counts(),[1,1,10,3])
  m.command('jump',2,8)
  assert.equal(counts()[2],2)
  m.command('cue',3)
  assert.equal(counts()[3],1)
})
test('Live decks use only current independent grid data. Missing positions never inherit a global count',()=>{
  const a={get_beatpos:15.75,at:4,get_bpm:120},b={get_beatpos:7.2,at:4,get_bpm:90}
  assert.equal(beat16(livePosition(a,4)),16)
  assert.equal(beat16(livePosition(a,4.125)),1)
  assert.equal(beat16(livePosition(b,4.125)),8)
  assert.equal(beat16(livePosition({...a,get_bpm:null},4.2)),16)
  for(const d of [null,{},b,{...a,at:6},{...a,get_beatpos:null},{...a,get_beatpos:Infinity}])
    assert.equal(livePosition(d,5),null)
})
