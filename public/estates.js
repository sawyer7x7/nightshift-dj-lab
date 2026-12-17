import {dollars} from './money.js'
import {properties} from './market.js'
import {normalizeLook} from './look.js'
import {$} from './ui.js'

// Original screen-print property postcards.
export function estateCard(p){
  const v=document.createElement('canvas');v.width=304;v.height=190;v.className='estateCard'
  const c=v.getContext('2d'),i=properties.indexOf(p),ink='#19132f'
  const bg=c.createLinearGradient(0,0,0,190)
  bg.addColorStop(0,['#42386b','#622d65','#e45672','#14526c','#40357e','#332672'][i]);bg.addColorStop(1,p.color)
  c.fillStyle=bg;c.fillRect(0,0,304,190)
  const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const circle=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()}
  const tri=(x,y,w,h,color)=>{c.beginPath();c.moveTo(x,y);c.lineTo(x-w,y+h);c.lineTo(x+w,y+h);c.closePath();c.fillStyle=color;c.fill()}
  for(let j=0;j<44;j++)circle((j*1537)%304,(j*389)%91,j%4?.9:1.7,'#fff4e175')
  circle(i===4?172:218,54,i===4?78:30,'#ffeac0')
  if(i<2){
    for(let j=0;j<10;j++){
      const top=21+(j*137)%84
      box(j*32,top,33,200,ink)
      for(let k=0;k<19;k++)if((k+j)%3)box(j*32+5+k%2*13,top+6+13*Math.floor(k/2),8,6,k%4?p.color:'#fff0b0')
    }
    if(i===1){box(0,147,304,43,'#57407d');for(let j=0;j<24;j++)box((j*137)%304,147+j*11%42,9+j%19,2,p.color)}
    else{box(0,0,20,190,ink);box(282,0,25,190,ink);box(136,0,16,190,ink);box(0,135,304,65,ink);circle(36,149,23,p.color)}
  }else if(i===2){
    box(0,85,304,115,'#15619a')
    for(let j=0;j<21;j++)box(192+(j*31)%41,86+3*j,j%3?24:42,2,j%3?'#ffeb9d':p.color)
    circle(61,309,202,ink);c.save();c.translate(86,133);c.rotate(-.28);box(-5,-85,12,105,ink)
    c.translate(0,-80)
    for(let j=0;j<8;j++){c.rotate(.76);c.beginPath();c.ellipse(31,3,40,8,.12,0,Math.PI*2);c.fillStyle=ink;c.fill()}
    c.restore()
  }else if(i===3){
    tri(96,11,136,106,'#597692');tri(158,61,119,99,'#395d6d');box(0,115,304,91,ink)
    for(let j=0;j<15;j++)tri(j*22,22+(j*47)%68,19,102,ink)
    box(105,107,113,67,'#4b3349');tri(161,47,83,64,'#ffc58d');tri(161,56,73,59,ink)
    for(let j=0;j<4;j++)box(114+j*25,119,19,25,'#ffae6c')
  }else if(p.id==='atrium'){
    for(let j=0;j<15;j++){
      const top=73+(j*37)%60
      box(j*21,top,22,118,'#443378')
      for(let k=0;k<5;k++)box(j*21+6,top+5+11*k,6,4,k%2?'#ffbb93':p.color)
    }
    for(const r of [112,142,156]){
      c.beginPath();c.ellipse(152,160,r,r,0,Math.PI,Math.PI*2);c.strokeStyle=ink;c.lineWidth=6;c.stroke()
    }
    box(0,118,304,5,ink);box(150,0,5,120,ink);box(0,168,304,22,ink)
    for(const k of [-1,1])for(let j=0;j<21;j++){
      const x=152+k*(83+(j*31)%78),y=158-j*71%65
      c.fillStyle=j%2?'#135554':ink;c.beginPath();c.ellipse(x,y,11,32,k*(j%4-2)*.5,0,Math.PI*2);c.fill()
      if(j%4===0)circle(x,y-18,5,'#ff8cc7')
    }
  }else{
    for(let j=0;j<4;j++){c.beginPath();c.ellipse(151,85,183,31+j*4,-.28,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=5;c.stroke()}
    circle(47,44,19,'#80e6eb');circle(273,154,31,ink)
  }
  v.setAttribute('aria-hidden','true')
  return v
}
export function setupTours(s,shop,navigate,showScreen,goHome){
  function leave(){
    $('tourCard').hidden=true;goHome();shop.open('estate',false)
  }
  $('tourBack').onclick=leave
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('tourCard').hidden&&!document.querySelector('dialog[open]'))leave()
  })
  shop.setTour(p=>{
    const look=normalizeLook(s.look)
    look.home=s.homes[p.id]?{...s.homes[p.id]}:{...normalizeLook().home,...p.base,companion:s.look.home.companion}
    navigate('tour');showScreen(8,{look,property:p.id})
    $('tourCard').hidden=false;$('tourName').textContent=p.name
    $('tourNote').textContent=p.area+'  /  '+(p.id===s.address?'Current home':s.homes[p.id]?'Owned':dollars(p.cost))+'  ·  Use cameras 1–4 to explore'
  })
}
