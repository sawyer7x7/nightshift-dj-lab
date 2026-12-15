import test from 'node:test'
import assert from 'node:assert/strict'
import {mixAt,souvenir,printSouvenir} from '../public/souvenir.js'
import {finishMovie} from '../public/video-index.js'

const tour=code=>({code,number:5,artist:'Test name',stops:[3,2,7],shows:[{},{partner:'ren'},{}]})

test('Each campaign renders a three stop stereo track with the first cue on beat zero',()=>{
  for(const [code,bpm] of [118,124,128,160].entries()){
    const {left,right,frames,rate}=souvenir(tour(code),16000)
    assert.equal(frames,Math.round(96*rate*60/bpm))
    assert.equal(Math.abs(left[0]),0)
    assert.equal(Math.abs(right.at(-1)),0)
    const meters=[0,0,0]
    let peak=0,width=0
    for(let i=0;i<frames;i++){
      peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
      width+=Math.abs(left[i]-right[i])
      meters[Math.floor(3*i/frames)]+=left[i]**2
    }
    assert(Math.abs(peak-.864)<.001)
    assert(width/frames>.008)
    assert(meters.every(v=>v/frames>.0003))
  }
})
test('Mix trades lows and releases the kick before the final stop',()=>{
  for(const beat of [0,12,27,30,32,34,53,56,60,64,94]){
    const mix=mixAt(beat)
    assert(mix.a[1]+mix.b[1]<=1.001)
    assert([...mix.a,...mix.b].every(v=>v>=0&&v<=1.1))
  }
  assert(mixAt(60).b[1]<.05)
  assert(mixAt(65).b[1]>.95)
})
test('Game mix WAV supplies three exact sample markers and no personal data',()=>{
  const {file,data}=printSouvenir(tour(1))
  const wave=Buffer.from(data)
  assert.match(file,/124 BPM/)
  assert.equal(wave.readUInt32LE(24),44100)
  assert.equal(wave.readUInt16LE(22),2)
  const cue=44+wave.readUInt32LE(40)
  assert.equal(wave.toString('ascii',cue,cue+4),'cue ')
  assert.equal(wave.readUInt32LE(cue+8),3)
  for(let j=0;j<3;j++)assert.equal(wave.readUInt32LE(cue+32+j*24),Math.round(j*32*60/124*44100))
  assert.equal(wave.includes('Test name'),false)
  assert.throws(()=>souvenir({code:4}))
})
test('Movie finishing preserves unrecognized or already indexed files byte for byte',async()=>{
  const invalid=[[],[0x12,0x45],Array(54).fill(0),[0x1a,0x45,0xdf,0xa3,0xff,0x18,0x53,0x80,0x67,0xff]]
  for(const x of invalid){
    const clip=new Blob([new Uint8Array(x)])
    assert.equal(await finishMovie(clip),clip)
  }
})
test('Streaming export gets a bounded duration and seek offsets at video keyframes only',async()=>{
  const open=[1,255,255,255,255,255,255,255]
  const first=[0x1a,0x45,0xdf,0xa3,0x80,0x18,0x53,0x80,0x67,...open]
  const info=[0x15,0x49,0xa9,0x66,0x87,0x2a,0xd7,0xb1,0x83,15,66,64]
  const tracks=[0x16,0x54,0xae,0x6b,0x88,0xae,0x86,0xd7,0x81,2,0x83,0x81,1]
  const block=(tick,flag)=>[0x1f,0x43,0xb6,0x75,...open,0xe7,0x82,tick,0,0xa3,0x85,129,0,0,128,3,0xa3,0x85,130,0,2,flag,3]
  const raw=new Blob([new Uint8Array([...first,...info,...tracks,...block(0,128),...block(2,0),...block(4,128)])])
  const result=await finishMovie(raw)
  const bytes=Buffer.from(await result.arrayBuffer())
  assert.equal(result.size-raw.size,11+8+2*19)
  assert.equal(bytes.readDoubleBE(first.length+info.length+3),1046)
  const start=first.length+info.length+11+tracks.length
  assert.equal(bytes.readUInt32BE(start),0x1c53bb6b)
  for(const i of [0,1]){
    const pos=bytes.readUInt32BE(start+8+i*19+15)+first.length
    assert.equal(bytes.readUInt32BE(pos),0x1f43b675)
    assert.equal(bytes[pos+14],4*i)
  }
  assert.equal(await finishMovie(result),result)
})
