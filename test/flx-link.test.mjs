import test from 'node:test'
import assert from 'node:assert/strict'
import {flxLink,flxPorts,midiSupport} from '../public/flx-link.js'

const settle=()=>new Promise(done=>setImmediate(done))
function setup(){
  const bus={inputs:new Map(),get outputs(){throw Error('No MIDI output access')}}
  const states=[],motions=[],notes=[],calls=[]
  const grant={state:'granted'}
  const nav={requestMIDIAccess:async args=>{calls.push(args);return bus},permissions:{query:async()=>grant}}
  const page={}
  const link=flxLink({nav,page,state:s=>states.push(s),motion:m=>motions.push(m),note:n=>notes.push(n)})
  const changed=port=>bus.onstatechange?.({port})
  function plug(name='DDJ-FLX10',id='A'){
    const p={
      id,name,state:'connected',type:'input',connection:'closed',opens:0,
      async open(){
        this.opens++
        if(this.busy)throw new DOMException('in use','InvalidAccessError')
        this.connection='open';changed(this)
      },
      async close(){this.connection='closed';changed(this)},
      remove(){this.state='disconnected';bus.inputs.delete(id);changed(this)},
      send(...args){this.onmidimessage?.({data:new Uint8Array(args)})}
    }
    bus.inputs.set(id,p);changed(p)
    return p
  }
  return {link,plug,nav,page,bus,grant,states,motions,notes,calls,last:()=>states.at(-1)}
}

test('requesting MIDI is user initiated and denial can be retried with ordinary messages only',async()=>{
  const {link,nav,last,calls,states}=setup()
  assert.equal(states.length+calls.length,0)
  const success=nav.requestMIDIAccess
  nav.requestMIDIAccess=()=>Promise.reject(new DOMException('blocked','NotAllowedError'))
  await link.start()
  assert.equal(last().phase,'denied');assert.ok(!last().access&&!link.connected())
  nav.requestMIDIAccess=success
  const started=link.start()
  assert.deepEqual(calls,[{sysex:false}])
  await started
  assert.ok(last().access);assert.equal(last().phase,'waiting')
  await link.start();await link.scan()
  assert.equal(calls.length,1)
})

test('no hardware calls for unsupported or policy-blocked sessions, and service errors are distinct',async()=>{
  const {link,nav,page,calls,last}=setup()
  assert.equal(midiSupport({},{}),'unsupported')
  page.featurePolicy={allowsFeature:()=>false}
  await link.start();assert.equal(last().phase,'blocked');assert.equal(calls.length,0)
  delete page.featurePolicy
  nav.requestMIDIAccess=async()=>{throw Error('service failed')}
  await link.start();assert.equal(last().phase,'error')
  delete nav.requestMIDIAccess
  await link.start();assert.equal(last().phase,'unsupported')
})

test('the main FLX10 port wins over auxiliary inputs, and unrelated devices never open',async()=>{
  const {link,plug,bus,last}=setup()
  const extra=plug('MIDIIN2 (DDJ-FLX10)','2'),normal=plug('Pioneer DJ DDJ-FLX10','1')
  const ignore=[plug('DDJ-FLX4','3'),plug('DDJ-FLX100','4'),plug('Synth','5'),plug('FLX10','6')]
  ignore[3].type='output'
  assert.deepEqual(flxPorts(bus),[normal,extra])
  await link.start()
  assert.equal(last().port,normal);assert.ok(link.connected())
  assert.equal(extra.opens,0)
  await link.scan('2')
  assert.equal(normal.connection,'closed');assert.equal(extra.connection,'open')
  assert.ok(ignore.every(p=>p.opens===0))
  link.stop();assert.equal(extra.connection,'closed');assert.equal(bus.onstatechange,null)
  assert.equal(plug('DDJ FLX10','7').opens,0)
})

test('hot plug, faders and buttons, reconnect, stale events and permission revocation',async()=>{
  const {link,plug,notes,motions,calls,grant,last}=setup()
  await link.start()
  assert.equal(last().phase,'waiting')
  const first=plug('AlphaTheta DDJ FLX10')
  await settle();assert.equal(last().phase,'connected')
  first.send(176,19,81);first.send(176,51,124);first.send(145,60,127)
  assert.equal(notes[0].id,'2/60');assert.equal(motions[1].bits,14)
  const late=first.onmidimessage
  first.remove()
  assert.equal(last().phase,'waiting');assert.equal(first.onmidimessage,null)
  assert.ok(last().access&&!link.connected())
  const second=plug('FLX10')
  await settle();assert.ok(link.connected());assert.equal(calls.length,1)
  late({data:[176,19,90]});second.send(176,51,124)
  assert.equal(motions.length,2)
  second.send(176,19,0);assert.equal(motions.at(-1).value,0)
  grant.state='denied';grant.onchange()
  assert.equal(second.connection,'closed');assert.equal(last().phase,'denied')
  assert.equal(grant.onchange,null)
  second.send(176,19,92);assert.equal(motions.length,3)
})

test('busy input does not repeatedly reopen or claim a signal, and Rescan recovers',async()=>{
  const {link,plug,last}=setup()
  const p=plug();p.busy=true
  await link.start();await settle()
  assert.equal(last().phase,'busy');assert.equal(p.opens,1)
  assert.ok(last().access&&!link.connected())
  p.busy=false;await link.scan()
  assert.equal(p.opens,2);assert.equal(last().phase,'connected')
  link.stop()
})

test('stop cancels both pending access and a pending port open, even after another attempt',async()=>{
  const {nav,bus,link,plug,last,motions}=setup()
  const request=nav.requestMIDIAccess
  let reply,opened
  nav.requestMIDIAccess=()=>new Promise(resolve=>reply=resolve)
  const initial=link.start()
  link.stop();reply(bus);await initial
  assert.equal(last().phase,'idle');assert.ok(!bus.onstatechange)
  nav.requestMIDIAccess=request
  const first=plug()
  first.open=()=>new Promise(resolve=>opened=()=>{first.connection='open';resolve()})
  const attempt=link.start()
  await settle();assert.equal(last().phase,'opening')
  link.stop();first.remove()
  const next=plug('DDJ-FLX10','B')
  await link.start()
  opened();await attempt
  assert.equal(first.connection,'closed');assert.equal(next.connection,'open')
  assert.equal(last().port,next);assert.ok(link.connected())
  first.send(176,19,33);next.send(176,19,127);assert.equal(motions.length,1)
  assert.equal(motions[0].value,1)
})
