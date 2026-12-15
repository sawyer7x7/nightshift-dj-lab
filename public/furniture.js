import {drawCover} from './record-art.js'
import * as T from './vendor/three.module.min.js'
import {color,hex,palettes} from './look.js'
import {sleeve} from './vinyl.js'
import {acts} from './lineups.js'
const {sin,cos,PI}=Math
const ink=0x19162a,cream=0xffedcd,bronze=0xc2854c,metal=0x807791,wood=0x754135
const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
export function lounge(rig,options,A){
  const {box,neon,shape}=rig
  const h=options.look.home,n=h.seat,bed=-2.99*A
  const linen=color(h.linen),accent=color(h.accent),trim=color(options.look.artist.trim)
  if(n===0){
    for(const k of [-1,1])for(const j of [-1,1])box(ink,bed+k*.815,.118,-1.023+j*1.19,.091,.236,.133)
    box(0x6f4434,bed,.295,-1.07,1.98,.23,2.78);box(0x693c31,bed,.715,-2.524,1.96,1.17,.118)
    box(cream,bed,.52,-1.056,1.91,.233,2.737)
    for(const k of [-1,1])box(cream,bed+k*.423,.765,-1.988,.801,.251,.601,k*.063,.13,k*.031)
    box(linen,bed,.585,-.612,1.956,.193,1.914)
    box(trim,bed,.694,-1.291,1.96,.065,.241)
    for(let j=0;j<6;j++)box(j%2?linen:color(h.walls),bed,.685,-1.099+j*.246,1.938,.029,.07)
    for(const k of [-1,1])box(linen,bed+k*.968,.514,-.644,.078,.319,1.94,0,0,k*.06)
    return
  }
  const velvet=n===2,studio=n===3,chaise=n===4,day=n===1
  const tone=mix(linen,ink,.26),light=mix(linen,cream,.18)
  const frame=day?wood:velvet?bronze:studio?0x352c39:0x65668a
  for(const side of [-1,1])for(const k of [-1,1]){
    shape('cyl',frame,bed+side*.743,.117,-1.03+k*1.21,.059,.227,.059,0,0,-side*.14)
  }
  box(tone,bed,.324,-1,1.823,.293,2.656)
  box(frame,bed,.217,-1,1.878,.112,2.675)
  const bodyW=chaise?1.782:1.567
  for(let i=0;i<3;i++){
    const d=i===2&&chaise?.32:0,z=-1.843+i*.842
    box(i%2&&!velvet?light:linen,bed+A*(.101+d*.5),.553,z,bodyW+d,.251,.813)
    box(tone,bed+A*(.105+d*.5),.476,z,bodyW+.014+d,.026,.806)
    box(velvet?tone:linen,bed-.745*A,1.004,z,.35,.923,.856,0,0,A*.174)
    for(let j=0;j<(velvet?6:2);j++){
      const p=z+(j-(velvet?2.5:.5))*(velvet?.13:.39)
      if(velvet)shape('cyl',light,bed-.568*A,1.019,p,.087,.778,.075,0,0,A*.174)
      else shape('bulb',tone,bed-.548*A,1.064,p,.043,.041,.079)
    }
    if(day)for(let j=0;j<3;j++)box(wood,bed-.918*A,1.223,z+(j-1)*.238,.061,.665,.067)
  }
  for(const k of [-1,1]){
    const z=-1.003+k*1.255
    if(k<0||!chaise)box(tone,bed,.701,z,1.837,.39,.169)
    if(k<0||velvet)shape('cyl',velvet?linen:light,bed,.923,z,.135,1.824,.135,0,0,PI*.5)
    if(velvet)for(const side of [-1,1])shape('cyl',bronze,bed+.92*side,.923,z,.082,.024,.082,0,0,PI*.5)
  }
  if(studio)box(wood,bed,1.013,.276,1.473,.071,.204)
  if(chaise)neon(accent,bed,.231,.377,1.864,.048,.058)
  for(let j=0;j<2;j++){
    const x=bed+(.018+j*.51)*A
    box(j?trim:accent,x,.96,-1.9,.588,.579,.184,.187,.31,j?.118:-.16)
    for(let i=-1;i<=1;i++)box(j?cream:linen,x+i*.139,.959,-1.794-i*.023,.026,.522,.019,.189,.307,j?.118:-.16)
  }
  for(let i=0;i<12;i++)box(i%3?accent:cream,bed+.814*A,.608-i*.007,-1.512+i*.064,.263,.212,.064)
}

export function lampAndPlants(rig,options,A){
  const {box,shape,neon}=rig,h=options.look.home
  const accent=color(h.accent),pot=color(h.linen),x=-1.974*A,z=-2.56,y=.67,n=h.lamp
  box(0x75503c,x,.328,z,.64,.66,.628)
  for(let i=0;i<2;i++){
    box(0xa5724e,x,.226+i*.252,z+.315,.538,.211,.038)
    box(ink,x,.224+i*.252,z+.341,.121,.042,.029)
  }
  shape('disc',ink,x,y+.024,z,.19,.046,.19)
  shape('cyl',bronze,x,y+.202,z,.023,.387,.023)
  if(n===0)shape('cyl',0xffb876,x,y+.424,z,.189,.26,.189,0,0,0,true)
  else if(n===1)shape('bulb',0xffdfab,x,y+.419,z,.199,.214,.199,0,0,0,true)
  else if(n===2){
    shape('cone',metal,x,y+.093,z,.168,.208,.168)
    shape('bulb',accent,x,y+.395,z,.124,.311,.124,0,0,0,true)
    for(let j=0;j<5;j++)shape('bulb',j%2?0xffc971:0xfa468c,x+.046*cos(j*3),y+.218+.083*j,z+.087,.045,.062,.037,0,0,0,true)
    shape('cone',ink,x,y+.695,z,.087,.117,.087)
  }else if(n===3){
    shape('bulb',0xffac73,x,y+.402,z,.229,.32,.229,0,0,0,true)
    for(let j=-3;j<=3;j++){
      const radius=.231*Math.sqrt(1-(j*.26)**2)
      shape('disc',bronze,x,y+.402+j*.082,z,radius,.012,radius)
    }
  }else if(n===4){
    shape('ring',accent,x,y+.494,z,.242,.242,.138,0,0,0,true)
    shape('ring',cream,x,y+.494,z,.207,.207,.146,0,0,0,true)
  }else{
    shape('bulb',0xffedaf,x,y+.412,z,.205,.205,.205,0,0,0,true)
    for(let j=0;j<9;j++)shape('bulb',0xe7bd8e,x+.124*cos(j*2.381),y+.407+.14*sin(j*3),z+.138,.049,.038,.039)
    shape('ring',accent,x,y+.412,z,.295,.083,.29,-.28,.38,.35,true)
  }
  const p=h.plant
  if(!p)return
  function potTree(cx,cy,cz,size){
    const Y=cy+.352*size
    shape('cyl',pot,cx,cy+.161*size,cz,.217*size,.332*size,.217*size)
    shape('disc',bronze,cx,Y-.042*size,cz,.233*size,.044*size,.233*size)
    shape('disc',0x422b30,cx,Y-.013*size,cz,.198*size,.021*size,.198*size)
    if(p===1){
      shape('bulb',0x418556,cx,Y+.311*size,cz,.112*size,.417*size,.112*size)
      for(const k of [-1,1]){
        shape('bulb',0x3c935b,cx+k*.148*size,Y+.355*size,cz,.074*size,.161*size,.074*size,0,0,-k*.367)
        shape('bulb',k===1?0xff7889:0xfbce77,cx+k*.202*size,Y+.492*size,cz,.041*size,.047*size,.054*size)
      }
    }else if(p===2||p===5){
      const stem=p===2?1.359:.485
      for(let j=0;j<9;j++)shape('cyl',j%2?wood:0xa16b4e,cx+.13*size*sin(j*.239),Y+(j+.5)*size*stem/9,cz,.067*size,size*stem/8.6,.071*size,0,0,-.18*cos(j*.36))
      for(let j=0;j<14;j++){
        const a=j*2.392,d=p===2?.275:.188
        shape(p===2?'rock':'bulb',j%2?0x5da550:0x216447,cx+size*d*sin(a),Y+size*(stem+.126*cos(a*1.6)),cz+d*size*cos(a),
          size*(p===2?.116:.22),size*(p===2?.045:.135),size*(p===2?.483:.197),a,.456*cos(a*1.79))
      }
    }else for(let j=0;j<17;j++){
      const a=j*2.394,d=.054+j*.016,H=.26+.16*sin(a*2)
      shape('rock',j%2?0x307c61:0x80ae48,cx+size*d*sin(a),Y+size*H,cz+d*size*cos(a),.134*size,.295*size,.077*size,a,.45+j*.044)
      if(p===4&&j%3===0)for(let i=1;i<6;i++)shape('bulb',i%2?0x6a985a:0x367c58,cx+.26*size*sin(a),Y-.118*i*size,cz+size*.26*cos(a),.084*size,.117*size,.053*size,a)
    }
  }
  if(p===4)for(let j=0;j<3;j++){
    const cx=(-3.65+j*.68)*A,cy=2.552+.231*sin(j*2),cz=-1.426
    for(const k of [-1,1])box(bronze,cx+k*.077,cy+.604,cz,.015,.988,.015,0,0,k*.147)
    potTree(cx,cy,cz,.628)
  }
  else potTree(1.994*A,.011,-1.512,p===2?1.19:1.09)
}
export function wallArt(rig,options,A){
  const {surface,box,neon}=rig,h=options.look.home
  if(h.sign){
    const ink=hex(color(h.accent)),pal=palettes[options.look.stage.palette][1].map(hex)
    surface(-4.055*A,2.27,-.524,2.065,1.18,560,320,(c,w,H)=>{
      c.lineWidth=10;c.lineJoin='round';c.lineCap='round';c.shadowBlur=32
      const draw=(stroke,points)=>{
        c.beginPath();points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y))
        c.strokeStyle=c.shadowColor=stroke;c.stroke();c.stroke()
      }
      const arc=(t,x,y,a,b,r=0,start=0,end=2*PI)=>{
        c.beginPath();c.ellipse(x,y,a,b,r,start,end);c.strokeStyle=c.shadowColor=t;c.stroke();c.stroke()
      }
      if(h.sign===1){
        arc(pal[1],277,186,105,105,0,PI,2*PI)
        for(let j=0;j<5;j++)draw(pal[(j+2)%5],[[107+j*15,190+j*18],[446-j*15,190+j*18]])
      }
      if(h.sign===2){arc(pal[1],280,161,96,96);arc(pal[0],280,161,189,36,-.43);arc(ink,450,75,16,16)}
      if(h.sign===3){
        for(let j=0;j<8;j++){const a=j*PI*.25;arc(pal[1],280+cos(a)*76,160+sin(a)*76,45,25,a)}
        arc(pal[2],280,160,32,32)
      }
      if(h.sign===4)draw(pal[2],[[258,54],[376,54],[309,144],[380,144],[211,276],[251,182],[175,182],[258,54]])
      if(h.sign===5)draw(pal[1],Array.from({length:129},(_,j)=>{
        const a=j*PI/64
        return [280+132*sin(a)**3,148-8*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))]
      }))
      if(h.sign===6)for(let j=0;j<15;j++)draw(pal[j%5],[[80+28*j,242],[80+28*j,82+102*cos(2.374*j)**2]])
    },A*PI*.5,true)
  }
  const display=h.display
  if(!display)return
  const crate=[...(options.souvenirs||[]),...new Set([options.arrangement||0,...options.records||[0]])]
  const n=display===3?1:display===4?8:3
  if(options.personalCover)crate.unshift('personal')
  const visible=Math.min(n,crate.length)
  if(['cove','orbit'].includes(options.property))for(const k of [-1,1])box(ink,2.99*A+.916*k,2.762,-3.096,.034,1.78,.055)
  for(let i=0;i<visible;i++){
    const id=display===3&&!options.personalCover?options.arrangement||0:crate[i],size=n===1?1.194:n===3?.537:.39
    const x=2.991*A+(n===1?0:n===3?(i-(visible-1)*.5)*.61:(i%4-(Math.min(4,visible)-1)*.5)*.459),y=n===8?2.654-.486*Math.floor(i/4):2.398
    box(display===2?0xffbb43:ink,x,y,-3.064,size+.075,size+.075,.063)
    surface(x,y,-3.024,size,size,288,288,(g,w,h)=>{
      if(id==='personal'){drawCover(g,w,h,options.personalCover);return}
      g.drawImage(sleeve(id,288),0,0,w,h)
      if(acts[id]){
        g.font='italic 700 29px Georgia';g.fillStyle='#ffe4b1';g.save();g.translate(37,217);g.rotate(-.256);g.fillText('× '+acts[id].name,0,0);g.restore()
      }
    })
    if(display===2)neon(0xf7cd7a,x,y-size*.5-.04,-3.028,size,.017,.022)
  }
  if(n===8)box(wood,2.99*A,2.391,-2.98,1.936,.045,.24)
  box(wood,2.99*A,n===1?1.714:n===3?2.062:1.882,-2.98,1.936,.058,.241)
}
