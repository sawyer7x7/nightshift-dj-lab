import {dbText} from './level-trace.js'
import {stamp,clamp} from './engine.js'
import {el,button,group} from './ui.js'

export function levelView(trace,seek,length){
  if(!trace||trace.seen<5)return
  const view=el('details','','lowTrace')
  const heading=el('summary','Low end & level')
  const plot=el('canvas');plot.width=1024;plot.height=200;plot.setAttribute('role','img')
  const g=plot.getContext('2d')
  let points=null
  const tip=el('p'),from=el('span'),to=el('span')
  const middle=el('strong'),axis=group('traceAxis',from,middle,to)
  const table=group('traceTable')
  const set=t=>seek(clamp(t,0,length))
  const prev=button('−0.25s',()=>set(points.t-.25))
  const next=button('+0.25s',()=>set(points.t+.25))
  const controls=group('traceControls',prev,el('span','Move the center'),next)
  plot.onclick=e=>{
    const r=plot.getBoundingClientRect()
    const v=(e.clientX-r.left)/r.width
    set(points.t+(v-.5)*32*points.step)
  }
  const note=el('small','Each row uses its own two seconds before the center as 0 dB. The center spans one second. After covers the next two seconds. Lows below 155 Hz are estimated from the master, including kicks. Gaps mean missing data.')
  view.append(heading,axis,plot,controls,table,tip,note)
  const at=t=>t>=0&&t<=length+.02?stamp(t)+'.'+String(Math.floor((t%1)*100+.00001)).padStart(2,'0'):'—'
  function select(t){
    if(!Number.isFinite(t))return
    points=trace.inspect(t)
    const d=points
    from.textContent=at(t-16*d.step);to.textContent=at(t+16*d.step)
    middle.textContent=at(t)
    heading.textContent='Low end & level  ·  '+stamp(t)
    tip.textContent=d.tip
    table.replaceChildren(el('span','vs. before'),el('span','Center'),el('span','After'),
      el('b','Master'),el('strong',dbText(d.center.main)),el('strong',dbText(d.after.main)),
      el('b','Low end'),el('strong',dbText(d.center.low)),el('strong',dbText(d.after.low)))
    plot.setAttribute('aria-label','Changes in master and low-end levels around '+at(t)+'. '+[...table.children].map(v=>v.textContent).join(' '))
    paint()
  }
  function paint(cursor){
    if(!view.open||!points)return
    const {step,t,bars}=points,X=v=>512+v/step*32,Y=y=>100-clamp(y,-14,14)*6.5
    g.fillStyle='#100e1c';g.fillRect(0,0,1024,200)
    g.fillStyle='#ffffff0b';g.fillRect(X(-2.5),0,X(2.5)-X(-2.5),200)
    g.fillStyle='#fc96cf14';g.fillRect(X(-.5),0,X(.5)-X(-.5),200)
    for(const d of [-12,-6,0,6,12]){
      g.fillStyle=d===0?'#cbcfed5a':'#abadd025';g.fillRect(0,Y(d),1024,2)
    }
    for(const [k,c] of [['main','#b0fbf6'],['low','#ff9acb']]){
      g.strokeStyle=g.fillStyle=c;g.lineWidth=4.1;g.beginPath()
      let start=true
      for(let i=0;i<32;i++){
        const y=bars[i][k],x=i*32+16
        if(y==null){start=true;continue}
        if(start)g.moveTo(x,Y(y));else g.lineTo(x,Y(y))
        start=false
        g.fillRect(x-2.8,Y(y)-2.8,5.6,5.6)
      }
      g.stroke()
    }
    g.fillStyle='#ece5f299';g.fillRect(511,0,2,200)
    if(cursor!=null){g.fillStyle='#d6fc56';g.fillRect(X(cursor-t)-2,0,4,200)}
    g.font='bold 19px monospace';g.textBaseline='middle'
    for(const delta of [12,0,-12]){
      g.fillStyle='#0e0c19da';g.fillRect(0,Y(delta)-12,47,25)
      g.fillStyle='#e6e0ff';g.fillText((delta>0?'+':'')+delta,5,Y(delta))
    }
  }
  view.ontoggle=()=>paint()
  return {view,select,paint}
}
