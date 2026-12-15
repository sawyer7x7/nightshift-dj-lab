import * as T from './vendor/three.module.min.js'
import {scenery} from './scenery.js'
import {random} from './audience.js'

const {PI,sin,cos}=Math
const spectrum=['#ff326c','#ff8548','#ffd967','#48e495','#38c2ed','#a085ff']
const palettes=[
  ['#070520','#2e0b54','#992976','#ff846e','#ffd36d','#f77bdf'],
  ['#01081b','#09203c','#0d627a','#e36285','#7ddfff','#41bdae'],
  ['#16043f','#742d94','#ff745e','#ffcf74','#fff691','#ff694f'],
  ['#02001a','#160844','#642d84','#e46f9b','#c1fff8','#7964dc']
]
function orb(c,x,y,r,f,stops){
  c.save();c.translate(x,y);c.scale(1,f)
  const g=c.createRadialGradient(0,0,0,0,0,r)
  stops.forEach(([at,tone])=>g.addColorStop(at,tone))
  c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)
  c.restore()
}
function ringed(c,x,y,size,id){
  const a=palettes[id]
  orb(c,x,y,size*2,1,[[0,a[4]+'da'],[.54,a[5]+'48'],[1,a[5]+'00']])
  c.save();c.translate(x,y);c.rotate(id===0?-.32:.34)
  const ring=front=>{
    if(id===2||id===1)return
    for(let j=10;j>=0;j--){
      const r=(1.18+j*.078)*size
      c.strokeStyle=(j===1||j===6?'#fffed2':spectrum[(j+1)%6])+(j===4?'19':j%2?'e0':'89')
      c.lineWidth=j===4?1:size*.063
      c.beginPath();c.ellipse(0,0,r,r*.216,0,front?0:PI,front?PI:PI*2);c.stroke()
    }
  }
  ring(false)
  c.save()
  c.beginPath();c.arc(0,0,size,0,2*PI);c.clip()
  const g=c.createLinearGradient(0,-size,0,size)
  g.addColorStop(0,'#fffdd9');g.addColorStop(.31,a[4]);g.addColorStop(.69,a[5]);g.addColorStop(1,id===2?a[2]:a[1])
  c.fillStyle=g;c.fillRect(-size,-size,size*2,size*2)
  for(let j=0;j<55;j++){
    c.fillStyle=j%3?'#ffffff22':a[1]+'2a'
    c.fillRect(-size,size*(-1+2*j/55),size*2,id===2?.58:.28+1.2*sin(j*.76)**2)
  }
  if(id===1)orb(c,.52*size,-.35*size,size*1.2,1,[[0,'#080b22'],[.83,'#15132c'],[1,'#211d3600']])
  c.restore();ring(true);c.restore()
}
export function skyline(rig,id){
  const randomize=random(41+id*2931)
  const a=palettes[id]
  rig.surface(0,10,-49,188,59,2592,816,(c,w,h)=>{
    const horizon=514
    const g=c.createLinearGradient(0,122,0,530)
    for(const [i,stop] of [0,.41,.758,1].entries())g.addColorStop(stop,a[i])
    c.fillStyle=g;c.fillRect(0,0,w,h)
    c.globalCompositeOperation='screen'
    for(let i=0;i<230;i++){
      const x=randomize()*w,y=315+sin(x*.008+id*8.3)*39+(randomize()-.5)*128,r=31+randomize()*108
      orb(c,x,y,r,.44+randomize()*.54,[[0,spectrum[i%6]+'16'],[1,spectrum[i%6]+'00']])
    }
    for(let j=0;j<3100;j++){
      const x=randomize()*w,y=randomize()*435,s=randomize()
      c.fillStyle=j%3?'#fff8d3b9':'#aaceffd1';c.fillRect(x,y,s*1.89,s*1.89)
      if(j%88)continue
      c.fillRect(x-5,y,11,1);c.fillRect(x,y-5,1,11)
      orb(c,x,y,13,1,[[0,'#fffffa8e'],[1,'#ad9cff00']])
    }
    for(let j=0;j<72000;j++){
      c.fillStyle=j%2?'#ffffff10':'#ffe3b70d'
      c.fillRect(randomize()*w,randomize()*524,1,1)
    }
    c.globalCompositeOperation='source-over'
    ringed(c,w*.5+[158,-105,192,95][id],[299,295,322,308][id],[58,45,88,75][id],id)
    if(id===3)ringed(c,w*.5-230,346,24,1)
    if(id===0||id===3)for(let j=0;j<6;j++){
      c.beginPath();c.moveTo(200,440+j*4)
      c.bezierCurveTo(800,365+j*4,770,229+j*4,1560,183+j*4)
      c.lineWidth=2.6;c.strokeStyle=spectrum[j]+'78';c.stroke()
    }
    for(let layer=0;layer<3;layer++){
      const base=horizon-84+layer*34
      const color=[a[1]+'78',a[1]+'da','#110f28'][layer]
      if(id>1){
        for(let i=0;i<w;i+=21){
          const height=30+sin(i*.014+layer*1.35)*25+38*sin(i*.011)**8+randomize()*15
          c.fillStyle=color;c.beginPath();c.moveTo(i-86,base);c.lineTo(i,base-height)
          c.lineTo(i+24,base-height*.86);c.lineTo(i+84,base);c.fill()
        }
      }
      for(let x=0;x<w;){
        const width=9+Math.floor(randomize()*28)
        const height=8+Math.floor(randomize()**2*([162,123,38,68][id]-layer*10))
        const y=base-height
        c.fillStyle=color
        c.fillRect(x,y,width,h-y)
        if(randomize()>.55){
          c.fillRect(x+width*.2,y-7,width*.61,8);c.fillRect(x+width*.5,y-23,1.7,22)
          c.fillStyle=spectrum[0];c.fillRect(x+width*.5,y-24,1.7,1)
        }
        const hue=[a[4],a[5],spectrum[0],spectrum[4],'#fdf5c3'][Math.floor(randomize()*5)]
        if(randomize()>.65){
          c.fillStyle=hue+'ae';c.fillRect(x,y+1,width,1.5)
          c.fillRect(x+width-2,y+1,1,randomize()*height)
        }
        for(let u=3;u<width-3;u+=4)for(let v=4;v<height;v+=6)if(randomize()>.55){
          c.fillStyle=hue+(randomize()>.56?'5b':'cb');c.fillRect(x+u,y+v,2,2.6)
        }
        x+=width+1+randomize()*17
      }
    }
    c.fillStyle='#110f28';c.fillRect(0,horizon,w,h)
  })
}

export function train(rig,id){
  const {scene,box,neon}=rig,mask=[0x271433,0x152241,0x372142,0x241742][id]
  const xLine=0,z=-18,h=6.9
  box(mask,xLine,h-.21,z,132,.38,2.21)
  for(let i=-7;i<=7;i++){
    const x=i*7.8
    box(mask,x,h*.5-1,z,.74,h+1.72,1.01)
    for(const side of [-1,1])box(mask,x+side*1,h-1,z,.43,2.8,.86,0,0,-side*.85)
    neon(0xff9a7a,x,h-.21,z+1.126,.22,.129,.06)
  }
  neon([0xca5eb4,0x42cceb,0xffac81,0xa982fc][id],0,h-.114,z+1.113,132,.036,.051)
  const cars=new T.Group()
  scene.add(cars)
  const carriage=scenery(cars)
  const cream=0xd9c0a1,dusk=0x1c1936,glass=0xffc479
  for(let i=-1;i<=1;i++){
    const x=i*7.19
    carriage.box(cream,x,.825,0,6.98,1.439,1.88)
    carriage.box(dusk,x,1.545,0,6.22,.226,1.44)
    carriage.box(mask,x,.98,.958,6.85,.76,.076)
    for(let j=0;j<8;j++){
      const u=x-2.81+j*.81
      carriage.neon((i+j)%7?glass:0x936589,u,.97,1,.707,.54,.032)
      carriage.box(dusk,u+.06,.785,1.037,.18,.2,.058)
      carriage.shape('cyl',dusk,u+.06,.925,1.037,.073,.18,.06)
    }
    for(let j=0;j<4;j++)carriage.neon(spectrum[j],x,.26+j*.071,1,6.96,.068,.028)
    carriage.neon(i===1?0xfff9cc:0xff3055,x+3.4,.647,1,.108,.139,.052)
    if(i<1)carriage.box(dusk,x+3.59,.76,0,.297,1.07,1.23)
  }
  carriage.finish();cars.position.set(-37,h,z)
  return t=>{cars.position.x=(t*5.22+28+id*19)%166-83}
}
