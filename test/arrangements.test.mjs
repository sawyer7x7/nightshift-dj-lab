import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks} from '../public/club-crate.js'
import {arrangements} from '../public/club-cuts.js'
import {score} from '../public/club-score.js'
import {cutRecord} from '../public/club-press.js'
import {clubVoices} from '../public/club-voices.js'
import {makeTrack,cutId,voices,bassSounds,drumSounds} from '../public/composition.js'
import {instruments} from '../public/studio-instruments.js'
import {notesAt,voiceNote} from '../public/arrange-track.js'
import {boothEdit} from '../public/record-source.js'
import {saveSong,readProject} from '../public/record-files.js'
import {quickVersions} from '../public/draft-tools.js'
import {catalog,acts} from '../public/lineups.js'
import {gigBands,gigChords,gigDrums} from '../public/gig-band.js'
import {press} from '../public/press.js'

const steps=(barCount,events)=>Array.from({length:barCount*16},(_,i)=>events(i)).flat()
const audible=(pcm,label)=>{
  let peak=0
  for(const sample of pcm)peak=Math.max(peak,Math.abs(sample))
  assert.ok(Number.isFinite(peak)&&peak>.004,label+' has invalid or silent audio')
}
test('each original chart has its own entrance, a downbeat and a clean exit',()=>{
  const openings=new Set(),vocals=new Set(),colors=new Set(),voiced=new Set()
  const sound=clubVoices(16000)
  assert.deepEqual(Object.keys(arrangements),tracks.map(t=>t.ref))
  for(const t of tracks){
    const chart=score(t.id),first=chart.filter(e=>e.at<16)
    assert.ok(first.some(e=>e.at===0&&e.name==='kick'))
    const drums=first.filter(e=>e.lane===0).map(e=>[Math.round(e.at*4),e.name])
    openings.add(JSON.stringify(drums))
    if(first.some(e=>e.lane>0))colors.add(t.ref)
    const voice=chart.filter(e=>e.lane===3)
    assert.ok(voice.every(e=>e.at<t.cues.at(-1)))
    vocals.add(JSON.stringify(voice.map(e=>[e.name,Math.round(e.at*4)])))
    for(const note of chart){
      assert.ok(Math.abs(note.pan)<=1&&note.send>=0&&note.send<=1&&note.len>=0,t.ref)
      if(voiced.has(note.name))continue
      voiced.add(note.name)
      audible(sound(note.name,note.midi,note.len),note.name)
    }
    const draft=boothEdit(t)
    const heard=steps(4,i=>notesAt(draft,i))
    assert.equal(heard.some(e=>e.row>=2),colors.has(t.ref),t.ref)
  }
  assert.equal(openings.size,tracks.length)
  assert.equal(colors.size,36)
  assert.ok(vocals.size>=26)
})

test('the cover previews play the intro or the hook on the same grid, with clean tails',()=>{
  for(const id of [2,12,22,29]){
    const clips=['intro','hook'].map(preview=>cutRecord(id,12000,{preview,stems:false}))
    for(const m of clips){
      assert.equal(m.frames,Math.round(24*60*12000/tracks[id].bpm))
      for(const side of [m.left,m.right]){
        audible(side,tracks[id].ref)
        assert.equal(Math.abs(side.at(-1)),0)
      }
    }
    assert.ok(clips[0].left.some((s,i)=>Math.abs(s-clips[1].left[i])>.062))
  }
})

test('every grouped studio instrument and replacement kit is audible, repeatable and round trips',()=>{
  const bank=clubVoices(24000)
  const drum=boothEdit(tracks[12])
  assert.equal(Object.keys(voices).length,39)
  for(const name of Object.keys(instruments)){
    const song=makeTrack({...drum,voice:name})
    const n=voiceNote(song,2)
    const audio=bank(n.inst,n.n,n.sec)
    audible(audio,n.inst)
    assert.equal(audio,bank(n.inst,n.n,n.sec))
    assert.equal(cutId(readProject(saveSong(song)).song),cutId(song))
  }
  for(const [i,bass] of Object.keys(bassSounds).entries()){
    const song=makeTrack({...drum,drum:i,bass})
    const events=steps(2,k=>notesAt(song,128+k,{mask:7}))
    assert.ok(events.some(e=>e.inst==='kick'&&e.n===i))
    assert.ok(events.some(e=>e.inst===bass&&e.row===2))
    for(const e of events)audible(bank(e.inst,e.n,e.sec),drumSounds[i]+' '+e.inst)
    assert.deepEqual(readProject(saveSong(song)).song,song)
  }
  assert.deepEqual(quickVersions(drum).slice(1).map(x=>x.song.parts[0]),[3,19,11,7])
})

test('quick-gig bands have independent downbeats, chord attacks and basses, and respect a breakdown',()=>{
  const colors=new Set(),drums=new Set(),bass=new Set()
  assert.equal(gigBands.length,catalog.length)
  for(const [record,band] of gigBands.entries()){
    const hits=[],notes=[]
    const bank=clubVoices(16000)
    for(let j=0;j<16;j++){
      gigDrums((name,n)=>hits.push([j,name,n]),record,0,j,{})
      gigDrums(name=>assert.notEqual(name,'kick'),record,0,j,{breakdown:true})
      gigChords((name,n)=>notes.push([j,name,n]),record,0,j,[60,64,67,71],false)
    }
    assert.ok(hits.some(([j,name])=>!j&&name==='kick'))
    for(const [,name,n] of hits.concat(notes))audible(bank(name,n,.28),name)
    for(const name of [band.low,band.lead,band.reply])audible(bank(name,name===band.low?36:65,.32),name)
    drums.add(JSON.stringify(hits));colors.add(JSON.stringify(notes));bass.add(band.low)
  }
  for(const set of [colors,drums,bass])assert.equal(set.size,catalog.length)
})

test('current and earlier guest prints share cue positions while changing the band',()=>{
  for(const key of Object.keys(acts)){
    const today=press(key,true,8000),classic=press(key,true,8000,{classic:true})
    for(const k of ['frames','bpm','loopStart','loopEnd'])assert.equal(today[k],classic[k])
    assert.ok(today.left.some((v,i)=>Math.abs(v-classic.left[i])>.12))
    audible(today.right,key);audible(classic.right,key)
  }
})
