import {el} from './ui.js'
import {drawCover} from './record-art.js'
const {PI,sin,cos}=Math
const tau=PI*2
const palettes=[
  ['#3d1839','#ff8363','#ffd886'],['#442678','#ff689e','#f9f285'],['#132577','#08d9dd','#f4c5ff'],
  ['#221451','#a07bf3','#ff9f85'],['#09292f','#52ec98','#e8fe68'],['#381161','#fb4c59','#ffed6e']
]
function surface(w,h,cls){
  const c=el('canvas','',cls)
  c.width=w;c.height=h;c.setAttribute('aria-hidden','true')
  return c
}
function arc(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill()
}
export function jacket(cut){
  const c=surface(180,180,'cbCover'),ctx=c.getContext('2d')
  if(cut.personal){drawCover(ctx,180,180,cut.personal);return c}
  const {slot:v,group}=cut,[a,b,d]=palettes[group]
  const g=ctx.createLinearGradient(0,0,160,188)
  g.addColorStop(0,a);g.addColorStop(.64,b);g.addColorStop(1,d)
  ctx.fillStyle=g;ctx.fillRect(0,0,180,180)
  ctx.save();ctx.translate(90,90)
  ctx.rotate((v-2)*.15)
  if(group===0){
    for(let i=0;i<20;i++){
      ctx.fillStyle=i%2?a:d
      ctx.fillRect(-134+i*14,-94+38*sin(i*.63+v),10,130+31*cos(i*.63+v))
    }
    arc(ctx,0,0,55,a);arc(ctx,0,0,39,b);arc(ctx,0,0,9,d)
  }else if(group===1){
    for(let i=0;i<17;i++){
      ctx.rotate(tau/17)
      arc(ctx,54,0,29-v*1.7,i%3===0?d:i%3===1?b:a)
    }
    for(let i=5;i>0;i--)arc(ctx,0,0,i*8,i%2?d:a)
  }else if(group===2){
    for(let i=1;i<=56;i++)arc(ctx,(i*51)%197-98,sin(i*234)*102,i%6===0?1.9:.8,'#ffffffac')
    arc(ctx,0,0,54,d)
    for(let i=0;i<8;i++){
      ctx.fillStyle=i%2?a:b
      ctx.fillRect(-90,-3+i*9,180,1+i*.83)
    }
    ctx.rotate(-.34);ctx.strokeStyle='#ffffffcd';ctx.lineWidth=4
    ctx.beginPath();ctx.ellipse(0,0,86,21,0,0,tau);ctx.stroke()
    arc(ctx,77,-10,8,a)
  }else if(group===3){
    for(let i=0;i<19;i++){
      ctx.rotate(.074+.013*v)
      ctx.strokeStyle=i%3===2?d:a
      const n=100-i*4.8
      ctx.lineWidth=4;ctx.strokeRect(-n,-n,n*2,n*2)
    }
  }else if(group===4){
    for(let i=-15;i<17;i++){
      const height=62+sin(i+v)*39
      ctx.fillStyle=i%3?d:a
      ctx.fillRect(i*8,-height/2,6,height)
    }
    ctx.lineWidth=7;ctx.strokeStyle=a
    for(const n of [26,55,82]){
      ctx.beginPath();ctx.arc(0,0,n,-.36*PI,.86*PI);ctx.stroke()
    }
  }else{
    for(let i=0;i<45;i++){
      ctx.rotate(tau/45)
      ctx.fillStyle=[b,a,d][i%3]
      ctx.fillRect(20+20*sin(i+v),0,122,4+i%7)
    }
    arc(ctx,0,0,22,d);arc(ctx,0,0,13,a)
  }
  ctx.restore()
  ctx.fillStyle='#080a18ed';ctx.fillRect(7,7,53,24)
  ctx.font='bold 21px monospace';ctx.fillStyle='#fff';ctx.fillText(cut.ref,13,26)
  return c
}

// A thumbnail of the waveform layout, in deck order.
export function mixDiagram(){
  const c=surface(720,230,'cbDiagram'),g=c.getContext('2d')
  g.scale(2,2)
  const box=(x,y,w,h,ink,r=1)=>{
    g.fillStyle=ink;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
  }
  box(5,8,350,103,'#080912',6)
  box(5,4,350,103,'#515966',6)
  box(6,5,348,101,'#181c27',5)
  for(let i=0;i<2;i++){
    const y=10+i*36,ink=i?'#ff87bf':'#50e3fc'
    box(12,y,336,33,'#070b16',3)
    box(17,y+5,23,23,ink,2)
    arc(g,28,y+16,9,i?'#47255e':'#154461')
    arc(g,28,y+16,5,ink)
    for(let k=0;k<134;k++){
      const m=(k+14*i)%17
      const v=2+Math.abs(sin(k*2.62+i*3.5)*cos(k*.195))*(18+10*Math.cos(k*.44))+18*Math.exp(-m*.6)
      const h=Math.min(v,28)
      box(48+k*1.76,y+16-h/2,1.46,h,ink,.32)
    }
    for(let k=0;k<16;k++)box(291+k*3.35+(k>>2),y+10,2.3,12,k<4+i*6?ink:'#353745')
    box(175,y,1.5,33,'#fff')
    for(let k=0;k<5;k++)box(13+204*i+k*25.8,84,23,16,k?'#384151':ink,2)
  }
  box(150,91,60,4,'#06080e');box(165,85,9,15,'#b6bed5')
  return c
}

// Small vector diagrams of the two hardware layouts.
export function diagram(club){
  const c=surface(720,230,'cbDiagram'),ctx=c.getContext('2d')
  ctx.scale(2,2)
  const box=(x,y,w,h,color,r=2)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
  }
  const base=(x,w)=>{
    box(x,9,w,102,'#08090e',6);box(x,4,w,103,'#59606c',5);box(x+.6,5,w-1.2,101,'#1d202a',5)
  }
  if(club){base(10,111);base(127,106);base(239,111)}
  else base(5,350)
  for(let j=0;j<2;j++){
    const x=j?club?240:237:club?12:9
    const tint=j?(club?'#ffb150':'#fc86c1'):'#56e6ff'
    const cx=x+55,cy=club?69:47
    box(x+6,9,97,club?26:11,'#050810',2)
    for(let k=0;k<69;k++){
      const h=(1+Math.abs(sin(k*2.29)*cos(k*.24))*(club?13:7))
      box(x+9+1.14*k,(club?24:15)-h/2,.8,h,tint)
    }
    if(club)for(let i=0;i<8;i++)box(x+10+11.4*i,36,10,4,i%2?tint:'#f990b5',.5)
    for(const [r,color]of [[28,'#06070a'],[26,'#afb6c1'],[25,'#1a1924'],[23,'#343542'],[21,'#12131a'],[16,tint],[14,'#111424'],[6,tint]])arc(ctx,cx,cy,r,color)
    for(let k=0;k<24;k++)arc(ctx,cx+24*cos(k*tau/24),cy+24*sin(k*tau/24),.78,'#b4bdcf')
    box(cx-.8,cy-15,1.6,8,'white')
    for(let k=0;k<2;k++){
      arc(ctx,x+14,95-k*15,6.5,k?'#ffad66':'#8cf6ad')
      arc(ctx,x+14,95-k*15,5,'#151522')
    }
    box(x+97,club?47:27,3,club?48:69,'#050509')
    box(x+92,65,13,7,'#787c89')
    if(!club){
      for(let k=0;k<8;k++)box(x+27+k%4*14.8,80+Math.floor(k/4)*11,13,9,[tint,'#ed759d','#b7a6ff','#f3bc5f'][k%4])
    }
    for(let i=0;i<3;i++)box(x+8,(club?44:28)+i*9,14,5,i%2?'#f7b071':tint)
  }
  for(let i=0;i<4;i++){
    const dx=141+i*26
    for(let k=0;k<4;k++){
      arc(ctx,dx,15+k*13,5,'#02040a');arc(ctx,dx,15+k*13,4,'#484b57')
      box(dx-.5,11+k*13,1,3,'#ffffff')
    }
    box(dx-5,60,10,4,i===2?'#ffb45a':'#888193')
    box(dx-1,66,2,23,'#050509')
    box(dx-6,i===1||i===2?68:82,12,6,'#9a9fad')
    for(let k=0;k<(i===1?9:i===2?6:2);k++)box(dx+7,88-k*3,3,2,k>=7?'#fc8155':'#9ff98f')
  }
  box(151,97,59,2,'#000');box(170,92,8,12,'#bdbfca')
  return c
}
