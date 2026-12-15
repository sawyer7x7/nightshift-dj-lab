import {palettes,keyText,cutId,bandmates} from './composition.js'

const {PI,sin,cos}=Math,turn=2*PI
export function drawCover(c,w,h,song){
  const [,ink,base,lit,cream]=palettes[song.palette]
  const gold=song.spins?.length===3
  const radial=(x,y,r,from,to)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,from);g.addColorStop(1,to)
    return g
  }
  const grad=(x,y,v,t,a,b)=>{
    const g=c.createLinearGradient(x,y,v,t)
    g.addColorStop(0,a);g.addColorStop(1,b);return g
  }
  function oval(color,x,y,rx,ry=rx,angle=0,stroke=0,start=0,end=turn){
    c.beginPath();c.ellipse(x,y,rx,ry,angle,start,end)
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function polygon(color,xy,stroke=0){
    c.beginPath()
    for(const [x,y] of xy)c.lineTo(x,y)
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke()}
    else{c.closePath();c.fillStyle=color;c.fill()}
  }
  function star(x,y,r,col=cream){
    polygon(col,[[x,y-r],[x+.18*r,y-.21*r],[x+.77*r,y],[x+.18*r,y+.14*r],[x,y+r],[x-.16*r,y+.16*r],[x-.82*r,y],[x-.2*r,y-.2*r]])
  }
  function type(str,x,y,font,color,width,align='left'){
    c.textAlign=align;c.fillStyle=color;c.font=font;c.fillText(str,x,y,width)
  }
  const seed=Number.parseInt(cutId(song).slice(4),16)
  let num=seed
  const random=()=>((num=Math.imul(num,1664525)+1013904223>>>0)/4294967296)
  c.save();c.scale(w/600,h/600);c.beginPath();c.rect(0,0,600,600);c.clip()
  c.fillStyle=ink;c.fillRect(0,0,600,600)
  c.fillStyle=radial(300,255,340,base,ink);c.fillRect(0,0,600,535)
  for(let i=0;i<224;i++){
    const x=random()*600,y=random()*493,r=.42+random()**4*1.5
    if(i%24===0)star(x,y,5.1)
    else oval(i%2?cream:lit,x,y,r)
  }
  c.save()
  if(song.shape===0){
    for(let i=0;i<4;i++)oval(lit,300,255,195+i*21,98+i*16,-.52,1.35)
    const r=143
    oval(grad(195,144,336,366,cream,base),300,252,r)
    c.save();c.beginPath();c.arc(300,252,r,0,turn);c.clip()
    for(let i=0;i<16;i++){
      c.fillStyle=i<7?base:ink;c.globalAlpha=.7;c.fillRect(135,211+i*13,347,1+i*.63)
    }
    c.restore()
    oval(cream,300,255,248,61,-.52,12,0,PI)
    oval(lit,300,255,272,68,-.52,3,.06,PI-.06)
    oval(radial(465,122,58,cream,base),482,141,37)
    star(152,146,24);star(435,351,16);star(457,363,8)
  }else if(song.shape===1){
    oval(grad(300,76,300,338,cream,lit),300,227,139)
    for(let i=0;i<26;i++){
      const points=[[0,531]]
      for(let k=0;k<=100;k++){
        const x=6*k,y=236+i*9+52*sin(x/107+i*.09)+22*sin(x/55-i*.099+1.12)
        points.push([x,y])
      }
      points.push([600,531]);polygon(i%5===4?base:ink,points)
      polygon(i%3?lit:cream,points.slice(1,-1),1+i%4*.53)
    }
    for(let i=0;i<8;i++)star(66+61*i,135+40*sin(1.6*i)+i*2,5+i%3*3,ink)
  }else if(song.shape===2){
    c.translate(300,247);c.rotate((seed%32)*.06)
    for(let i=20;i>0;i--){
      c.rotate(.31)
      const y=36+((i*7)%4)*3
      oval(grad(0,-207,0,-63,i%2?cream:lit,base),0,-127,y,101,0)
      oval(ink,0,-138,y*.64,78,0,2.1)
    }
    oval(ink,0,0,92)
    for(let j=0;j<9;j++)oval(j%3?lit:cream,0,0,86-j*5,86-j*5,0,1.3)
    star(0,0,49)
  }else if(song.shape===3){
    c.translate(300,262)
    for(let i=0;i<24;i++){
      c.rotate(.2618)
      polygon(i%3===0?cream:lit,[[-4,122],[0,215+(i%4)*8],[4,122]])
    }
    c.rotate(-.17)
    for(let i=0;i<3;i++){
      c.rotate(turn/3)
      polygon(ink,[[-148,88],[0,-199],[149,88]])
      polygon(grad(-122,89,97,-71,lit,base),[[-146,86],[1,-193],[31,-145],[-90,86]])
      polygon(cream,[[-146,86],[1,-193],[4,-185],[-138,86]])
    }
    star(0,0,51)
  }else if(song.shape===4){
    c.translate(300,251)
    for(let i=0;i<25;i++){
      const r=244-i*8.3
      c.rotate(.118)
      const xy=Array.from({length:7},(_,k)=>[cos(k*turn/6)*r,sin(k*turn/6)*r])
      polygon([ink,base,lit,cream][i%4],xy,4.7)
    }
    star(0,0,38)
  }else{
    oval(grad(300,103,300,320,cream,lit),300,241,142)
    for(let i=0;i<8;i++){
      c.fillStyle=base;c.fillRect(153,215+14*i,294,1.3+i*.8)
    }
    for(let i=0;i<8;i++){
      const points=[[0,600]]
      for(let j=0;j<=46;j++)points.push([j*13.1,308+21*i+71*sin(j*.182+i*.56)+random()*18])
      points.push([600,600])
      polygon(i%3?ink:base,points)
      polygon([cream,base,lit][i%3],points.slice(1,-1),2)
    }
    for(let i=0;i<7;i++)star(88+68*i,143+sin(i*2.4)*71,4+i%3*5,i>1&&i<6?ink:cream)
  }
  c.restore()
  const fade=c.createLinearGradient(0,377,0,513)
  fade.addColorStop(0,ink+'00');fade.addColorStop(1,ink)
  c.fillStyle=fade;c.fillRect(0,375,600,185)
  c.fillStyle=ink;c.fillRect(0,550,600,50)
  const mono='bold 17px Consolas,monospace'
  type('N / S   '+String(song.genre+1).padStart(2,'0'),29,43,mono,cream,212)
  type(keyText(song.key).toUpperCase()+'    '+song.bpm+' BPM',571,43,mono,cream,288,'right')
  const who=(song.artist||'Nightshift')+(song.guest?'  ×  '+bandmates[song.guest].label:'')
  type(who.toUpperCase(),29,466,'bold 26px Consolas,monospace',lit,529)
  type((song.title||'Studio take').toUpperCase(),23,530,'italic 900 64px "Arial Black", Arial, sans-serif',cream,550)
  c.fillStyle=gold?'#f7d070':lit;c.fillRect(30,545,540,2.5)
  type(cutId(song),30,577,mono,cream,246)
  for(let i=0;i<16;i++){
    const n=song.riff[i]
    c.fillStyle=n>=0?lit:base;c.fillRect(362+i*13,579-(n+2)*2.4,8,(n+2)*2.4)
  }
  if(gold){
    c.save();c.translate(505,367);c.rotate(-.26)
    oval('#ffce53',0,0,55);oval(ink,0,0,49,49,0,2)
    type('GOLD',0,7,'900 24px Arial',ink,82,'center');star(0,-24,9,ink);star(0,26,9,ink);c.restore()
  }
  c.restore()
}
export function recordCover(song,size=512){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  canvas.setAttribute('aria-label',(song.artist||'Nightshift')+' / '+song.title+' record sleeve')
  canvas.setAttribute('role','img')
  drawCover(canvas.getContext('2d'),size,size,song)
  return canvas
}
