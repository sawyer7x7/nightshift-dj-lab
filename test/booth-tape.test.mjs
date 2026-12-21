import {csvTape,targets,answer,trialWindow,evidence,pickLoop,includeEvent} from '../public/booth-lesson.js'
import {clipFor,clipAudio,evidenceNotes} from '../public/booth-notes.js'
import {exampleShow} from '../public/booth-example.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {BoothTape,saveTape,openTape,getFrame,overview,bytes,fps,capacity} from '../public/booth-tape.js'
import {matchStart,RecordShape} from '../public/booth-match.js'
const music={level:.21,pulse:true,energy:.5,lowShare:.29,peak:.93,thump:.71}
const deck=(id=1,bpm=122)=>({id,get_artist:'A secret artist',get_title:'My private song '+id,get_bpm:bpm,get_beatpos:.42,eq_low:.5,volume:.87})
const d2={...deck(2),get_beatpos:.56,stemReady:true,parts:{stemInstru:{value:.13},stemVoice:{value:0}}}
function feed(q,t,ds=[],s=music,events=[]){
  q.sample(t,t,s,ds,events,122,ds.length?'Deck':'Estimated',.47,t*122/60)
}
const close=(v,n,t=.005)=>assert.ok(Math.abs(n-v)<t,'got '+v+' instead of '+n)
function example(){
  const q=new BoothTape(2,'live')
  for(let i=0;i<=112;i++)feed(q,i*.125,i<24?[deck()]:i<72?[deck(),d2]:[d2],music,i===40?[{controlTime:4.67,kind:'swap'}]:[])
  return q.finish(14,[{t:7.15}])
}
test('desktop jazz solo controls survive an anonymous replay without relabeling the other deck',()=>{
  const q=new BoothTape(2,'club')
  for(let i=0;i<=16;i++)feed(q,i/8,[{...d2,id:1,instrumental:true},d2])
  const tape=openTape(saveTape(q.finish(2)))
  const [a,b]=getFrame(tape,1).decks
  assert.equal(a.instrumental,true);assert.equal(b.instrumental,false)
  assert.equal(a.ready,true);assert.deepEqual(a.parts,b.parts)
  assert.equal(a.parts[0],0);assert.equal(a.song.title,'')
})
test('Recordings keep master, floor, grids and individual stem readings distinct',()=>{
  const q=example(),d=getFrame(q,6.88)
  assert.equal(d.decks.length,2);assert.equal(d.clock,'Deck')
  close(d.moving,.47);close(d.db,20*Math.log10(.21),.15)
  assert.equal(d.decks[0].parts,null);assert.equal(d.decks[1].parts[0],0)
  close(d.decks[1].parts[1],.13);assert.equal(d.decks[1].parts[4],null)
  close(d.diff,.14)
  assert.deepEqual(q.events.map(x=>x.kind),['entry','swap','mark'])
  assert.equal(q.events[1].t,4.67)
  const view=overview(q)
  assert.equal(view.grids,48);assert.equal(view.dual,48);assert.equal(view.stems,89)
})
test('Export defaults to no titles. Rich export needs the names flag. Audio and unrecognized data are never included',()=>{
  const q=example();q.audio='PRIVATE'
  const plain=saveTape(q),full=saveTape(q,true)
  assert.ok(!plain.includes('secret artist'));assert.ok(!plain.includes('private song'));assert.ok(!full.includes('PRIVATE'))
  const redacted=openTape(plain),named=openTape(full)
  assert.deepEqual(named.data,redacted.data)
  assert.equal(getFrame(redacted,5).decks[0].song.artist,'')
  assert.equal(getFrame(named,5).decks[1].song.title,'My private song 2')
  assert.equal(saveTape(redacted,true).includes('private song'),false)
  assert.deepEqual(getFrame(q,0),getFrame(named,0))
})
test('A gap contains no invented measurements. Silence, a lost source and a cue-only deck stay separate',()=>{
  const q=new BoothTape(0,'window')
  feed(q,0,[deck()])
  feed(q,6,[d2],{...music,lost:true})
  feed(q,7,[d2],{...music,pulse:false,level:0})
  feed(q,8,[{...d2,is_audible:false},{...deck(),at:2}])
  const tape=openTape(saveTape(q.finish(8)))
  assert.equal(getFrame(tape,3),null)
  assert.equal(getFrame(tape,6).lost,true)
  assert.equal(getFrame(tape,6).energy,null);assert.equal(getFrame(tape,6).decks.length,0)
  assert.equal(getFrame(tape,7).db,-72)
  assert.equal(getFrame(tape,7).decks.length,0)
  assert.equal(getFrame(tape,8).decks.length,1)
  assert.equal(getFrame(tape,8).decks[0].beat,null)
  assert.deepEqual(tape.events.map(x=>x.kind),['drop','back','entry'])
})
test('All four audible decks fit, a stale grid is blank and an attached file has no inferred controls',()=>{
  const q=new BoothTape(3,'live')
  feed(q,0,[deck(4),deck(2),deck(1),deck(3),deck(4)])
  feed(q,4,[{...deck(1),at:4},{...deck(2),at:3}])
  feed(q,7)
  const part=q.finish(8)
  assert.deepEqual(getFrame(part,0).decks.map(d=>d.id),[1,2,3,4])
  assert.equal(getFrame(part,0).diff,null);assert.equal(getFrame(part,4).diff,null)
  assert.equal(getFrame(part,7).decks.length,0);assert.equal(getFrame(part,7).clock,'Estimated')
})
test('Named controller moves need an open channel. Trim sweeps are coalesced. Raw MIDI is not saved',()=>{
  const q=new BoothTape(7,'live')
  feed(q,1,[deck()])
  const m={deck:1,value:.2,label:'Trim',raw:'IGNORE THIS'}
  q.motion(.3,m,false);q.motion(.35,{...m,monitorOnly:true},true)
  q.motion(.36,{...m,label:'Mystery'},true);q.motion(.4,m,true)
  q.motion(.47,{...m,value:.8},true)
  q.motion(.5,{...m,label:'Crossfader',deck:0},true)
  q.motion(.51,{...m,label:'Vocal stem',value:1},true)
  const body=saveTape(q.finish(2))
  assert.ok(!body.includes('IGNORE THIS'))
  assert.deepEqual(openTape(body).midi,[[.4,0,1,102],[.5,5,0,25],[.51,8,1,127]])
})
test('A bad file is rejected before allocating or presenting arbitrary events',()=>{
  const q=JSON.parse(saveTape(example()))
  for(const delta of [{format:'other'},{version:4},{count:capacity+1},{room:8},{time:'14'},{fps:2},{frames:'?'+q.frames.slice(1)},{events:[{kind:'constructor',deck:1,t:0}]},{midi:[[0,0,7,999]]}]){
    assert.throws(()=>openTape(JSON.stringify({...q,...delta})))
  }
  assert.throws(()=>openTape('abc'));assert.throws(()=>openTape(null))
})
test('The four hour limit stays bounded and the last captured frame is recoverable',()=>{
  const q=new BoothTape(1,'file')
  feed(q,0);feed(q,14400-1/fps);feed(q,15555)
  const summary=q.finish(15555)
  assert.equal(summary.data.length,capacity*bytes)
  assert.ok(summary.clipped)
  const opened=openTape(saveTape(summary))
  assert.equal(opened.time,14400)
  assert.equal(getFrame(opened,14400-.01).clock,'Estimated')
  assert.equal(getFrame(opened,14400),null)
})
const pattern=(n,seed=11)=>{
  let x=seed
  return Float32Array.from({length:n},(_,i)=>{
    x=x*16807%2147483647
    return -16+(i%4===0?6:0)+7*Math.sin(i*.037)+3*Math.cos(i*.195)+12*x/2147483647
  })
}
test('Audio matching handles a quiet lead-in, gain, missing coverage and a cropped recording',()=>{
  const full=pattern(4955),logged=full.map((x,i)=>i%101===0?NaN:x+4+Math.sin(i*1.445))
  const longer=new Float32Array(full.length+79).fill(-72);longer.set(full,79)
  const lead=matchStart(logged,longer),cut=matchStart(logged,full.slice(123))
  assert.equal(lead.ok,true);assert.equal(cut.ok,true)
  close(lead.seconds,79/8,.026);close(cut.seconds,-123/8,.026)
})
test('Repeated grooves, different music, silence and a short clip do not suggest confident offsets',()=>{
  const loop=Float32Array.from({length:500},(_,i)=>[.2,-4,-6,-7][i%4])
  assert.ok(!matchStart(loop,loop).ok)
  assert.ok(!matchStart(pattern(400),pattern(490,344)).ok)
  assert.ok(!matchStart(new Float32Array(400),new Float32Array(400)).ok)
  assert.ok(!matchStart(pattern(400),pattern(70)).ok)
})
test('A block boundary never changes the recording shape. Noninteger eighth-second frames retain the same timing',()=>{
  const rate=44100,frames=rate*5
  const a=new RecordShape(rate),b=new RecordShape(rate)
  const left=Float32Array.from({length:frames},(_,i)=>.29*Math.sin(i*.087))
  a.push(left)
  for(let j=0;j<frames;j+=881)b.push(left.subarray(j,j+881))
  assert.equal(a.finish().length,40);assert.deepEqual(a.finish(),b.finish())
})
test('A clip preserves its sample rate and timing and can only be selected in its recorded range',async()=>{
  const part={t:6,lead:2,title:'Mark',rate:24000,samples:new Int16Array(96000).fill(4000),length:84000}
  assert.equal(clipFor([part],3.999),null)
  assert.equal(clipFor([part],4),part);assert.equal(clipFor([part],7.5),null)
  const f=clipAudio(part)
  assert.equal(f.size,44+84000*4)
  const b=new DataView(await f.arrayBuffer())
  assert.equal(b.getUint32(24,true),24000);assert.equal(b.getInt16(44,true),4000);assert.equal(b.getInt16(46,true),4000)
})
test('Trade places renders an audible example with a long overlap, hook, tags and a real simulated crowd',async()=>{
  const {q,file}=exampleShow(12000)
  assert.ok(q.time>87&&q.time<88)
  close((file.size-44)/4/12000,q.time,.001)
  assert.ok(getFrame(q,33).moving>0)
  assert.ok(evidenceNotes(q,33).some(x=>x.includes('Both low EQs up')))
  assert.ok(!evidenceNotes(q,64).some(x=>x.includes('Both low EQs up')))
  const quiz=targets(q,q.time,0)
  assert.ok(quiz.length>=5)
  const first=quiz[0]
  assert.equal(first.kind,'swap')
  const w=trialWindow(q,first,.54,0,q.time)
  assert.ok(w.a<first.t-2&&w.b>first.t+1)
  assert.match(answer(first,first.t+.04),/quarter second/)
  assert.match(answer(first,first.t-1),/before/)
  const part=pickLoop(q,32,4)
  close(part.b-part.a,8)
  assert.equal(targets(q,1,0).length,0)
  const blob=await file.arrayBuffer(),left=new Float32Array((file.size-44)/4)
  const samples=new Int16Array(blob,44)
  for(let i=0;i<left.length;i++)left[i]=(samples[i*2]+samples[i*2+1])/65536
  const meter=new RecordShape(12000)
  meter.push(left)
  const sync=matchStart(overview(q).level,meter.finish())
  assert.ok(sync.ok);close(sync.seconds,0,.02)
})
test('Keep and retry tags survive a redacted replay. Names remain opt-in for CSV. File time is independent of set time',()=>{
  const q=example()
  q.events.push({kind:'keep',deck:0,t:9},{kind:'retry',deck:0,t:9.2})
  q.songs[0].artist='=Song()'
  q.offset=1.825
  const file=csvTape(q,true,q.offset),safe=csvTape(q,false,q.offset)
  assert.match(file,/'=Song/)
  assert.ok(!safe.includes('My private'))
  assert.ok(safe.includes('"9","10.825","Keep"'))
  const copy=openTape(saveTape(q))
  assert.equal(copy.offset,q.offset)
  assert.equal(copy.events.filter(e=>includeEvent(e,4)).length,3)
  assert.ok(!copy.songs.length)
})
test('No beat or movement values are invented for missing frames or unconfirmed tempo',()=>{
  const q=new BoothTape(2,'file')
  q.sample(.75,1,music,[],[],120,'Listening',0,0)
  q.sample(2,2,{pulse:false,level:0},[],[{kind:'gap'}],120,'Listening',0,0)
  const p=q.finish(4)
  assert.equal(p.events[0].kind,'gap')
  assert.equal(pickLoop(p,.75,4),null)
  assert.equal(getFrame(p,.75).bpm,null)
  assert.equal(evidence(p,1.1).summary,'No reading here')
  assert.equal(evidenceNotes(p,1.1).length,0)
})
test('The matching time stays practical on a one-hour recording with a shifted start',()=>{
  const full=pattern(3600*8,118)
  const cut=full.slice(341)
  const test=matchStart(full,cut)
  assert.equal(test.ok,true)
  close(test.seconds,-341/8,.035)
})
