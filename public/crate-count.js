import {button,group,el} from './ui.js'
import {readClock} from './scan-points.js'

// Practice timer only. All final estimates use the two matched recordings.
export function promptAt(beat){
  const b=Math.max(0,Math.floor(beat)),bar=1+Math.floor(b/4)
  const [goal,title]=b<96?[96,'Start B with lows down']:b<128?[128,'Pass the low end']:b<160?[160,'Leave B on its own']:b<192?[192,'Keep B up to hear it solo']:[0,'Your mix is ready to check']
  const left=goal-b
  return {bar,pulse:b%4+1,left,title,action:b>=96&&b<100?'Bring in B':b>=128&&b<132?'Swap the lows':b>=160&&b<164?'B solo':null}
}

export function countAlong(pair,stop){
  const pip=window.documentPictureInPicture
  let origin=null,first=0,hits=0,last=0,mini=null,other=null,disposed=false,blind=false,lastLabel=''
  const toggle=button('Hide hints',()=>{blind=!blind;toggle.textContent=blind?'Show hints':'Hide hints';paint()})
  const rejoin=button('Count A from now',()=>{origin=last;paint()})
  const pop=button('Mini ↗',float)
  pop.hidden=!pip?.requestWindow
  const label=el('strong'),beats=el('span'),at=el('small')
  const desk=group('countGuide',group('countMain',beats,label),at)
  const row=group('crateRow',toggle,rejoin,pop)
  const error=el('small')
  const view=group('countAlong',desk,row,error)
  function paint(){
    const p=origin==null||blind?null:promptAt((last-origin)*pair.bpm/60)
    const current=blind?'By ear':!p?'Waiting for A':'Bar '+p.bar+'  ·  Beat '+p.pulse
    const action=p?.action||p?.title||(blind?'Listen for the phrase':'Start '+pair.names[0]+' from the first kick')
    const line=!p?'Timer follows the first strong sound. Check the count against deck A.':p.action?'On this bar':p.left>8?'In '+Math.ceil(p.left/4)+' A bars':p.left>0?'In '+p.left+' beat'+(p.left===1?'':'s'):'Stop when you’re ready.'
    const text=current+action+line
    if(text!==lastLabel){
      label.textContent=action;beats.textContent=current;at.textContent=line
      desk.classList.toggle('on',!!p?.action);lastLabel=text
    }
    if(other){
      other.now.textContent=readClock(Math.floor(last))+'  /  '+current
      other.title.textContent=action;other.note.textContent=line
      other.title.style.color=p?.action?'#d8ff63':'white'
    }
  }
  async function float(){
    if(mini){close();return}
    pop.disabled=true
    try{
      const win=await pip.requestWindow({width:358,height:204})
      if(disposed){win.close();return}
      mini=win;pop.textContent='Close mini';error.textContent=''
      win.addEventListener('pagehide',()=>{
        if(win===mini){mini=null;other=null;pop.textContent='Mini ↗'}
      },{once:true})
      const doc=win.document
      doc.title='Nightshift · Mix exercise'
      const style=doc.createElement('style')
      style.textContent='body{background:#16152b;color:#e7e8ff;font:14px Segoe UI,sans-serif;padding:13px;margin:0}b{font:700 14px Consolas,monospace;color:#74f5df}h2{font-size:20px;margin:9px 0 5px}p{color:#cccee5;margin:0 0 11px}button{font-weight:bold;background:#d8ff63;color:#12111d;border:0;border-radius:5px;padding:9px 14px;cursor:pointer;margin:3px 8px 3px 0}button+button{color:white;background:#3a375c}'
      doc.head.append(style)
      const now=doc.createElement('b'),title=doc.createElement('h2'),note=doc.createElement('p')
      const end=doc.createElement('button'),sync=doc.createElement('button')
      end.textContent='Stop & check';end.onclick=stop;sync.textContent='Count A from now';sync.onclick=()=>rejoin.click()
      doc.body.append(now,title,note,end,sync)
      other={now,title,note}
      paint()
    }catch{error.textContent='Mini is unavailable. Keep this window visible for the count.'}
    finally{pop.disabled=false}
  }
  function close(){
    const win=mini;mini=other=null
    pop.textContent='Mini ↗'
    if(win&&!win.closed)win.close()
  }
  paint()
  return {view,update(t,rms){
    last=t
    if(origin==null){
      if(rms>.012){
        if(!hits)first=Math.max(0,t-.04)
        if(++hits>=3)origin=first
      }else hits=0
    }
    paint()
  },close(){disposed=true;close()}}
}
