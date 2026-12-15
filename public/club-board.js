import {$,group,el,button} from './ui.js'
import {tracks,match,landmark} from './club-crate.js'
import {audible,onAir} from './club-notes.js'
import {openCrate,modal} from './club-library.js'
import {saveBooth} from './club-setup.js'
import {face} from './club-face.js'
import {channels,crossfader,swapBass,splitCue} from './club-channels.js'
import {pad,press,named,lamps,setText} from './club-controls.js'
import {waves} from './club-wave.js'

function guide(){
  const box=modal('clubKeys','Booth guide')
  const pairs=[
    ['A / D','Play or pause the left / right deck.'],
    ['Q / E','Return to cue. Shift-click CUE on a deck to set its start.'],
    ['S / F','Sync left / right to a partner. Shift-click Sync to realign.'],
    ['U / I','Monitor a channel before its fader. MAIN / CUE changes what you hear locally.'],
    ['L / O','Split cue into your left ear and master into your right / hide tempo and waveforms to mix by ear.'],
    [',  /  .','Move the crossfader. Hold Shift for fine steps. Slash centers it.'],
    ['Z / X','Cut or restore the left / right low EQ. W exchanges the two basslines.'],
    ['[  /  ]','Nudge left back / ahead. Hold Shift for the right player.'],
    ['Shift + Q–I','Fire hot cues 1–8 on the left using Q W E R T Y U I. Use Shift + A S D F G H J K on the right.'],
    ['B / N','Set phrase one / mark the current time for replay.'],
    ['M / R','Toggle Large mix or change the hardware layout.'],
    ['Space','Pause the full session, including the clock.'],
    ['1–9 / 0','Choose a camera / automatic. C opens the coach. H hides the booth.']
  ]
  const list=el('dl','','dbShortcuts')
  for(const [key,tip]of pairs)list.append(el('dt',key),el('dd',tip))
  box.append(el('div','NIGHTSHIFT   /   BOOTH MANUAL','caption'),el('h2','First blend'),
    el('p','1. Start deck 1. Leave the crossfader at A. Sync deck 2 and press Play on it. Use its mixer CUE button to listen. Switch CUE off once you hear a single kick.'),
    el('p','2. Cut the incoming lows with X. Bring the crossfader halfway over. Listen through eight bars. On the next one, press W to trade basslines.'),
    el('p','3. Finish the fade to B. Leave deck 2 playing alone for two seconds, then pause deck 1 and load a new track. Keep going or end for promoter notes.'),list,
    el('p','Drag a knob vertically or scroll it. Double-click to reset. Spin a jog wheel to scrub, drag the main waveform to move or click the thin waveform to seek. Shift-click a stem to solo it.'),
    el('p','Shift-click a hot cue to save its position in this browser. Alt-click restores the original. Choose Loop, Jump or FX for other pads. Tap a lit loop or effect again to release it.'),
    el('p','Choose 3 or 4 for extra layers. Raise their channel faders from zero. A / B / THRU assigns each channel to the crossfader or bypasses it. Key locks pitch while changing speed. Grid snaps seeks and cue stamps to the beat.'),
    el('p','With headphones, press L for split cue and center MAIN / CUE for equal levels. With all CUE buttons off, you hear the stereo master. The crowd and the saved WAV only hear the master. The clock starts when the first record reaches the master.'),
    button('Back to the booth',()=>box.close(),'primary'))
  box.showModal()
}
function hint(ctx){
  const {state,status}=ctx.bus
  const [a,b]=ctx.slots.map(i=>state.decks[i])
  const air=onAir(state)
  if(state.hold)return 'Session paused   /   Press Space to resume music and scoring.'
  if(status.some(Boolean))return status.map((s,i)=>s?'Deck '+(i+1)+' · '+s.song.title+'  '+Math.round(s.value*100)+'%':null).filter(Boolean).join('   /   ')
  if(!+$('volume').value)return 'Sound muted   /   Raise the top volume slider to hear the mix.'
  if(state.split&&state.decks.some(d=>d.phone))return 'Split cue   /   Left ear receives CUE, right ear receives the master. Center MAIN / CUE for equal levels.'
  if(state.decks.some(d=>d.phone))return 'Cue monitoring   /   '+Math.round(state.monitor*100)+'% cue in your speakers. The crowd and WAV hear only the master.'
  if(state.attenuated)return 'Master limiter   /   Lower the channel trim a little.'
  if(ctx.bus.byEar)return 'By ear   /   Use CUE, tempo and nudges to line up the kicks. Press O to reveal the grid.'
  if(!state.started)return 'Press A to play the left track. Press F to sync the right deck, then D to start it.'
  if(!air.length)return 'Check faders and stems. The clock is running. Space pauses the whole booth.'
  if(air.length===1){
    const other=air[0]===a?b:a
    const s=tracks[air[0].cut]
    const at=landmark(s,air[0].beat)
    if(at.i===7&&!air[0].loop)return 'Mix out now   /   Loop the last rhythm if you need more time.'
    if(other.playing&&!audible(other))return 'The next deck is rolling. Cue it, trim its bass, then move the crossfader toward the center.'
    return s.title+'   /   '+at.label+'   ·   '+at.next+' in '+Math.ceil(at.left/4)+' bars   /   '+(other.cut<0?'Load your next record.':'Sync deck '+(other.id+1)+' or match by ear.')
  }
  const d1=air[0],d2=air[1],fit=match(tracks[d1.cut],tracks[d2.cut],d1.tempo)
  const phase=d1.beat*fit.factor-d2.beat,offset=Math.round((phase-Math.round(phase))*100)
  const label=Math.abs(d2.tempo-fit.bpm)>2?'Tempo change':Math.abs(offset)<=5?'Beats aligned':'Grid offset '+Math.abs(offset)+'% of a beat'
  return label+'   /   '+(a.low>.34&&b.low>.34?'Both lows are up. Z or X cuts one side.':'W trades basslines. Fade to one lead to finish the change.')
}
function toolbar(ctx){
  const {bus}=ctx,opt=bus.options
  const change=(key,value)=>{opt[key]=value;if(key==='rig')opt.view='rig';ctx.folded=false;saveBooth(opt);ctx.build()}
  const four=named(pad('Controller','All-in-one controller · R',()=>change('rig','four')),'four')
  const club=named(pad('Club players','Club players with separate mixer · R',()=>change('rig','club')),'club')
  const mix=named(pad(opt.view==='mix'?'Gear view':'Large mix','Toggle detailed / enlarged mix · M',()=>change('view',opt.view==='mix'?'rig':'mix'),'dbView'),'view')
  press(four,opt.rig==='four');press(club,opt.rig==='club');press(mix,opt.view==='mix')
  const grid=named(pad('Grid','Snap seeks and cue stamps to beats',()=>bus.send('quantize')),'grid')
  const zoom=pad(ctx.span+' beats','Cycle waveform zoom',()=>{ctx.span=({8:16,16:32,32:8})[ctx.span];zoom.textContent=ctx.span+' beats'})
  const ear=named(pad('By ear','Hide tempo and waveforms · O',ctx.toggleEar),'ear')
  ctx.paint.push(()=>press(ear,bus.byEar))
  const count=el('strong','','dbCount')
  const how=named(pad('How to mix','Open first blend walkthrough and key guide',guide,'dbHow'),'help')
  const hold=named(pad('Pause','Pause the session · Space',()=>bus.send('hold')),'hold')
  const fold=named(pad(ctx.folded?'Open':'Fold','Collapse to transport only',()=>{ctx.folded=!ctx.folded;ctx.build()}),'fold')
  ctx.paint.push(()=>{
    press(grid,bus.state.quantize)
    press(hold,bus.state.hold);setText(hold,bus.state.hold?'Resume':'Pause')
    const n=bus.changes.done
    setText(count,(bus.run.tape?'● REC    ':'')+n+(bus.required?' / '+bus.required:'')+' handoff'+(n===1&&!bus.required?'':'s'))
  })
  return group('dbToolbar',group('dbTypes',four,club),mix,group('dbZoom',grid,zoom,ear),count,how,hold,fold)
}
function compact(ctx,id){
  const name=el('strong')
  const go=pad('▶','Play deck '+(id+1),()=>ctx.bus.send('play',id))
  const node=group('dbCompact',go,name)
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
    setText(notice,message)
  }
  function toggleEar(){
    ctx.bus.byEar=!ctx.bus.byEar
    root.classList.toggle('dbEar',ctx.bus.byEar)
    info(ctx.bus.byEar?'By ear   /   Tempo and waves hidden. Press O or tap a covered waveform to reveal.':'Tempo and waveforms restored.',1.7)
  }
  function crate(id){
    const {state}=ctx.bus,active=onAir(state).find(d=>d.id!==id)||state.decks.find(d=>d.id!==id&&d.cut>=0)
    openCrate({deck:id,from:active?.cut,tempo:active?.tempo,selected:state.decks[id].cut,
      status:()=>ctx.bus.state.decks[id].playing?'Pause the target deck first.':null,
      choose:cut=>ctx.bus.load(id,cut)})
  }
  function build(){
    const {rig,view}=ctx.bus.options
    ctx.tip=''
    const wide=view==='mix'
    ctx.paint=[]
    root.className=(ctx.folded?'dbFold ':wide?'dbMix ':rig==='club'?'dbCd ':'dbFour ')+rig
    root.classList.toggle('dbEar',!!ctx.bus.byEar)
    root.replaceChildren(toolbar(ctx))
    if(ctx.folded)root.append(group('dbTiny',compact(ctx,ctx.slots[0]),crossfader(ctx),compact(ctx,ctx.slots[1])))
    else{
      if(wide){
        const big=group('dbWide')
        for(const id of ctx.slots){
          const line=group('dbBigRow',el('strong',String(id+1)),waves(ctx,id,true))
          line.style.setProperty('--lamp',lamps[id]);big.append(line)
        }
        root.append(big)
      }
      root.append(group('dbGear',face(ctx,0),channels(ctx),face(ctx,1)))
    }
    notice=el('span','','dbTips')
    root.append(group('dbLine',notice,el('span','A   /   D    PLAY     ·     M    VIEW','dbHint')))
    size();last=-1;paint(performance.now()/1000)
  }
  function start(bus){
    ctx={bus,slots:[0,1],banks:[0,0,0,0],ranges:[8,8,8,8],span:16,paint:[],build,crate,info,toggleEar,until:0,folded:false}
    $('markAnchor').textContent='N · Mark'
    $('markAnchor').title='N · Save a timestamp for your review'
    bus.notify=info
    document.body.classList.add('mixingSet','inBooth');root.hidden=false
    build()
    resize=new ResizeObserver(size);resize.observe(root)
  }
  function paint(now){
    if(!ctx||now-last<1/60&&now>=last)return
    last=now
    for(const update of ctx.paint)update(now)
    const {lesson,status,state}=ctx.bus
    const drill=lesson.kind&&!ctx.folded&&!status.some(Boolean)&&!state.hold
    const target=drill&&lesson.goal?lesson.goal.name:''
    if(target!==ctx.tip){
      ctx.tip=target
      for(const el of root.querySelectorAll('.dbLit'))el.classList.remove('dbLit')
      if(target)for(const key of lesson.goal.keys){
        const [cmd,id]=key.split(':')
        root.querySelector('[data-cmd="'+cmd+'"]'+(id?'[data-deck="'+id+'"]':''))?.classList.add('dbLit')
      }
    }
    notice.classList.toggle('drill',!!drill)
    setText(notice,performance.now()<ctx.until?ctx.message:drill?lesson.label():hint(ctx))
  }
  function key(e){
    if(!ctx)return false
    const {bus,slots}=ctx,[a,b]=slots,s=bus.state
    const code=e.code
    if(code==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return false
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
    $('clubCrate')?.close();$('clubKeys')?.close()
    if(ctx)ctx.bus.notify=null
    document.body.classList.remove('mixingSet','inBooth');document.body.style.removeProperty('--booth-size')
    root.hidden=true;root.replaceChildren()
    ctx=resize=notice=null
  }
  return {start,paint,key,finish,feed}
}
