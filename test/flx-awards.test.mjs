import test from 'node:test'
import assert from 'node:assert/strict'
import {FLXInput} from '../public/flx-input.js'
import {SetAwards} from '../public/awards.js'
import {hardware} from '../public/booth-tape.js'
import {listeningVersion} from '../public/master-context.js'

test('FLX10 pad banks have four distinct decks. Ignore releases, held notes and shifted delete actions',()=>{
  const midi=new FLXInput()
  for(const deck of [1,2,3,4]){
    const status=0x97+2*(deck-1)
    for(const [bank,action] of ['cue','fx','jump','pad','pad','roll','loop','pad'].entries()){
      for(const pad of [1,8,9,16]){
        const note=bank*16+pad-1
        const press=midi.read([status,note,127])
        assert.equal(press.motion.deck,deck)
        assert.equal(press.motion.action,action)
        assert.equal(press.motion.pad,pad)
        assert.ok(hardware.includes(press.motion.label))
        assert.equal(midi.read([status,note,127]).motion,undefined)
        assert.equal(midi.read([status,note,0]),undefined)
        assert.ok(midi.read([status,note,127]).motion)
        assert.equal(midi.read([status-16,note,127]),undefined)
        assert.equal(midi.read([status+1,note,127]).motion,undefined)
      }
    }
  }
})
test('Loop, jump and Sync modifiers remain isolated from mixer and stem messages',()=>{
  for(let deck=1;deck<=4;deck++){
    const midi=new FLXInput()
    for(const [action,keys] of [['sync',[0x58]],['loop',[16,17,18,19,20,80]],['jump',[94,95,97,98]]]){
      for(const k of keys){
        const m=midi.read([0x8f+deck,k,127]).motion
        assert.equal(m.deck,deck);assert.equal(m.action,action)
      }
    }
    assert.equal(midi.read([0x8f+deck,14,127]).motion.label,'Vocal stem')
    assert.equal(midi.read([0xaf+deck,15,64]).motion.label,'Low EQ')
  }
})
test('Beat FX requires an observed selector. Master is distinct from the mic and sampler',()=>{
  const midi=new FLXInput()
  const press=k=>{const m=midi.read([0x94,k,127]).motion;midi.read([0x84,k,0]);return m}
  assert.equal(press(0x47),undefined)
  for(const [i,expected] of [1,2,3,4,0,undefined,undefined].entries()){
    assert.equal(press(0x10+i),undefined)
    assert.equal(press(0x47)?.deck,expected)
  }
})
const signal=(opts={})=>({pulse:true,rhythm:.85,energy:.64,listening:{v:listeningVersion,flow:.88,shift:0,jump:0,
  upper:.72,tension:0,color:[.5,.25,.15,.1],...opts}})
const deck=(t,id=1)=>({id,at:t,is_audible:true,get_bpm:120,get_beatpos:96+2*t})
function replay({length=12,pair=false,live=true,touch,frame,signals,career=false,events,score=75,moving=.3}={}){
  const q=new SetAwards(career,600)
  for(let k=1;k<=length*10;k++){
    const t=k/10,ds=pair?[deck(t),deck(t,2)]:[deck(t)]
    ds[0].is_audible=live
    frame?.(ds,k,t)
    touch?.(q,ds,k,t)
    q.step(t,signals?.(k)||signal(),ds,events?.(k)||[],moving,()=>score,t)
  }
  return q
}
const hit=(action='cue',at=40)=>(q,ds,k,t)=>{
  if(k===at)q.touch(t,{deck:1,type:'button',label:'Pad',pad:4,action},ds)
}
test('Tight grids can earn separate flair. Stale, half-time and drifting reports never do',()=>{
  assert.equal(replay({pair:true}).earned[0].title,'Tight beatmatch')
  const r=replay({pair:true,touch:hit('sync')})
  assert.equal(r.earned[0].title,'Sync held')
  assert.equal(r.points,20);assert.equal(r.tips,0)
  for(const frame of [ds=>ds[1].at-=2,ds=>ds[1].get_bpm=60,ds=>ds[1].get_beatpos+=.22,
    ds=>ds[1].is_audible=false,ds=>ds[1].id=1,ds=>delete ds[1].get_beatpos]){
    assert.equal(replay({pair:true,frame,touch:hit('sync')}).points,0)
  }
})
test('A cue, beat jump or loop can move an integer number of beats. Normal playback and broken timing earn nothing',()=>{
  for(const [action,by] of [['cue',96],['jump',-16],['jump',4],['loop',-8],['roll',-2]]){
    const frame=(ds,k)=>{if(k>=42)ds[0].get_beatpos+=by}
    const r=replay({frame,touch:hit(action)})
    assert.equal(r.points,20);assert.match(r.earned[0].proof,/deck moved/)
    assert.equal(replay({frame,live:false,touch:hit(action)}).points,0)
    assert.equal(replay({frame,touch:hit(action),signals:k=>signal({flow:k===46?.1:.88})}).points,0)
  }
  for(const frame of [()=>{},(ds,k)=>ds[0].get_beatpos=k%5/5,(ds,k)=>{if(k>=42)ds[0].get_beatpos-=3.4},
    (ds,k)=>{if(k>=42){ds[0].get_beatpos-=8;ds[0].at+=3}}]){
    assert.equal(replay({frame,touch:hit()}).points,0)
  }
})
test('An FX pad requires a change on the master and a continuing pulse. Gesture spamming cannot multiply flair',()=>{
  const touch=(q,ds,k,t)=>{if(k>=40)q.touch(t,{deck:1,type:'button',label:'Pad FX',action:'fx'},ds)}
  const change=()=>signal({shift:.6,color:[.16,.22,.22,.4]})
  assert.equal(replay({touch}).points,0)
  assert.equal(replay({touch,signals:k=>k>=45?change():signal()}).points,20)
  assert.equal(replay({touch:hit('fx'),signals:k=>k>=70?change():signal()}).points,0)
  assert.equal(replay({touch:hit('fx'),signals:k=>k===43?{lost:true}:k>=45?change():signal()}).points,0)
})
test('A 16, 32 or 64 beat loop can land after a long wait at the reported tempo',()=>{
  for(const bpm of [80,120,150])for(const beats of [16,32,64]){
    const rate=bpm/60,back=4+beats/rate
    const frame=([d],k,t)=>{
      d.get_bpm=bpm
      d.get_beatpos=128+t*rate-(t>=back?beats:0)
    }
    const r=replay({frame,length:back+2,touch:hit('loop')})
    assert.equal(r.points,20,bpm+' BPM · '+beats)
    assert.equal(r.earned[0].at,4)
    assert.match(r.earned[0].proof,new RegExp(beats+' beats back'))
  }
})
test('Frozen grids, expired samples, a track reload or a later unrelated seek cannot earn controller flair',()=>{
  assert.equal(replay({pair:true,frame:ds=>ds[1].get_beatpos=ds[0].get_beatpos=113.75}).points,0)
  for(const change of [
    (d,k)=>d.at-=.9,
    (d,k)=>d.get_title=k<70?'One':'Two',
    (d,k)=>d.get_beatpos+=k>=120?8:0,
    (d,k)=>{if(k===65)d.is_audible=false},
    (d,k)=>{if(k===93)delete d.get_beatpos}
  ]){
    const frame=([d],k)=>{if(k>=120)d.get_beatpos-=16;change(d,k)}
    assert.equal(replay({frame,length:16,touch:hit('loop')}).points,0,String(change))
  }
  const delayed=([d],k)=>{d.at-=.7;if(k>=42)d.get_beatpos-=16}
  assert.equal(replay({frame:delayed,touch:hit()}).points,0)
})
test('Spotlights and cash stay sparse over a busy set. Free practice gets the same flair without income',()=>{
  const options={length:340,moving:.74,events:k=>k%50===0?[{kind:'blend',strength:.82}]:[]}
  const q=replay({...options,career:true})
  const tips=q.earned.filter(e=>e.tip)
  assert.ok(tips.length>=4&&tips.length<=6)
  assert.ok(tips.every((e,i)=>e.t>=30&&[5,10].includes(e.tip)&&(!i||e.t>=tips[i-1].t+55)))
  assert.equal(tips.reduce((s,e)=>s+e.tip,0),q.tips)
  assert.ok(q.earned.some(e=>e.title==='5 min groove'))
  assert.equal(q.score,75);assert.ok(q.points>100)
  const free=replay(options)
  assert.equal(free.points,q.points);assert.equal(free.tips,0);assert.equal(free.lock,null)
})
test('Recorded control times lead back to the press. Missing and cue-only deck context are distinguished',()=>{
  const q=new SetAwards(true,600)
  const tap={type:'button',action:'cue',deck:1}
  assert.equal(q.controllerNote(),'')
  q.touch(12,tap,[])
  assert.match(q.controllerNote(),/without deck readings/)
  q.step(.1,signal(),[deck(0,2)],[],.1,()=>70,.1)
  assert.match(q.controllerNote(),/no matching deck/)
  const valid=replay({frame:(ds,k)=>{if(k>=42)ds[0].get_beatpos+=8},touch:hit()})
  assert.equal(valid.earned[0].at,4)
  assert.ok(valid.earned[0].t>valid.earned[0].at)
  assert.match(valid.controllerNote(),/1 of 1/)
})
