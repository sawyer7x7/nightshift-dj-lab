import * as T from './vendor/three.module.min.js'
import {scenery} from './scenery.js'
import {dancers} from './dancers.js'
import {blocks,cityWidth,pavement,streetscape,animateStreet} from './city-map.js'
import {skyline,train} from './city-sky.js'
import {ground} from './city-pavement.js'
import {buildRow} from './city-fronts.js'

const up=new T.Vector3(0,1,0)
const floor=new T.Plane(up,0),glass=new T.Plane(new T.Vector3(0,0,1),2.25)
export function streetView(canvas,settings){
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false})
  const camera=new T.PerspectiveCamera(49,1,.08,156)
  const spot=new T.Vector3(),look=new T.Vector3(),ray=new T.Raycaster()
  let current=null,still=false,first=true,eyeX=0,mode=0,w=0,h=0
  function reset(){
    if(!current)return
    current.scene.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    })
    current.reflections?.dispose()
    current=null
  }
  function load(id,profile){
    reset()
    const scene=new T.Scene()
    const rig=scenery(scene),members=streetscape(id)
    scene.background=new T.Color([0x40234c,0x172342,0xbb6162,0x201537][id])
    current={scene,members,id}
    skyline(rig,id)
    current.train=train(rig,id)
    current.reflections=ground(rig,id)
    current.row=buildRow(rig,id)
    rig.finish()
    const day=id===2
    const sky=new T.HemisphereLight(day?0xffd9b0:0xbfcfff,day?0xf08366:0x985ea0,day?1.59:1.224)
    const key=new T.DirectionalLight(day?0xffb26e:0xffcdb1,day?2.46:1.82)
    key.position.set(-3,6,4)
    const rim=new T.DirectionalLight(blocks[id].color,2.1)
    rim.position.set(2,3,-5)
    const fill=new T.DirectionalLight(day?0xffcd9b:0x8cb7ff,.61)
    fill.position.set(4,2,4)
    scene.add(sky,key,rim,fill)
    current.cast=dancers(scene,0,{street:members,look:profile,seed:551+id*37})
    const marker=(hue,r,thick)=>{
      const ring=new T.Mesh(new T.RingGeometry(r-thick,r,48),new T.MeshBasicMaterial({color:hue,transparent:true,opacity:.92,depthWrite:false}))
      ring.rotation.x=-Math.PI/2;scene.add(ring);return ring
    }
    current.ring=marker(0xd7ff50,.47,.026)
    current.dot=marker(0xffffdf,.24,.043)
    current.lamps=[]
    for(let i=0;i<5;i++){
      const lamp=new T.PointLight([0xf466b7,0xffaa70,0x8fffe6,0x54b5ff,0xfa67e4][i],3.82,4.99,1.77)
      lamp.position.set((i-2)*cityWidth,2.77,-1.149)
      scene.add(lamp);current.lamps.push(lamp)
    }
    first=true
  }
  function draw(hero,goal,dt,time,beat=time*2){
    still=settings().still
    const {scene,cast,members,row,train,ring,dot,reflections}=current
    if(w!==canvas.clientWidth||h!==canvas.clientHeight){
      w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight)
      const scale=Math.min(.92,1180/w,740/h)
      renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false)
      camera.aspect=w/h
      camera.fov=mode===1?55:mode===2?43:camera.aspect<1?61:49
      camera.updateProjectionMatrix()
    }
    const framing=mode===2?.82:mode===1?1.24:1
    const desired=hero.x+(Math.abs(hero.x)<14?-Math.sin(hero.angle)*hero.gait*.55:0)
    eyeX+=(desired-eyeX)*(first||still?1:1-Math.exp(-7.5*dt))
    const z=hero.z
    const side=mode===2?1.46:Math.min(.94,w/h*.474)
    camera.position.set(eyeX+side,mode===1?4.38:2.28,z+6.95*framing)
    look.set(eyeX-side*.088,mode===1?1.46:mode===2?1.604:2.135,z-.08)
    camera.lookAt(look);camera.updateMatrixWorld()
    const t=still?0:time
    train(t);row(t)
    animateStreet(members,hero,still?0:time)
    cast.stroll(hero,beat,time,camera)
    ring.position.set(hero.x,.017,hero.z)
    dot.visible=!!goal
    if(goal)dot.position.set(goal.x,.021,goal.z)
    reflections.reflect(renderer,camera,look)
    renderer.render(scene,camera)
    first=false
  }
  function project(p,y=0){
    spot.set(p.x,y,p.z).project(camera)
    return {x:(1+spot.x)*.5*w,y:(1-spot.y)*.5*h,visible:Math.abs(spot.x)<1&&Math.abs(spot.y)<1&&spot.z<1}
  }
  function pick(px,py,points){
    const b=canvas.getBoundingClientRect()
    const x=px-b.left,y=py-b.top
    for(const p of points){
      if(p.kind!=='person'&&p.kind!=='rail')continue
      const base=project(p),top=project(p,1.91)
      if(Math.abs(x-base.x)<.275*(base.y-top.y)&&y>top.y-4&&y<base.y+4)return {point:p}
    }
    ray.setFromCamera({x:x/w*2-1,y:1-y/h*2},camera)
    if(ray.ray.intersectPlane(glass,spot)&&spot.y>=0&&spot.y<=5.7){
      const p=points.find(p=>p.kind!=='rail'&&p.kind!=='person'&&Math.abs(p.x-spot.x)<cityWidth*.5)
      if(p)return {point:p}
    }
    if(ray.ray.intersectPlane(floor,spot))return {goal:pavement(spot.x,spot.z)}
    return {}
  }
  return {load,draw,project,pick,
    angle:i=>{mode=i;w=0;first=true},
    close:()=>{reset();renderer.dispose();renderer.forceContextLoss()}}
}
