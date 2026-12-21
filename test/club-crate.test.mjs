import test from 'node:test'
import assert from 'node:assert/strict'
import {crates,tracks,landmark,songName,match} from '../public/club-crate.js'
import {cutRecord,clubWave} from '../public/club-press.js'
import {score} from '../public/club-score.js'
import {createHash} from 'node:crypto'

test('nine original genre crates expose five mixable titles apiece with eight labeled cues',()=>{
  assert.equal(crates.length,9)
  assert.equal(tracks.length,45)
  assert.equal(new Set(tracks.map(t=>t.title)).size,tracks.length)
  for(const [i,group] of crates.entries()){
    const cuts=tracks.filter(t=>t.group===i)
    assert.equal(cuts.length,5)
    assert.equal(new Set(cuts.map(c=>c.bpm)).size,5)
    assert.ok(cuts.every(c=>c.genre===group.genre))
  }
  const motifs=new Set(),scores=new Set()
  for(const song of tracks){
    assert.equal(song.cues.length,8)
    assert.equal(song.cues[0],0)
    assert.ok(song.seconds>120&&song.seconds<185)
    assert.equal(song.beats-song.cues[7],32)
    for(const [i,b]of song.cues.entries()){
      assert.equal(landmark(song,b).i,i)
      assert.ok(i===0||b>song.cues[i-1])
      assert.equal(b%16,0)
    }
    const chart=score(song.id)
    motifs.add(song.motif.join(','))
    scores.add(createHash('sha256').update(JSON.stringify(chart)).digest('hex'))
    assert.deepEqual([...new Set(chart.map(e=>e.lane))].sort(),[0,1,2,3])
    assert.ok(chart.some(e=>e.name==='kick'&&e.at===0))
    assert.ok(chart.every(e=>e.at>=0&&e.at<song.beats&&Number.isFinite(e.midi)&&e.level>0&&e.len>=0))
    assert.ok(chart.some(e=>e.name==='kick'&&e.at>=song.cues[7]))
  }
  assert.equal(scores.size,tracks.length)
  assert.equal(motifs.size,tracks.length)
  const fit=match(tracks[12],tracks[13])
  assert.ok(fit.same&&fit.close)
})

test('full stereo stems, overview data and exported audio agree on the beat grid',()=>{
  const id=12,rate=8000
  const t=tracks[id],s=cutRecord(id,rate)
  assert.equal(s.frames,Math.round(t.seconds*rate))
  assert.equal(s.parts.length,4);assert.equal(s.traces.length,4)
  assert.ok(s.rms>.08&&s.peak<.99)
  for(const [i,p]of s.parts.entries()){
    assert.equal(p.length,s.frames*2)
    assert.equal(s.traces[i].length,t.beats*24)
    assert.ok(s.traces[i].some(level=>level>10))
  }
  const {file,data}=clubWave(id,rate)
  assert.equal(file,songName(t))
  const b=Buffer.from(data)
  assert.equal(b.toString('ascii',0,4),'RIFF')
  const end=44+s.frames*4
  assert.equal(b.toString('ascii',end,end+4),'cue ')
  assert.equal(b.readUInt32LE(end+8),8)
  for(const [i,beat]of t.cues.entries())assert.equal(b.readUInt32LE(end+12+i*24+20),Math.round(beat*60*rate/t.bpm))
  for(let i=0;i<s.frames*2;i+=1219){
    const fromParts=s.parts.reduce((sum,p)=>sum+p[i],0)*s.gain
    assert.ok(Math.abs(b.readInt16LE(44+i*2)-fromParts)<5)
  }
})

test('short local audition begins at the main hook without replacing a deck',()=>{
  const id=28
  const s=cutRecord(id,16000,{stems:false,preview:true})
  assert.equal(s.frames,Math.round(24*60*16000/tracks[id].bpm))
  assert.ok(s.left.some(x=>x>.1)&&s.right.some(x=>x>.1))
  assert.ok(s.left.every(Number.isFinite)&&s.right.every(Number.isFinite))
  assert.ok(s.left.at(-1)===0)
})
