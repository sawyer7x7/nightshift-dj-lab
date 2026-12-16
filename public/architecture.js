import * as T from './vendor/three.module.min.js'
import {color} from './look.js'
const {sin,cos,PI}=Math
export function architecture(scene,rig,options,sky,rand,A){
  const {box,neon,shape,surface,sign}=rig,{look,property:id='room'}=options
  const h=look.home,paint=color(h.walls),drape=color(h.linen),tone=color(h.accent),accent=h.accent===0?0x7686ff:tone
  const ink=0x171424,chrome=0x675e78,wood=0x85533e,cream=0xe5cfa9
  const lodge=id==='pines',sea=id==='cove',orbit=id==='orbit',loft=id==='loft'
  const garden=id==='atrium',wide=sea||orbit||garden
  const sides=[-1,1],base=loft?0x4b303a:lodge?0x583c35:orbit?0x262b4c:sea?0xb67454:paint
  const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
  const skyArt=(g,w,H,side=false)=>{
    sky(g,w,H,side)
    if(garden){
      const glow=g.createLinearGradient(0,0,0,H)
      glow.addColorStop(0,'#123f6355');glow.addColorStop(.48,'#cb6d9626');glow.addColorStop(1,'#062e3f99')
      g.fillStyle=glow;g.fillRect(0,0,w,H)
      g.fillStyle='#aeffea20'
      for(const x of [.22,.24,.59,.74]){
        g.beginPath();g.moveTo(x*w,0);g.lineTo(x*w+24,0);g.lineTo((x-.24)*w,H);g.lineTo((x-.24)*w-24,H);g.fill()
      }
    }
    if(loft&&h.view===0){
      g.save();g.translate(0,H*1.57);g.scale(1,-1)
      g.drawImage(g.canvas,0,0,w,H*.79,0,0,w,H*.79);g.restore()
      g.fillStyle='#101a4f8f';g.fillRect(0,H*.788,w,H*.23)
      for(let i=0;i<220;i++){
        const x=w*rand(),y=H*(.79+.21*rand())
        g.fillStyle=i%4?'#fa937759':'#80d7f6a1';g.fillRect(x,y,11+rand()*37,1+rand()*1.7)
      }
    }
    if(orbit&&h.view===3&&!side){
      g.fillStyle='#080e2c99';g.fillRect(0,0,w,H)
      const planet=g.createRadialGradient(.41*w,.65*H,0,.36*w,.59*H,.33*w)
      planet.addColorStop(0,'#212b70');planet.addColorStop(.75,'#6848b1');planet.addColorStop(1,'#f78afa')
      g.fillStyle=planet;g.beginPath();g.arc(w*.33,H*.94,w*.335,0,PI*2);g.fill()
      g.save();g.translate(w*.34,H*.84);g.rotate(.18);g.strokeStyle='#9ce5ff';g.lineWidth=8
      g.beginPath();g.ellipse(0,0,w*.44,w*.057,0,0,PI);g.stroke();g.restore()
      for(let i=0;i<348;i++){
        const x=w*rand(),y=H*rand()
        if(Math.hypot(x-w*.33,y-H*.94)>w*.345){g.fillStyle='#fff8c4';g.fillRect(x,y,2,2)}
      }
    }
  }
  if(wide){
    const z=-6.54
    surface(0,2.32,z,18.6,8.9,1536,790,skyArt)
    for(const side of sides)surface(side*6.34,2.32,-1.29,11.2,8.9,980,790,(g,w,H)=>skyArt(g,w,H,true),-side*PI*.5)
    box(base,0,-.147,-4.68,12,.23,2.74)
  }else{
    box(paint,0,2,-3.34,8.64,4.2,.18)
    box(ink,0,.11,-3.21,8.54,.22,.1)
  }
  for(const side of sides){
    if(!wide)box(paint,side*4.28,2,-.35,.17,4.2,6.13)
    else if(orbit)box(ink,side*4.28,1.732,-.41,.17,3.46,5.87)
    else for(let j=0;j<8;j++)box(mix(garden?0x103d3c:wood,paint,.35),side*4.26,.07+j*.13,-.41,.1,.12,5.87)
    box(ink,side*4.16,.1,-.41,.07,.2,5.87)
    neon(accent,side*4.13,3.67,-.41,.047,.038,5.87)
  }
  if(!wide)neon(accent,0,3.67,-3.21,8.49,.042,.042)
  if(loft){
    // Exposed stretcher bond, structural I-beams and two overhead pipes.
    for(let i=0;i<22;i++)for(let j=0;j<22;j++){
      const x=(j-10.5)*.395+i%2*.196
      const c=mix(mix(base,paint,.44),0xd48c6b,.08+rand()*.22)
      box(c,x,.126+i*.184,-3.237,.383,.172,.047+rand()*.014)
    }
    for(const k of sides){
      for(let j=0;j<24;j++)box(mix(base,paint,.57),4.144*k,.09+j*.174,-.19,.062,.16,5.96)
      box(ink,2.14*k,1.9,-3.053,.106,4.05,.259)
      for(const y of [.2,1,2,3,3.9]){
        box(ink,2.14*k,y,-2.906,.169,.114,.047)
        for(const a of sides)shape('disc',chrome,2.14*k+a*.047,y,-2.877,.018,.016,.018,0,PI*.5)
      }
      for(let j=0;j<2;j++)shape('cyl',j?0xbe6849:chrome,3.82*k,3.58-.188*j,-.25,.071,6.43,.071,0,PI*.5)
    }
    for(let i=0;i<3;i++){
      const z=-2.88+i*2.55
      box(ink,0,3.83,z,8.44,.21,.119)
      for(const k of sides)box(ink,3.687*k,3.442,z,1.22,.124,.125,0,0,k*-.809)
    }
  }
  if(lodge||sea){
    const timber=sea?0x865345:0x49292d
    for(const k of sides){
      if(lodge)for(let j=0;j<21;j++){
        const tint=mix(0x935b3c,paint,.18+rand()*.12)
        box(tint,0,.118+j*.199,-3.224,8.49,.186,.059)
        box(tint,k*4.16,.118+j*.199,-.366,.06,.186,6.076)
      }
      for(let i=0;i<3;i++){
        const z=-3.023+i*2.56
        box(timber,k*4.04,1.904,z,.19,4.048,.226)
        box(timber,k*2.15,4.08,z,4.57,.21,.235,0,0,-k*.266)
        box(timber,k*3.496,3.267,z,1.592,.154,.171,0,0,-k*.824)
        box(cream,k*4.04,.287,z,.239,.168,.269)
      }
      box(timber,k*2.12,1.75,-3.026,.155,3.65,.183)
      for(let i=0;i<6;i++)box(sea?0xbe8d63:0x533332,(i+.5)*.745*k,4.723-.205*i,-.26,.778,.083,6.72,0,0,-k*.266)
    }
    if(sea){
      for(const z of [-3.749,-4.215,-4.681,-5.147,-5.613])box(0xbb835b,0,.021,z,11.8,.073,.453)
      for(let i=0;i<13;i++)box(wood,(i-6)*.895,.476,-4.95,.052,.862,.052)
      box(cream,0,.957,-4.95,11.43,.096,.127)
      for(const k of sides){
        for(let i=0;i<3;i++)box(cream,k*(3.15+i*.39),1.58,-4.65,.129,3.083,.097,0,0,-k*(.013+i*.043))
        for(let j=0;j<16;j++){
          const a=j*2.4,z=-4.38+.47*cos(a),x=k*3.45+sin(a)*.73,y=3.1+.139*sin(a*1.5)
          shape('rock',j%2?0x254f48:0x448057,x,y,z,.18,.096,1.196,a,.353)
        }
      }
      box(wood,0,3.606,-3.044,8.42,.18,.224)
    }
  }
  if(garden){
    // Faceted barrel vault, copper ribs and a narrow planted roof terrace.
    const frame=mix(0x104847,paint,.28),brass=0xd99859
    for(const z of [-3.15,-1.35,.45,2.25]){
      for(const k of sides){
        box(frame,k*4.12,1.26,z,.103,2.52,.143)
        box(brass,k*4.12,2.4,z,.151,.148,.156)
      }
      for(let i=0;i<24;i++){
        const a=(i+.5)*PI/24,x=4.12*cos(a),y=2.45+2.1*sin(a)
        const w=Math.hypot(4.12*sin(a),2.1*cos(a))*PI/24,rot=Math.atan2(2.1*cos(a),-4.12*sin(a))
        box(frame,x,y,z,w+.012,.109,.13,0,0,rot)
        box(brass,x,y,z+.069,w,.028,.021,0,0,rot)
        if(i%3===1)box(frame,x,y,-.39,.077,.077,5.72)
      }
    }
    for(const k of sides){
      for(const x of [1.94,3.34])box(frame,k*x,1.78,-3.16,.059,3.9,.086)
      for(let j=0;j<5;j++){
        const x=k*(1.89+j*.426),y=3.73-.12*j,z=-3.56
        const length=.38+rand()*.88
        shape('cyl',brass,x,y-length*.5,z,.014,length,.014)
        shape('bulb',j%2?0xffbf70:0xffefa6,x,y-length,z,.114,.15,.114,0,0,0,true)
        for(let i=0;i<18;i++){
          const d=i*.067,angle=i*2.48
          const u=x+.092*cos(angle),v=y+.44-d,z1=z+.27*sin(angle)
          shape('rock',i%2?0x22876b:0x478948,u,v,z1,.09,.181,.049,angle,.38,-.62)
          if(i%6===5)shape('bulb',j%2?0xff9ca7:0xff5bca,u,v-.048,z1+.08,.067,.073,.064,0,0,0,true)
        }
      }
    }
    box(frame,0,.48,-3.82,10,.88,.72)
    for(const y of [.2,.89,2.55])box(brass,0,y,-3.69,10,.04,.064)
    neon(0x79ffd6,0,.918,-3.44,10,.046,.039)
    for(let i=0;i<175;i++){
      const x=rand()*9-4.5,z=-3.63-rand()*.5,y=.948+rand()*.22
      const size=.14+rand()*(Math.abs(x)>1.82?.72:.25)
      shape('rock',[0x285341,0x1a7961,0x459957,0x7dbe50][i%4],x,y,z,.12,size,.06,rand()*PI,.16,rand()*1.6-.8)
      if(i%8===3)shape('bulb',0xff996e,x,y+size*.75,z+.08,.047,.06,.047,0,0,0,true)
    }
  }
  if(orbit){
    const hull=mix(0x5d619a,paint,.32)
    for(let i=0;i<28;i++){
      const a=(i+.5)*PI/28,x=4.34*cos(a),y=1.219+2.53*sin(a),w=Math.hypot(4.34*sin(a),2.53*cos(a))*PI/28
      const rot=Math.atan2(2.53*cos(a),-4.34*sin(a))
      box(hull,x,y,-3.12,w+.017,.336,.481,0,0,rot)
      neon(i%3?accent:0x65faff,x*.977,y-.105,-2.863,w*.89,.052,.052,0,0,rot)
      if(i%3===0&&y>2.2)box(hull,x,y+.196,-.157,.27,.18,5.9,0,0,rot)
    }
    box(hull,0,.434,-3.08,8.318,.844,.358)
    for(let j=0;j<4;j++)neon(j===2?0x7cffed:accent,0,.269+j*.161,-2.89,8.298,.018,.012)
    for(const k of sides)for(let i=0;i<7;i++){
      const z=-2.82+i*.819
      box(hull,4.134*k,1.78,z,.051,3.31,.795)
      neon(i%3?0x4a94e8:accent,4.063*k,2.025,z,.061,2.839,.031)
    }
  }
  const w=loft?4.066:3.58,H=loft?2.648:2.17
  if(!wide){
    box(ink,0,2.01,-3.167,w+.158,H+.153,.12)
    surface(0,2.01,-3.096,w,H,844,512,skyArt)
    for(const k of sides)box(lodge?wood:0x292438,k*w/3,2.01,-3.04,.053,H+.03,.048)
    if(loft){
      for(let j=-1;j<=1;j++)box(ink,.651*j,2.01,-3.04,.036,H+.03,.048)
      for(const y of [1.344,1.99,2.656])box(ink,0,y,-3.042,w,.04,.051)
    }
    box(0x483650,0,loft?.63:.872,-2.97,4.18,.098,.392)
  }
  const signHeight=wide?3.028:2.67
  box(ink,0,signHeight,-3.041,3.64,.05,.046)
  if(wide)for(const k of sides)box(ink,1.138*k,3.353,-3.01,.02,.712,.022)
  sign(0,signHeight,-2.921,3.31,.56,options,accent)
  const variant=h.curtains
  for(const k of sides){
    const x=k*(wide?2.055:w*.495)
    if(!variant&&!wide&&!loft||variant===2)for(let i=0;i<6;i++){
      box(drape,x+k*.064*i,2.05,-2.99+.059*cos(i*2),.089,2.5+(variant?.54:0),.116,0,0,-k*.015*i)
      if(variant)box(0xf6be52,x+k*.067*i,1.58,-2.916+.059*cos(i*2),.095,.087,.137,0,0,-k*.015*i)
    }
    if(variant===1&&k===1)for(let i=0;i<9;i++)box(mix(cream,drape,.42),0,3.302-i*.043,-2.984,w,.021,.106,0,-.35)
    if(variant===3)for(let i=0;i<6;i++)for(let j=0;j<24-i;j++){
      shape('bulb',[tone,0xffd378,drape][(i+j)%3],x-k*.09*i,3.571-j*.122,-2.967,.035,.069,.035)
    }
    if(variant===4)for(let i=0;i<3;i++)neon(i===1?0x90eafb:accent,x-k*i*.106,1.993,-2.918,.044,2.084+i*.28,.044)
  }
  if(!wide&&!lodge)box(mix(base,ink,.64),0,4.052,-.169,8.556,.14,6.402)
  return {wide}
}
