import * as T from './vendor/three.module.min.js'
const {PI,sin,cos}=Math
const dark=0x191831,amber=0xffbc64,mint=0x71ffe1,plum=0x663853
// The reverse view faces away from the headliner. Give the places guests
// walk to a recognizable silhouette, with a separate random stream for props.
export function district(scene,rig,id,one,two,r,motion){
  const {box,neon,shape,surface}=rig
  const bulb=(c,x,y,z,s=.057)=>shape('bulb',c,x,y,z,s,s,s,0,0,0,true)
  function rail(z,count,c,spacing=1.25){
    const w=count*spacing
    box(dark,0,.16,z,w,.31,.19);neon(c,0,1.14,z,w+.16,.05,.16)
    for(let j=0;j<=count;j++)box(dark,j*spacing-w*.5,.65,z,.078,1.07,.092)
    for(let i=0;i<count;i++)box(plum,(i+.5)*spacing-w*.5,.64,z,spacing*.92,.032,.048)
  }
  function skyline(z,maxH,windows){
    for(let i=-9;i<=9;i++){
      const x=i*3.76,h=(.26+.74*r())*maxH,d=z+r()*4
      box([0x322841,0x342346,0x513354][Math.abs(i)%3],x,h*.5-5,d,3.57,h+10,3.48)
      if(i%3===0){
        box(dark,x,h+.37-0.04,d,1.3,.8,.91)
        box(dark,x,h+1.65,d,.045,2.15,.048);bulb(0xff6f72,x,h+2.77,d,.08)
      }
      if(windows)for(let j=-3;j<h;j+=.74)for(let k=-2;k<=2;k++)if(r()<.51){
        neon(r()<.63?0xffb484:0x9574ba,x+k*.58,j,d-1.75,.31,.25,.04)
      }
    }
  }
  function lamps(z,span,height,c=0xffce89){
    for(const side of [-1,0,1]){
      box(dark,side*span,height*.5,z,.094,height,.092)
      bulb(c,side*span,height,z,.13)
    }
    for(let j=0;j<38;j++){
      const x=span*((j+.5)/19-1),da=Math.abs(sin(PI*(j+.5)/19))
      const pitch=-.77*Math.sign(Math.sin((j+.5)/19*PI))*cos((j+.5)/19*PI)*PI/span
      box(0x1d1b37,x,height-.77*da,z,span/19+.075,.025,.032,0,0,pitch)
      bulb(j%4?c:one,x,height-.77*da-.074,z,.069)
    }
  }
  function canopy(x,z,w,c,word){
    box(dark,x,.51,z,w,1,1.3)
    box(0xb14251,x,.9,z-.701,w,.12,.12)
    neon(c,x,1.04,z-.743,w+.13,.053,.19)
    for(const i of [-1,1]){
      box(dark,x+i*w*.5,1.52,z,.12,3,.112)
      shape('bulb',c,x+i*w*.45,2.16,z-.45,.19,.251,.19,0,0,0,true)
    }
    for(let j=0;j<11;j++){
      const xx=x+w*(j-5)/10
      box(j%2?0xfeda98:c,xx,2.96,z,w*.104,.119,2.58,0,-.21)
      box(j%2?0xfeda98:c,xx,2.57,z-1.26,w*.104,.29,.097)
      bulb(j%2?amber:mint,xx,2.414,z-1.26)
      if(j%3)shape('cyl',j%2?0xff8069:0x4fa69c,xx,1.21,z-.43,.056,.33,.056)
    }
    surface(x,1.84,z-.15,w*.73,.64,384,64,(g,W,H)=>{
      g.fillStyle='#18152a';g.fillRect(0,0,W,H)
      g.font='italic 900 41px Segoe UI';g.textAlign='center';g.fillStyle='#fff2cf';g.fillText(word,W/2,46,W*.88)
    },PI)
  }
  if(id===0||id===1||id===6){
    const z=id===0?5.36:8.94,w=id===0?3.1:5.4
    for(let i=-2;i<=2;i++){
      const x=w*i*.49
      box(dark,x,2.14,z+.21,.038,.9,.029)
      shape('cone',plum,x,2.22,z,.242,.312,.242)
      shape('cyl',amber,x,2.058,z,.215,.062,.215,0,0,0,true)
      bulb(amber,x,2,z,.093)
      box(id===0?0xa05537:0x362842,x,.61,z,(w*.47),.87,.18)
      for(let j=-2;j<=2;j++)box(0x1b1228,x+j*w*.079,.61,z-.094,.04,.72,.035)
      neon(i%2?one:two,x,.22,z-.115,w*.42,.028,.06)
    }
    return
  }
  if(id===5){
    rail(8.53,12,one,1.18);skyline(17,8.2,true);skyline(28,12.7,false)
    for(let i=-2;i<=2;i++){
      const x=i*3.12
      box(0x504052,x,.31,9.02,1.6,.63,.91)
      for(let k=-3;k<=3;k++)shape('rock',k%2?0x225249:0x265b73,x+.189*k,.74+r()*.17,9.02,.21,.48,.28,0,0,-k*.18)
      neon(two,x,.43,8.537,1.55,.041,.037)
    }
    lamps(9.35,7,3.91)
    return
  }
  if(id===2){
    box(0x287b91,0,.012,25.25,80,.04,30.92)
    for(let j=0;j<9;j++)for(let i=-7;i<=7;i++){
      const z=9.87+j*.21
      neon(j===0?0xf6cf99:j%4===1?0x87cad3:0x5cacc1,2*i,.043,z+sin(i*1.33)*.12,1.6+r()*.61,.012,.056+r()*.061)
    }
    for(let j=0;j<223;j++){
      const z=12+r()*20
      neon(j%3?0xffad71:0x8ececa,r()*47-21,.044,z,.28+r()*1.56,.013,.04)
    }
    for(let j=-9;j<=9;j++)shape('rock',j%2?0x6e4558:0x814b55,j*4.46,-.38,31+r()*3,4.73,2.97*r()+.65,2.31)
    for(const side of [-1,1]){
      const x=side*6.71
      shape('cyl',0x996744,x,1.24,8.83,.046,2.48,.046)
      shape('cone',side===1?0xff6577:0x87cdcb,x,2.43,8.83,1.65,.74,1.65)
      shape('cone',0xffdc81,x,2.59,8.83,1.03,.45,1.03)
      for(let k=0;k<2;k++){
        const pos=x+(k-.26)*.78
        box(k?0x219ea0:0xffac54,pos,.39,8.79,.64,.072,1.28,0,.14)
        box(k?0x219ea0:0xffac54,pos,.69,9.61,.64,.078,.91,0,-1.09)
        for(const m of [-1,1])box(0xd7a064,pos+.29*m,.22,8.84,.06,.46,.058)
      }
    }
    lamps(9.46,6.38,4.12)
    return
  }
  if(id===3){
    for(let i=-10;i<=10;i++){
      const x=i*2.61,z=16+r()*6,h=2+r()*4
      shape('cyl',0x4e3130,x,h*.5,z,.17,h,.21)
      shape('rock',i%2?0x2f5b38:0x264d4c,x,h,z,1.89,1.4+r(),1.5)
    }
    for(const side of [-1,1]){
      for(let m=1;m<=3;m++){
        const x=3.1*m*side,z=10.89+.21*m
        for(const t of [-1,1])box(dark,x+t*.81,.25,z,.11,.53,.49)
        for(let j=0;j<3;j++){
          box(0x9a5839,x,.51,z+.164*(j-1),2.45,.076,.138)
          box(0x9a5839,x,.81+.145*j,z+.2,2.45,.124,.092)
        }
      }
      for(let j=0;j<61;j++){
        const x=side*(1+r()*11),y=.13+r()*.23,z=11.38+r()*.81
        shape('cone',0x467647,x,y*.56,z,.075,y*1.15,.062)
        bulb([0xffaf31,0xff81af,0xecdaa4,0x9c7fe4][j%4],x,y,z,.078)
      }
    }
    lamps(10.46,7.9,4.27)
    canopy(4.7,13.82,4.53,0x44bdbc,'FRESH JUICE')
    canopy(-2.2,13.29,4.1,0xd46e49,'PARK CAFÉ')
    return
  }
  if(id===7){
    for(let i=-11;i<=11;i++){
      const x=i*3.49,z=18+r()*4,h=r()*7+2
      shape('rock',i%2?0x9c484a:0x823942,x,h*.36,z,3.52,h,3.1)
      shape('rock',0x723642,x-1,h*.42,z+.3,2.51,h*1.29,2.52)
    }
    for(let i=0;i<19;i++){
      const a=(i+.5)*PI/19,x=10.66*cos(a),z=10.66*sin(a)
      if(z<5.4||Math.abs(x)>7)continue
      box(0xcc8152,x,.18,z,1.65,.36,.73,-a-PI/2)
      shape('cyl',0x763933,x,.55,z,.145,.47,.145)
      bulb(0xffbb6c,x,.86,z,.156)
    }
    return
  }
  rail(13.07,20,one)
  skyline(31.5,5.95,false)
  for(let i=-4;i<=5;i++){
    const x=4.94*i
    const c=[one,two,0xffbd43,0x844cc2][Math.abs(i)%4]
    shape('cone',c,x,3.22,18,3.38,2.04,2.49)
    box(0x291945,x,1.16,18,4.76,2.32,3.4)
    box(dark,x,4.84,18,.078,1.65,.078)
    neon(i%3?one:two,x+.62,5.21,18,1.22,.61,.02,0,0,-.17)
    neon(c,x,2.33,16.2,4.73,.123,.14)
    if(i%2)for(let j=-3;j<=3;j++)neon(amber,x+j*.46,1.23,16.23,.29,1.57,.01)
  }
  canopy(-3.62,14.96,4.18,0xb654e1,'MERCH')
  canopy(3.84,15.1,4.48,0x3fb2b7,'GLOW BAR')
  return wheel(scene,rig,one,two,motion)
}

function wheel(scene,{box,shape},one,two,motion){
  const x=9.6,y=6.63,z=26.14,a=.56,r=5.77
  for(let i=-1;i<=1;i+=2)box(0x463f61,x+i*2.9,y*.49,z, .287,7.64,.32,0,0,i*.421)
  for(const [radius,color] of [[r,one],[r*.913,two],[r*.333,0xffca76],[.8,one]])
    shape('ring',color,x,y,z,radius,radius,.52,a,0,0,true)
  const count=18,mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),count*3)
  const obj=new T.Object3D()
  mesh.frustumCulled=false
  for(let i=0;i<count;i++)for(let j=0;j<3;j++)
    mesh.setColorAt(i*3+j,new T.Color(j===1?(i%2?one:two):j===2?0xffdd98:0x9f83d7))
  scene.add(mesh)
  let phase=0
  function piece(i,angle,d,offset,w,h,depth,roll){
    const px=Math.cos(angle)*d
    obj.position.set(x+Math.cos(a)*px,y+Math.sin(angle)*d+offset,z-Math.sin(a)*px-.23)
    obj.rotation.set(0,a,roll,'YXZ');obj.scale.set(w,h,depth);obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix)
  }
  return (dt,e,pulse)=>{
    phase+=dt*(motion===2?.044:.064+.039*e)
    for(let j=0;j<count;j++){
      const angle=phase+2*PI*j/count
      piece(j*3,angle,r*.5,0,r,.058,.054,angle)
      piece(j*3+1,angle,r,-.24,.85,.48,.76,0)
      piece(j*3+2,angle,r,.035,.67,.122+.09*pulse,.71,0)
    }
    mesh.instanceMatrix.needsUpdate=true
  }
}
