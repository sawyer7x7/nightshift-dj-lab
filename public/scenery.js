import {turntables} from './slipmat.js'
import {animateDesk} from './console.js'
import * as T from './vendor/three.module.min.js'
import {styleFont,hex} from './look.js'
// Unmoving geometry shares meshes. Each whole set uses just one draw per
// shape/material combination, even the record shelves and city windows.
export function scenery(scene){
  const meshes={},obj=new T.Object3D()
  const lit=new T.MeshStandardMaterial({flatShading:true,roughness:.78})
  const glow=new T.MeshBasicMaterial({fog:false})
  const geometries={box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,12),rock:new T.DodecahedronGeometry(1),
    cone:new T.ConeGeometry(1,1,8),disc:new T.CylinderGeometry(1,1,1,36),ring:new T.TorusGeometry(1,.048,4,32),
    bulb:new T.IcosahedronGeometry(1,1)}
  function shape(name,c,x,y,z,w,h,d,t=0,rx=0,rz=0,bright=false){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,t,rz,'YXZ');obj.updateMatrix()
    const group=name+(bright?'L':'D')
    ;(meshes[group]??={geo:geometries[name],mat:bright?glow:lit,items:[]}).items.push([obj.matrix.clone(),new T.Color(c)])
  }
  const box=(...p)=>shape('box',...p)
  const neon=(c,x,y,z,w,h,d,t=0,rx=0,rz=0)=>box(c,x,y,z,w,h,d,t,rx,rz,true)
  function finish(){
    for(const {items,geo,mat} of Object.values(meshes)){
      const m=new T.InstancedMesh(geo,mat,items.length)
      items.forEach(([a,c],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,c)});scene.add(m)
    }
  }
  function surface(x,y,z,w,h,sw,sh,paint,turn=0,transparent=false){
    const surface=document.createElement('canvas');surface.width=sw;surface.height=sh
    const ctx=surface.getContext('2d'),tex=new T.CanvasTexture(surface)
    tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
    paint(ctx,sw,sh)
    const material=new T.MeshBasicMaterial({map:tex,fog:false,transparent,depthWrite:!transparent})
    const m=new T.Mesh(new T.PlaneGeometry(w,h),material)
    m.position.set(x,y,z);m.rotation.y=turn;scene.add(m)
    return {m,tex,ctx}
  }
  function sign(x,y,z,w,h,options,c,turn=0,glow=true){
    return surface(x,y,z,w,h,960,160,(g,W,H)=>letter(g,W,H,options,c,glow),turn,true)
  }
  return {scene,shape,box,neon,finish,surface,sign}
}
export function letter(g,W,H,options,c,glow=true){
  const {name,look:{stage:style}}=options
  g.save()
  g.translate(W/2,H/2)
  if(glow){
    const bg=g.createLinearGradient(0,-H/2,0,H/2)
    bg.addColorStop(0,'#150f3186');bg.addColorStop(.5,'#090b1bde');bg.addColorStop(1,'#100b2c8f')
    g.fillStyle=bg;g.fillRect(-W/2,-H/2,W,H)
  }
  g.textAlign='center';g.textBaseline='middle'
  g.font=styleFont(style.font,H*.65)
  g.shadowBlur=glow?19:0;g.shadowColor=hex(c)
  const text=name.toUpperCase(),len=Math.min(g.measureText(text).width,W*.733)
  g.fillStyle=hex(c)
  if(glow)g.fillText(text,0,6,W*.733)
  g.fillStyle='#fff9e1';g.fillText(text,0,2,W*.733)
  const x=Math.min(W*.444,len*.5+H*.49)
  for(let k of [-1,1]){
    g.save();g.translate(k*x,0);g.scale(H*.224,H*.224);g.fillStyle=hex(c)
    g.strokeStyle=hex(c);g.lineWidth=.16;g.beginPath()
    if(style.mark===0){
      g.arc(0,0,.92,0,2*Math.PI);g.stroke();g.beginPath();g.arc(0,0,.41,0,2*Math.PI)
    }else if(style.mark===1){
      for(let i=0;i<10;i++)g.lineTo(Math.sin(i*Math.PI/5)*(i%2?.41:1),-Math.cos(i*Math.PI/5)*(i%2?.41:1))
    }else if(style.mark===2){
      for(const [a,b] of [[.35,-1.2],[-.66,.18],[-.11,.13],[-.43,1.15],[.72,-.29],[.08,-.22]])g.lineTo(a,b)
    }else if(style.mark===3){
      g.arc(0,0,.97,-1.18,1.18,true);g.quadraticCurveTo(-.69,0,.37,-.9)
    }else{
      g.moveTo(0,.85);g.bezierCurveTo(-1.95,-.48,-.42,-1.34,0,-.48);g.bezierCurveTo(.42,-1.34,1.95,-.48,0,.85)
    }
    g.fill();g.restore()
  }
  g.restore()
}
export function consoleGear(builder,z,y,colors,level=0,scale=1,matId=null){
  const {box,shape,neon}=builder
  const [one,two]=colors,dark=0x141321,edge=0x39334d,body=[0x282538,0x262138,0x141624,0x675644][level]||dark
  const rect=(c,x,dy,dz,w,h,d,lit=false)=>(lit?neon:box)(c,x*scale,y+dy,z+dz*scale,w*scale,h,d*scale)
  const disc=(c,x,dy,dz,r,h,lit=false)=>shape('disc',c,x*scale,y+dy,z+dz*scale,r*scale,h,r*scale,0,0,0,lit)
  rect(body,0,-.052,0,level>=2?2.21:1.99,.109,.692)
  rect(edge,0,-.078,-.349,1.99,.048,.008)
  const size=level>=2?.219:.184
  for(const k of [-1,1]){
    const x=k*.599
    rect(dark,x,.006,0,.645,.015,.642)
    disc(edge,x,.024,.015,size,.038);disc(one,x,.045,.015,size*.94,.008,true)
    disc(dark,x,.054,.015,size*.873,.013);disc(edge,x,.064,.015,size*.662,.011)
    disc(dark,x,.071,.015,size*.49,.008);disc(k===1?one:two,x,.076,.015,size*.32,.005,true)
    disc(dark,x,.079,.015,.021,.005)
    for(let q=0;q<8;q++)rect(q%3===0?one:two,x+(q%4-1.5)*.069,.021,-.281+Math.floor(q/4)*.051,.054,.019,.037,true)
    for(let q=0;q<2;q++){
      disc(q?0xcfff69:0xff9050,x-.234*k,.018,-.254+q*.075,.031,.018,true)
      disc(dark,x-.234*k,.028,-.254+q*.075,.022,.009)
    }
    for(let j=0;j<5;j++)disc(j%2?two:one,x+(j-2)*.092,.019,.273,.018,.023,true)
    rect(edge,x+.248*k,.019,.026,.011,.013,.351)
    rect(0xa2959f,x+.248*k,.027,.012*k,.051,.022,.024)
    if(level>=2){
      rect(body,x,.072,.371,.491,.165,.048);rect(one,x,.081,.344,.428,.116,.008,true)
      for(let j=0;j<23;j++)rect(dark,x+(j-11)*.018,.08,.338,.01,.02+.075*Math.abs(Math.sin(j*2.1)),.009)
    }
  }
  const channels=level===0?2:4
  for(let i=0;i<channels;i++){
    const x=(i-(channels-1)*.5)*.102
    rect(dark,x,.008,-.135,.018,.012,.221)
    for(let j=0;j<7;j++)rect(edge,x+.024,.014,-.235+j*.032,.015,.006,.004)
    for(let j=0;j<4;j++){
      disc(j===0?edge:dark,x,.034,.039+j*.073,.029,.061)
      for(let k=-3;k<=3;k++)rect(edge,x+.037*Math.sin(.62*k),.011,.039+j*.073+.034*Math.cos(.62*k),.003,.003,.004)
    }
    rect(dark,x-.038,.009,-.149,.017,.005,.206)
  }
  rect(dark,0,.013,-.289,.224,.01,.017)
  const border=builder.surface(0,y+.0051,z,level===0?.504*scale:.518*scale,.658*scale,270,350,(g,w,h)=>{
    g.fillStyle='#181724';g.fillRect(0,0,w,h)
    g.textAlign='center';g.font='bold 15px monospace'
    const labels=['TRIM','HIGH','MID','LOW']
    for(let j=0;j<4;j++){
      const v=39+j*38.8
      g.fillStyle=j===3?'#77e7dc':'#9d99aa'
      g.fillText(labels[j],level?21:57,v+5)
      for(let i=0;i<channels;i++){
        const x=135+(i-(channels-1)*.5)*53.2
        g.strokeStyle=j===3?'#bf8376':'#706384'
        g.lineWidth=2;g.beginPath();g.arc(x,v,18.3,.78*Math.PI,2.22*Math.PI);g.stroke()
        g.fillStyle='#ebe7d6';g.fillRect(x-1,v-18,2,5)
        if(!j){
          g.fillText('D'+(channels===2?i+1:[3,1,2,4][i]),x,15)
          g.fillStyle='#5c556c'
          g.fillRect(x-23,180,1,115)
          for(let n=0;n<9;n++)g.fillRect(x-15,192+13*n,n%2?6:10,1.7)
        }
      }
    }
    g.fillStyle='#fff8de';g.fillText('A',60,337);g.fillText('B',210,337)
  })
  border.m.rotation.set(-Math.PI*.5,0,Math.PI)
  for(const k of [-1,1]){
    const ink=builder.surface(k*.599*scale,y+.016,z,.632*scale,.629*scale,416,416,(g,w,h)=>{
      g.fillStyle='#151522';g.fillRect(0,0,w,h)
      const c=hex(colors[k<0?0:1])
      const d=(size+.013)*648
      for(let i=0;i<72;i++){
        g.save();g.translate(208,198);g.rotate(i*Math.PI/36)
        g.fillStyle=i%6?'#5e5968':c
        g.fillRect(-1,-d-4,i%6?1:2,i%6?3:8)
        g.restore()
      }
      g.font='bold 15px monospace';g.textAlign='left';g.fillStyle='#d8d6e5'
      g.fillText('NS / 0'+(k===1?'1':'2'),10,21)
      g.fillStyle=c;g.fillRect(341,12,54,6)
      g.font='bold 11px monospace';g.fillStyle='#b4afca'
      g.fillText('TEMPO',k<0?357:16,59)
      g.fillText('CUE',k<0?18:347,404)
      g.fillText('PLAY',k<0?18:347,293)
      for(let j=0;j<16;j++){
        const x=k<0?353:55,y=82+j*14
        g.fillStyle=j===8?c:'#6f657b';g.fillRect(x,y,j%2?4:9,2)
      }
      g.strokeStyle='#554966';g.lineWidth=1.7;g.strokeRect(112,342,192,64)
    })
    ink.m.rotation.set(-Math.PI*.5,0,Math.PI)
  }
  return animateDesk(builder.scene,z,y,colors,level,scale,turntables(builder,matId,y,z,size,scale))
}
