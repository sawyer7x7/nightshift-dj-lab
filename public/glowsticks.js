import * as T from './vendor/three.module.min.js'
import {propBudget} from './crowd-props.js'

// All screens are tiny blocks of colour. No camera, microphone, rendering
// readback, screenshots or additional render passes are involved.
const colors=[0x71fff4,0xff5796,0xffe675,0xd196ff,0x99ff71]
export function handProps(scene,count){
  // Each extended wand needs 3 handle parts and 4 × 3 light segments.
  const max=propBudget(count)*15
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),max)
  mesh.frustumCulled=false;mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0,new T.Color(0xffffff))
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const source=new T.Object3D(),obj=new T.Object3D(),base=new T.Matrix4(),view=new T.Matrix4(),tint=new T.Color()
  function cube(color,x,y,z,w,h,d,turn=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.z=turn
    obj.updateMatrix();view.multiplyMatrices(base,obj.matrix)
    mesh.setMatrixAt(mesh.count,view);mesh.setColorAt(mesh.count++,tint.setHex(color))
  }
  function add(root,wrist,prop){
    const v=prop.amount,k=prop.side
    if(v<.035)return
    const c=colors[(prop.color+5)%5]
    source.position.copy(wrist)
    source.rotation.set(prop.tilt-.64*(1-v),k*.022,prop.turn-.25*k*(1-v),'YXZ')
    source.scale.setScalar(Math.min(1,v*2.5))
    source.updateMatrix();base.multiplyMatrices(root,source.matrix)
    if(prop.type==='wand'){
      cube(0x312943,0,.024,-.004,.037,.155,.037)
      cube(c,0,.101,-.004,.042,.02,.042)
      cube(0xfff5ed,0,.279,-.004,.023,.346,.023)
      for(let i=0;i<4;i++){
        const edge=colors[(prop.color+i+5)%5]
        cube(edge,0,.145+i*.087,-.004,.041,.079,.041)
        cube(0xf3fcff,.005,.145+i*.087,-.026,.013,.079,.006)
        cube(0xf3fcff,-.005,.145+i*.087,.018,.013,.079,.006)
      }
    }else{
      const x=-k*.024
      cube(0x131427,x,.073,-.046,.099,.181,.018)
      cube(0x373051,x,.073,-.057,.093,.174,.006)
      cube(c,x,.062,-.063,.014,.083,.004,-.54)
      cube(c,x+.016,.061,-.063,.014,.038,.004,-.54)
      cube(0x171331,x+k*.027,.135,-.064,.033,.04,.008)
      cube(0xb5cafb,x+k*.027,.144,-.07,.014,.014,.006)
      cube(0x6864d9,x+k*.027,.126,-.07,.014,.014,.006)
      cube(0x6042d3,x,.075,-.035,.086,.15,.006)
      cube(0xff72dc,x,.076,-.031,.079,.072,.004)
      cube(0x383359,x,.054,-.028,.086,.029,.004)
      cube(0x80f8ff,x+.019,.106,-.027,.008,.077,.004,.42)
      cube(0xffe690,x-.019,.106,-.027,.008,.077,.004,-.42)
      cube(0xfffaff,x,.026,-.029,.019,.019,.004)
      cube(0xff4138,x,.026,-.025,.013,.013,.004)
    }
  }
  function finish(){
    if(mesh.count>max)throw Error('Too many handheld props')
    if(!mesh.count)return
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*attr.itemSize);attr.needsUpdate=true
    }
  }
  return {add,finish,begin(){mesh.count=0}}
}
