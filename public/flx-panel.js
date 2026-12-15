import {Shortcuts,shortcutNames,shortcutControl} from './flx-input.js'
import {el,group,button,$} from './ui.js'

const noteText=n=>'Ch '+n.ch+' · Note '+n.k+(n.label==='Button'?'':' · '+n.label)
const controls=['Trim','High EQ','Mid EQ','Low EQ','Color FX','Fader','Tempo']
export function flxPanel({getSession}){
  const view=$('flxPanel'),body=$('flxChannels'),rows=$('flxBinds')
  let keys,seen,cells,headings,next=0,auto,linked=false
  const pending=$('flxWaiting'),status=$('flxResult')
  const cancel=()=>{
    clearTimeout(auto);keys.cancel();pending.hidden=true
    for(const b of rows.querySelectorAll('button'))b.disabled=false
  }
  function start(action){
    if(!linked||!keys.begin(action))return
    for(const b of rows.querySelectorAll('button'))b.disabled=true
    pending.hidden=false;status.textContent=''
    pending.replaceChildren(el('span','Press one button for “'+shortcutNames[action]+'” within 15 seconds.'),button('Cancel',cancel))
    auto=setTimeout(cancel,15000)
  }
  function draw(){
    rows.replaceChildren()
    for(const [action,label] of Object.entries(shortcutNames)){
      const assigned=keys.keys[action]
      const b=assigned?button('Clear',()=>{keys.clear(action);status.textContent='Shortcut cleared.';draw()}):button('Learn',()=>start(action))
      b.dataset.assign=action
      rows.append(group('flxRow',group('',el('b',label),el('small',assigned?noteText(assigned):'No shortcut')),b))
    }
  }
  function connect(){
    linked=true;keys=new Shortcuts()
    view.hidden=false;seen=new Map();cells=new Map();headings=[];next=0
    $('flxScreen').textContent='Waiting for input'
    $('flxCross').value=0;$('flxCrossValue').textContent='—'
    pending.hidden=true;status.textContent=''
    body.replaceChildren(el('span','Last touch'))
    for(const id of [3,1,2,4]){
      const h=el('strong','D'+id)
      headings.push({id,h});body.append(h)
    }
    for(const label of controls){
      body.append(el('span',label))
      for(const id of [3,1,2,4]){
        const cell=el('small','—')
        cells.set(id+label,cell);body.append(cell)
      }
    }
    draw()
  }
  function clear(){
    if(!linked)return
    cancel();linked=false;keys=null;seen.clear();view.hidden=true
    body.replaceChildren();rows.replaceChildren();status.textContent=''
    $('flxScreen').textContent=''
  }
  $('config').addEventListener('close',()=>{if(linked)cancel()})
  view.addEventListener('toggle',()=>{if(linked&&!view.open)cancel()})
  function note(n){
    if(!linked)return
    if(view.open&&$('config').open)$('flxScreen').textContent=noteText(n)
    if(keys.capture(n)){
      clearTimeout(auto)
      const assign=button('Use button',()=>{
        if(keys.assign()){
          status.textContent='Ready for live sets. This shortcut clears when you disconnect.'
          cancel();draw()
        }else status.textContent='That button is already in use. Cancel, then clear the old shortcut.'
      },'primary')
      pending.replaceChildren(el('span',shortcutNames[keys.learning]+'  ·  '+noteText(n)),assign,button('Cancel',cancel))
      return
    }
    const action=keys.match(n),q=getSession()
    const target=shortcutControl(action,q)
    if(target&&!document.querySelector('dialog[open]'))$(target).click()
  }
  function motion(m){
    if(!linked)return
    if(m.type==='turn'){
      const name=m.label==='Shift tempo'?'Tempo':m.label
      seen.set(m.deck+name,m)
      if(view.open&&$('config').open)$('flxScreen').textContent=(m.deck?'D'+m.deck+'  /  ':'')+m.label+'  ·  '+(m.value*100).toFixed(1)+'%  ·  '+m.bits+' bit'
    }
  }
  function update(n,ds){
    if(!linked||!view.open||!$('config').open||n<next)return
    next=n+.1
    for(const {id,h} of headings){
      const live=ds.some(d=>d.id===id)
      h.classList.toggle('on',live)
      const title='D'+id+(live?' ●':'')
      if(h.textContent!==title)h.textContent=title
    }
    for(const [key,m] of seen){
      const value=Math.round(100*m.value)+'%'
      if(key==='0Crossfader'){
        $('flxCross').value=m.value;$('flxCrossValue').textContent=value
        continue
      }
      const cell=cells.get(key)
      if(!cell||cell.textContent===value)continue
      cell.style.setProperty('--travel',value);cell.textContent=value
    }
  }
  return {connect,clear,note,motion,update}
}
