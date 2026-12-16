import {beat16} from './beat-count.js'
import {group,el} from './ui.js'
import {pad,press,lamps,slider,named,setText} from './club-controls.js'
import {audible} from './club-notes.js'

export function splitCue(ctx){
  ctx.info(ctx.bus.state.split?'Stereo monitoring restored.':'Split cue   /   CUE in your left ear, master in your right. Use MAIN / CUE for balance.')
  ctx.bus.send('split')
}
export function canSwap(ctx){
  return ctx.slots.every(id=>ctx.bus.state.decks[id].cut>=0&&!ctx.bus.status[id])
}
export function swapBass(ctx){
  if(!canSwap(ctx)){ctx.info('Load both decks before swapping bass.');return}
  const [a,b]=ctx.slots,ds=ctx.bus.state.decks
  const toRight=ds[a].low>.25&&ds[b].low<=.25||ds[b].low>.25&&ds[a].low>.25&&ctx.bus.state.x<=.5
  ctx.bus.send('low',a,toRight?0:.5);ctx.bus.send('low',b,toRight?.5:0)
  ctx.info('Bass   /   Deck '+(1+(toRight?b:a))+' in, deck '+(1+(toRight?a:b))+' out')
}
function meter(ctx,id){
  const line=el('i'),outer=group('dbMeter',line)
  outer.setAttribute('role','meter')
  outer.setAttribute('aria-valuemin','0')
  outer.setAttribute('aria-valuemax','100')
  outer.setAttribute('aria-label',id==null?'Master level':'Channel '+(id+1)+' level')
  let last
  ctx.paint.push(()=>{
    const peak=id==null?ctx.bus.state.peak:ctx.bus.state.decks[id].peak
    const value=Math.round(100*Math.min(1,Math.max(0,1+.028*Math.log10(Math.max(.001,peak))*20)))
    if(last===value)return
    outer.setAttribute('aria-valuenow',String(value))
    line.style.setProperty('--level',value+'%')
    last=value
  })
  return outer
}
function strip(ctx,id){
  const read=()=>ctx.bus.state.decks[id]
  const slot=named(pad(String(id+1),'Deck '+(id+1)+' · Focus this layer',()=>{
    ctx.slots[id%2]=id;ctx.build()
  },'dbNumber'),'focus',id)
  const side=named(pad('','Crossfader assignment · A, B or thru',()=>ctx.bus.send('side',id,(read().side+1)%3),'dbSide'),'side',id)
  const knobs=['trim','high','mid','low','filter'].map(key=>slider(ctx,{key,id,name:key.toUpperCase()}))
  const phone=named(pad('CUE','Deck '+(id+1)+' · Headphone cue before the fader',()=>ctx.bus.send('phone',id),'dbPhone'),'phone',id)
  const fader=slider(ctx,{id,key:'vol',name:'Channel volume',kind:'vertical',reset:1})
  const indicator=el('span','','auxBeat');indicator.hidden=true
  const channel=group('dbChannel',group('dbAssignment',slot,side,indicator),...knobs,phone,group('dbVca',meter(ctx,id),fader))
  channel.style.setProperty('--lamp',lamps[id])
  channel.classList.toggle('dbDim',!ctx.slots.includes(id))
  ctx.paint.push(()=>{
    const d=read()
    indicator.hidden=d.cut<0||ctx.slots.includes(id)||ctx.bus.byEar
    if(!indicator.hidden)setText(indicator,String(beat16(d.beat)))
    setText(side,['A','B','THRU'][d.side])
    press(phone,d.phone)
    press(slot,ctx.slots.includes(id))
    slot.classList.toggle('dbLive',audible(d))
    channel.classList.toggle('dbMissing',d.cut<0)
  })
  return channel
}
export function crossfader(ctx){
  const a=named(pad('A','Only side A',()=>ctx.bus.send('x',0,0)),'A')
  const b=named(pad('B','Only side B',()=>ctx.bus.send('x',0,1)),'B')
  const bar=slider(ctx,{name:'Crossfader',key:'x',kind:'across',step:1/32})
  return group('dbCross',a,bar,b)
}
export function channels(ctx){
  const status=el('small','','dbLimiter')
  const monitor=slider(ctx,{key:'monitor',name:'Local cue blend',kind:'across'})
  const listen=group('dbMonitor',el('small','MAIN'),monitor,el('small','CUE'))
  const top=group('dbBus',listen,group('dbOutput',status,meter(ctx)))
  const split=named(pad('SPLIT','Split cue · L · Selected cue in the left ear, master in the right',()=>splitCue(ctx),'dbSplit'),'split')
  const center=group('dbSpine',el('span','CH'),el('span','TRIM'),el('span','HI'),el('span','MID'),el('span','LOW'),el('span','FLTR'),split)
  const bass=named(pad('SWAP','W · Swap bass on the two focused decks',()=>swapBass(ctx),'dbSwap'),'swap')
  const a=slider(ctx,{key:'wet',id:ctx.slots[0],name:'Wet FX left',kind:'across'})
  const b=slider(ctx,{key:'wet',id:ctx.slots[1],name:'Wet FX right',kind:'across'})
  center.append(group('dbWet',bass,el('small','FX  A'),a,el('small','FX  B'),b))
  const rows=group('dbStrips',strip(ctx,2),strip(ctx,0),center,strip(ctx,1),strip(ctx,3))
  ctx.paint.push(()=>{
    bass.disabled=!canSwap(ctx)
    setText(status,ctx.bus.state.attenuated?'LIMIT':'MAIN')
    status.classList.toggle('dbWarning',ctx.bus.state.attenuated)
    press(split,ctx.bus.state.split)
    listen.classList.toggle('cueActive',ctx.bus.state.decks.some(d=>d.phone))
  })
  return group('dbMixer',top,rows,crossfader(ctx))
}
