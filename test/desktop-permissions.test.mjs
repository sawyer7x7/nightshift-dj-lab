import test from 'node:test'
import assert from 'node:assert/strict'
import {devicePermissions} from '../desktop-permissions.mjs'

const origin='http://127.0.0.1:48283',here=origin+'/',elsewhere='http://127.0.0.1:48383/'
function harness(ask){
  const main={url:here,isDestroyed(){return !!this.closed},getURL(){return this.url}}
  const trusted=(contents,address)=>contents===main&&new URL(address).origin===origin
  let check,request
  const prompts=[]
  const ses={setPermissionCheckHandler:f=>check=f,setPermissionRequestHandler:f=>request=f}
  const permitInput=devicePermissions(ses,trusted,async kind=>{prompts.push(kind);return ask(kind)})
  main.mainFrame={url:here}
  return {prompts,main,permitInput,
    check:(kind,c=main,url=origin,opts={})=>check(c,kind,url,opts),
    request:(kind,details={},c=main)=>new Promise(resolve=>request(c,kind,resolve,{requestingUrl:here,isMainFrame:true,...details}))
  }
}

test('both Electron MIDI request names reach the opt-in prompt, including after a denial',async()=>{
  for(const kind of ['midi','midiSysex']){
    let allow=false
    const h=harness(()=>allow)
    assert.equal(h.check('midi'),false)
    assert.equal(await h.request(kind),false)
    assert.equal(h.check('midi'),false)
    allow=true
    assert.ok(await h.request(kind))
    assert.deepEqual(h.prompts,['midi','midi'])
    assert.ok(h.check('midi'))
    assert.equal(h.check('midiSysex'),false)
    assert.equal(h.check('media'),false)
    assert.ok(await h.request('midi'))
    assert.equal(h.prompts.length,2)
    allow=false
    assert.equal(await h.request('midiSysex'),false)
    assert.equal(h.prompts.length,3)
    assert.equal(harness(()=>true).check('midi'),false)
  }
})

test('other windows, origins, iframes and unrelated capabilities cannot reuse a MIDI grant',async()=>{
  const h=harness(()=>true)
  assert.ok(await h.request('midiSysex'))
  const stage={...h.main}
  for(const k of ['midi','midiSysex']){
    assert.equal(h.check(k,stage),false)
    assert.equal(await h.request(k,{},stage),false)
    assert.equal(await h.request(k,{},null),false)
    assert.equal(h.check(k,h.main,elsewhere),false)
    for(const opts of [{requestingUrl:elsewhere},{isMainFrame:false},{embeddingOrigin:elsewhere}]){
      assert.equal(await h.request(k,opts),false)
      assert.equal(h.check(k,h.main,here,opts),false)
    }
  }
  for(const kind of ['hid','usb','serial','geolocation','display-capture','media','notifications']){
    assert.equal(await h.request(kind),false)
  }
  assert.deepEqual(h.prompts,['midi'])
})

test('the grant fails closed after navigation, window closure or a failed native dialog',async()=>{
  for(const next of [m=>m.closed=true,m=>m.url=elsewhere,()=>{throw Error('dialog closed')}]){
    const h=harness(()=>{next(h.main);return true})
    assert.equal(await h.request('midiSysex'),false)
    assert.equal(h.check('midi'),false)
  }
})

test('local audio keeps its own prompt, and video and mixed requests stay blocked',async()=>{
  const h=harness(k=>k==='audio')
  assert.ok(await h.request('fullscreen'))
  assert.ok(h.check('clipboard-sanitized-write'))
  assert.equal(await h.request('media',{mediaTypes:['video','audio']}),false)
  assert.ok(await h.request('media',{mediaTypes:['audio']}))
  assert.ok(h.check('media',h.main,here,{mediaType:'audio'}))
  assert.equal(h.check('media',h.main,here,{mediaType:'video'}),false)
  assert.equal(await h.request('media',{mediaTypes:['video']}),false)
  assert.equal(await h.request('midiSysex'),false)
  assert.deepEqual(h.prompts,['audio','midi'])
})

test('FLX10 discovery prompts only the local main frame and never grants camera or MIDI permission',async()=>{
  let allow=false
  const h=harness(k=>allow&&k==='flx'),sender=h.main,senderFrame=sender.mainFrame
  const other={...sender,mainFrame:{url:here}}
  for(const bad of [{},{sender},{sender,senderFrame:{url:here}},{sender:other,senderFrame:other.mainFrame}]){
    assert.equal(await h.permitInput(bad),false)
  }
  senderFrame.url=elsewhere
  assert.equal(await h.permitInput({sender,senderFrame}),false)
  assert.deepEqual(h.prompts,[])
  senderFrame.url=here
  assert.equal(await h.permitInput({sender,senderFrame}),false)
  assert.equal(h.check('media',sender,here,{mediaType:'audio'}),false)
  allow=true
  assert.ok(await h.permitInput({sender,senderFrame}))
  assert.ok(await h.permitInput({sender,senderFrame}))
  assert.equal(h.check('media',sender,here,{mediaType:'audio'}),true)
  assert.equal(h.check('media',sender,here,{mediaType:'video'}),false)
  assert.equal(h.check('midi'),false)
  assert.deepEqual(h.prompts,['flx','flx'])
  sender.closed=true
  assert.equal(await h.permitInput({sender,senderFrame}),false)
})
