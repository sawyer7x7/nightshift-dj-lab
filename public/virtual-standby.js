import {$} from './ui.js'

const help={
  missing:['Waiting for your FLX10','Connect the FLX10 by USB, or turn on Nightshift Master in VirtualDJ. We’ll keep checking.'],
  private:['Choose how to listen','Open Music to allow audio and list devices, or share the VirtualDJ window with audio.'],
  multiple:['Choose your FLX10','More than one controller input is available. Pick the recording input in Music.'],
  denied:['Audio access is off','Allow audio to find the FLX10, or turn on Nightshift Master in VirtualDJ.'],
  busy:['FLX10 input busy','The recording input didn’t open. Try again or use Nightshift Master in VirtualDJ’s master effects.'],
  link:['Check the master link','Close other soundchecks or sets using Master FX. We’ll keep checking for the FLX10.'],
  unavailable:['Audio unavailable','Check the FLX10 USB connection and audio access, or choose a different input.']
}

// The booking stays intact even if the hardware is absent. Watch the USB
// device list and poll the separate plug-in, which has no devicechange event.
export function virtualStandby(){
  const panel=$('vdjStandby'),retry=$('retryStandby'),controller=new AbortController()
  const {signal}=controller
  let next,active='',closed=false
  const setup={
    controller,edit:false,
    wait(state){
      signal.throwIfAborted()
      if(state!==active){
        const [title,detail]=help[state]
        $('standbyTitle').textContent=title
        $('standbyInfo').textContent=detail
        const manual=['private','multiple'].includes(state)
        $('chooseStandby').classList.toggle('primary',manual)
        retry.hidden=manual
        retry.textContent=state==='denied'?'Allow audio':state==='missing'?'Rescan':'Retry'
      }
      active=state
      if(!panel.open)panel.showModal()
      return new Promise(resolve=>{
        const change=()=>wake('devices')
        const timer=setTimeout(()=>wake('timer'),2500)
        function wake(action){
          clearTimeout(timer)
          navigator.mediaDevices?.removeEventListener?.('devicechange',change)
          next=null;resolve(action)
        }
        next=wake
        navigator.mediaDevices?.addEventListener?.('devicechange',change)
      })
    },
    close(){
      if(closed)return
      closed=true
      next?.('cancel')
      if(panel.open)panel.close()
      panel.oncancel=$('cancelStandby').onclick=$('chooseStandby').onclick=retry.onclick=null
    }
  }
  function cancel(edit){
    setup.edit=edit
    controller.abort()
    setup.close()
  }
  panel.oncancel=e=>{e.preventDefault();cancel(false)}
  $('cancelStandby').onclick=()=>cancel(false)
  $('chooseStandby').onclick=()=>cancel(true)
  retry.onclick=()=>next?.('retry')
  return setup
}
