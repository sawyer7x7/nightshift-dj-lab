import test from 'node:test'
import assert from 'node:assert/strict'
import {MixCoach,previousTake,deltaText} from '../public/coach.js'
import {timingNote,gridDifference} from '../public/timing.js'
import {Listeners,readFans,musicToken,vinylCode,rememberFans} from '../public/fans.js'
import {newCareer,loadCareer} from '../public/career.js'

const d=(id,tempo,phase,at)=>({id,get_bpm:tempo,get_beatpos:phase,at})
const signal={level:.15,pulse:true,energy:.7,peak:.87}
test('deck positions are compared at the same instant, with half-time supported and stale information ignored',()=>{
  const pair=[d(1,120,8,2),d(3,120,16.3,2.15)]
  assert.ok(gridDifference(pair,2.25).ms<1e-7)
  assert.equal(gridDifference(pair,3.3).ms,null)
  assert.equal(gridDifference([pair[0],d(2,120,5,2.67)]).ms,null)
  assert.equal(gridDifference([pair[0],d(2,120,null,2.07)]).ms,null)
  assert.equal(gridDifference([pair[0],d(2,78,4.3,2.15)]).ms,null)
  assert.equal(gridDifference([pair[0],d(2,120,10.25,2)]).ms,125)
  assert.equal(gridDifference([...pair,pair[1]]),null)
  assert.equal(gridDifference([pair[0],d(2,60,8,2)]).half,true)
  assert.equal(gridDifference([d(1,160,4),d(3,80,2.5)]).ms,0)
  assert.ok(gridDifference([d(1,160,4),d(2,80,2.25)]).ms>180)
})
test('coach suggests a phase check only with meaningful evidence, never by guessing from one deck',()=>{
  const solo=new MixCoach('',true),strict=new MixCoach('phase',true)
  for(let i=0;i<80;i++){
    const t=i/10,scene=[d(1,120,8+t*2,t),d(2,120,8.3+t*2,t)]
    strict.step(t,t,signal,scene,[])
    solo.step(t,t,signal,scene.slice(0,1),[])
  }
  const one=[],two=[]
  assert.equal(solo.report(one),'')
  assert.equal(strict.report(two),'phase')
  assert.equal(one.length,0);assert.equal(two[0].tag,'Grid')
  assert.ok(strict.compared>7.8);assert.equal(solo.compared,0)
  strict.step(8.8,8.8,{lost:true},[],[])
  assert.equal(strict.dual,0);assert.equal(strict.grid,null)
  assert.equal(solo.samples.length<25,true)
  const main=new MixCoach()
  main.step(1,1,{lost:true},[],[])
  assert.equal(main.summary(),null)
})
test('a level jump needs measurements before and after an actual deck change',()=>{
  const coach=new MixCoach()
  for(let i=0;i<180;i++){
    const t=i/30
    coach.step(t,t,{...signal,level:i>87?.3:.15},[],i===87?[{kind:'transition'}]:[])
  }
  const notes=[]
  assert.equal(coach.report(notes),'level')
  assert.match(notes[0].copy,/6.0 dB louder/)
  const no=new MixCoach()
  for(let i=0;i<180;i++)no.step(i/30,i/30,{...signal,level:i>87?.3:.15},[],[])
  assert.equal(no.report([]),'')
})
test('coach counts controls, caps markers and reports high peaks cautiously',()=>{
  const a=new MixCoach()
  for(let i=0;i<50;i++){
    a.step(i/2,i/2,{...signal,peak:.991},[d(1,122,2),d(2,122,1)],i===9?[{kind:'swap'},{kind:'mashup'},{kind:'vocal'}]:[])
    a.bookmark(i/2)
  }
  assert.equal(a.marks.length,12);assert.equal(a.swaps,1);assert.equal(a.duets,1)
  assert.match(a.summary().detail,/stem move/)
  const notes=[]
  assert.equal(a.report(notes),'level')
  assert.equal(notes.length,13)
  assert.match(notes[0].copy,/doesn’t establish/)
})
test('pad notes report press offsets and history compares matching venue and mode',()=>{
  assert.equal(timingNote([{points:0,error:.1}],120),null)
  const result=timingNote([{points:100,error:-.1},{points:80,error:-.4},{points:0,error:1}],120)
  assert.match(result.copy,/125 ms before/)
  const s={history:[{id:2,kind:'arcade',metrics:[1,2,3,4]},{id:2,night:7,score:70,kind:'live',metrics:[70,60,80,50]}]}
  assert.equal(previousTake(s,0,'live'),undefined)
  const prior=previousTake(s,2,'live')
  assert.match(deltaText(prior,81,[73,61,84,72],['Arc','Flow','Groove','Changes']),/night 7.+\+11.+Changes \+22/)
})
test('only audible sustained records and signatures earn returning-fan reactions',()=>{
  const a=musicToken('Private EXAMPLE.mp3','Juno'),data=newCareer()
  assert.equal(a,musicToken('private example','Juno'))
  assert.notEqual(a,musicToken('Private Example','Junox'))
  assert.equal(musicToken('NSRV124 FULL - guest'),"")
  const person={key:'mila',t:3,favorite:'swap'}
  const list=new Listeners({})
  const deck={id:2,is_audible:true,get_title:'Private EXAMPLE.mp3',get_artist:'Juno'}
  for(let n=0;n<40;n++)list.hear(n/10,true,[deck],[])
  rememberFans(data,[person],list,1)
  assert.equal(data.crowdBook.mila.vinyl[0].id,a)
  assert.doesNotMatch(JSON.stringify(data),/Private EXAMPLE|Juno/)
  const restored=loadCareer(JSON.parse(JSON.stringify(data))),next=new Listeners(restored.crowdBook)
  for(let n=0;n<10;n++)assert.deepEqual(next.hear(n/2,true,[{...deck,is_audible:false}],[]),[])
  const live=[]
  for(let n=10;n<40;n++)live.push(...next.hear(n/2,true,[deck],[]))
  assert.equal(live.length,1);assert.equal(live[0].night,1);assert.equal(live[0].kind,'record')
  rememberFans(restored,[{...person,recognized:live[0]}],next,2)
  const other=new Listeners(restored.crowdBook,vinylCode(2))
  assert.equal(other.hear(5,true,[],[{kind:'swap'}])[0]?.kind,'swap')
  assert.equal(restored.crowdBook.mila.recalls,1)
  const unsafe={mila:{visits:1,vinyl:[{id:'sensitive name.wav',night:1}]}}
  assert.deepEqual(readFans(unsafe).mila.vinyl,[])
})
