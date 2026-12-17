import * as T from './vendor/three.module.min.js'
import {blocks,cityWidth} from './city-map.js'
import {neighbors} from './street-stories.js'
import {keepsake} from './street-friends.js'
import {drawFlyer} from './street-flyer.js'
import {random} from './audience.js'

const {sin,cos,PI}=Math
const ink=0x23182d,peach=0xffcca0
const hues=[
  [0xff537f,0xff91ac,peach,0xffb258],
  [0x42dbfb,0xaafcf4,0x88aaff,0xff8674],
  [0xffd15a,0x70f3eb,0xff835f,0xff9eb5],
  [0xc096ff,0x93eaff,0xffc6f1,0xb5ff97]
]

// A framed print in each of the windows on either side of the home stop.
// Texture uploads happen on a new story ending, never on the frame clock.
function lightbox({box,neon,surface},key,x){
  const color=neighbors[key].color
  box(ink,x,1.34,-2.255,1.024,1.394,.08)
  neon(color,x,1.34,-2.204,.978,1.347,.01)
  const {ctx,tex}=surface(x,1.34,-2.19,.922,1.29,320,448,()=>{})
  let title=null
  return s=>{
    const next=(keepsake(s,key)?.title||'')+(s.bonds[key]?.at(-1)?.mix===undefined?'':'★')
    if(title===next)return
    title=next
    drawFlyer(ctx,320,448,s,key)
    tex.needsUpdate=true
  }
}

function fixtures({shape,neon,box},id,colors){
  // Light pools flank the store signs. Even the paper lanterns, speakers
  // and planets are batched into the static facade's shared draw calls.
  for(let i=0;i<6;i++){
    const center=(i-2.5)*cityWidth
    for(const d of [-1,1]){
      if(id===0){
        const x=center+d*.54
        box(ink,x,3.41,-1.62,.023,.69,.023)
        shape('bulb',colors[d===1?1:3],x,3.02,-1.62,.205,.283,.205,0,0,0,true)
        for(const j of [-1,1]){
          shape('cyl',ink,x,3.02+.27*j,-1.62,.111,.06,.111)
          shape('cyl',0xe9484a,x,3.02+.136*j,-1.62,.191,.016,.191,0,0,0,true)
        }
        neon(peach,x-.067,3.051,-1.426,.024,.193,.02)
        box(0xce314b,x,2.62,-1.62,.058,.216,.052)
        neon(peach,x,2.69,-1.62,.072,.047,.063)
      }else if(id===1){
        const x=center+d*.44
        box(ink,x,3.145,-1.903,.577,.809,.51)
        for(let k=0;k<2;k++){
          const y=3.25-.25*k,r=.081+.079*k
          shape('disc',0x424a69,x,y,-1.639,r,.033,r,0,PI/2)
          shape('disc',ink,x,y,-1.613,r*.68,.023,r*.68,0,PI/2)
          shape('ring',colors[k],x,y,-1.593,r,r,.142,0,0,0,true)
        }
        for(let j=0;j<7;j++)neon(colors[2],x-.22+j*.074,3.46,-1.634,.047,.026,.011)
      }else if(id===2){
        const x=center+d*.51
        const col=colors[(i+(d>0?1:0))%4]
        shape('bulb',col,x,1,-2.014,.199,1,.101,0,0,-d*.18)
        box(0xfff6d1,x,1,-1.912,.051,1.853,.022,0,0,-d*.18)
        for(let j=0;j<3;j++)box(ink,x+d*(.041+j*.018),1.23+j*.11,-1.91,.345,.048,.026,0,0,-d*.18)
      }else{
        const x=center+d*.44
        box(ink,x,3.49,-1.49,.014,.48,.014)
        shape('bulb',colors[(i+(d>0?1:0))%4],x,3.157,-1.49,.175,.175,.175,0,0,0,true)
        shape('ring',0xfff1aa,x,3.14,-1.49,.34,.097,.09,0,0,-d*.39,true)
      }
    }
  }
}

// One dynamic draw for petals, sparks, windborne ribbons or drifting stars.
function flecks(scene,id,colors){
  const count=124,r=random(2031+127*id)
  const obj=new T.Object3D()
  const parts=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.84,depthWrite:false}),count)
  const offsets=Array.from({length:count},(_,i)=>{
    parts.setColorAt(i,new T.Color(colors[i%4]))
    return [(r()-.5)*39,5.6*r(),r()*3-1.67,.56+.76*r(),r()*PI*2]
  })
  parts.frustumCulled=false
  scene.add(parts)
  return (t,pulse)=>{
    for(let i=0;i<count;i++){
      const [x,start,z,s,a]=offsets[i]
      const u=t*s
      const h=(start+u*(id===1?.58:id===3?.15:.29))%5.6
      const y=id===1||id===3?h:5.6-h
      const drift=id===2?u*.63:0
      obj.position.set((x+19.5+drift)%39-19.5+.45*sin(u*.97+a),y,z+.263*cos(u+a))
      obj.rotation.set(u+a,a+u*.94,.85*sin(u+a))
      const size=.021*s*Math.min(1,h*3,(5.6-h)*4)*(.94+.23*pulse)
      obj.scale.set(size*(id===2?2:1),size*(id===1?1.99:.62),size*.46)
      obj.updateMatrix();parts.setMatrixAt(i,obj.matrix)
    }
    parts.instanceMatrix.needsUpdate=true
  }
}

function danceFloor(scene,colors){
  const count=32,obj=new T.Object3D()
  const lights=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false}),count)
  for(let i=0;i<count;i++)lights.setColorAt(i,new T.Color(colors[Math.floor(i/2)%4]))
  lights.frustumCulled=false;scene.add(lights)
  return (beat,point)=>{
    lights.visible=!!point
    if(!point)return
    const center=point.x-point.side*.68
    for(let i=0;i<count;i++){
      const a=i*PI*2/count,amp=(1+sin(a*4-beat*PI/2))*.5
      const r=1.4+.083*amp
      obj.position.set(center+sin(a)*r,.018,point.z+cos(a)*r*.847)
      obj.rotation.y=a;obj.scale.set(.188,.015,.06+amp*.174)
      obj.updateMatrix();lights.setMatrixAt(i,obj.matrix)
    }
    lights.instanceMatrix.needsUpdate=true
  }
}
export function afterDark(rig,id,s){
  const colors=hues[id]
  const windows=blocks[id].people.map((key,i)=>lightbox(rig,key,i?2.24:-2.24))
  const update=profile=>windows.forEach(draw=>draw(profile))
  update(s)
  fixtures(rig,id,colors)
  const paint=flecks(rig.scene,id,colors),floor=danceFloor(rig.scene,colors)
  return {update,draw(t,beat,point){
    paint(t,cos(beat*PI*2))
    floor(beat,point)
  }}
}
