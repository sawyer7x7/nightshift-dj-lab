import {el,group} from './ui.js'
import {stamp,clamp} from './engine.js'
import {perSecond} from './scan-meter.js'

const dim=1512
function field(data,canvas,from,to,options,pace){
  const g=canvas.getContext('2d'),h=canvas.height,span=to-from
  const x=t=>Math.round((t-from)*dim/span)
  g.fillStyle='#080910';g.fillRect(0,0,dim,h)
  const grain=Math.max(1,Math.ceil(span*perSecond/(dim/2))),n=data.levels.length
  const half=h*.53,limit=Math.min(n,Math.ceil(to*perSecond))
  const shape=[],curve=[]
  for(let i=Math.floor(from*perSecond);i<limit;i+=grain){
    const first=i/perSecond,end=Math.min(limit,i+grain)
    let p=0,lo=0,hi=0,energy=0,bpm=0,point=0
    for(let j=i;j<end;j++){
      const value=data.levels[j]
      if(p<value){p=value;lo=data.lows[j];hi=data.highs[j]}
      energy+=data.energy[j]
      if(data.tempo[j]>0){bpm+=data.tempo[j];point++}
    }
    const center=x(first),wide=Math.max(1,x(end/perSecond)-center-1)
    const size=h*.38*Math.pow(Math.min(1,Math.sqrt(p)*3),.58)
    const bass=Math.min(1,Math.sqrt(lo/(p+1e-8)))
    const air=Math.min(1,Math.sqrt(hi/(p+1e-8))*1.55)
    shape.push({center,wide,size,bass,air})
    curve.push({px:center,y:pace?point?1-clamp((bpm/point-65)/135):null:1-energy/(end-i)})
  }
  g.fillStyle='#141525';g.fillRect(x(options.start),0,x(options.end)-x(options.start),h)
  g.fillStyle='#b6b2ff24'
  for(let row=1;row<=3;row++)g.fillRect(0,Math.round(row*h*.25),dim,1)
  for(const {center,wide,size,bass,air} of shape){
    g.fillStyle='#575499';g.fillRect(center,half-size,wide,2*size)
    g.fillStyle='#ba63bc';g.fillRect(center,half-size*bass*.84,wide,2*size*bass*.84)
    g.fillStyle='#68c9de';g.fillRect(center,half-size,wide,size*air)
  }
  g.fillStyle='#99abcf'
  g.fillRect(0,Math.round(half),dim,1)
  const tick=[.5,1,2,4,5,10,15,30,60,120,300,600,900,1800,3600].find(step=>span/step<16)||3600
  g.fillStyle='#e6eeff4b'
  for(let t=Math.ceil(from/tick)*tick;t<to;t+=tick)g.fillRect(x(t),0,1,h)
  g.lineWidth=3;g.strokeStyle=pace?'#ffbd79':'#d5fa56'
  g.beginPath()
  let drawn=false
  for(const {px,y} of curve){
    if(y==null){drawn=false;continue}
    if(!drawn)g.moveTo(px,9+y*(h-18));else g.lineTo(px,9+y*(h-18))
    drawn=true
  }
  g.stroke()
  for(const m of options.points){
    if(m.t<from||m.t>to)continue
    const px=x(m.t)
    if(m.type==='track'){
      g.fillStyle='#eff5fe8c';g.fillRect(px,0,1,h)
      g.fillStyle='#eff5fe';g.fillRect(px,0,5,12)
    }else{
      g.fillStyle=m.type==='note'?'#ff83b7':'#d6fc56'
      g.beginPath();g.moveTo(px-6,h);g.lineTo(px,h-11);g.lineTo(px+6,h);g.closePath();g.fill()
    }
  }
  options.pins.forEach((t,i)=>{
    if(t==null||t<from||t>to)return
    const px=x(t)
    g.fillStyle=i?'#ff83b7':'#73e8e2';g.fillRect(px,0,2,h)
    g.fillRect(Math.min(px,dim-26),0,26,26)
    g.fillStyle='#10111a';g.font='bold 21px monospace';g.fillText('AB'[i],Math.min(px,dim-26)+6,20)
  })
  g.fillStyle='#fff';g.fillRect(x(options.at)-1,0,3,h)
}
export function chart(data,choose){
  const canvas=el('canvas'),labels=group('plotLabels'),cursor=el('i','','soundCursor')
  canvas.width=dim;canvas.height=242
  const rail=group('mixPlot',canvas,cursor)
  canvas.setAttribute('aria-label','Recording overview. Use the time field or the slider to move the listening position.')
  let from=0,to=data.duration
  const position=e=>{
    const r=canvas.getBoundingClientRect()
    return from+clamp((e.clientX-r.left)/r.width)*(to-from)
  }
  canvas.addEventListener('click',e=>choose(position(e)))
  canvas.addEventListener('pointermove',e=>{canvas.title=stamp(position(e))+'  ·  Click to review'})
  function draw(options){
    const {at,zoom,pace}=options
    const span=Math.min(data.duration,zoom||data.duration)
    from=clamp(at-span/2,0,data.duration-span)
    to=from+span
    labels.replaceChildren(...Array.from({length:5},(_,i)=>el('span',stamp(from+span*i/4))))
    field(data,canvas,from,to,options,pace)
  }
  function move(t){
    cursor.hidden=t==null||t<from||t>to
    if(!cursor.hidden)cursor.style.left=(t-from)/(to-from)*100+'%'
  }
  move(null)
  return {plot:group('monitorPlot',rail,labels),draw,move}
}
