import test from 'node:test'
import assert from 'node:assert/strict'
import {ClubMixer} from '../public/club-mixer.js'
import {fxDivisions,fxNames} from '../public/club-fx.js'

const rate=16000
const close=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const absMax=s=>s.reduce((p,v)=>Math.max(p,Math.abs(v)),0)
const tone=i=>.21*Math.sin(2*Math.PI*i*180/rate)
function desk(bpm=120,sample=tone,seconds=5){
  const bus=new ClubMixer(rate,60)
  const frames=Math.ceil(rate*seconds)
  const parts=Array.from({length:4},()=>new Int16Array(frames*2))
  for(let i=0;i<frames;i++)parts[0][2*i]=parts[0][2*i+1]=Math.round(32767*sample(i))
  const descriptor={id:0,bpm,beats:seconds*bpm/60,cues:[0,4,8,12,16,20,24,28],code:'8A'}
  bus.load(0,{descriptor,parts,gain:1,rate,frames})
  bus.command('play',0)
  return bus
}
function render(bus,n,block=128){
  const master=[new Float32Array(n),new Float32Array(n)]
  const cue=[new Float32Array(block),new Float32Array(block)]
  for(let i=0;i<n;i+=block)bus.render(master.map(ch=>ch.subarray(i,i+block)),cue)
  return master
}

test('each deck opens with half-beat Roll independent of quarter-beat Echo, Dub and Gate',()=>{
  const m=desk()
  assert.ok(m.state().decks.every(d=>d.fxBeat===.25&&d.fxRoll===.5&&d.fxBrake===2))
  assert.equal(m.command('fxTime',0,-1),false)
  assert.equal(m.command('fxTime',0,NaN),false)
  assert.equal(m.command('fxTime',0,.2),false)
  for(const division of fxDivisions)assert.ok(m.command('fxTime',0,division))
  m.command('fxTime',0,.125)
  for(const index of [0,1,3,6,4,5,2,7]){
    m.command('fx',0,index)
    if([2,4,5,6,7].includes(index))m.command('fxTime',0,.75)
    const state=m.state()
    assert.equal(state.decks[0].fxBeat,.125)
    assert.equal(state.decks[1].fxBeat,.25)
    if(index===6)assert.equal(state.decks[0].fxRoll,.75)
    assert.equal(state.decks[1].fxRoll,.5)
  }
  m.command('reset',0)
  const v=m.state().decks[0]
  assert.deepEqual([v.fx,v.fxBeat,v.fxRoll,v.fxSpace,v.fxPan,v.fxFlange,v.fxBrake],[-1,.25,.5,2,2,4,2])
})

test('Echo and filtered Dub repeat at the requested delay, including a slow four-beat throw',()=>{
  for(const [bpm,size] of [[120,.25],[92,.125],[174,.5],[127,1/3],[41,4]]){
    const start=400,gap=rate*60/bpm*size,n=Math.ceil(start+gap)+90
    const peaks=[]
    for(const index of [0,1]){
      const m=desk(bpm,i=>i===start?.37:0,n/rate+.1)
      m.command('fxTime',0,size)
      m.command('wet',0,.9)
      m.command('fx',0,index)
      const [x]=render(m,n)
      close(absMax(x.slice(start+1,start+Math.floor(gap))),0,1e-9)
      const pulse=x.slice(start+Math.floor(gap),start+Math.floor(gap)+3)
      assert.ok(absMax(pulse)>.07,bpm+' '+size+' '+index)
      peaks.push(absMax(pulse))
    }
    assert.ok(peaks[1]<peaks[0])
  }
})

test('Roll captures the grid cell under the pad, repeats the attack, and slips without moving the transport',()=>{
  for(const [bpm,unit] of [[120,.25],[120,.0625],[90,.125],[133,1/3],[174,.25],[101,.75]]){
    const samples=rate*60/bpm*unit
    const at=Math.round(samples*2)
    const m=desk(bpm,i=>i===at+51?.45:0,8)
    const onset=at+Math.floor(samples*.48)
    render(m,onset)
    m.command('fx',0,6)
    m.command('fxTime',0,unit)
    const frames=Math.floor(samples*7)
    const [s]=render(m,frames,173)
    for(let i=1;i<=7;i++){
      const peak=Math.round(at+i*samples)+51-onset
      assert.ok(absMax(s.slice(peak-3,peak+4))>.17,[bpm,unit,i,peak].join(' '))
    }
    m.command('fx',0,6)
    const [released]=render(m,Math.round(samples*2))
    close(m.state().decks[0].beat,(onset+frames+released.length)*bpm/60/rate)
    assert.equal(absMax(released.slice(100)),0)
  }
})

test('Roll follows the running tempo, can halve the frozen slice and stays behind the fader',()=>{
  const m=desk(120,i=>i===80?.37:0)
  m.command('vol',0,0)
  m.command('fx',0,6)
  m.command('fxTime',0,.25)
  assert.equal(absMax(render(m,4000)[0]),0)
  m.command('vol',0,1)
  m.command('tempo',0,150)
  const [s]=render(m,4800)
  for(const k of [1664,3264])assert.ok(s[k]>.24)
  m.command('fxTime',0,.125)
  const [r]=render(m,2400)
  for(const k of [864,1664])assert.ok(r[k]>.24)
  m.command('cue',0)
  assert.equal(m.state().decks[0].fx,-1)
  assert.equal(absMax(render(m,3600)[0].slice(160)),0)
})

test('released delays ring over a fader cut, reset and reloading remove all old material',()=>{
  for(const i of [0,1,2]){
    const m=desk()
    m.command('fx',0,i);render(m,4500)
    m.command('fx',0,i);m.command('vol',0,0)
    const [trail]=render(m,3000)
    assert.ok(absMax(trail.slice(700))>.001,fxNames[i])
    m.command('reset',0);m.command('play',0)
    assert.equal(absMax(render(m,5000)[0].slice(256)),0)
    const d=m.rows[0]
    for(const p of d.sound.parts)p.fill(0)
    assert.ok(m.load(0,d.sound))
    m.command('fx',0,0);m.command('play',0)
    assert.equal(absMax(render(m,4200)[0]),0)
  }
})

test('Gate opens on the quarter. Pan exchanges sides at constant stereo power',()=>{
  const m=desk(120,()=>.23)
  m.command('wet',0,1);m.command('fx',0,3)
  const [s]=render(m,8000)
  for(const k of [2000,4000,6000]){
    close(s[k+400],.23,.0001);close(s[k+1250],0)
  }
  m.command('fx',0,4);m.command('fxTime',0,1)
  const [l,r]=render(m,8000)
  for(const j of [2000,4000,6000])close(l[j]**2+r[j]**2,.23**2*2,.0001)
  assert.ok(l[2000]<.001&&r[6000]<.001)
})

test('Flange interpolates continuously, Space diffuses in stereo and Brake honors a shorter duration',()=>{
  const m=desk()
  m.command('fx',0,5)
  const [wave]=render(m,rate)
  let edge=0
  for(let i=256;i<wave.length;i++)edge=Math.max(edge,Math.abs(wave[i]-wave[i-1]))
  assert.ok(edge<.032)
  m.command('fx',0,2)
  const [l,r]=render(m,rate)
  assert.ok(absMax(l.map((v,i)=>v-r[i]))>.03)
  m.command('fx',0,7)
  m.command('fxTime',0,.5)
  render(m,3999);assert.ok(m.state().decks[0].playing)
  render(m,2);assert.ok(m.state().decks[0].playing)
  assert.equal(m.state().decks[0].fx,-1)
})

test('two-beat slip brake slows only the sound, then returns to the unbroken master clock',()=>{
  for(const bpm of [90,120,131,174]){
    const m=desk(bpm),clean=desk(bpm)
    const count=Math.ceil(120*rate/bpm)
    render(m,3517);render(clean,3517)
    m.command('fx',0,7)
    const [braked]=render(m,count-1)
    const [dry]=render(clean,count-1)
    const crossings=s=>s.reduce((n,x,i)=>n+Number(i&&x>0&&s[i-1]<=0),0)
    assert.ok(crossings(braked)<crossings(dry)*.55)
    assert.ok(absMax(braked.slice(-36))<.017)
    assert.equal(m.state().decks[0].fx,7)
    assert.ok(m.state().decks[0].brakeProgress>.999)
    render(m,1);render(clean,1)
    assert.equal(m.state().decks[0].brakeProgress,undefined)
    const d=m.state().decks[0]
    assert.equal(d.fx,-1);assert.ok(d.playing)
    close(d.beat,clean.state().decks[0].beat)
    assert.deepEqual(render(m,1024)[0].slice(85),render(clean,1024)[0].slice(85))
  }
})

test('slip brake follows a tempo change on a loop and cancels cleanly on a second tap',()=>{
  const m=desk(),reference=desk()
  for(const deck of [m,reference]){
    deck.command('loop',0,1);deck.command('keys',0)
    if(deck===m)deck.command('fx',0,7)
    render(deck,8000);deck.command('tempo',0,150)
    render(deck,6399)
  }
  assert.equal(m.state().decks[0].fx,7)
  const [live]=render(m,2400),[dry]=render(reference,2400)
  assert.deepEqual(live.slice(128),dry.slice(128))
  const d=m.state().decks[0]
  assert.equal(d.fx,-1);assert.equal(d.loop,1);assert.ok(d.playing&&d.keys)
  m.command('fx',0,7);render(m,2000);m.command('fx',0,7);render(m,19000)
  assert.equal(m.state().decks[0].fx,-1);assert.ok(m.state().decks[0].playing)
})

test('default Gate keeps half the signal while Pan reaches the sides. Wet still overrides both',()=>{
  const m=desk(120,()=>.22)
  m.command('fx',0,3)
  const [g]=render(m,8000)
  close(g[7400]/g[6600],.5,.005)
  m.command('fx',0,4)
  const [l,r]=render(m,rate)
  assert.ok(Math.max(l[4000],r[4000])>5*Math.min(l[4000],r[4000]))
  m.command('wet',0,.2);m.command('fx',0,3)
  assert.equal(m.state().decks[0].wet,.2)
})

test('at zero wet, all eight pads pass unmodified audio and leave the deck running',()=>{
  const [dry]=render(desk(),rate)
  for(let i=0;i<8;i++){
    const m=desk()
    m.command('wet',0,0)
    m.command('fx',0,i)
    const [w]=render(m,rate)
    assert.equal(absMax(w.map((v,j)=>v-dry[j])),0,fxNames[i])
    assert.equal(m.state().decks[0].playing,true)
  }
})

test('a centered source stays centered in Echo and bounces between sides in Dub',()=>{
  for(const pad of [0,1]){
    const m=desk(120,i=>i===640?.4:0)
    m.command('fx',0,pad)
    const [a,b]=render(m,7000)
    const level=(x,i)=>absMax(x.slice(i,i+90))
    if(!pad){
      for(const at of [2640,4640,6640])close(level(a,at),level(b,at))
    }else{
      assert.ok(level(a,2640)>3*level(b,2640))
      assert.ok(level(b,4640)>3*level(a,4640))
      assert.ok(level(a,6640)>3*level(b,6640))
      assert.ok(level(a,6640)<level(b,4640))
    }
  }
})

test('Roll on a synced deck follows its leader, even across a tempo ride and a late release',()=>{
  const m=desk(120,()=>0)
  const copy=desk(110,i=>Math.abs(i-80)<6?.4:0).rows[0].sound
  m.load(1,copy)
  m.command('sync',1);m.command('play',1);m.command('x',0,1)
  m.command('fx',1,6)
  m.command('fxTime',1,.25)
  render(m,4000)
  m.command('tempo',0,150)
  const [w]=render(m,7200)
  for(const i of [64,1664,3264,4864,6464])assert.ok(absMax(w.slice(i-4,i+24))>.24)
  const [a,b]=m.state().decks
  assert.equal(b.leader,0);assert.equal(b.tempo,150)
  close(a.beat,b.beat)
  m.command('fx',1,1);m.command('fxRelease',1,6)
  assert.equal(m.state().decks[1].fx,1)
  m.command('fxRelease',1,1);m.command('fxRelease',1,1)
  assert.equal(m.state().decks[1].fx,-1)
})

test('free Roll starts at the press, and arbitrary slice boundaries stay smooth',()=>{
  const m=desk(120,i=>i===673?.38:0)
  m.command('quantize');render(m,577)
  m.command('fx',0,6)
  const [x]=render(m,6500)
  for(const at of [96,4096])assert.ok(x[at]>.27)
  for(const at of [2096,6096])assert.equal(x[at],0)
  const steady=desk(131,i=>.27*Math.cos(i*.004))
  render(steady,1800);steady.command('fx',0,6)
  const [y]=render(steady,14500)
  let step=0
  for(let i=1;i<y.length;i++)step=Math.max(step,Math.abs(y[i]-y[i-1]))
  assert.ok(step<.04,'Abrupt waveform change '+step)
})

test('one-shot FX release on the music clock, leaving time to hear a longer Roll',()=>{
  const m=desk(120,i=>i===107?.4:0,8)
  assert.equal(m.command('fxHit',0,7),false)
  m.command('fxHit',0,6)
  const [s]=render(m,7999)
  assert.ok(s[4107]>.35)
  assert.equal(s[2107]+s[6107],0)
  assert.equal(m.state().decks[0].fx,6)
  render(m,1);assert.equal(m.state().decks[0].fx,-1)
  m.command('fx',0,6);m.command('fxTime',0,1);m.command('fx',0,6);m.command('fxHit',0,6)
  render(m,15999);assert.equal(m.state().decks[0].fx,6)
  render(m,1);assert.equal(m.state().decks[0].fx,-1)
  m.command('fxHit',0,1);render(m,4000)
  m.command('tempo',0,150);render(m,3199)
  assert.equal(m.state().decks[0].fx,1)
  render(m,1);assert.equal(m.state().decks[0].fx,-1)
})
