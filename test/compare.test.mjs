import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseCue,timecode,excerpt,alignedLevels,listenOrder,waveHeader,pcmChannels,envelope} from '../public/compare-model.js'
import {cutSource,localSong} from '../public/compare-player.js'
import {readLog} from '../public/logbook.js'

test('cue points retain milliseconds even on long recordings',()=>{
  for(const t of [0,1.275,3001.04,6590,36000.001])assert.equal(parseCue(timecode(t)),t)
  assert.equal(parseCue('1:15:14.900'),4514.9)
  for(const t of ['2:70','-2',':','1:0:0:0','1t','','Infinity','1.2.3','2:3:4:5'])assert.equal(parseCue(t),null)
  const r=readLog([{type:'file',room:2,focus:'bass',seconds:125,ratings:[1,2,3,4],markers:[4.4332,71.5788,155]}])
  assert.deepEqual(r[0].markers,[4.433,71.579,125])
})
test('blind tests have equal excerpt lengths, bounded near both ends and limited to 48 seconds',()=>{
  const q=duration=>({duration})
  const slots=[{source:q(44),at:1},{source:q(7.5),at:7}]
  const [a,b]=excerpt(slots,12)
  assert.equal(a.start,0);assert.equal(b.end,7.5);assert.equal(a.length,b.length)
  assert.equal(excerpt([{source:q(6120),at:199}],75)[0].length,48)
  assert.equal(excerpt([{source:q(6120),at:199}],12)[0].start,194)
  assert.equal(excerpt([{source:null}],12)[0],null)
  assert.deepEqual(listenOrder(true,()=>.1),[1,0]);assert.deepEqual(listenOrder(false,()=>.1),[0,1])
})
test('RMS matching only attenuates the louder excerpt and stays off for unreliable signal',()=>{
  assert.deepEqual(alignedLevels(.3,.6),[1,.5])
  assert.deepEqual(alignedLevels(.25,.0625),[.25,1])
  for(const s of [null,NaN,0,.000023,-1,Infinity])assert.equal(alignedLevels(s,.13),null)
  const shape=envelope([Float32Array.from([-1,1,1,-1]),new Float32Array(4)],2)
  assert.ok(Math.abs(shape.rms-Math.SQRT1_2)<.00001)
  assert.deepEqual(Array.from(shape.bars),[1,1])
})
test('WAV clips use bounded slices, support padded metadata and preserve signed samples',async()=>{
  const bytes=new Uint8Array(54+32000),v=new DataView(bytes.buffer)
  function label(i,s){bytes.set(new TextEncoder().encode(s),i)}
  label(0,'RIFF');v.setUint32(4,bytes.length-8,true);label(8,'WAVEJUNK');v.setUint32(16,1,true)
  label(22,'fmt ');v.setUint32(26,16,true);v.setUint16(30,1,true);v.setUint16(32,1,true)
  v.setUint32(34,8000,true);v.setUint16(42,2,true);v.setUint16(44,16,true);label(46,'data');v.setUint32(50,32000,true)
  for(let i=54;i<bytes.length;i+=2)v.setInt16(i,-16384,true)
  const file=new Blob([bytes])
  const source=await localSong(file)
  assert.equal(source.duration,2)
  const cut=await cutSource(source,{start:.5,end:1})
  assert.equal(cut.pcm[0].length,4000)
  assert.equal(cut.rms,.5)
  assert.equal(waveHeader(bytes.buffer.slice(0,51),bytes.length),null)
  v.setUint16(42,5,true);assert.equal(waveHeader(bytes.buffer,bytes.length),null)
  assert.equal(waveHeader(new ArrayBuffer(44),44),null)
  const values=pcmChannels(Uint8Array.from([0,0,128,0,0,64]).buffer,{bits:24,channels:2,format:1,stride:6})
  assert.deepEqual(values.map(ch=>ch[0]),[-1,.5])
})
test('a temporary clip can be compared without changing its contents',async()=>{
  const samples=Int16Array.from([-1600,0,16384,-8192,3])
  const cut=await cutSource({clip:{samples,rate:4,length:4}},{start:.5,end:1})
  assert.deepEqual(Array.from(cut.pcm[0]),[.5,-.25])
  cut.pcm[0].fill(0)
  assert.equal(samples[2],16384)
})
