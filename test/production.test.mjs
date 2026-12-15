import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer} from '../public/career.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {cutDemo,loadedSong,updateArtwork} from '../public/label.js'
import {makeTrack,genres,voices,bandmates,cutId,changeGenre,pitchText,demoError,cueText,musicAdvice} from '../public/composition.js'
import {notesAt,rootNote} from '../public/arrange-track.js'
import {printFile} from '../public/single-print.js'
import {maskAt,recordOnAir} from '../public/sleeve-show.js'
import {panelShape} from '../public/video-wall.js'
import {studioPair,pairRequest,pairFromMessage,practiceName,practiceMaster} from '../public/pair-music.js'
import {renderBlend,examples} from '../public/crate-example.js'
import {reduce} from '../public/crate-match.js'
import {checkpoint,targets} from '../public/crate-grade.js'
import {diagnose} from '../public/crate-read.js'

test('The draft is a playable minor scale, including the flat keys and octave',()=>{
  assert.equal(pitchText(0,5),'A♭')
  assert.equal(pitchText(3,5),'C♭')
  for(let k=0;k<12;k++){
    const pitches=Array.from({length:8},(_,i)=>pitchText(k,i))
    assert.equal(new Set(pitches.slice(0,7).map(p=>p[0])).size,7)
    assert.equal(pitches.at(-1),pitches[0]+' ↑')
    for(let genre=0;genre<genres.length;genre++)for(let b=0;b<8;b++){
      const {note}=rootNote(makeTrack({genre,key:k}),b)
      assert.ok(note>=28&&note<=42)
    }
  }
})
test('Genre follows defaults while retaining the producer’s own melody and arrangement',()=>{
  const base=makeTrack({title:'Deep Corner'})
  const disco=changeGenre(base,1)
  assert.deepEqual(disco.riff,genres[1].riff)
  assert.equal(disco.bpm,118)
  disco.riff[0]=6;disco.parts[0]=11
  const garage=changeGenre(disco,2)
  assert.deepEqual(garage.parts,disco.parts)
  assert.deepEqual(garage.riff,disco.riff)
  assert.equal(garage.title,base.title)
  assert.notEqual(cutId(disco),cutId(garage))
  assert.notEqual(cutId(base),cutId({...base,guest:'ren'}))
  assert.equal(cutId(base),cutId({...base,shape:3,title:'Glide',palette:4}))
  assert.match(demoError(makeTrack({parts:[0]})),/silent/)
  assert.match(demoError(makeTrack({riff:Array(16).fill(-1)})),/note/)
  assert.match(demoError(makeTrack({parts:Array(8).fill(18),guest:'zig'})),/Reply/)
  assert.equal(demoError(garage),'')
  assert.match(musicAdvice(base).join(' '),/bar 17/)
  assert.match(cueText(base),/Bar 57   Outro/)
})
test('All six arrangements respect the step masks and give every active lane an audible event',()=>{
  const covered=new Set()
  for(let genre=0;genre<genres.length;genre++){
    const song=makeTrack({genre,guest:['',...Object.keys(bandmates)][genre%4]})
    assert.equal(demoError(song),'')
    for(let k=0;k<8;k++){
      let rows=0
      for(let i=0;i<128;i++)for(const e of notesAt(song,k*128+i)){
        rows|=1<<e.row
        assert.ok(Number.isFinite(e.n)&&e.gain>0&&e.at>=0&&e.at<15/song.bpm&&Math.abs(e.pan)<1)
        if(e.inst==='kick'&&i===0)assert.equal(e.at,0)
        covered.add(e.row)
      }
      assert.equal(rows,song.parts[k])
    }
    assert.deepEqual(notesAt(song,0,{mask:0}),[])
  }
  assert.equal(covered.size,6)
  for(const voice of Object.keys(voices)){
    const song=makeTrack({voice})
    assert.equal(notesAt(song,0,{mask:16})[0].inst,voice)
  }
})
test('WAVs share all cue samples, length and gain. Stems and instrumental reconstruct the same record',()=>{
  const song={...makeTrack({genre:2,guest:'zig',key:3,title:'Top / Cut'}),artist:'DJ Sun'}
  const rate=12000,frames=Math.round(256*rate*60/song.bpm),end=44+4*frames
  const mixes=Array.from({length:6},(_,k)=>{
    const {file,data}=printFile(song,k,rate)
    assert.equal(file.includes('/'),false)
    assert.ok(file.startsWith(cutId(song)))
    const w=Buffer.from(data)
    assert.equal(w.toString('ascii',0,4),'RIFF')
    assert.equal(w.readUInt32LE(4),w.length-8)
    assert.equal(w.readUInt16LE(22),2)
    assert.equal(w.readUInt32LE(24),rate)
    assert.equal(w.readUInt32LE(40),frames*4)
    assert.equal(w.toString('ascii',end,end+4),'cue ')
    assert.equal(w.readUInt32LE(end+8),8)
    for(let i=0;i<8;i++)assert.equal(w.readUInt32LE(end+32+24*i),Math.round(32*i*60*rate/song.bpm))
    assert.ok(w.toString('ascii',end+204).includes(cutId(song)))
    const samples=new Int16Array(data,44,frames*2)
    assert.equal(samples.at(-1),0)
    return samples
  })
  const [full,a,b,c,d,inst]=mixes,highest=mixes.map(()=>0)
  let diff=0,other=0,width=0
  for(let i=0;i<full.length;i++){
    diff=Math.max(diff,Math.abs(full[i]-a[i]-b[i]-c[i]-d[i]))
    other=Math.max(other,Math.abs(full[i]-inst[i]-d[i]))
    width+=Math.abs(full[i]-full[i^1])
    for(let j=0;j<mixes.length;j++)highest[j]=Math.max(highest[j],Math.abs(mixes[j][i]))
  }
  assert.ok(diff<=2&&other<=1)
  assert.ok(highest.every(v=>v>500&&v<29200))
  assert.ok(width>full.length*10)
  assert.throws(()=>printFile(song,6,rate),/stem/)
})
test('Artwork and LED opt-out survive a reload. Released artwork stays fixed',()=>{
  const s=newCareer(),r=cutDemo(s).record
  Object.assign(s.label.draft,{title:'Soft Keys',shape:5,palette:1})
  assert.ok(updateArtwork(s))
  assert.equal(r.shape,5);assert.equal(r.title,'Soft Keys')
  r.led=false;r.trained=true
  const saved=loadedSong(parseSave(exportSave(s)))
  assert.equal(saved.trained,true);assert.equal(saved.led,false)
  assert.equal(saved.palette,1)
  r.issue=3;s.label.draft.title='Late title'
  assert.equal(updateArtwork(s),false)
  assert.equal(r.title,'Soft Keys')
})
test('The stage feature respects guest time, air status, signal, volume and individual opt-out',()=>{
  const s=newCareer(),a=cutDemo(s).record
  s.label.draft.key=2
  const b=cutDemo(s).record
  const ds=[a,b].map((song,i)=>({get_title:song.id,is_audible:true,volume:.25+i*.5}))
  const live={live:true}
  assert.equal(recordOnAir(s,live,ds,true),b)
  assert.equal(recordOnAir(s,live,ds,false),null)
  assert.equal(recordOnAir(s,{...live,waiting:true},ds,true),null)
  ds[1].volume=0
  assert.equal(recordOnAir(s,live,ds,true),a)
  ds[0].is_audible=false
  assert.equal(recordOnAir(s,live,ds,true),null)
  const q={game:{single:b}}
  assert.equal(recordOnAir(s,q,[],true),b)
  assert.equal(recordOnAir(s,{...q,warmup:true},[],true),null)
  b.led=false
  assert.equal(recordOnAir(s,q,[],true),null)
  assert.equal(maskAt(-1),0)
  assert.equal(maskAt(0),0)
  assert.equal(maskAt(4),1)
  assert.equal(maskAt(16),0)
  assert.equal(maskAt(64+8),1)
  assert.ok(maskAt(1,true)<maskAt(1))
})
test('The festival wings, booth, bar and club retain the aspect ratio of the complete wall feed',()=>{
  for(const [w,h,turn] of [[3.6,7.7,-1],[3.6,7.7,1],[3.15,.806,0],[5.5,3.14,0],[9.4,4.71,0]]){
    const geom=panelShape(w,h,672/256,turn),p=geom.getAttribute('position'),u=geom.getAttribute('uv')
    const len=(a,b)=>Math.hypot(p.getX(a)-p.getX(b),p.getY(a)-p.getY(b))
    assert.ok(Math.abs(len(1,0)/len(2,1)-672/256)<1e-5)
    assert.deepEqual([...u.array.slice(0,8)],[0,0,1,0,1,1,0,1])
    assert.ok(u.array.every(v=>v>=0&&v<=1))
    for(let i=0;i<p.count;i++)assert.ok(Math.abs(p.getX(i))<w/2+.001&&Math.abs(p.getY(i))<h/2+.001)
    geom.dispose()
  }
})
for(const tempo of [82,124])test('The personal exercise at '+tempo+' BPM matches real audio independently of release metadata',()=>{
  const song=makeTrack({title:'Sideways',bpm:tempo,guest:'ren',genre:tempo===82?3:0})
  const pair=studioPair(song),rate=16000
  assert.deepEqual(pairFromMessage(pairRequest(pair)),pair)
  assert.equal(pair.reference,cutId(song))
  for(const side of [0,1])assert.doesNotMatch(practiceName(pair,side),/NSLP/)
  const music=[0,1].map(side=>practiceMaster(pair,side,rate))
  const refs=music.map(m=>reduce(m.left,m.right,rate))
  for(const key of ['aligned','late','both']){
    const audio=renderBlend(pair,music,examples[key])
    const row=checkpoint(pair,diagnose(reduce(audio,null,rate),refs,pair))
    assert.ok(row)
    assert.equal(row.phrase,0)
    assert.ok(Math.abs(row.ms-(key==='late'?75:0))<=5)
    assert.equal(row.lows,key==='both'?'both':'clear')
    assert.deepEqual(targets(row),[true,key!=='late',key!=='both'])
  }
})
