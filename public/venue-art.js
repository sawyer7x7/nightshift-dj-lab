import {el} from './ui.js'

// Tiny low-resolution postcards, ordered like the venues. No extra 3D scene,
// per-frame work or network requests in the booking menu.
const skies=[
  ['#28152e','#d2524c','#fbd15d'],['#36206d','#ee6a7f','#ffdb64'],
  ['#201245','#9132b4','#58fff1'],['#a43676','#ff986a','#ffff9d'],
  ['#234864','#f39f7c','#caff87'],['#2d2858','#b04460','#fa756a'],
  ['#23164e','#954493','#f8cb98'],['#161543','#922f88','#75fbf1'],
  ['#301e27','#a43832','#ff9257'],['#182a54','#8c93b7','#fbaa4d']
]
export function venueArt(id){
  const card=el('canvas')
  card.width=120;card.height=42;card.setAttribute('aria-hidden','true')
  const g=card.getContext('2d')
  const [shade,sky,lit]=skies[id],ink='#100f22',pink='#ff77bf',blue='#69e7ff'
  const rect=(x,y,w,h,c=ink)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const sun=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  const line=(a,b,c,d,color=ink,width=1)=>{
    g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  const fill=g.createLinearGradient(0,0,0,36)
  fill.addColorStop(0,shade);fill.addColorStop(1,sky)
  rect(0,0,120,42,fill)
  const hands=height=>{
    for(let i=0;i<25;i++){
      const x=i*5,y=height+Math.round(Math.sin(i*2.8)*2)
      sun(x,y,2,ink);rect(x-2,y,4,9)
      if(i%3===1)line(x,y+3,x+4,y-4,ink,2)
    }
  }
  if(id===8){
    rect(0,0,120,8);rect(0,10,120,2)
    for(let i=0;i<5;i++)rect(6+i*26,0,4,35)
    for(const x of [13,80]){
      rect(x,13,27,2,lit);rect(x-1,15,28,1,'#f14f32')
    }
    for(let i=0;i<9;i++)rect(39+i*5,18,2,6+6*Math.sin(i*.7),i%3?lit:'#ffdf9d')
    rect(50,24,20,14);rect(53,26,14,1,lit);hands(34)
  }else if(id===9){
    rect(0,0,120,6)
    for(let i=0;i<14;i++){
      rect(i*9,19+(i%4)*2,7,22,'#4e4e75')
      rect(i*9+1,25,2,2,lit)
      rect(i*9,6,2,34);rect(i*9+1,11,5,1,'#939bc8')
    }
    rect(0,18,120,1)
    for(let x=0;x<120;x+=40){
      line(x,5,x+20,15,ink,3);line(x+20,15,x+40,5,ink,3)
      rect(x+16,15,8,2,lit)
    }
    rect(40,19,40,20);rect(44,23,32,7,lit);hands(35)
  }else if(id===0){
    for(let k=0;k<3;k++){
      const x=12+k*37
      rect(x,15,32,17,'#341a33');rect(x,24,32,1,lit)
      for(let j=0;j<6;j++){
        const y=18+(j%3),a=x+3+j*5,c=[lit,pink,'#ff9061','#b7c488'][j%4]
        rect(a,y,2,6,c);rect(a+1,y-2,1,2,c)
      }
    }
    for(let j=0;j<4;j++){
      const x=14+j*31
      rect(x,0,1,9);sun(x,11,5,lit);rect(x-6,7,13,5);rect(x-8,11,17,2)
    }
    rect(0,31,120,11);rect(0,31,120,2,lit);rect(0,36,120,1,pink)
  }else if(id===1){
    sun(79,18,12,lit)
    for(let i=0;i<21;i++){
      const y=12+(i*23+3)%16
      rect(i*6,y,5,30)
      for(let j=0;j<3;j++)rect(i*6+1,y+3*j+2,2,1,(i+j)%2?lit:pink)
    }
    rect(0,32,120,2,shade);rect(0,35,120,1,lit)
  }else if(id===2||id===5||id===7){
    if(id===5)for(let i=0;i<6;i++){
      const x=i*20
      line(x,10,x+10,1,ink,3);line(x+10,1,x+20,10,ink,3)
      rect(x,10,3,24);rect(x+5,12,13,3,lit)
    }
    for(const sign of [-1,1]){
      const dx=sign===1?109:11
      for(let k=0;k<3;k++)line(dx,2+k*8,60-sign*25,32-k*5,k%2?pink:lit,1.5)
      rect(60+sign*32-4,12,8,24)
      for(let j=0;j<3;j++)rect(60+sign*32-2,15+j*6,4,3,j%2?blue:lit)
    }
    if(id===7){
      for(let x of [12,99])for(let j=0;j<9;j++)line(x,11,x+8*Math.sin(j*.698),11+8*Math.cos(j*.698),j%2?pink:lit)
    }
    rect(37,10,46,23);rect(39,12,42,18,shade)
    for(let k=0;k<4;k++)for(let i=0;i<41;i++)rect(39+i,18+Math.round(3*Math.sin((i+k)/5))+2*k,1,2,[lit,blue,pink,'#ffb954'][k])
    if(id===2||id===7){sun(60,20,7,lit);sun(60,20,5,shade);line(50,24,70,16,pink,2)}
    hands(37)
  }else if(id===3){
    sun(53,21,13,lit);rect(0,27,120,16,'#207fa0')
    for(let k=0;k<9;k++)rect((k*23)%110,28+k*2,10+(k%3)*5,1,k%2?lit:'#6bdbdf')
    for(const x of [11,87,108]){
      const y=x===87?13:19
      line(x,42,x+4,y,ink,3)
      for(let j=-2;j<=2;j++){
        line(x+4,y,x+4+j*6,y+j*j-6,ink,2)
        line(x+4+j*6,y+j*j-6,x+4+j*8,y+j*j,ink,2)
      }
    }
  }else if(id===4){
    sun(60,23,9,lit)
    for(let k=0;k<10;k++){
      const x=k*14
      rect(x,16,2,22)
      sun(x,19+Math.sin(k*3.8)*5,10,'#132832')
      sun(x+4,17+Math.sin(k*3.8)*5,8,'#225044')
    }
    line(0,12,60,23);line(60,23,120,8)
    for(let i=0;i<12;i++)sun(i*10,24-Math.abs(i-6)*2,1.4,lit)
    rect(0,34,120,8,'#142e30')
    hands(39)
  }else{
    sun(66,13,8,lit)
    for(let i=0;i<25;i++){
      const y=28-15*Math.abs(Math.cos(i*.14))+Math.sin(i*2)*3
      rect(i*5,y,6,42,shade)
    }
    for(let r=60;r>18;r-=10){
      g.strokeStyle=r%20?pink:ink;g.lineWidth=3;g.beginPath()
      g.ellipse(60,7,r,r*.62,0,0,Math.PI);g.stroke()
    }
    rect(45,20,30,15)
    rect(47,22,26,8,pink);hands(39)
  }
  return card
}
export function energyBrief(node,target){
  node.replaceChildren(el('b','Energy'))
  const label=target.map((v,i)=>['Open','Middle','Close'][i]+' '+Math.round(v*100)+'%').join(' · ')
  node.title=label;node.setAttribute('aria-label',label)
  for(const v of target){
    const bar=el('i')
    bar.style.setProperty('--target',Math.round(100*v)+'%')
    node.append(bar)
  }
}
