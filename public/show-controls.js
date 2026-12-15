import {stageCalls} from './show-calls.js'
import {tastes} from './audience.js'
import {$,el,group,button} from './ui.js'
const symbols=['M7 20 3 11l2-1 3 4L6 6l2-.7 4 7 4-7 2 .7-2 8 3-4 2 1-4 9-5-1z M12 2v3M3 4l1.5 2M21 4l-1.5 2',
  'M2 9c3 0 3-5 6-5s4 5 7 5 4-5 7-5M2 15c3 0 3-5 6-5s4 5 7 5 4-5 7-5M2 21c3 0 3-5 6-5s4 5 7 5 4-5 7-5',
  'M12 6a5 5 0 1 0 10 0 5 5 0 1 0-10 0M13 3l7 7M12 8 3 19l2 2 11-10M4 14 2 12M9 4 8 2M6 8 2 7',
  'M12 4v16M6 10l6-6 6 6M5 17l7 5 7-5M1 13l3 3M23 13l-3 3']
function symbol(i){
  const ns='http://www.w3.org/2000/svg',node=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'path')
  node.setAttribute('viewBox','0 0 24 24');node.setAttribute('aria-hidden','true')
  line.setAttribute('d',symbols[i]);node.append(line);return node
}
const answers=n=>n===1?'1 joined':n+' joined'
export function callNote({best,manual}){
  const {id,t,count,groups,hit}=best
  const name=stageCalls[id].name
  const main=tastes[groups.indexOf(Math.max(...groups))]?.name
  const tip=id===3?hit?'A bass change landed near count five.':'Try it four counts before a bass return.':
    ['Leave the next four beats free after the clap.','Let the next phrase settle before another wave.','Leave a gap after the hook so the room can answer.'][id]
  const first=(manual>1?'Biggest response of '+manual+' calls · ':'')+name+' · '+answers(count)+'. '
  return {tag:'Stagecraft · unscored',t,copy:first+(count>2?main+' led the response. ':'')+tip}
}
export function crowdPads(render){
  const root=$('crowdPads'),open=$('callOpen')
  const auto=button('Auto off',()=>toggle(!automatic),'padAuto')
  auto.title='Let your DJ lead an occasional gesture after a musical change'
  const close=button('×',()=>panel(false),'padClose')
  close.setAttribute('aria-label','Close crowd gestures')
  const head=group('padTitle',el('strong','Lead the room'),el('span','Unscored'),auto,close)
  const label=el('b',''),count=el('span',''),hint=el('p','')
  label.setAttribute('aria-live','polite')
  const beats=Array.from({length:8},(_,i)=>el('i',i+1))
  const pads=stageCalls.map((c,i)=>{
    const pad=button('',()=>ask(i))
    pad.setAttribute('aria-keyshortcuts','Shift+'+(5+i))
    pad.title='Shift + '+(5+i)+' · '+c.prompt
    pad.append(symbol(i),el('span',c.name),el('kbd','⇧'+(5+i)))
    pad.onmouseenter=pad.onfocus=()=>{chosen=i;last=''}
    return pad
  })
  root.append(head,group('padKeys',...pads),group('padLine',label,count),group('padTime',...beats),hint)
  let enabled=false,automatic=false,chosen=0,last='',busy=false,audible=false
  function toggle(v){
    automatic=v;auto.textContent='Auto '+(v?'on':'off')
    auto.setAttribute('aria-pressed',String(v))
    last='';sync()
  }
  function sync(){render.callMode(enabled,automatic)}
  function panel(v){
    root.hidden=!v;open.setAttribute('aria-expanded',String(v));last=''
    if(v)position()
  }
  function position(){
    if(root.hidden)return
    root.style.top=Math.max(6,Math.min(document.querySelector('header').getBoundingClientRect().bottom-9,innerHeight-root.offsetHeight-8))+'px'
  }
  window.addEventListener('resize',position)
  open.onclick=()=>panel(root.hidden)
  function ask(i){
    if(!enabled)return
    chosen=i
    if(root.hidden&&!document.body.classList.contains('clean'))panel(true)
    if(audible&&!busy&&render.requestCall(i)){busy=true;last=''}
  }
  function enable(q){
    const active=!!q&&!q.waiting&&!q.warmup&&!q.skill&&q.src!=='lesson'
    if(active!==enabled){enabled=active;open.hidden=!active;panel(false)}
    if(active)sync()
  }
  function key(e){
    if(!enabled)return false
    if(e.shiftKey&&/^Digit[5-8]$/.test(e.code)){ask(+e.code.slice(-1)-5);return true}
    if(e.code==='KeyJ'&&!e.shiftKey&&!document.body.classList.contains('clean')){panel(root.hidden);return true}
    if(e.key==='Escape'&&!root.hidden&&!document.body.classList.contains('clean')){panel(false);return true}
    return false
  }
  function paint(c,beat,s){
    if(!enabled)return
    audible=!!s?.pulse&&!s.lost
    busy=!!c&&c.age!=null
    const a=busy?Math.floor(c.age):Math.floor(beat)%8
    const n=busy&&a<0?-1:a
    const stamp=[n,chosen,automatic,busy,audible,c?.id,c?.count,c?.hit,c?.auto].join('/')
    if(last===stamp)return
    last=stamp
    open.classList.toggle('leading',busy)
    const call=stageCalls[c?.id??chosen]
    const m=busy?(a<0?'Next beat':a<4?call.lead:call.reply):c?call.name+' · Done':(automatic?'Following the music':'Pick a cue')
    const title=audible?m:'Waiting for music'
    if(label.textContent!==title)label.textContent=title
    count.textContent=c?answers(c.count):'8 counts'
    hint.textContent=busy||!c?call.prompt:c.id===3?(c.hit?'Bass change near five. Watch the front row rise.':'Next time, count four beats back from the drop.'):call.prompt
    for(let j=0;j<8;j++){
      const target=busy&&(c.id===0?j%2===1:c.id===3?j===4:c.id===2?j>=4:false)
      beats[j].className=(target?'accent ':'')+(audible&&j===n?'here':'')
    }
    pads.forEach((pad,i)=>{
      pad.setAttribute('aria-pressed',String(busy&&i===c.id))
      pad.setAttribute('aria-disabled',String(!audible||busy))
    })
  }
  function finish(){
    enabled=false;open.hidden=true;panel(false);toggle(false)
    open.classList.remove('leading');busy=audible=false
  }
  auto.setAttribute('aria-pressed','false')
  return {paint,enable,key,finish}
}
