import test from 'node:test'
import assert from 'node:assert/strict'
import {feedKind,flxRecordings,findVirtualDJ} from '../public/virtual-dj.js'
import {SoundStart} from '../public/downbeat.js'

const endpoint=(deviceId='usb',label='Microphone (2- DDJ-FLX10)',kind='audioinput')=>({kind,deviceId,label})
const fixture=()=>{
  const controller=new AbortController()
  const calls=[]
  const track={readyState:'live',stop(){this.readyState='ended'},getSettings:()=>({deviceId:'usb'})}
  const stream={getTracks:()=>[track],getAudioTracks:()=>[track]}
  const media={enumerateDevices:async()=>[endpoint()],getUserMedia:async req=>{calls.push(req);return stream}}
  const options={media,signal:controller.signal,master:async()=>null,wait:state=>assert.fail(state)}
  return {controller,calls,track,stream,options}
}

test('VirtualDJ uses live gig rules. Manual sources retain their own selection',()=>{
  assert.equal(feedKind('vdj'),'live')
  for(const src of ['club','live','window','arcade','file','demo'])assert.equal(feedKind(src),src)
})

test('Windows controller labels work, but aliases, unrelated devices, outputs and cue buses are skipped',()=>{
  const reject=[endpoint('default'),endpoint('communications'),endpoint(''),endpoint('xy','DDJ-FLX10','audiooutput'),
    endpoint('real','Microphone'),endpoint('5','DDJ-FLX4'),endpoint('h','DDJ-FLX100'),
    endpoint('q','DDJ FLX10 Headphones'),endpoint('c','Cue (FLX10)'),endpoint('x','LINE IN DDJ-FLX10')]
  assert.deepEqual(flxRecordings(reject),[])
  assert.deepEqual(flxRecordings([...reject,endpoint(),endpoint(),endpoint('2','REC OUT / FLX-10')]).map(d=>d.deviceId),['usb','2'])
})

test('Active Master FX goes straight to audio with no device or permission requests',async()=>{
  const {options,calls}=fixture()
  const reader={}
  const route=await findVirtualDJ({...options,master:async (sig,auto)=>{
    assert.equal(sig,options.signal);assert.equal(auto,true);return reader
  },media:{enumerateDevices(){calls.push('scan')}},allow(){calls.push('ask')}})
  assert.equal(route.reader,reader)
  assert.deepEqual(calls,[])
})

test('USB discovery can request permission before opening only the matching recording input',async()=>{
  const {options,stream,calls}=fixture()
  let granted=false
  options.allow=async()=>{calls.push('allow');return granted=true}
  options.media.enumerateDevices=async()=>granted?[endpoint('default'),endpoint('other','Webcam'),endpoint()]:[endpoint('','')]
  const route=await findVirtualDJ(options)
  assert.equal(route.stream,stream)
  assert.deepEqual(calls,['allow',{audio:{deviceId:{exact:'usb'},echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:{ideal:2}}}])
})

test('Hot plugging a controller while armed works without another Start or microphone fallback',async()=>{
  const {options,stream,calls}=fixture()
  let usb=false
  options.media.enumerateDevices=async()=>usb?[endpoint()]:[endpoint('mic','Realtek')]
  options.wait=async state=>{assert.equal(state,'missing');assert.deepEqual(calls,[]);usb=true;return 'devices'}
  const route=await findVirtualDJ(options)
  assert.equal(route.stream,stream)
  assert.equal(calls.length,1)
})

test('Multiple controllers, hidden labels and no controller never guess an input. A late FX link can still start',async()=>{
  for(const [list,expected] of [[[endpoint(),endpoint('second')],'multiple'],[[endpoint('','')],'private'],[[endpoint('pc','Built-in microphone')],'missing']]){
    const {options,calls}=fixture()
    let link=null
    options.media.enumerateDevices=async()=>list
    options.wait=async state=>{assert.equal(state,expected);link={};return 'timer'}
    options.master=async()=>link
    assert.equal((await findVirtualDJ(options)).reader,link)
    assert.deepEqual(calls,[])
  }
})

test('A denial or busy device is never automatically prompted or reopened on a timer',async()=>{
  for(const failure of ['denied','busy']){
    const {options,stream}=fixture()
    let prompts=0,attempts=0,checks=0,allowed=false
    options.allow=async()=>{prompts++;return allowed=failure==='busy'||checks===2}
    options.media.enumerateDevices=async()=>allowed?[endpoint()]:[]
    options.media.getUserMedia=async()=>{
      attempts++
      if(failure==='busy'&&attempts===1)throw new DOMException('busy','NotReadableError')
      return stream
    }
    options.wait=async state=>{
      assert.equal(state,failure)
      assert.equal(attempts,failure==='denied'?0:1)
      assert.equal(prompts,1)
      return ++checks===1?'timer':'retry'
    }
    assert.equal((await findVirtualDJ(options)).stream,stream)
    assert.equal(prompts,failure==='denied'?2:1)
  }
})

test('Cancel releases a stream that arrives late, and a mismatched device is never used',async()=>{
  const {options,stream,track,controller}=fixture()
  let deliver
  const requested=new Promise(resolve=>{options.media.getUserMedia=()=>new Promise(done=>{deliver=done;resolve()})})
  const route=findVirtualDJ(options)
  await requested
  controller.abort()
  await assert.rejects(route,{name:'AbortError'})
  deliver(stream);await Promise.resolve()
  assert.equal(track.readyState,'ended')
  const f=fixture()
  f.track.getSettings=()=>({deviceId:'default'})
  f.options.wait=async state=>{assert.equal(state,'busy');f.controller.abort()}
  await assert.rejects(findVirtualDJ(f.options),{name:'AbortError'})
  assert.equal(f.track.readyState,'ended')
})

test('Cancelling discovery ignores stale permission responses and closes late FX readers',async()=>{
  for(const ms of ['controller','effect']){
    const {options,controller,calls}=fixture()
    let stopped=false
    options.media.enumerateDevices=async()=>[]
    if(ms==='controller')options.allow=async()=>{controller.abort();return true}
    else options.master=async()=>{controller.abort();return {cancel:async()=>{stopped=true}}}
    await assert.rejects(findVirtualDJ(options),{name:'AbortError'})
    assert.equal(stopped,ms==='effect')
    assert.deepEqual(calls,[])
  }
})

test('Standby ignores controls, quiet cue, missed samples and a brief pop. Only the first sustained sound starts the clock',()=>{
  const gate=new SoundStart()
  for(let i=0;i<900;i++)assert.equal(gate.read({level:0,pulse:false,bpm:125,play:true},.1),false)
  const music={level:.11,pulse:true}
  assert.equal(gate.read(music,.12),false)
  for(let i=0;i<70;i++)assert.equal(gate.read({level:.0005,pulse:true},.02),false)
  for(let i=0;i<4;i++)assert.equal(gate.read(music,.1),false)
  assert.equal(gate.read({...music,lost:true},.1),false)
  for(let i=0;i<4;i++)assert.equal(gate.read(music,.1),false)
  assert.equal(gate.read(music,.1),true)
  assert.equal(gate.read({level:0,pulse:false},.1),true)
})
