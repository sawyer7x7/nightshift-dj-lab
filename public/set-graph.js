import {targetAt,onClock} from './set-route.js'
import {rooms} from './engine.js'
const palette=['#85d8f7','#77e3bf','#e0e970','#ffbf80','#ff8eab','#baa0ff']
const tint=(i,n)=>palette[Math.min(5,Math.floor(i*6/n))]
const point=(g,x,y,r)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function line(g,x,y,x2,y2){
  g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()
}
export function timelinePlot(canvas,route,plan,active,time=-1){
  const {duration,steps}=route
  if(!duration)return
  const width=Math.max(260,canvas.clientWidth),height=Math.max(70,canvas.clientHeight)
  const scale=Math.min(2,window.devicePixelRatio||1)
  canvas.width=Math.floor(width*scale);canvas.height=Math.floor(height*scale)
  const g=canvas.getContext('2d')
  g.scale(scale,scale)
  const pad=8,w=width-2*pad,h=height-23,map=t=>pad+t*w/duration,y=v=>h-v*(h-6)
  const areas=[]
  g.lineWidth=1
  for(let j=1;j<4;j++){
    g.strokeStyle='#ffffff19';line(g,pad,y(j/4),width-pad,y(j/4))
  }
  const font='bold 12px Consolas, monospace'
  g.font=font
  for(const s of steps){
    const {i,cut}=s,on=i===active,c=tint(i,steps.length)
    const x=map(s.focus),end=map(steps[i+1]?.focus??duration),sw=Math.max(1,end-x-2)
    const top=y((cut.energy||5)/10)
    areas.push({x,end})
    if(on){g.fillStyle='#ffffff0c';g.fillRect(x,0,sw,h)}
    const shade=g.createLinearGradient(0,top,0,h+1)
    shade.addColorStop(0,c+(on?'bf':'7a'));shade.addColorStop(1,c+'21')
    g.fillStyle=shade;g.fillRect(x,top,sw,h-top)
    g.fillStyle=on?'#ffffff':c;g.fillRect(x,top,sw,on?3:2)
    if(!cut.energy){
      g.save();g.beginPath();g.rect(x,top,sw,h-top);g.clip();g.strokeStyle='#effaff3d'
      for(let px=x-60;px<end;px+=7)line(g,px,h,px+70,h-70)
      g.restore()
    }
    if(sw>28){
      g.fillStyle='#fafaff';g.textAlign='center'
      g.fillText(String(i+1).padStart(2,'0'),x+sw*.5,h-4)
    }
    if(s.move?.seconds){
      g.fillStyle='#d9fff377';g.fillRect(map(s.at),h+1,w*s.move.seconds/duration,3)
    }
    if(cut.pin&&sw>10){
      g.fillStyle=c;point(g,x+6,6,2.2)
    }
  }
  g.setLineDash([6,4]);g.lineWidth=2;g.strokeStyle='#e3fc59';g.beginPath()
  for(const v of [0,.5,1])g.lineTo(pad+v*w,y(targetAt(plan.room,v)))
  g.stroke();g.setLineDash([])
  g.fillStyle='#d3d1e3';g.font='11px Consolas, monospace'
  for(const n of width>600?[0,.25,.5,.75,1]:[0,.5,1]){
    g.textAlign=n===0?'left':n===1?'right':'center';g.fillText(onClock(n*duration),pad+n*w,height-3)
  }
  if(time>=0){
    const x=map(time)
    g.strokeStyle='#ffffff';g.lineWidth=2;line(g,x,1,x,h+2)
    g.fillStyle='#ffffff';point(g,x,5,4)
  }
  canvas.areas=areas
  canvas.setAttribute('aria-label','Your track energy compared with the '+rooms[plan.room].name+' target of '+rooms[plan.room].target.map(x=>Math.round(x*100)+'%').join(', ')+'. Choose a track from the list to edit.')
}
// Three sleeve illustrations built from the same palette as their venue.
export function setCover(index){
  const art=document.createElement('canvas')
  art.setAttribute('aria-hidden','true')
  art.width=640;art.height=270
  const g=art.getContext('2d')
  const colors=[['#3a2480','#fa6797','#ffbe75','#6b3cbd'],['#0b2b5d','#7957ff','#79faff','#30849d'],['#31244c','#b94868','#fad079','#ce7343']][index]
  const grad=g.createLinearGradient(320,0,320,270)
  grad.addColorStop(0,colors[0]);grad.addColorStop(1,colors[1])
  g.fillStyle=grad;g.fillRect(0,0,640,270)
  for(let i=0;i<90;i++){
    g.fillStyle=i%4?'#ffffff50':'#fffaff'
    point(g,Math.abs(Math.sin(873*i)*640),Math.abs(Math.cos(713*i)*155),i%4?.85:1.6)
  }
  const x=[445,190,403][index]
  g.fillStyle=colors[2];point(g,x,125,87)
  g.strokeStyle=colors[2];g.lineWidth=1.6
  for(let i=1;i<5;i++){g.beginPath();g.arc(x,125,90+i*8,0,Math.PI*2);g.stroke()}
  for(let i=0;i<7;i++){g.fillStyle=colors[1];g.fillRect(x-88,124+i*12,176,1+i*1.2)}
  for(let layer=0;layer<3;layer++){
    g.fillStyle=[colors[3],colors[0],'#151334'][layer]
    g.beginPath();g.moveTo(0,270)
    for(let d=0;d<=660;d+=20){
      const p=d/20,alt=170+layer*27-Math.pow(Math.sin(p*1.86+layer*1.2),2)*33-19*Math.cos(d/47+layer)
      if(index){g.lineTo(d,alt);g.lineTo(d+20,alt)}else g.lineTo(d,alt)
    }
    g.lineTo(660,270);g.closePath();g.fill()
  }
  if(index===1){
    for(let i=0;i<200;i++){
      const d=10+20*(i%32),alt=228+Math.floor(i/32)*8
      g.fillStyle=i%7?'#35fed28c':'#fff1a5';if(Math.sin(i*367)>.05)g.fillRect(d,alt,8,3)
    }
  }else{
    g.strokeStyle=colors[2]+'ac';g.lineWidth=1.4
    for(let j=0;j<28;j++)line(g,x+(j-14)*9,220,x+(j-14)*53,270)
    for(const y of [220,224,231,242,258])line(g,0,y,640,y)
  }
  g.save();g.translate(x+(index===1?145:-130),113);g.rotate(-.31)
  for(let i=0;i<5;i++){
    g.strokeStyle=i%2?'#f3f2fdac':colors[2];g.lineWidth=4-i*.55
    g.beginPath();g.ellipse(0,0,156+9*i,31+i*2,0,0,Math.PI*2);g.stroke()
  }
  g.fillStyle='#fffcef';point(g,110,-23,10);g.restore()
  return art
}
