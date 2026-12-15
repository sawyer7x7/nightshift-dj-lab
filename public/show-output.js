import {$,group,button,el} from './ui.js'

// Copy only the game canvas immediately after it renders. No tab capture,
// microphone, media permissions, audio tracks or cross-window messaging.
export function showOutput({rack,tick,warn,view,auto}){
  let target=null,mode='stage',covered=false
  const panel=group('showOutput')
  const note=el('p')
  function refresh(){
    const on=!!target
    const open=button(on?'Close output':'Open output ↗',()=>{
      if(target)close()
      else launch()
    })
    open.id='screenOut'
    const chooser=group('screenType')
    for(const [id,name] of [['stage','Stage feed'],['wall','LED only']]){
      const b=button(name,()=>choose(id))
      b.setAttribute('aria-pressed',String(id===mode));b.dataset.feed=id
      chooser.append(b)
    }
    const toggle=button(covered?'Show picture':'Blackout',black)
    toggle.id='screenBlack';toggle.hidden=!on
    note.textContent=on?'Double-click the output for fullscreen. Space toggles blackout, W switches the feed and 0–9 change cameras. Closing this window leaves the output running.':'Show just the game on another screen. Choose a feed, then move the new window to your display. Silent, with no controls or coaching.'
    panel.replaceChildren(group('camActions',chooser,open,toggle),note)
  }
  function choose(value){if(mode!==value){mode=value;refresh()}}
  function black(){
    covered=!covered
    if(target)target.canvas.style.visibility=covered?'hidden':'visible'
    refresh()
  }
  function close(){
    const out=target
    target=null;covered=false
    if(out)try{if(!out.win.closed&&out.win.document===out.doc)out.win.close()}catch{}
    refresh()
  }
  function launch(){
    let win
    try{win=window.open('','_blank','popup,width=960,height=540')}catch{}
    if(!win){
      note.textContent='The output could not open. Allow pop-ups for this local game in your browser, or press H to hide controls on the main screen.'
      return
    }
    try{
      const doc=win.document
      doc.title='Nightshift · Live output'
      const canvas=doc.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
      canvas.setAttribute('aria-label','Live projection. Double click for fullscreen. Space for blackout. W for stage or LED.')
      doc.body.style.cssText='background:#000;margin:0;overflow:hidden'
      canvas.style.cssText='display:block;width:100vw;height:100vh;object-fit:contain;image-rendering:pixelated'
      doc.body.replaceChildren(canvas)
      const out=target={win,doc,canvas,ctx,last:0}
      win.opener=null
      win.addEventListener('pagehide',()=>{if(target===out){target=null;covered=false;refresh()}},{once:true})
      win.addEventListener('dblclick',async()=>{
        try{
          if(doc.fullscreenElement)await doc.exitFullscreen()
          else await doc.documentElement.requestFullscreen()
        }catch{warn('Use your browser’s fullscreen key in the output window.')}
      })
      win.addEventListener('keydown',e=>{
        if(target!==out||e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
        if(e.code==='Space')black()
        else if(e.code==='KeyW')choose(mode==='wall'?'stage':'wall')
        else if(e.key==='0')auto()
        else if(/^[1-9]$/.test(e.key))view(+e.key-1)
        else return
        e.preventDefault()
      })
      // When the mixer covers the main tab, a visible projector can keep
      // requesting frames. Never run a second independent game clock.
      function drive(){
        if(target!==out)return
        if(!alive())return
        win.requestAnimationFrame(drive)
        if(!covered&&!doc.hidden)tick()
      }
      win.requestAnimationFrame(drive)
      refresh()
    }catch{
      target=null;try{win.close()}catch{}
      note.textContent='This browser cannot create a separate display. Use H for a clean stage view.'
    }
  }
  function alive(){
    if(!target)return false
    try{if(!target.win.closed&&target.win.document===target.doc)return true}catch{}
    target=null;covered=false;refresh();return false
  }
  rack.visible=()=>alive()&&!target.doc.hidden&&!covered
  function draw(t){
    const out=target
    if(!out||covered||t-out.last<1/35||!alive()||out.doc.hidden)return
    const src=mode==='wall'?rack.screen:$('scene')
    if(!src?.width||!src.height)return
    if(out.canvas.width!==src.width||out.canvas.height!==src.height){
      out.canvas.width=src.width;out.canvas.height=src.height
    }
    out.ctx.drawImage(src,0,0);out.last=t
  }
  window.addEventListener('pagehide',close)
  return {draw,close,menu(){refresh();return panel}}
}
