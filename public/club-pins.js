import {$,el,group,button,icon} from './ui.js'
import {lanes,tracks} from './club-crate.js'
import {modal} from './club-library.js'
import {press,pad,lamps,named,setText,throwPad} from './club-controls.js'
import {swapBass,canSwap} from './club-channels.js'

const colors=['#ff9f64','#80dffa','#cda4ff','#ff93c2']
const controls={
  ...Object.fromEntries(lanes.map((label,i)=>['stem'+i,{
    label,color:colors[i],title:'Toggle '+label+' · Shift-click to solo',
    action:(_,shift)=>[shift?'solo':'stem',i],active:d=>d.mask&(1<<i)
  }])),
  loop:{label:'4 loop',title:'Toggle loop · Shift-click to halve an active loop',
    action:(d,shift)=>['loop',shift&&d.loop?Math.max(.25,d.loop/2):d.loop||4],active:d=>d.loop},
  ...Object.fromEntries([['Echo',0],['Dub',1],['Roll',6]].map(([label,pad])=>[label.toLowerCase(),{
    label,pad,title:label+' · Tap to toggle, hold for a throw',action:()=>['fx',pad],active:d=>d.fx===pad
  }])),
  keys:{label:'Key lock',title:'Keep pitch when changing tempo',action:()=>['keys'],active:d=>d.keys},
  reset:{label:'Reset',title:'Center EQ, trim and filter, clear loop and FX, restore all parts',action:()=>['reset']}
}
const options=[...Object.keys(controls),'swap']
const storageKey='nightshift.boothTools.v1'

export function preferences(value){
  const pins=Array.isArray(value?.pins)?value.pins:[]
  return {pins:options.filter(k=>pins.includes(k)),autoHide:value?.autoHide!==false}
}
export function readTools(){
  try{return preferences(JSON.parse(localStorage.getItem(storageKey)))}catch{return preferences()}
}
export function saveTools(ctx){
  try{localStorage.setItem(storageKey,JSON.stringify(ctx.prefs))}
  catch{ctx.info('These settings will last for this set only.')}
}

function apply(ctx,selection){
  ctx.prefs.pins=options.filter(key=>selection.has(key))
  ctx.build()
  saveTools(ctx)
}
export function togglePin(ctx,event){
  const node=event.target.closest('button')
  if(!node||node.disabled||ctx.immersive)return
  const data=node.dataset
  let key=data.quick||data.cmd
  if(key==='quickLoop')key='loop'
  if(ctx.banks[data.deck]===3)key=({pad0:'echo',pad1:'dub',pad6:'roll'})[key]||key
  if(!options.includes(key))return
  event.preventDefault()
  const selected=new Set(ctx.prefs.pins)
  const remove=selected.has(key)
  if(remove)selected.delete(key)
  else selected.add(key)
  ctx.info((remove?'Unpinned · ':'Pinned · ')+(controls[key]?.label||'Bass swap'),1.4)
  apply(ctx,selected)
}
export function choosePins(ctx){
  if($('clubPins'))return
  const box=modal('clubPins','Pin controls')
  const selected=new Set(ctx.prefs.pins)
  const cards=group('dbChoose')
  const set=(key,on)=>on?selected.add(key):selected.delete(key)
  const show=()=>{for(const card of cards.children)press(card,selected.has(card.dataset.pin))}
  for(const key of options){
    const item=controls[key]
    const card=button('',()=>{set(key,!selected.has(key));show()})
    card.dataset.pin=key
    card.title=item?.title||'Trade the lows between the focused decks · W'
    card.style.setProperty('--part',item?.color||(item?'#95efd6':'#ffb465'))
    const check=el('span','✓','dbCheck')
    check.setAttribute('aria-hidden','true')
    card.append(icon(item?.color?'stems':({loop:'history',echo:'sync',dub:'sync',roll:'history',keys:'tempo',reset:'level',swap:'bass'})[key]),
      el('b',item?.label||'Bass swap'),check)
    cards.append(card)
  }
  const clear=button('Clear',()=>{selected.clear();show()})
  const done=button('Done',()=>{
    box.close()
    apply(ctx,selected)
    document.querySelector('#clubBoard [data-cmd="pins"]')?.focus({preventScroll:true})
  },'primary')
  done.id='clubPinsDone'
  show()
  box.append(el('h2','Pin controls'),el('p','Keep these in reach on both decks.'),cards,group('dbChooseFoot',clear,done))
  box.showModal()
  cards.firstChild.focus({preventScroll:true})
}

// Pins and the Stems tray dispatch the same commands and read the same mask.
// A pin belongs to a side of the booth, so changing layers rebinds the pair.
export function partButton(ctx,id,key,quick=false){
  const item=controls[key]
  const b=pad(item.label,'Deck '+(id+1)+' · '+item.title,e=>{
    const [action,value]=item.action(ctx.bus.state.decks[id],e.shiftKey)
    ctx.bus.send(action,id,value)
  },item.color?'dbStem':key==='loop'?'dbLoop':'')
  if(item.pad!=null)throwPad(ctx,b,id,item.pad)
  if(item.color)b.style.setProperty('--part',item.color)
  if(quick){b.dataset.quick=key;b.dataset.deck=id}
  else named(b,key,id)
  let lastCut=-2
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id]
    if(d.cut!==lastCut&&(key==='stem2'||key==='stem3')){
      lastCut=d.cut
      const song=tracks[d.cut]
      const label=song?.personal?(key==='stem3'?'Hook':'Chords'):song?.instrumental&&key==='stem3'?'Solo':item.label
      setText(b,label)
      b.title='Deck '+(id+1)+' · Toggle '+label+' · Shift-click to solo'
      b.setAttribute('aria-label',b.title)
    }
    b.disabled=d.cut<0||!!ctx.bus.status[id]
    if(item.active)press(b,!b.disabled&&item.active(d))
    if(key==='loop')setText(b,d.loop?'Exit '+d.loop:item.label)
  })
  return b
}
export function pinBar(ctx){
  const {pins}=ctx.prefs
  if(!pins.length)return null
  const pair=pins.filter(key=>key!=='swap')
  const side=id=>{
    const bank=group('dbPinBank',...pair.map(key=>partButton(ctx,id,key,true)))
    const number=el('b',String(id+1))
    number.title='Deck '+(id+1)
    const part=group('dbPinSide',number,bank)
    part.style.setProperty('--lamp',lamps[id])
    part.setAttribute('role','group');part.setAttribute('aria-label','Deck '+(id+1)+' pins')
    bank.style.setProperty('--columns',Math.min(4,pair.length))
    return part
  }
  const [a,b]=ctx.slots
  const row=group('dbPins',side(a))
  row.setAttribute('role','group');row.setAttribute('aria-label','Pinned controls')
  if(pins.includes('swap')){
    const swap=pad('','Swap bass on decks '+(a+1)+' and '+(b+1)+' · W',()=>swapBass(ctx),'dbPinSwap')
    swap.dataset.quick='swap'
    if(ctx.bus.options.view==='mix'||ctx.folded)named(swap,'swap')
    const lampsBySide=ctx.slots.map(id=>{
      const dot=el('i')
      dot.style.setProperty('--lamp',lamps[id])
      return dot
    })
    swap.append(lampsBySide[0],icon('bass'),el('span','Swap'),lampsBySide[1])
    ctx.paint.push(()=>{
      const ds=ctx.bus.state.decks
      swap.disabled=!canSwap(ctx)
      ctx.slots.forEach((id,i)=>lampsBySide[i].classList.toggle('dbLow',ds[id].cut>=0&&ds[id].low>.25))
    })
    row.append(swap)
  }else row.classList.add('dbNoSwap')
  if(!pair.length)row.classList.add('dbOnlySwap')
  row.append(side(b))
  return row
}
