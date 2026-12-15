import {acts,catalog} from './lineups.js'
// Small, original silk-screen sleeves. The same artwork hangs in the studio.
export function sleeve(id,size=320){
  const g=document.createElement('canvas');g.width=g.height=size;g.className='sleeve'
  const c=g.getContext('2d')
  c.scale(size/320,size/320)
  const guest=Object.hasOwn(acts,id),item=guest?acts[id]:catalog[id]||catalog[0]
  const index=guest?{ren:0,zig:1,vinyl:2}[id]:Number(id)+3
  const [tint,shade]=guest?[item.color,['#603270','#383cca','#1d5773'][index]]:item.cover
  const title=guest?item.name:item.name
  const ink='#151329',paper='#fff4d9'
  const bg=c.createLinearGradient(24,0,312,320)
  bg.addColorStop(0,tint);bg.addColorStop(1,shade);c.fillStyle=bg;c.fillRect(0,0,320,320)
  const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const star=(x,y,r,color)=>{
    c.beginPath();c.moveTo(x-r,y);c.quadraticCurveTo(x-1,y-1,x,y-r*1.27)
    c.quadraticCurveTo(x+1,y-1,x+r,y);c.quadraticCurveTo(x+1,y+1,x,y+r*1.27)
    c.quadraticCurveTo(x-1,y+1,x-r,y);c.fillStyle=color;c.fill()
  }
  c.save();c.translate(160,138);c.rotate(.18*(index-4))
  if(index%4===0){
    circle(-32,5,106,ink)
    for(let i=0;i<10;i++){
      c.beginPath();c.ellipse(9*i-15,6,91-i*5,107-i*8,-.49,0,Math.PI*2)
      c.strokeStyle=i%3===0?paper:tint;c.lineWidth=2.5;c.stroke()
    }
    star(0,-31,31,paper);star(-88,60,10,tint)
  }else if(index%4===1){
    for(let j=0;j<2;j++)for(let i=0;i<8;i++){
      c.rotate(Math.PI*.25);c.beginPath();c.ellipse(0,58-j*29,27-j*12,63-j*27,0,0,2*Math.PI)
      c.fillStyle=j===0?ink:i%2?paper:tint;c.fill()
    }
    circle(0,0,38,shade);star(0,0,26,paper)
  }else if(index%4===2){
    circle(0,0,108,ink)
    for(let i=0;i<7;i++){
      c.strokeStyle=i%3?tint:paper;c.lineWidth=5
      c.beginPath();c.arc(0,-3,36+i*10,Math.PI*.25,Math.PI*1.72);c.stroke()
    }
    for(let j=-2;j<=2;j++)star(62+j*15,0,j===0?17:6,paper)
    circle(0,0,25,paper);circle(0,0,8,ink)
  }else{
    for(let i=0;i<15;i++){
      c.strokeStyle=i%3?ink:paper;c.lineWidth=i%3?9:3;c.beginPath()
      c.moveTo(-140,(i-7)*9);c.bezierCurveTo(-60,(i-3)*25,20,-125+4*i,141,(i-6)*8);c.stroke()
    }
    star(67,60,26,paper);star(-86,-69,21,ink)
  }
  c.restore()
  let r=18+index
  const rnd=()=>{r=r*16807%2147483647;return r/2147483647}
  for(let i=0;i<4800;i++){c.fillStyle=rnd()>.5?'#100b2624':'#fff5d82a';c.fillRect(320*rnd(),320*rnd(),rnd()*2+.45,1.3)}
  c.fillStyle=ink;c.fillRect(0,251,320,69)
  c.fillStyle=paper;c.font='italic 1000 38px Arial Black, Arial';c.fillText(title.toUpperCase(),14,298,292)
  c.fillStyle=ink;c.fillRect(11,12,90,21);c.fillStyle=paper;c.font='bold 14px Consolas, monospace'
  c.fillText(guest?'NS '+item.tag:'S / 0'+(Number(id)+1),19,27)
  star(286,29,13,paper)
  g.setAttribute('aria-hidden','true')
  return g
}
export const stampCue=(b,bpm)=>{
  const n=Math.round(b*600/bpm)
  return Math.floor(n/600)+':'+String(Math.floor(n/10)%60).padStart(2,'0')+'.'+(n%10)
}
