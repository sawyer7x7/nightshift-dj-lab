import {el,group,button,icon} from './ui.js'
import {tracks} from './club-crate.js'
import {jacket} from './club-art.js'
import {available,nextTracks,selection} from './club-suggest.js'
import {lamps,press} from './club-controls.js'

export function energyBars(song){
  const bars=el('span','','cbEnergy')
  for(let i=0;i<5;i++)bars.append(el('i','',i<song.energy?'lit':''))
  bars.title='Energy '+song.energy+' of 5'
  bars.setAttribute('role','img');bars.setAttribute('aria-label',bars.title)
  return bars
}
export function direction(delta){
  return delta>0?'↗ Lift':delta<0?'↘ Ease':'→ Hold'
}

function pick(ctx,{song,fit,energy},snapshot){
  const {target,from}=snapshot
  const blind=ctx.bus.byEar
  const rate=fit.factor===1?'':fit.factor===2?'2× ':'½× '
  const details=(blind?'':rate+song.bpm+' BPM  ·  ')+song.code
  const copy=group('dbPickName',el('strong',song.title),el('small',details))
  const fuel=group('dbPickEnergy',energyBars(song),el('small',direction(energy)))
  const b=button('',()=>{
    // The leader or target can change between a UI frame and a click.
    // Never redirect an in-flight click to a different player or record.
    const {state,status}=ctx.bus
    const now=selection(state,ctx.slots,status)
    if(now.from!==from||now.target!==target||now.occupied.includes(song.id)||!available(state.decks[target],status))return
    ctx.showNext(false)
    ctx.bus.load(target,song.id)
  },'dbPick')
  b.append(jacket(song),copy,fuel)
  b.dataset.pick=song.id
  b.style.setProperty('--pick',song.color)
  if(target!=null){
    b.dataset.target=target
    b.style.setProperty('--lamp',lamps[target])
    b.append(el('span','Load '+(target+1),'dbPickLoad'))
  }else b.disabled=true
  const action=target!=null?'Load on deck '+(target+1):'Pause a deck to load'
  const shift=blind?'':'  ·  '+(fit.shift>=0?'+':'')+(fit.shift*100).toFixed(1)+'%'
  b.title=song.title+'  /  '+song.artist+'  ·  '+song.key+'  ·  '+details+shift+'  ·  '+action
  b.setAttribute('aria-label',action+' · '+song.title+' · '+details+' · Energy '+song.energy+' of 5')
  return b
}

export function quickPicks(ctx,toggle){
  const row=group('dbPicks')
  row.id='clubNext';row.setAttribute('role','group')
  toggle.setAttribute('aria-controls',row.id)
  let previous=''
  const draw=()=>{
    if(row.hidden)return
    const {state,status,byEar}=ctx.bus
    const data=selection(state,ctx.slots,status)
    const {from,tempo,target,occupied}=data
    const key=[from,tempo,target,byEar,...occupied].join('/')
    if(previous===key)return
    previous=key
    const lead=tracks[from]
    const caption=lead?'Next after '+lead.title:'Load a track to get suggestions.'
    row.setAttribute('aria-label',caption)
    row.dataset.from=from??''
    const songs=nextTracks(from,tempo,occupied)
    const head=group('dbPicksHead',icon('vinyl'),el('strong',caption),
      el('small',target==null&&lead?'Pause a deck to load':lead&&!byEar?(+tempo.toFixed(1))+' BPM  ·  '+lead.code:''))
    row.replaceChildren(head,...songs.map(s=>pick(ctx,s,data)))
  }
  ctx.showNext=open=>{
    ctx.nextOpen=open
    row.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    press(toggle,open)
    draw()
  }
  ctx.showNext(ctx.nextOpen)
  ctx.paint.push(draw)
  return row
}
