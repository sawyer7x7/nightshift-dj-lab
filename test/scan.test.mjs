import test from 'node:test'
import assert from 'node:assert/strict'
import {mpFrame,tagSize,scanFile} from '../public/scan-audio.js'
import {ScanMeter} from '../public/scan-meter.js'
import {cueTracks,readCues,findMoments,brief,exportReview} from '../public/scan-points.js'

const chapters='FILE "C:/unopened/location.mp3" MP3\nPERFORMER "Luna"\nTRACK 01 AUDIO\n TITLE "City"\n INDEX 01 00:00:00\n TRACK 02 AUDIO\n TITLE "Moon"\n PERFORMER "Sol"\n INDEX 00 09:57:17\n INDEX 01 10:01:45'
test('Cue sheets use INDEX 01 at 75 fps and never read or export file references',async()=>{
  const {tracks}=cueTracks(chapters)
  assert.equal(tracks.length,2);assert.equal(tracks[1].t,601.6)
  assert.equal(tracks[1].title,'Sol — Moon')
  assert.equal(tracks[0].title,'Luna — City')
  const utf16=Buffer.from('\ufeff'+chapters,'utf16le')
  assert.deepEqual((await readCues(new Blob([utf16]))).tracks,tracks)
  const out=exportReview('show.mp3',{duration:900},tracks,[{t:6,title:'Watch trim'}],[],[5.5,8.77])
  assert.doesNotMatch(out,/unopened/)
  assert.match(out,/Watch trim/);assert.match(out,/00:08.77/)
  for(const s of [chapters.replace('10:01:45','10:01:75'),chapters.replace('00:00:00','12:00:00'),chapters+'\nFILE "other" WAVE','INDEX 01 02:03:00'])assert.throws(()=>cueTracks(s))
})
test('MP3 frame sizing accepts padded, stereo and half-rate Layer III, skipping valid ID3',()=>{
  assert.deepEqual(mpFrame([255,251,144,0]),{rate:44100,n:1152,bytes:417,channels:2})
  assert.equal(mpFrame([255,251,146,0]).bytes,418)
  assert.deepEqual(mpFrame([255,243,128,192]),{rate:22050,n:576,bytes:208,channels:1})
  assert.equal(mpFrame([255,251,0,0]),null)
  assert.equal(mpFrame([255,251,252,0]),null)
  assert.equal(tagSize(Uint8Array.of(73,68,51,4,0,0,0,0,10,2)),1292)
  assert.throws(()=>tagSize(Uint8Array.of(73,68,51,4,0,0,0,128,0,2)))
})
test('Incremental scan reads WAV chunks, resolves the pulse and locates a quiet interruption at 12 s',async()=>{
  const hz=44100,duration=28,n=duration*hz
  const buffer=Buffer.alloc(44+n*2)
  buffer.write('RIFF');buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16)
  buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(hz,24)
  buffer.writeUInt32LE(hz*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34)
  buffer.write('data',36);buffer.writeUInt32LE(n*2,40)
  for(let i=0;i<n;i++){
    const t=i/hz,a=t>=12&&t<15?0:t%.5<.12?.7:.04
    buffer.writeInt16LE(Math.round(32767*Math.sin(t*2*Math.PI*75)*a),44+i*2)
  }
  const meter=new ScanMeter(hz)
  let last=0,blocks=0
  assert.equal(await scanFile(new Blob([buffer]),(rate,l)=>{assert.equal(rate,hz);meter.push(l);blocks++},v=>{assert(v>=last);last=v}),'PCM WAV')
  const d=meter.finish()
  assert.equal(d.duration,duration);assert.equal(d.energy.length,8*duration)
  assert.ok(blocks>6);assert.equal(last,1)
  assert(Math.abs(brief(d,9).bpm-120)<2)
  assert.equal(brief(d,13).bpm,0)
  assert.equal(findMoments(d).find(q=>q.type==='gap').t,12)
  assert(d.monoRatio>.999)
})
test('Stereo cancellation, silence and partial packets stay bounded without inventing a tempo',()=>{
  for(const v of [0,.15]){
    const sample=new ScanMeter(48000)
    const a=new Float32Array(48000*9+1).fill(v),b=new Float32Array(a.length).fill(-v)
    sample.push(a,b)
    const s=sample.finish()
    assert.equal(s.tempo.some(x=>x>0),false)
    assert.equal(s.energy.length,73)
    assert(s.levels.every(Number.isFinite))
    if(v)assert(s.monoRatio<.001)
    if(!v)assert.equal(findMoments(s).length,0)
    assert(!brief(s,0).word.includes('NaN'))
  }
})
