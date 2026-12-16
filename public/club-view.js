import {$,button,group,icon,el} from './ui.js'
import {clubBeat} from './beat-count.js'
import {lamps} from './club-controls.js'
import {waves} from './club-wave.js'
import {crossfader} from './club-channels.js'

export function performanceDecks(ctx){
  const lanes=ctx.slots.map(id=>{
    const lane=group('dbStageLane',waves(ctx,id,true),group('mxTime',clubBeat(ctx,id)))
    lane.style.setProperty('--lamp',lamps[id]);lane.dataset.unit=id
    return lane
  })
  const fader=crossfader(ctx)
  fader.firstChild.style.color=lamps[ctx.slots[0]]
  fader.lastChild.style.color=lamps[ctx.slots[1]]
  return [group('dbStageDecks',...lanes),fader]
}

export const hideDelay=3500
export function mixing(state){
  return state.started&&!state.hold&&!state.ended&&state.decks.some(d=>d.playing&&!d.waiting)
}

// Only the two toolbar rows collapse. Leave the performance controls anchored
// at the bottom and the session clock, recording flag and End set in reach.
export function boothChrome(ctx){
  const listeners=new AbortController()
  const {signal}=listeners
  const body=document.body
  const recall=button('',()=>reveal(),'dbRecall')
  recall.title='Show tools · Tab or move to the top edge'
  recall.setAttribute('aria-label',recall.title)
  const count=el('strong')
  recall.append(icon('level'),el('span','Tools'),count)
  recall.hidden=true
  $('show').prepend(recall)
  const exit=button('',()=>ctx.togglePerformance(),'dbStageExit')
  exit.setAttribute('aria-label','Back to booth · Escape')
  exit.append(el('span','Back to booth  ·  Esc'))
  exit.hidden=true
  body.append(exit)
  let due=0,quiet=false,keyboard=false
  const setQuiet=value=>{
    if(value===quiet)return
    quiet=value
    recall.hidden=!quiet
    body.classList.toggle('boothQuiet',quiet)
  }
  const reveal=()=>{
    due=0
    setQuiet(false)
  }
  const activity=e=>{
    if(ctx.immersive)return
    if(e.type==='pointerdown')keyboard=false
    if(quiet){
      if(e.clientY<=48&&(!e.buttons||e.type==='pointerdown'))reveal()
    }else if(due&&e.target.closest?.('header,#show,.dbToolbar'))due=0
  }
  window.addEventListener('pointermove',activity,{signal,passive:true})
  window.addEventListener('pointerdown',activity,{signal,passive:true})
  window.addEventListener('keydown',e=>{
    if(e.key==='Tab'){keyboard=true;reveal()}
  },{signal,capture:true})
  function view(){
    reveal()
    body.classList.toggle('performingBooth',ctx.immersive)
    exit.hidden=!ctx.immersive
  }
  function update(now){
    if(!ctx.prefs.autoHide||ctx.immersive||ctx.nextOpen||!ctx.more.hidden||
      !mixing(ctx.bus.state)||body.classList.contains('clean')){
      reveal();return
    }
    if(quiet)return
    if(!due){due=now+hideDelay;return}
    if(now<due)return
    // Never close a menu under the pointer, move a live slider, or take
    // focus away from a keyboard user. Recheck after the interaction.
    if(document.querySelector('dialog[open],header:hover,.dbToolbar:hover,#show:hover,:active:is(button,input),#clubBoard .held')||
        keyboard&&document.activeElement?.closest('header,#show,.dbToolbar')){
      due=now+700;return
    }
    setQuiet(true)
  }
  function destroy(){
    listeners.abort()
    recall.remove();exit.remove()
    body.classList.remove('boothQuiet','performingBooth')
  }
  return {view,reveal,update,destroy,count}
}
