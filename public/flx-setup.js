import {$} from './ui.js'
import {flxLink,midiSupport} from './flx-link.js'

export function setupFLX({monitor,motion,reset}){
  const main=$('midi'),hint=$('midiState'),retry=$('midiScan'),touch=$('flxTouch')
  const select=$('flxPort'),access=$('flxAccess'),device=$('flxDevice'),signal=$('flxSignal')
  const desktop=/Electron\//i.test(navigator.userAgent)
  const tips={
    idle:'Allow MIDI, then move a fader. Nightshift only listens.',
    requesting:'Choose Allow in the MIDI permission prompt.',
    denied:desktop?'MIDI permission was declined. Try again and choose Allow MIDI.':
      'Allow MIDI in this site’s browser permissions, then try again. Reload if your browser asks.',
    blocked:'This page blocks Web MIDI. Open the game directly in Chrome, Edge or the Windows app.',
    unsupported:'Web MIDI is unavailable here. Use the Windows app or open the game in Chrome or Edge.',
    error:'The MIDI service did not start. Check the controller and try again.',
    waiting:'Waiting for the FLX10. Check power and connect it by USB with a data cable.',
    opening:'Opening the FLX10 input…',
    busy:'Another app may be using this port. Retry with Rescan or keep using VirtualDJ deck data.',
    connected:'Move a fader to check the signal. Disconnect MIDI if it interferes with VirtualDJ.'
  }
  let live=false,heard=false
  const label=(el,value,tone='')=>{el.textContent=value;el.dataset.tone=tone}
  function received(text){
    if(!heard){
      heard=true
      label(signal,'Live','ok')
      hint.textContent='MIDI is live. Add deck data in VirtualDJ for on-air flair.'
      touch.hidden=false
    }
    if(touch.textContent!==text)touch.textContent=text
  }
  function draw({phase,access:granted,ports=[],port}){
    const connected=phase==='connected',asking=phase==='requesting'
    const unavailable=['blocked','unsupported'].includes(phase)
    const failed=['denied','error'].includes(phase)
    if(live&&!connected){
      monitor.clear()
      reset(phase==='waiting'||phase==='denied')
    }
    if(connected&&!live)monitor.connect()
    live=connected
    if(!live){heard=false;touch.hidden=true;touch.textContent=''}
    label(access,granted?'Allowed':asking?'Asking':unavailable?'Blocked':failed?phase==='denied'?'Denied':'Error':'Off',
      granted?'ok':asking?'wait':failed||unavailable?'bad':'')
    label(device,connected?'FLX10':phase==='busy'?'Busy':phase==='opening'?'Found':granted?'Waiting':'—',
      connected?'ok':phase==='busy'?'bad':granted?'wait':'')
    label(signal,heard?'Live':connected?'Test now':'—',heard?'ok':connected?'wait':'')
    if(!heard)hint.textContent=tips[phase]
    select.replaceChildren(...ports.map(p=>new Option(p.name,p.id)))
    if(port)select.value=port.id
    $('flxPorts').hidden=ports.length<2
    retry.hidden=!['waiting','busy'].includes(phase)
    main.hidden=unavailable
    main.toggleAttribute('data-stop',granted||asking)
    main.textContent=asking||phase==='opening'?'Cancel':connected?'Disconnect MIDI':
      granted?'Stop listening':failed?'Try again':'Enable MIDI'
  }
  const link=flxLink({
    state:draw,
    note(n){
      monitor.note(n)
      received(n.label==='Button'?'Ch '+n.ch+' · Note '+n.k:n.label)
    },
    motion(m){
      monitor.motion(m);motion(m)
      received((m.deck?'D'+m.deck+' · ':'')+m.label+(m.pad?' '+m.pad:'')+(m.type==='turn'?' '+Math.round(m.value*100)+'%':''))
    }
  })
  main.onclick=()=>{
    $('issue').textContent=''
    if(main.hasAttribute('data-stop'))link.stop()
    else link.start()
  }
  retry.onclick=()=>link.scan()
  select.onchange=()=>link.scan(select.value)
  draw({phase:midiSupport()})
  return link
}
