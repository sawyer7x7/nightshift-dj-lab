import {clubBeat} from './beat-count.js'
import {el,group} from './ui.js'
import {tracks,fmtTime,lanes,cueLabels} from './club-crate.js'
import {loopSizes,jumpSizes,fxNames} from './club-deck.js'
import {fxDivisions,fxClock,fxLabels,fxMeaning} from './club-fx.js'
import {audible} from './club-notes.js'
import {jacket} from './club-art.js'
import {pad,press,modes,lamps,tint,named,setText,slider,turntable,throwPad} from './club-controls.js'
import {waves} from './club-wave.js'
import {partButton} from './club-pins.js'

function title(ctx,side,id){
  const badges=group('dbLayer')
  for(const i of [side,side+2]){
    const b=named(pad(i+1,'Focus deck '+(i+1),()=>{ctx.slots[side]=i;ctx.build()}),'layer',i)
    b.style.setProperty('--lamp',lamps[i]);press(b,i===id);badges.append(b)
    ctx.paint.push(()=>{b.classList.toggle('dbActive',audible(ctx.bus.state.decks[i]))})
  }
  const title=el('strong'),meta=el('small'),remain=el('strong'),channel=el('small')
  const load=named(pad('Load','Browse '+tracks.length+' records for deck '+(id+1),()=>ctx.crate(id),'dbLoad'),'load',id)
  const cover=group('dbCover')
  const row=group('dbTitle',badges,cover,group('dbName',title,meta),group('dbRemaining',remain,channel),load)
  let last=-2
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id],progress=ctx.bus.status[id],song=progress?.song||tracks[d.cut]
    if(last!==song?.id){
      cover.replaceChildren(...(song?[jacket(song)]:[]))
      last=song?.id
    }
    setText(title,song?.title||'Empty deck '+(id+1))
    setText(meta,progress?'Rendering  ·  '+Math.round(progress.value*100)+'%':song?song.artist+'  /  '+song.key+' · '+song.code:'Browse the crate')
    title.title=song?song.artist+'  ·  '+song.title+'   /   '+song.genre+(ctx.bus.byEar?'':'   ·   '+song.bpm+' BPM'):'Load a track'
    const left=song?(song.beats-d.beat)*60/(d.tempo||song.bpm):0
    setText(remain,progress?'•••':song?'−'+fmtTime(left):'—')
    remain.classList.toggle('dbWarning',!!song&&left<16&&!d.loop&&!progress)
    setText(channel,progress?'LOAD':!song?'OFF':d.waiting||d.queued?'NEXT':audible(d)?'ON AIR':d.phone?'PFL':d.playing?'PLAY':'CUE')
    channel.classList.toggle('dbAir',audible(d))
    load.disabled=!!progress||d.playing||d.jog
    load.title=d.playing?'Pause this deck before loading':'Browse and load on deck '+(id+1)
  })
  return row
}
export function pads(ctx,id){
  const strip=group('dbModes'),bank=group('dbBank')
  const deck=()=>ctx.bus.state.decks[id]
  const run=(n,e)=>{
    const mode=ctx.banks[id]
    const action=mode===0?e.altKey?'resetHot':e.shiftKey?'setHot':'hot':['hot','loop','jump','fx'][mode]
    ctx.bus.send(action,id,mode===1?loopSizes[n]:mode===2?jumpSizes[n]:n)
    if(action==='resetHot'||action==='setHot')ctx.info('Hot cue '+(n+1)+(action==='setHot'?' saved here':' restored'))
  }
  const selectors=modes.map((mode,i)=>named(pad(mode,mode+' pads',()=>{ctx.banks[id]=i;render()}),'bank'+i,id))
  const timing=named(el('select','','dbFxTime'),'fxTime',id)
  for(const [i,n] of fxDivisions.entries())timing.add(new Option(fxLabels[i]+' bt',n))
  timing.onchange=()=>{
    ctx.bus.send('fxTime',id,Number(timing.value))
    if(!timing.matches(':focus-visible'))timing.blur()
  }
  timing.onkeydown=e=>e.stopPropagation()
  strip.append(...selectors,timing)
  const keys=Array.from({length:8},(_,i)=>{
    const b=named(pad('','',e=>run(i,e),'dbPad'),'pad'+i,id)
    return throwPad(ctx,b,id,i,()=>ctx.banks[id]===3)
  })
  bank.append(...keys)
  let lastCut=-1,lastFX=-2,lastTime=0,lastMode=-1
  const render=()=>{
    lastCut=deck().cut
    const labels=tracks[lastCut]?.labels||cueLabels
    const bank=lastMode=ctx.banks[id]
    const d=deck()
    lastFX=d.fx;lastTime=d[fxClock(d.fx)]
    strip.classList.toggle('dbTiming',bank===3)
    timing.hidden=bank!==3
    timing.value=String(lastTime)
    if(bank===3){
      const type=fxMeaning[d.fx]||'Echo, Dub and Gate'
      timing.title=type+' · beats on deck '+(id+1)
      timing.setAttribute('aria-label',timing.title)
    }
    selectors.forEach((node,i)=>press(node,bank===i))
    keys.forEach((key,i)=>{
      const value=[i+1,loopSizes[i],jumpSizes[i]>0?'+'+jumpSizes[i]:jumpSizes[i],fxNames[i]][bank]
      const length=fxLabels[fxDivisions.indexOf(d[fxClock(i)])]
      const hint=[labels[i]+' · Shift-click to save here, Alt-click to restore',value+' beat loop · tap again to exit','Jump '+value+' beats',value+' · '+length+' bt · '+(i===7?'slip back on beat, tap again to cancel':'tap to toggle, hold or Shift-click for a short hit')][bank]
      key.textContent=value;key.title=hint;key.setAttribute('aria-label','Deck '+(id+1)+' · '+hint)
      key.style.setProperty('--tint',bank===0||bank===3?tint[i]:bank===1?'#ffb967':i<4?'#8fbcff':'#6fefdf')
    })
  }
  render()
  ctx.paint.push(()=>{
    const m=ctx.banks[id],d=deck()
    if(lastCut!==d.cut||m!==lastMode||m===3&&(lastFX!==d.fx||lastTime!==d[fxClock(d.fx)]))render()
    // The pad follows the audio clock, even through a loop or tempo ride.
    const slip=m===3&&d.fx===7
    if(keys[7].classList.toggle('dbSlip',slip))keys[7].style.setProperty('--slip',Math.round((d.brakeProgress||0)*100)+'%')
    keys.forEach((key,i)=>{
      press(key,m===0&&d.cut>=0?Math.abs(d.beat-d.hot[i])<.42:m===1?d.loop===loopSizes[i]:m===3&&d.fx===i)
      key.disabled=d.cut<0
    })
  })
  return group('dbPadBox',strip,bank)
}
function transport(ctx,id){
  const go=named(pad('▶',id%2?'Play or pause · D':'Play or pause · A',()=>ctx.bus.send('play',id),'dbPlay'),'play',id)
  const cue=named(pad('CUE','Return to cue · Shift-click to set cue',e=>{
    ctx.bus.send(e.shiftKey?'setCue':'cue',id)
    if(e.shiftKey)ctx.info('Deck '+(id+1)+'   /   New cue point')
  },'dbCue'),'cue',id)
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id]
    go.disabled=cue.disabled=!!ctx.bus.status[id]||d.cut<0
    setText(go,d.playing?'Ⅱ':'▶');press(go,d.playing)
    press(cue,!d.playing&&d.cut>=0&&Math.abs(d.cue-d.beat)<.05)
  })
  return group('dbTransport',cue,go)
}
export function parts(ctx,id){
  const box=group('dbParts',el('small','STEMS'))
  for(const key of [...lanes.map((_,i)=>'stem'+i),'loop','reset'])box.append(partButton(ctx,id,key))
  return box
}
export function speed(ctx,id,across=false){
  const read=()=>ctx.bus.state.decks[id]
  const sync=named(pad('Sync','Match tempo and quantize to the beat · Shift-click to realign',e=>ctx.bus.send(e.shiftKey?'align':'sync',id),'dbSync'),'sync',id)
  const lock=named(pad('Key','Key lock · preserve pitch when changing tempo',()=>ctx.bus.send('keys',id)),'keys',id)
  const minus=named(pad('−','Nudge back 1/16 beat',()=>ctx.bus.send('nudge',id,-1/16)),'back',id)
  const plus=named(pad('+','Nudge ahead 1/16 beat',()=>ctx.bus.send('nudge',id,1/16)),'ahead',id)
  const range=pad('±8','Cycle tempo range',()=>{ctx.ranges[id]=({8:16,16:50,50:8})[ctx.ranges[id]]})
  const bpm=()=>tracks[read().cut]?.bpm||120
  const tempo=v=>bpm()*(1+(v-.5)*ctx.ranges[id]/50)
  const fader=slider(ctx,{id,key:'tempo',kind:across?'across':'vertical',name:'Tempo',step:.003125,
    value:()=>read().cut<0?.5:.5+(read().tempo/bpm()-1)*50/ctx.ranges[id],
    send:v=>ctx.bus.send('tempo',id,tempo(v)),format:v=>tempo(v).toFixed(2)+' BPM'})
  const text=el('small')
  ctx.paint.push(()=>{
    const d=read()
    const shift=d.cut<0?0:(d.tempo/bpm()-1)*100
    if(Math.abs(shift)>ctx.ranges[id]+.001)ctx.ranges[id]=Math.abs(shift)<=16?16:50
    press(sync,d.synced);press(lock,d.keys)
    setText(text,(shift>0?'+':'')+shift.toFixed(1)+'%')
    setText(range,'±'+ctx.ranges[id])
  })
  return group('dbSpeed',group('dbToggles',sync,lock),group('dbPitch',range,fader,text),group('dbNudge',minus,plus))
}
export function face(ctx,side){
  const id=ctx.slots[side],club=ctx.bus.options.rig==='club'
  const unit=group('dbUnit',title(ctx,side,id))
  unit.style.setProperty('--lamp',lamps[id])
  unit.dataset.unit=id
  const wheels=turntable(ctx,id)
  const bar=group('dbCenter',parts(ctx,id),wheels,speed(ctx,id))
  const bank=pads(ctx,id),controls=transport(ctx,id)
  unit.append(waves(ctx,id),clubBeat(ctx,id))
  if(club){
    const column=group('dbCdxTransport',controls)
    const belt=group('dbCdxBelt',bar.firstChild)
    unit.append(bank,group('dbCdxLine',column,bar),belt)
  }else unit.append(bar,group('dbBottom',controls,bank))
  return unit
}
