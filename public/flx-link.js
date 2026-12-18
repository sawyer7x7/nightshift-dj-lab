import {FLXInput} from './flx-input.js'

const isFLX=p=>p.type==='input'&&p.state==='connected'&&/(?:^|[^a-z0-9])(?:DDJ[-_ ]*)?FLX[-_ ]*10(?![a-z0-9])/i.test(p.name)
export function flxPorts(bus){
  const ports=[...bus.inputs.values()].filter(isFLX)
  // Windows can expose a second MIDIIN2 interface ahead of the main one.
  const secondary=p=>Number(/MIDIIN\d+|MIDI IN \d+/i.test(p.name))
  return ports.sort((a,b)=>secondary(a)-secondary(b))
}

export function midiSupport(nav=navigator,page=document){
  if(typeof nav.requestMIDIAccess!=='function')return 'unsupported'
  const policy=page.permissionsPolicy||page.featurePolicy
  if(policy?.allowsFeature&&!policy.allowsFeature('midi'))return 'blocked'
  return 'idle'
}

const denied=e=>e?.name==='NotAllowedError'||e?.name==='SecurityError'
function close(port){
  port.onmidimessage=null
  try{Promise.resolve(port.close()).catch(()=>{})}catch{}
}

// One explicit user action owns the access object. Keep the listener alive
// across USB reconnects, but never open unrelated controllers or outputs.
export function flxLink({nav=navigator,page=document,state,motion,note}){
  let phase='idle',bus=null,port=null,ports=[],permission=null
  let preferred='',generation=0,attempt=0
  function show(next){
    phase=next
    state({phase,access:!!bus,port,ports})
  }
  function detach(){
    attempt++
    const old=port
    port=null
    if(old)close(old)
  }
  function stop(reason='idle'){
    generation++
    if(permission)permission.onchange=null
    if(bus)bus.onstatechange=null
    bus=permission=null;ports=[];preferred=''
    detach();show(reason)
  }
  async function scan(id=preferred){
    if(!bus)return
    ports=flxPorts(bus)
    const next=ports.find(p=>p.id===id)||ports[0]
    if(port&&port===next){show(phase);return}
    detach()
    if(!next){show('waiting');return}
    const token=attempt
    port=next;preferred=next.id
    show('opening')
    try{await next.open()}catch(e){
      if(token!==attempt)return
      detach()
      if(denied(e))stop('denied')
      else show(next.state==='disconnected'?'waiting':'busy')
      return
    }
    if(token!==attempt){
      if(port!==next)close(next)
      return
    }
    if(next.state!=='connected'||next.connection!=='open'){
      detach();show(next.state==='connected'?'busy':'waiting');return
    }
    const reader=new FLXInput()
    next.onmidimessage=event=>{
      if(token!==attempt)return
      const m=reader.read(event.data)
      if(m?.note)note(m.note)
      if(m?.motion)motion(m.motion)
    }
    show('connected')
  }
  function changed({port:source}){
    if(!bus||source?.type!=='input')return
    const current=flxPorts(bus)
    // Opening and closing a port also send statechange. A busy port
    // must not get reopened in a loop until the user retries.
    if(port?.state==='disconnected'||current.length!==ports.length||current.some(p=>!ports.includes(p)))scan()
  }
  async function start(){
    if(bus||phase==='requesting')return
    const support=midiSupport(nav,page)
    if(support!=='idle'){show(support);return}
    const run=++generation
    show('requesting')
    let access
    try{
      // Do not await a permission query before the request. Chromium
      // requires a user gesture, and a check can say denied before asking.
      access=await nav.requestMIDIAccess({sysex:false})
    }catch(e){
      if(run===generation)stop(denied(e)?'denied':'error')
      return
    }
    if(run!==generation)return
    bus=access
    bus.onstatechange=changed
    if(nav.permissions?.query){
      Promise.resolve().then(()=>nav.permissions.query({name:'midi',sysex:false})).then(result=>{
        if(run!==generation)return
        permission=result
        permission.onchange=()=>{
          if(run===generation&&permission.state==='denied')stop('denied')
        }
      }).catch(()=>{})
    }
    await scan()
  }
  return {start,stop,scan,connected:()=>phase==='connected'}
}
