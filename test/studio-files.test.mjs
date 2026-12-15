import assert from 'node:assert/strict'
import test from 'node:test'
import {Archive,checksum} from '../public/zip-store.js'
import {versions,saveSong,readSong,songFileName,kitGuide,packMB} from '../public/record-files.js'
import {makeTrack,cutId} from '../public/composition.js'
import {studioPair} from '../public/pair-music.js'

test('A portable song reopens the notes and design only, including Unicode and an unfinished hook',()=>{
  const song=makeTrack({title:'Hōkū 🌈 / Side B',guest:'zig',riff:Array(16).fill(-1),shape:4})
  const raw={...song,rep:500,artist:'Test',spins:[1,2],led:false,mystery:{},venue:1,credits:4000}
  const bytes=saveSong(raw)
  assert.deepEqual(readSong(bytes),song)
  assert.equal(JSON.stringify(JSON.parse(bytes).song),JSON.stringify(song))
  assert.equal(songFileName(raw).includes('/'),false)
  assert.notEqual(cutId(song),cutId({...song,guest:''}))
  const obj=JSON.parse(bytes)
  assert.throws(()=>readSong('{}'),/song file/)
  assert.throws(()=>readSong('{'),/song file/)
  assert.throws(()=>readSong('x'.repeat(17000)),/song file/)
  obj.song.riff[0]=55
  assert.throws(()=>readSong(JSON.stringify(obj)),/notes/)
  obj.song.riff[0]=5
  assert.throws(()=>readSong(JSON.stringify(obj)),/code/)
  obj.song=Object.assign({},song,{credits:24,post:'hi'})
  assert.deepEqual(readSong(JSON.stringify(obj)),song)
})
test('Studio pack omits muted parts and prints the correct exercise times for each tempo',()=>{
  const song=makeTrack(),sparse=makeTrack({parts:Array(8).fill(17)})
  assert.deepEqual(versions(song),[0,1,2,3,4,5])
  assert.deepEqual(versions(sparse),[0,1,4,5])
  assert.deepEqual(versions({...sparse,riff:Array(16).fill(-1)}),[0,1,5])
  assert.ok(packMB(sparse)<packMB(song))
  assert.match(kitGuide(song,studioPair(song)),/01:01\.935   A bar 33/)
  const slow=makeTrack({bpm:82})
  assert.match(kitGuide(slow,studioPair(slow)),/02:20\.488   B bar 25/)
})
test('Stored ZIP entries use valid CRC32, lengths, UTF-8 names and matching central directory offsets',async()=>{
  assert.equal(checksum(Buffer.from('123456789')),0xcbf43926)
  const a=new Archive()
  for(const name of ['../file','C:/output','/home','a/./b','a//b','a\\b'])assert.throws(()=>a.add(name,''))
  const rows=[['Release/明るい音.wav',new Uint8Array([0,2,254,191]).buffer],['Stems/Hook.wav',Buffer.from('music')],['Guide.txt','music 🎧']]
  for(const [name,data] of rows)a.add(name,data)
  assert.throws(()=>a.add('Guide.txt',''))
  const bytes=Buffer.from(await a.finish().arrayBuffer())
  let p=0
  const dirs=[]
  for(const [name,data] of rows){
    const body=Buffer.from(data)
    dirs.push(p)
    assert.equal(bytes.readUInt32LE(p),0x04034b50)
    assert.equal(bytes.readUInt16LE(p+6),2048)
    assert.equal(bytes.readUInt32LE(p+14),checksum(body))
    assert.equal(bytes.readUInt32LE(p+18),body.length)
    assert.equal(bytes.readUInt32LE(p+22),body.length)
    const length=bytes.readUInt16LE(p+26)
    assert.equal(bytes.toString('utf8',p+30,p+30+length),name)
    p+=30+length
    assert.deepEqual(bytes.subarray(p,p+body.length),body)
    p+=body.length
  }
  const start=p
  for(let i=0;i<rows.length;i++){
    assert.equal(bytes.readUInt32LE(p),0x02014b50)
    assert.equal(bytes.readUInt32LE(p+42),dirs[i])
    const n=bytes.readUInt16LE(p+28)
    assert.equal(bytes.toString('utf8',p+46,p+46+n),rows[i][0])
    p+=46+n
  }
  assert.equal(bytes.readUInt32LE(p),0x06054b50)
  assert.equal(bytes.readUInt16LE(p+10),rows.length)
  assert.equal(bytes.readUInt32LE(p+12),p-start)
  assert.equal(bytes.readUInt32LE(p+16),start)
  assert.equal(p+22,bytes.length)
})
