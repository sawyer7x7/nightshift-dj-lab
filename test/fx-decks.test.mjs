import assert from 'node:assert/strict'
import {test} from 'node:test'
import {EventEmitter} from 'node:events'
import {DeckReader,readSnapshot} from '../public/deck-link.js'
import {DeckState} from '../public/deckstate.js'
import {createDeckFeed} from '../master.mjs'

function snapshot(parts=true){
  const packet=Buffer.alloc(1776)
  packet.write('NSD1')
  packet.writeUInt32LE(Number(parts),12)
  for(let i=0;i<4;i++){
    const at=16+440*i
    packet.writeUInt32LE(16383,at)
    const values=[i===3?0:1,124.34,435.001,.79,.53,.685,i===1?0:1,.5,.46,.23,.5,.52]
    values.forEach((v,j)=>packet.writeDoubleLE(v,at+8+8*j))
    packet.write('Track '+(i+1)+' 🎧',at+104)
    packet.write('Crème',at+300)
  }
  return packet
}
test('FX deck names are on-air only, valid UTF-8, and separate from optional stem reads',()=>{
  for(const parts of [true,false]){
    const decks=new DeckState()
    const frame=readSnapshot(snapshot(parts),parts)
    for(const m of frame)decks.read(m,1)
    assert.equal(frame.filter(m=>m.deck===4).length,1)
    const selected=decks.active(1)
    assert.equal(selected.length,3)
    assert.deepEqual(decks.silent(1),[4])
    assert.equal(selected[0].get_title,'Track 1 🎧')
    assert.equal(selected[0].get_artist,'Crème')
    assert.equal(selected[0].get_beatpos,435.001)
    assert.equal(selected[1].parts,undefined)
    assert.equal(selected[2].parts?.stemKick?.value,parts?.23:undefined)
    assert.equal(decks.active(2.7).length,0)
  }
})
test('Split packets reassemble, stale snapshots in a burst are skipped, malformed values are dropped',()=>{
  const v=snapshot(),other=snapshot()
  other.write('Changed',120)
  const reader=new DeckReader(true)
  for(let i=0;i<51;i++)assert.equal(reader.push(v.subarray(i,i+1)),null)
  const items=reader.push(Buffer.concat([v.subarray(51),other]))
  assert.equal(items.find(m=>m.field==='get_title').value.slice(0,7),'Changed')
  v.writeDoubleLE(NaN,32)
  v.writeDoubleLE(2,48)
  v.writeDoubleLE(-.27,64+16)
  const clean=readSnapshot(v,true).filter(m=>m.deck===1)
  assert(!clean.some(m=>['get_bpm','volume','stemVoice'].includes(m.field)))
  v.writeUInt32LE(290,8)
  assert.deepEqual(readSnapshot(v,true),[])
  assert.throws(()=>readSnapshot(v,false))
  assert.throws(()=>readSnapshot(v.subarray(1),true))
  v[0]=0
  assert.throws(()=>readSnapshot(v,true))
})
test('Audio permission alone cannot open the separate deck stream',()=>{
  const raw={headers:{'sec-fetch-site':'same-origin','x-nightshift-audio':'1'}}
  class Res extends EventEmitter{
    writeHead(code){this.code=code;this.headersSent=true}
    flushHeaders(){}
    end(){}
  }
  let socket=null
  const feed=createDeckFeed(()=>{
    socket=new EventEmitter()
    socket.destroy=()=>{socket.closed=true}
    socket.write=b=>{socket.bytes=b}
    return socket
  })
  const denied=new Res()
  feed(raw,denied)
  assert.equal(denied.code,403);assert.equal(socket,null)
  for(const parts of [true,false]){
    const req={headers:{'sec-fetch-site':'same-origin','x-nightshift-decks':'1'},url:parts?'/deck-link?parts=1':'/deck-link'}
    const res=new Res(),second=new Res()
    feed(req,res)
    feed(req,second);assert.equal(second.code,409)
    socket.emit('connect')
    assert.equal(socket.bytes,parts?'NSPART1\n':'NSDECK1\n')
    res.emit('close');assert(socket.closed)
  }
})
