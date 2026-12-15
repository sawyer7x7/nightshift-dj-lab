import * as T from './vendor/three.module.min.js'
import {hex} from './look.js'

const {sin,cos,PI}=Math
export function boothDisplay(rig,style,palette){
  if(style.booth<2)return
  const {ctx,tex}=rig.surface(0,1.322,-6.835,3.24,.805,576,144,()=>{})
  const tones=palette.map(hex)
  return (beat,bands,low,high,e)=>{
    ctx.fillStyle='#141129';ctx.fillRect(0,0,576,144)
    for(let j=0;j<24;j++){
      const value=bands?.[j]??(.3+.35*sin(j*.87+beat)**2+.24*e)
      for(let i=0;i<8;i++){
        ctx.fillStyle=tones[(style.booth===2?Math.floor(j/3):i+Math.floor(j/4))%5]
        if(style.booth===2)ctx.globalAlpha=i<Math.ceil(value*8)?.92:.115
        else ctx.globalAlpha=(j+i+Math.floor(beat/4))%2?.155:.59+.38*(i>4?high:low)
        ctx.fillRect(j*24+1,127-i*18,21,15)
      }
    }
    ctx.globalAlpha=1;tex.needsUpdate=true
  }
}
// Stage furniture uses the same palette as the light rig. Dynamic pieces are
// batched so even a full set of moving decorations adds at most two draws.
export function setPieces(scene,rig,style,palette,W,H,sw){
  const type=style.frame
  if(!type)return
  const {box,neon,shape}=rig
  const depth=-9.48
  const outer=sw*.5+.24,radius=H<5?.418:Math.min(.79,(W-outer)*.47)
  const anchor=H<5?sw*.431:outer+radius*.74
  const center=H<5?H*.70:Math.max(H*.673,Math.min(H-.99,5.36))
  if(type===1){
    for(let k=0;k<3;k++){
      const y=H*.537,rx=outer+.13*k,ry=H*.393+.095*k
      const n=33
      for(let i=0;i<n;i++){
        const a=i*PI/n,c=(i+1)*PI/n
        const ax=rx*cos(a),ay=y+ry*sin(a),bx=rx*cos(c),by=y+ry*sin(c)
        neon(palette[(Math.floor(i/5)+k)%5],(ax+bx)*.5,(ay+by)*.5,depth+.07*k,Math.hypot(bx-ax,by-ay)+.025,.066,.08,0,0,Math.atan2(by-ay,bx-ax))
      }
      for(const side of [-1,1])neon(palette[(k+(side===1?1:0))%5],rx*side,(y+.81)/2,depth+.07*k,.068,y-.81,.08)
    }
  }
  if(type===2){
    for(const k of [-1,1])for(let j=0;j<4;j++){
      const x=k*(outer+.15+j*(W-outer)*.23),h=H*(.43+.093*j)
      box(0x0f1022,x,1+h*.5,-9.35+.125*j,.246,h,.23,0,0,-.099*k)
      neon(palette[j],x,1+h*.5,-9.225+.125*j,.127,h,.035,0,0,-.099*k)
    }
  }
  const pieces=[],items=[],temp=new T.Object3D()
  function batch(geometry,items){
    if(!items.length)return
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({fog:false}),items.length)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false
    items.forEach((item,i)=>m.setColorAt(i,new T.Color(item.color)))
    scene.add(m);pieces.push({m,items})
  }
  const rings=[]
  for(const k of [-1,1]){
    const x=k*anchor
    if(type===3){
      shape('rock',palette[k===1?0:1],x,center,depth+.54,radius*.72,radius*.72,radius*.72)
      shape('bulb',0xe7f5ff,x-.17*radius,center+.21*radius,depth+.54+radius*.58,radius*.145,radius*.079,radius*.078,0,0,0,true)
      for(let j=0;j<3;j++)rings.push({k,j,x,color:palette[j+2]})
    }
    if(type===4){
      shape('bulb',0xffc764,x,center,depth+.86,radius*.42,radius*.42,radius*.253,0,0,0,true)
    }
    const n=type===4?10:type===3?4:15
    for(let j=0;j<n;j++)items.push({k,x,j,n,color:palette[(j+(k>0?1:0))%5]})
  }
  batch(new T.TorusGeometry(1,.039,5,32),rings)
  batch(new T.IcosahedronGeometry(1,1),items)
  const pace=style.motion===2?.57:style.motion===1?1.22:1
  return (b,e,low,high,lift)=>{
    const beat=b*pace
    for(const {m,items} of pieces){
      for(const [index,{x,k,j,n}] of items.entries()){
        if(!n){
          const rad=radius*(1.06+.115*j+.126*low)
          temp.position.set(x,center,depth+.54)
          temp.rotation.set(1.34+.09*sin(beat*.16+j*.37),0,k*(.46+.21*cos(beat*.154)),'ZXY')
          temp.scale.setScalar(rad)
        }else if(type>=3){
          const a=j*PI*2/n+k*beat*(type===3?.17:.09)
          const dist=radius*(type===4?.845+.115*low:1.38+.12*e)
          temp.position.set(x+dist*cos(a),center+dist*sin(a),depth+(type===4?.78:.81))
          temp.rotation.set(0,0,a)
          if(type===4)temp.scale.set(radius*(.505+high*.137),radius*.203,radius*.093)
          else temp.scale.setScalar(radius*(.064+.07*high))
        }else{
          const u=(j/n+.016*beat)%1
          const rx=outer*(.953+.032*e)
          temp.position.set(k*rx*cos(u*PI*.5),H*(.54+.37*sin(u*PI*.5)),depth+.09)
          if(type===2)temp.position.set(k*(outer+.059),1+(H-1.4)*u,depth+.53)
          temp.rotation.set(0,0,0)
          temp.scale.setScalar((type===1?.042:.058)*(.74+.71*low+.31*high+.33*lift))
        }
        temp.updateMatrix();m.setMatrixAt(index,temp.matrix)
      }
      m.instanceMatrix.needsUpdate=true
    }
  }
}
