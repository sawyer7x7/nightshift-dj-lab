import {readTools,saveTools,choosePins,pinBar,togglePin} from './club-pins.js'
import {clubBeat} from './beat-count.js'
import {$,group,el,button,icon} from './ui.js'
import {tracks} from './club-crate.js'
import {selection,available} from './club-suggest.js'
import {quickPicks} from './club-next.js'
import {performanceDecks,boothChrome} from './club-view.js'
import {audible,onAir} from './club-notes.js'
import {openCrate,modal} from './club-library.js'
import {saveBooth} from './club-setup.js'
import {face} from './club-face.js'
import {channels,crossfader,swapBass,splitCue} from './club-channels.js'
import {pad,press,named,lamps,setText} from './club-controls.js'
import {focus,tools,drillTray} from './club-focus.js'

function guide(){
  const box=modal('clubKeys','Booth guide')
  const pairs=[
    ['Art / number','Click a paused track’s cover to load another. Click the deck number to switch layers.'],
    ['1 to 16','Each counter follows its deck. The lamps mark four groups of four beats.'],
    ['A / D','Play or pause the left / right deck.'],
    ['Q / E','Return to cue. Shift-click CUE on a deck to set its start.'],
    ['S / F','Sync left / right. Play and hot cues land on the beat. Tap again to fix drift or turn off a matched deck. Shift-click always realigns.'],
    ['U / I','Monitor a channel before its fader. MAIN / CUE changes what you hear locally.'],
    ['L / O','Split cue into your left ear and master into your right / hide tempo and waveforms to mix by ear.'],
    [',  /  .','Move the crossfader. Hold Shift for fine steps. Slash centers it.'],
    ['Z / X','Cut or restore the left / right low EQ. W exchanges the two basslines.'],
    ['[  /  ]','Nudge left back / ahead. Hold Shift for the right player.'],
    ['Shift + Q–I','Fire hot cues 1–8 on the left using Q W E R T Y U I. Use Shift + A S D F G H J K on the right.'],
    ['B / N','Set the coach’s phrase start / mark a moment for replay.'],
    ['K','Show three next tracks for the current lead. Load onto a paused, visible deck.'],
    ['Pin','Choose controls for both decks, or right-click a stem, bass swap, Echo, Dub or Roll to pin it. Shift-click a stem to solo.'],
    ['Shift + V','Performance view. Press Esc or click the stage to return.'],
    ['Tab','Show hidden tools. You can also move to the top edge or turn Auto-hide off under ···.'],
    ['M / R','Switch between Mix and full gear / change the rig.'],
    ['Space','Pause the full session, including the clock.'],
    ['1–9 / 0','Choose a camera / automatic. C opens the coach. H hides the booth.']
  ]
  const list=el('dl','','dbShortcuts')
  for(const [key,tip]of pairs)list.append(el('dt',key),el('dd',tip))
  const tips=el('div','','blendSteps')
  for(const [keys,label,line] of [
    ['A','Start','Leave the fader on A. Play the left track.'],
    ['F D I','Cue','Sync and start the right deck. Listen in cue. Press I again when the kicks match.'],
    ['X /','Blend','Cut the right bass and center the fader. Count to 16 twice for eight bars.'],
    ['W','Swap','Trade the lows on the next one. Fade to B and let it lead for two seconds.']]){
    const caps=group('blendKeys',...keys.split(' ').map(key=>el('kbd',key)))
    tips.append(group('blendStep',caps,group('',el('b',label),el('span',line))))
  }
  const keys=el('details'),more=el('details')
  keys.append(el('summary','Keyboard & deck controls'),list)
  more.append(el('summary','Pads, layers & headphones'),
    el('p','Drag or scroll a knob. Double-click to reset. Drag the large wave to scrub or tap the thin one to seek. Grid snaps to beats. Key locks pitch.'),
    el('p','Shift-click a stem to solo. Shift-click a hot cue to save it and Alt-click to restore it.'),
    el('p','Echo, Dub and Gate share 1/4 beat. Roll starts at 1/2. Tap to toggle, hold for a throw or Shift-click for a short hit. Brake slips for two beats and returns in time. Tap again to cancel.'),
    el('p','Raise the level on decks 3 and 4 from zero in EQ. A or B routes a channel to the crossfader. THRU bypasses it.'),
    el('p','L splits cue and master. Center the cue mix. Switch off all cue buttons for stereo. Only the master goes to the crowd and WAV.'))
  const close=button('Back to booth',()=>box.close(),'primary')
  box.append(el('h2','First blend'),tips,keys,more,close)
  box.showModal()
  close.focus({preventScroll:true})
}
function warning(ctx,now){
  const {state,status}=ctx.bus
  if(state.hold)return 'Paused · Space to resume'
  if(!+$('volume').value)return 'Muted · Raise Sound to hear the mix'
  if(state.attenuated)return 'Limiter · Reduce the trim'
  if(!state.started||status.some(Boolean)||onAir(state).length){ctx.quietAt=null;return ''}
  ctx.quietAt??=now
  return now-ctx.quietAt>2?'No master · Check faders and stems':''
}
function toolbar(ctx){
  const {bus}=ctx,opt=bus.options
  const change=(key,value)=>{opt[key]=value;if(key==='rig')opt.view='rig';ctx.folded=false;saveBooth(opt);ctx.build()}
  const four=named(pad('Controller','All-in-one controller · R',()=>change('rig','four')),'four')
  const club=named(pad('Players','Club players with separate mixer · R',()=>change('rig','club')),'club')
  const mix=named(pad('Mix','Large mix view · M',()=>change('view','mix'),'dbView'),'view')
  press(four,opt.view==='rig'&&opt.rig==='four');press(club,opt.view==='rig'&&opt.rig==='club');press(mix,opt.view==='mix')
  const grid=named(pad('Grid','Quantize cues and seeks. Sync turns this on automatically.',()=>bus.send('quantize')),'grid')
  const zoom=pad(ctx.span+' beats','Cycle waveform zoom',()=>{ctx.span=({8:16,16:32,32:8})[ctx.span];zoom.textContent=ctx.span+' beats'})
  const ear=named(pad('By ear','Hide tempo and waveforms · O',ctx.toggleEar),'ear')
  ctx.paint.push(()=>press(ear,bus.byEar))
  const count=el('strong','','dbCount')
  const how=named(pad('?','Open first blend walkthrough and key guide',guide,'dbHow'),'help')
  const hold=named(pad('Pause','Pause the session · Space',()=>bus.send('hold')),'hold')
  const fold=named(pad(ctx.folded?'▴':'▾',ctx.folded?'Open mixer':'Fold mixer',()=>{ctx.folded=!ctx.folded;ctx.build()}),'fold')
  ctx.paint.push(()=>{
    press(grid,bus.state.quantize)
    press(hold,bus.state.hold);setText(hold,bus.state.hold?'▶':'Ⅱ')
    const n=bus.changes.done
    if(count.dataset.handoffs===String(n))return
    setText(count,(bus.run.tape?'● REC   ':'')+(n||bus.required?'⇄ '+n+(bus.required?' / '+bus.required:''):''))
    setText(ctx.chrome.count,count.textContent)
    count.title=n+' handoff'+(n===1?'':'s')+(bus.required?' of '+bus.required:'')
    count.dataset.handoffs=n
    count.setAttribute('aria-label',(bus.run.tape?'Recording · ':'')+count.title)
  })
  const select=opt.view==='mix'&&!ctx.folded?tools(ctx):group('dbSelect')
  const auto=named(pad('Auto-hide','Hide toolbars during playback · Tab to reveal',()=>{
    ctx.prefs.autoHide=!ctx.prefs.autoHide
    saveTools(ctx);press(auto,ctx.prefs.autoHide);ctx.chrome.reveal()
  }),'autoHide')
  press(auto,ctx.prefs.autoHide)
  const more=ctx.more=group('dbExtra',grid,zoom,ear,auto)
  const pins=named(pad('','Pin controls on both decks',()=>choosePins(ctx)),'pins')
  pins.append(icon('pin'));pins.setAttribute('aria-haspopup','dialog')
  pins.classList.toggle('dbHasPins',!!ctx.prefs.pins.length)
  const stage=named(pad('','Performance view · Shift+V · Click the stage or press Esc to return',ctx.togglePerformance),'performance')
  stage.append(icon('performance'));stage.setAttribute('aria-keyshortcuts','Shift+V')
  const next=named(pad('Next','Three next tracks · K',()=>ctx.showNext(!ctx.nextOpen),'dbNext'),'next')
  next.prepend(icon('vinyl'));next.setAttribute('aria-keyshortcuts','K')
  ctx.picks=quickPicks(ctx,next)
  count.setAttribute('role','status')
  const options=named(pad('···','Grid, zoom, ear training and auto-hide',()=>{
    more.hidden=!more.hidden;options.setAttribute('aria-expanded',String(!more.hidden))
  }),'options')
  more.hidden=true;options.setAttribute('aria-expanded','false')
  const toolbar=group('dbToolbar',group('dbTypes',mix,four,club),select,count,next,group('dbUtility',pins,stage,options,how,hold,fold),more)
  const close=()=>{more.hidden=true;options.setAttribute('aria-expanded','false')}
  toolbar.onfocusout=e=>{if(e.relatedTarget!==options&&!more.contains(e.relatedTarget))close()}
  toolbar.onkeydown=e=>{
    if(e.key==='Escape'&&!more.hidden){e.stopPropagation();e.preventDefault();close();options.focus()}
  }
  ear.addEventListener('click',close)
  ctx.closeOptions=close
  return toolbar
}
function compact(ctx,id){
  const name=el('strong')
  const go=pad('▶','Play deck '+(id+1),()=>ctx.bus.send('play',id))
  const node=group('dbCompact',go,name,clubBeat(ctx,id))
  node.style.setProperty('--lamp',lamps[id])
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id]
    setText(name,(id+1)+'   '+(tracks[d.cut]?.title||'Empty'))
    setText(go,d.playing?'Ⅱ':'▶')
    press(go,d.playing)
  })
  return node
}
export function clubBoard(){
  const root=$('clubBoard')
  let ctx,resize,notice,last
  function size(){
    if(!ctx)return
    document.body.style.setProperty('--booth-size',root.offsetHeight+'px')
  }
  function info(message,seconds=3){
    ctx.message=message;ctx.until=performance.now()+seconds*1000
    if(notice){notice.parentElement.hidden=false;setText(notice,message)}
  }
  function togglePerformance(){
    if(ctx.bus.byEar){info('Reveal the grids with O to use Performance.');return}
    ctx.immersive=!ctx.immersive
    document.body.classList.remove('clean')
    ctx.until=0;build()
  }
  function toggleEar(){
    ctx.bus.byEar=!ctx.bus.byEar
    if(ctx.immersive){ctx.immersive=false;build()}
    root.classList.toggle('dbEar',ctx.bus.byEar)
    info(ctx.bus.byEar?'By ear   /   Tempo and waves hidden. Press O or tap a covered waveform to reveal.':'Tempo and waveforms restored.',1.7)
  }
  function crate(id){
    const {bus,slots}=ctx
    const ref=selection(bus.state,slots,bus.status,id)
    ctx.chrome.reveal()
    openCrate({deck:id,...ref,selected:bus.state.decks[id].cut,byEar:bus.byEar,
      status:()=>available(bus.state.decks[id],bus.status)?null:'Pause the target deck first.',
      choose:cut=>bus.load(id,cut)})
  }
  function build(){
    const {rig,view}=ctx.bus.options
    // Release a jog before detaching its pointer capture during a view change.
    for(const release of ctx.grips)release()
    ctx.tip=''
    const wide=view==='mix'
    ctx.paint=[]
    ctx.chrome.view()
    root.className=(ctx.immersive?'dbPerform ':ctx.folded?'dbFold ':wide?'dbMix ':rig==='club'?'dbCd ':'dbFour ')+rig
    root.classList.toggle('dbEar',!!ctx.bus.byEar)
    if(ctx.immersive){
      notice=null
      root.replaceChildren(...performanceDecks(ctx))
    }else{
      root.replaceChildren(toolbar(ctx),ctx.picks)
      const pins=pinBar(ctx)
      if(pins)root.append(pins)
      if(ctx.folded)root.append(group('dbTiny',compact(ctx,ctx.slots[0]),crossfader(ctx),compact(ctx,ctx.slots[1])))
      else if(wide)root.append(...focus(ctx))
      else root.append(group('dbGear',face(ctx,0),channels(ctx),face(ctx,1)))
      notice=el('span','','dbTips')
      root.append(group('dbLine',notice))
    }
    size();last=-1;paint(performance.now()/1000)
  }
  function start(bus){
    ctx={bus,prefs:readTools(),grips:new Set(),slots:[0,1],banks:[0,0,0,0],ranges:[8,8,8,8],span:16,paint:[],build,crate,info,toggleEar,togglePerformance,immersive:false,nextOpen:false,until:0,folded:false,drawer:''}
    $('markAnchor').textContent='N · Mark'
    $('markAnchor').title='N · Save a timestamp for your review'
    root.oncontextmenu=e=>togglePin(ctx,e)
    ctx.chrome=boothChrome(ctx)
    bus.notify=info
    document.body.classList.add('mixingSet','inBooth');root.hidden=false
    build()
    resize=new ResizeObserver(size);resize.observe(root)
  }
  function paint(now){
    if(!ctx||now-last<1/60&&now>=last)return
    last=now
    for(const update of ctx.paint)update(now)
    if(ctx.immersive)return
    ctx.chrome.update(now*1000)
    const {lesson,status,state}=ctx.bus
    const drill=lesson.kind&&!ctx.folded&&!status.some(Boolean)&&!state.hold
    const target=drill&&lesson.goal?lesson.goal.name:''
    if(target!==ctx.tip){
      ctx.tip=target
      if(target&&ctx.bus.options.view==='mix'&&!ctx.folded){
        const tab=lesson.goal.keys.map(k=>drillTray(k.split(':')[0])).find(Boolean)
        if(tab)ctx.panel(tab)
      }
      for(const el of root.querySelectorAll('.dbLit'))el.classList.remove('dbLit')
      if(target)for(const key of lesson.goal.keys){
        const [cmd,id]=key.split(':')
        const q='[data-cmd="'+cmd+'"]'+(id?'[data-deck="'+id+'"]':'')
        for(const v of root.querySelectorAll(q))v.classList.add('dbLit')
      }
    }
    notice.classList.toggle('drill',!!drill)
    const flash=performance.now()<ctx.until
    const alert=warning(ctx,now)
    const text=state.hold?alert:flash?ctx.message:drill?lesson.label():alert
    notice.parentElement.hidden=!text
    if(text)setText(notice,text)
  }
  function key(e){
    if(!ctx)return false
    const {bus,slots}=ctx,[a,b]=slots,s=bus.state
    const code=e.code
    if(code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return false
    if(code==='KeyV'&&e.shiftKey){if(!e.repeat)togglePerformance();return true}
    if(code==='Escape'&&!document.body.classList.contains('clean')){
      if(ctx.immersive){togglePerformance();return true}
      if(!ctx.more.hidden){ctx.closeOptions();return true}
      if(ctx.nextOpen){ctx.showNext(false);ctx.chrome.reveal();return true}
      if(document.body.classList.contains('boothQuiet')){ctx.chrome.reveal();return true}
    }
    if(code==='KeyK'&&!e.shiftKey){
      if(e.repeat)return true
      if(ctx.immersive){ctx.immersive=false;ctx.nextOpen=true;build()}
      else{ctx.chrome.reveal();ctx.showNext(!ctx.nextOpen)}
      return true
    }
    if(ctx.immersive&&!e.shiftKey&&['KeyC','KeyJ'].includes(code))togglePerformance()
    if(code==='KeyO'&&!e.shiftKey){if(!e.repeat)toggleEar();return true}
    if(code==='KeyL'&&!e.shiftKey){if(!e.repeat)splitCue(ctx);return true}
    if(code==='KeyN'&&!e.shiftKey){if(!e.repeat)$('markAnchor').click();return true}
    let cmd
    if(e.shiftKey){
      const i='QWERTYUIASDFGHJK'.indexOf(code.replace('Key',''))
      if(i>=0&&code.startsWith('Key'))cmd=['hot',i<8?a:b,i%8]
    }
    const step=e.shiftKey?.01:.0625
    const bank={KeyA:['play',a],KeyD:['play',b],KeyQ:['cue',a],KeyE:['cue',b],KeyS:['sync',a],KeyF:['sync',b],
      KeyZ:['low',a,s.decks[a].low>.25?0:.5],KeyX:['low',b,s.decks[b].low>.25?0:.5],KeyU:['phone',a],KeyI:['phone',b],
      Space:['hold'],Comma:['x',0,s.x-step],Period:['x',0,s.x+step],Slash:['x',0,.5],
      BracketLeft:['nudge',e.shiftKey?b:a,-1/16],BracketRight:['nudge',e.shiftKey?b:a,1/16]}
    if(!cmd&&['KeyM','KeyR','KeyW'].includes(code)){
      if(e.repeat)return true
      if(code==='KeyW')swapBass(ctx)
      else{
        ctx.immersive=false
        if(code==='KeyM')bus.options.view=bus.options.view==='mix'?'rig':'mix'
        else{bus.options.rig=bus.options.rig==='four'?'club':'four';bus.options.view='rig'}
        ctx.folded=false;saveBooth(bus.options);build()
      }
      return true
    }
    cmd||=bank[code]
    if(!cmd)return false
    if(!e.repeat||cmd[0]==='x'||cmd[0]==='nudge')bus.send(...cmd)
    return true
  }
  function feed(){
    if(!ctx)return null
    const {bus}=ctx,{x,decks}=bus.state,touch=bus.touch
    const age=touch?(performance.now()-touch.at)/1000:99
    const labels={low:'lo',high:'hi',mid:'mid',vol:'volume',trim:'top',x:'cross',hot:'pad',stem:'pad',play:'pad'}
    return {x,channels:decks.map(d=>({id:d.id+1,on:audible(d),lo:d.low,mid:d.mid,hi:d.high,top:d.trim,volume:d.vol,meter:d.peak})),
      hand:age<1.1?{deck:touch.key==='x'?0:touch.id+1,control:labels[touch.key]||'fx',age,value:Math.min(1,Math.max(0,touch.n))}:null}
  }
  function finish(){
    $('markAnchor').textContent='M · Mark'
    $('markAnchor').title='M · Save a timestamp for your review'
    resize?.disconnect()
    $('clubCrate')?.close();$('clubKeys')?.close();$('clubPins')?.close()
    ctx?.chrome.destroy()
    if(ctx){
      for(const release of ctx.grips)release()
      ctx.bus.notify=null
    }
    document.body.classList.remove('mixingSet','inBooth');document.body.style.removeProperty('--booth-size')
    root.oncontextmenu=null
    root.hidden=true;root.replaceChildren()
    ctx=resize=notice=null
  }
  return {start,paint,key,finish,feed}
}
