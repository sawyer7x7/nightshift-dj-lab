import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {MasterBuffer,Packets} from '../public/master-buffer.js'
import {createFeed} from '../master.mjs'

const block=(first,values,hz=44100)=>{
  const b=Buffer.alloc(16+2*values.length)
  b.write('NSA1');b.writeUInt32LE(hz,4);b.writeUInt32LE(values.length,8);b.writeUInt32LE(first,12)
  values.forEach((v,i)=>b.writeInt16LE(v,16+2*i))
  return b
}
test('Master FX unpacks split and combined little-endian frames without swapping samples',()=>{
  const fixture=Buffer.concat([block(42,[-32768,-42,0,16384]),block(46,[32767,-1,2],48000)])
  for(let size=1;size<=fixture.length;size++){
    const got=[],p=new Packets(data=>got.push(data))
    for(let k=0;k<fixture.length;k+=size)p.push(fixture.subarray(k,k+size))
    assert.equal(p.partial.length,0)
    assert.equal(got[0].first,42);assert.equal(got[1].first,46)
    assert.equal(got[0].hz,44100);assert.equal(got[1].hz,48000)
    assert.deepEqual([...got[0].mono],[-1,-42/32768,0,.5]);assert.deepEqual([...got[1].mono],[32767/32768,-1/32768,2/32768])
  }
})
test('Master FX rejects corrupt and oversize messages before allocation',()=>{
  for(const [field,value] of [[0,0],[4,0],[4,192001],[8,1025],[8,0],[8,0xffffffff]]){
    const b=block(0,[1]);b.writeUInt32LE(value,field)
    assert.throws(()=>new Packets(()=>assert.fail()).push(b),/Invalid master/)
  }
})
test('Master FX waits for a short lead, handles rate changes, sequence wrap, loss and old bursts',()=>{
  const q=new MasterBuffer(48000),out=new Float32Array(128)
  let first=0xfffffc00
  const put=(hz=44100,count=1024,amp=.56)=>{
    q.put({hz,first,mono:new Float32Array(count).fill(amp)})
    first=(first+count)>>>0
  }
  put()
  assert.equal(q.read(out),false)
  put();put();assert.equal(q.read(out),true)
  assert.ok(out.every(v=>Math.abs(v-.56)<.0001))
  first+=1;put()
  assert.equal(q.read(out),false);assert(out.every(v=>v===0))
  put(48000);put(48000);put(48000)
  assert(q.read(out))
  for(let i=0;i<200;i++)put(48000)
  assert(q.tail-q.head<48000*.21)
  for(let i=0;i<90;i++)q.read(out)
  assert(!q.on)
  assert(out.every(v=>v===0))
})
test('Master FX resampling keeps timing over 60 seconds at 44.1 and 48 kHz',()=>{
  for(const hz of [44100,48000,96000]){
    const q=new MasterBuffer(48000),out=new Float32Array(128)
    let sample=0,zeroes=0,old=0,stalls=0
    for(let frame=0;frame<48000*60;frame+=out.length){
      const boundary=frame*hz/48000
      while(sample<=boundary){
        const mono=new Float32Array(512)
        for(let i=0;i<mono.length;i++)mono[i]=.5*Math.sin(2*Math.PI*85*(sample+i)/hz)
        q.put({first:sample,hz,mono});sample+=512
      }
      if(!q.read(out)&&frame>4800)stalls++
      for(const v of out){if(old<=0&&v>0)zeroes++;old=v}
    }
    assert.equal(stalls,0)
    assert(Math.abs(zeroes-85*60)<10)
  }
})
test('The local relay requires explicit opt-in, limits a feed to one reader and tears it down',()=>{
  const req={headers:{'sec-fetch-site':'same-origin','x-nightshift-audio':'1'}}
  class Receiver extends EventEmitter{
    writeHead(code){this.code=code;this.headersSent=true}
    flushHeaders(){}
    write(b){this.last=b;return true}
    end(){this.done=true}
  }
  let peer=null
  const feed=createFeed(()=>{
    peer=new EventEmitter()
    peer.destroy=()=>{peer.destroyed=true}
    peer.write=b=>{peer.hello=b}
    return peer
  })
  for(const headers of [{},{'x-nightshift-audio':'1'},{...req.headers,'sec-fetch-site':'same-site'},{'sec-fetch-site':'same-origin'}]){
    const res=new Receiver();feed({headers},res);assert.equal(res.code,403);assert.equal(peer,null)
  }
  let a=new Receiver(),b=new Receiver()
  feed(req,a);feed(req,b);assert.equal(b.code,409)
  peer.emit('connect');assert.equal(a.code,200);assert.equal(peer.hello,'NSLIVE1\n')
  peer.emit('data','pcm');assert.equal(a.last,'pcm')
  a.emit('close');assert.equal(peer.destroyed,true)
  for(const [code,status] of [['EPERM',403],['EBUSY',409],['ENOENT',503]]){
    a=new Receiver();feed(req,a);peer.emit('error',{code});assert.equal(a.code,status)
  }
  const auto={headers:{...req.headers,'x-nightshift-auto':'1'}}
  a=new Receiver();feed(auto,a);peer.emit('error',{code:'ENOENT'});assert.equal(a.code,204)
  a=new Receiver();feed(auto,a);peer.emit('error',{code:'EPERM'});assert.equal(a.code,403)
  a=new Receiver();feed(auto,a);peer.emit('error',{code:'EBUSY'});assert.equal(a.code,409)
})
