import {el,group,button} from './ui.js'
import {trackGain,eqRange,unit} from './club-deck.js'
import {tracks} from './club-crate.js'
const {min,max,abs,round}=Math
export const lamps=['#50e3fc','#ff87bf','#b294ff','#ffc86a']
export const modes=['Hot cue','Loop','Jump','FX']
export const tint=['#ff7a87','#fbad61','#ffe575','#55ecb0','#67edf6','#7ba1ff','#b994ff','#ff89d3']
export const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value}
export function press(node,on){
  const value=String(!!on)
  if(node.getAttribute('aria-pressed')!==value)node.setAttribute('aria-pressed',value)
}
export function pad(text,title,cb,cls=''){
  const b=button(text,cb,'dbButton '+cls)
  b.title=title;b.setAttribute('aria-label',title)
  return b
}
// Fire on contact. A tap latches as before. Holding a pad is a short
// throw that releases even if the pointer leaves the pad or the view
// changes. Keyboard and assistive clicks still use the normal button.
export function throwPad(ctx,node,id,index,enabled=()=>true){
  if(index===7)return node
  const click=node.onclick
  let pointer=null,pressedAt=0,short=false,consumed=false
  function release(e){
    if(pointer==null||e?.pointerId!=null&&e.pointerId!==pointer)return
    pointer=null;ctx.grips.delete(release)
    window.removeEventListener('blur',release)
    if(e?.type!=='pointerup'||!short&&e.timeStamp-pressedAt>=260)ctx.bus.send('fxRelease',id,index)
  }
  node.onpointerdown=e=>{
    if(e.button!==0||node.disabled||pointer!=null)return
    consumed=enabled()
    if(!consumed)return
    pointer=e.pointerId;pressedAt=e.timeStamp;short=e.shiftKey
    node.setPointerCapture(pointer)
    ctx.grips.add(release)
    window.addEventListener('blur',release,{once:true})
    ctx.bus.send(short?'fxHit':'fx',id,index)
  }
  node.onpointerup=node.onpointercancel=node.onlostpointercapture=release
  node.onclick=e=>{
    if(!consumed||!e.detail){
      if(e.shiftKey&&enabled())ctx.bus.send('fxHit',id,index)
      else click(e)
    }
    consumed=false
  }
  return node
}
export const named=(node,key,id)=>{
  node.dataset.cmd=key
  if(id!==undefined)node.dataset.deck=id
  return node
}
const db=n=>n<.001?'Kill':(n>1?'+':'')+(20*Math.log10(n)).toFixed(1)+' dB'
const pct=n=>round(n*100)+'%'
const readouts={
  trim:v=>db(trackGain(v)),low:v=>db(eqRange(v)),mid:v=>db(eqRange(v)),high:v=>db(eqRange(v)),
  filter:v=>abs(v-.5)<.004?'Off':(v>.5?'HP ':'LP ')+pct(abs(v-.5)*2),
  monitor:v=>pct(v)+' cue',x:v=>v<.001?'A':v>.999?'B':abs(v-.5)<.006?'A + B':pct(v)+' B'
}

export function slider(ctx,{id,key,name,kind='knob',reset=.5,value,send,step=.01,format}){
  const knob=kind==='knob',vertical=kind!=='across'
  const node=named(el('div','','dbSlider '+kind+' '+key),key,id)
  const face=el('i'),outer=el('div','','dbRail')
  if(knob)face.append(el('em'))
  outer.append(face)
  node.tabIndex=0;node.setAttribute('role','slider')
  const label=(id!=null?'Deck '+(id+1)+' · ':'')+name
  const read=format||readouts[key]||pct
  node.setAttribute('aria-label',label)
  node.setAttribute('aria-valuemin','0');node.setAttribute('aria-valuemax','100')
  node.setAttribute('aria-orientation',vertical?'vertical':'horizontal')
  node.append(outer)
  let holding=null,current,zero,origin,changed=0,hiddenTempo
  function display(n){
    const num=(100*n).toFixed(2)
    const hide=key==='tempo'&&ctx.bus.byEar
    if(current===n&&hide===hiddenTempo)return
    hiddenTempo=hide
    current=n
    node.style.setProperty('--n',n)
    if(knob)node.style.setProperty('--angle',(n*278-139)+'deg')
    else node.style.setProperty('--value',num+'%')
    node.setAttribute('aria-valuenow',num)
    const str=hide?'By ear':read(n)
    node.setAttribute('aria-valuetext',str)
    node.title=label+'   /   '+str+'   ·   Drag, scroll or double-click to reset'
  }
  function adjust(n){
    n=unit(n)
    if(abs(n-.5)<.009&&reset===.5)n=.5
    display(n)
    changed=performance.now()
    if(send)send(n)
    else ctx.bus.send(key,id??0,n)
    if(!hiddenTempo&&key!=='x')ctx.info(label+'   ·   '+read(n),.85)
  }
  const move=e=>{
    if(holding!==e.pointerId)return
    const rect=outer.getBoundingClientRect()
    if(knob)adjust(zero+(origin-e.clientY)/(e.shiftKey?520:110))
    else if(vertical)adjust(1-(e.clientY-rect.top)/rect.height)
    else adjust((e.clientX-rect.left)/rect.width)
  }
  node.onpointerdown=e=>{
    if(e.button!==0||holding!=null)return
    e.preventDefault();node.setPointerCapture(e.pointerId)
    zero=current;origin=e.clientY;holding=e.pointerId;node.classList.add('held')
    if(!knob)move(e)
  }
  node.onpointermove=move
  node.onlostpointercapture=()=>{holding=null;node.classList.remove('held')}
  node.ondblclick=()=>adjust(reset)
  node.addEventListener('wheel',e=>{e.preventDefault();adjust(current-Math.sign(e.deltaY)*step*(e.shiftKey?.125:1))},{passive:false})
  node.onkeydown=e=>{
    const d=step*(e.shiftKey?.125:1)
    const n={ArrowUp:current+d,ArrowRight:current+d,ArrowDown:current-d,ArrowLeft:current-d,Home:0,End:1,Enter:reset}[e.key]
    if(n===undefined)return
    e.preventDefault();e.stopPropagation();adjust(n)
  }
  const update=()=>{
    if(holding!==null||current!=null&&performance.now()-changed<95)return
    display(unit(value?value():id==null?ctx.bus.state[key]:ctx.bus.state.decks[id][key]))
  }
  ctx.paint.push(update);update()
  return node
}
export function turntable(ctx,id){
  const disc=named(el('div','','dbWheel'),'jog',id)
  disc.tabIndex=0;disc.setAttribute('role','slider');disc.setAttribute('aria-label','Deck '+(id+1)+' jog wheel')
  disc.title='Turn to scrub · Scroll to nudge · Arrow keys move 1/16 beat'
  const line=el('i','','dbNeedle'),lcd=group('dbDial')
  const ring=group('dbRing',line)
  const speed=el('strong'),where=el('small'),extra=el('small')
  lcd.append(where,speed,extra)
  disc.append(group('dbGrooves',ring,lcd))
  let active=false,angle=0
  const polar=e=>{
    const r=disc.getBoundingClientRect()
    return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)
  }
  disc.onpointerdown=e=>{
    if(e.button!==0||ctx.bus.state.decks[id].cut<0)return
    e.preventDefault();disc.setPointerCapture(e.pointerId);active=true
    ctx.grips.add(release)
    angle=polar(e);ctx.bus.send('scrub',id)
  }
  disc.onpointermove=e=>{
    if(!active)return
    const pos=polar(e),delta=pos-angle
    const travel=Math.atan2(Math.sin(delta),Math.cos(delta))
    angle=pos;ctx.bus.send('scrub',id,travel/Math.PI*(e.shiftKey?.25:2))
  }
  function release(){
    if(active)ctx.bus.send('release',id)
    active=false
    ctx.grips.delete(release)
  }
  disc.onlostpointercapture=release
  disc.addEventListener('wheel',e=>{e.preventDefault();ctx.bus.send('nudge',id,-Math.sign(e.deltaY)/32)},{passive:false})
  disc.onkeydown=e=>{
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return
    e.preventDefault();e.stopPropagation();ctx.bus.send('nudge',id,(e.key==='ArrowLeft'?-1:1)/16)
  }
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id],song=tracks[d.cut]
    const pos=round(d.beat*90)
    if(line.dataset.pos!==String(pos)){
      line.style.transform='rotate('+pos+'deg)';line.dataset.pos=pos
      disc.setAttribute('aria-valuenow',String(round(d.beat*10)/10))
      disc.setAttribute('aria-valuemax',String(song?.beats||100))
    }
    setText(where,song?(d.jog?'VINYL':d.loop?'LOOP '+d.loop:'BAR '+(Math.floor(d.beat/4)+1)):'DECK')
    setText(speed,song?d.tempo.toFixed(1):String(id+1))
    setText(extra,song?(d.synced?'SYNC  ·  ':'')+song.code:'EMPTY')
    disc.classList.toggle('dbSpin',!!d.playing)
  })
  return disc
}
