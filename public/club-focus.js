import {el,group,icon} from './ui.js'
import {tracks,fmtTime} from './club-crate.js'
import {audible} from './club-notes.js'
import {clubBeat} from './beat-count.js'
import {jacket} from './club-art.js'
import {pad,press,lamps,named,setText,slider} from './club-controls.js'
import {crossfader,swapBass,splitCue,canSwap} from './club-channels.js'
import {waves} from './club-wave.js'
import {parts,pads,speed} from './club-face.js'

const names=[['eq','EQ'],['parts','Stems'],['pads','Pads'],['tempo','Tempo']]
export function tools(ctx){
  const row=group('dbSelect')
  for(const [id,label] of names){
    const b=named(pad(label,'Show or hide '+label,()=>ctx.panel(ctx.drawer===id?'':id)),'tab-'+id)
    row.append(b)
  }
  return row
}
function lane(ctx,id){
  const cover=named(pad('','Load deck '+(id+1),()=>ctx.crate(id),'mxCover'),'load',id)
  const title=el('strong'),artist=el('small'),where=el('small')
  const badge=named(pad(String(id+1),'Switch to deck '+(id<2?id+3:id-1),()=>{
    ctx.slots[id%2]=id<2?id+2:id-2
    ctx.build()
  },'mxLayer'),'layer',id)
  const bpm=el('b'),time=el('span'),air=el('i')
  const number=group('mxSpeed',bpm,time)
  const meta=group('mxTrack',badge,cover,group('mxText',title,artist),number)
  const cap=group('mxTime',clubBeat(ctx,id),where)
  const line=group('mxLine',meta,waves(ctx,id,true),cap)
  line.style.setProperty('--lamp',lamps[id]);line.dataset.unit=id
  badge.append(air)
  let last=-2
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id],progress=ctx.bus.status[id]
    const song=progress?.song||tracks[d.cut]
    if(song?.id!==last){
      last=song?.id
      cover.replaceChildren(...(song?[jacket(song),icon('vinyl')]:[icon('vinyl')]))
      cover.title='Load deck '+(id+1)
    }
    const isLive=audible(d)
    const seconds=song?(song.beats-d.beat)*60/(d.tempo||song.bpm):0
    setText(title,song?.title||'Load a track')
    title.title=song?.title||''
    setText(artist,progress?'Loading '+Math.round(100*progress.value)+'%':song?song.artist+'  ·  '+song.code:tracks.length+' tracks')
    setText(bpm,ctx.bus.byEar?'—':d.cut<0||progress?'':d.tempo.toFixed(1))
    setText(time,song&&!progress?'−'+fmtTime(seconds):'')
    time.classList.toggle('dbWarning',seconds<16&&!d.loop)
    setText(where,!song?'':d.waiting||d.queued?'Next beat':d.loop?d.loop+' beat loop':isLive?'On air':d.phone?'Cue':d.playing?'Playing':'')
    badge.classList.toggle('mxLive',isLive)
    where.classList.toggle('mxLive',isLive)
    cover.disabled=d.playing||d.jog||!!progress
    cover.title=cover.disabled?'Pause before loading a track':'Load deck '+(id+1)
  })
  return line
}
function transport(ctx,id){
  const d=()=>ctx.bus.state.decks[id]
  const button=(caption,title,key,fn)=>named(pad(caption,title,fn||(()=>ctx.bus.send(key,id)),'mx'+key),key,id)
  const play=button('▶','Play or pause deck '+(id+1)+(id%2?' · D':' · A'),'play')
  const cue=button('Cue','Return to cue · Shift-click to set', 'cue',e=>ctx.bus.send(e.shiftKey?'setCue':'cue',id))
  const sync=button('Sync','Match tempo and quantize to the beat · Shift-click to realign','sync',e=>ctx.bus.send(e.shiftKey?'align':'sync',id))
  const phone=button('','Monitor deck '+(id+1)+(id%2?' · I':' · U'),'phone')
  phone.append(icon('learn'))
  const low=button('Bass','Toggle bass on deck '+(id+1)+(id%2?' · X':' · Z'),'low',()=>ctx.bus.send('low',id,d().low>.25?0:.5))
  const loop=button('4 ↻','Four-beat loop','quickLoop',()=>ctx.bus.send('loop',id,d().loop||4))
  const node=group('mxActions',play,cue,sync,phone,low,loop)
  node.style.setProperty('--lamp',lamps[id]);node.dataset.deck=id
  ctx.paint.push(()=>{
    const deck=d()
    for(const b of [play,cue,sync,low,loop,phone])b.disabled=deck.cut<0||!!ctx.bus.status[id]
    setText(play,deck.playing?'Ⅱ':'▶');press(play,deck.playing)
    press(cue,!deck.playing&&deck.cut>=0&&Math.abs(deck.cue-deck.beat)<.02)
    press(phone,deck.phone);press(sync,deck.synced)
    press(low,deck.low>.25);press(loop,deck.loop)
    setText(loop,(deck.loop||4)+' ↻')
  })
  return node
}
function strip(ctx,id){
  const row=group('mxEq')
  for(const [key,label]of [['trim','Trim'],['high','High'],['mid','Mid'],['low','Low'],['filter','Filter'],['vol','Level']]){
    row.append(group('mxKnob',slider(ctx,{key,id,name:label,reset:key==='vol'?1:.5}),el('small',label)))
  }
  return row
}
function drawer(ctx,id){
  const box=group('mxOptions')
  box.style.setProperty('--lamp',lamps[id])
  const tempo=speed(ctx,id,true)
  for(const [key,child]of [['eq',strip(ctx,id)],['parts',parts(ctx,id)],['pads',pads(ctx,id)],['tempo',tempo]]){
    const item=group('mxTray',child)
    item.dataset.tray=key;box.append(item)
  }
  return box
}
export function focus(ctx){
  const [a,b]=ctx.slots
  const split=named(pad('Split','Split cue · L',()=>splitCue(ctx),'mxSplit'),'split')
  ctx.paint.push(()=>press(split,ctx.bus.state.split))
  const fader=group('mxBlend',crossfader(ctx))
  if(!ctx.prefs.pins.includes('swap')){
    const swap=named(pad('Swap','Swap the lows · W',()=>swapBass(ctx),'mxSwap'),'swap')
    swap.prepend(icon('bass'));fader.append(swap)
    ctx.paint.push(()=>{swap.disabled=!canSwap(ctx)})
  }
  const main=group('mxConsole',transport(ctx,a),fader,transport(ctx,b))
  const effects=group('mxLevels')
  for(const [key,id,label]of [['monitor',null,'Cue mix'],['wet',a,'FX A'],['wet',b,'FX B']]){
    effects.append(group('mxAux',el('small',label),slider(ctx,{key,id,name:label,kind:'across'})))
  }
  effects.prepend(split)
  const panel=group('mxExpansion',drawer(ctx,a),effects,drawer(ctx,b))
  const top=group('dbWide',lane(ctx,a),lane(ctx,b))
  ctx.panel=type=>{
    ctx.drawer=type
    panel.hidden=!type
    for(const child of panel.querySelectorAll('[data-tray]'))child.hidden=type!==child.dataset.tray
    for(const [id] of names)press(document.querySelector('#clubBoard [data-cmd="tab-'+id+'"]'),id===type)
  }
  ctx.panel(ctx.drawer)
  return [top,main,panel]
}
export function drillTray(cmd){
  if(/^(pad|bank)/.test(cmd))return 'pads'
  if(/^(stem|reset)/.test(cmd))return 'parts'
  if(/^(tempo|jog|ahead|back|keys)/.test(cmd))return 'tempo'
  return ''
}
