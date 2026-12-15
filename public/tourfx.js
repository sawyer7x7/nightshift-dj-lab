import * as T from './vendor/three.module.min.js'
const {sin,cos,PI,min,max}=Math
export function touring(scene,rig,options,pal,W,H,random){
  const {box,neon,shape,sign}=rig,{gear,look}=options
  const slow=look.stage.motion===2,bar=H<5,small=bar?.62:1
  const black=0x191526
  if(gear.merch){
    const x=-W*.902,y=.908,z=-5.6
    box(black,x,y*.5,z,1.46*small,y,.392)
    neon(pal[1],x,y-.094,z+.219,1.45*small,.028,.037)
    sign(x,y-.322,z+.257,1.372*small,.23,options,pal[2])
    for(const k of [-1,1])box(black,x+k*.604*small,1.379,z,.041,1.596,.042)
    box(black,x,2.151,z,1.4*small,.063,.055)
    for(let i=0;i<3;i++){
      const cx=x+.391*small*(i-1),c=pal[i]
      box(c,cx,1.76,z,.284*small,.53,.059)
      for(const k of [-1,1])box(c,cx+.132*k*small,1.92,z,.124*small,.169,.055,0,0,.609*k)
      shape('disc',black,cx,1.845,z+.034,.075*small,.013,.075*small,0,PI/2)
      shape('disc',pal[(i+3)%5],cx,1.845,z+.042,.031*small,.013,.031*small,0,PI/2)
    }
  }
  const halos=[]
  if(gear.halo)for(const k of [-1,1]){
    const x=k*W*.847,y=H*.693,z=-7.981
    for(let j=0;j<4;j++){
      const radius=small*(.512+.107*j)
      const ring=new T.Mesh(new T.TorusGeometry(radius,.025,5,40),new T.MeshBasicMaterial({color:pal[j]}))
      ring.position.set(x,y,z-.05*j)
      scene.add(ring);halos.push({ring,k,j})
    }
    box(black,x,y*.53,z-.255,.091,y,.12)
  }
  const n=bar?108:H>8?430:209
  let burst,last=-50,start=-50,origin=0
  if(gear.confetti){
    // Flat, double-sided cut paper, each fleck tumbling about its own axes.
    const star=new T.Shape()
    for(let j=0;j<10;j++){
      const a=j*PI/5,r=j%2?.31:.685
      star[j?'lineTo':'moveTo'](r*cos(a),r*sin(a))
    }
    star.closePath()
    const mesh=new T.InstancedMesh(new T.ShapeGeometry(star),new T.MeshBasicMaterial({side:T.DoubleSide}),n)
    const flecks=Array.from({length:n},(_,i)=>{
      const side=i%2?1:-1
      mesh.setColorAt(i,new T.Color(pal[i%pal.length]))
      return {x:side*W*.756,z:-7.022,vx:-side*(.5+random()*W*.556),vy:random()*3.16+4.376,
        vz:1.866+random()*4.08,phase:random()*6.28,size:.041+random()*.058,lag:random()*.322}
    })
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0
    scene.add(mesh)
    const temp=new T.Object3D()
    burst=(time,tint)=>{
      let count=0
      if(time>=0&&time<4.29)for(const f of flecks){
        const t=(time-f.lag)*(slow?.826:1)
        if(t<0)continue
        const x=f.x+f.vx*(1-Math.exp(-t*.94))+.19*sin(7*t+f.phase)
        const z=f.z+f.vz*(1-Math.exp(-t*.84))
        const y=min(H-.287,1.212+f.vy*t-3.984*t*t)
        if(y<.02)continue
        temp.position.set(x,y,z);temp.scale.setScalar(f.size*min(1,y/.462))
        temp.rotation.set(t*7+f.phase,t*(3.89+f.phase),f.phase+t*3)
        temp.updateMatrix();mesh.setMatrixAt(count++,temp.matrix)
      }
      mesh.count=count;if(count)mesh.instanceMatrix.needsUpdate=true
    }
  }
  return (b,e,lo,hi,t,events,change)=>{
    for(const {ring,k,j} of halos){
      const s=.918+lo*.194+.058*sin(b*PI*.5+.56*j)
      ring.scale.setScalar(s)
      ring.rotation.set(.268*cos(b*(slow?.132:.26)+j*.62),k*(.254+.584*sin(b*(slow?.118:.27)+j*.534)),k*.241)
      ring.material.color.set(pal[(change+j+(k+1)/2)%5]).multiplyScalar(.412+.266*e+.562*lo+.089*hi)
    }
    if(burst){
      if(t-last>4.5&&events.some(x=>['return','peak','mashup'].includes(x.kind))){
        start=last=t;origin=change
      }
      burst(t-start,origin)
    }
  }
}
