import * as T from './vendor/three.module.min.js'
import {scenery} from './scenery.js'
import {dancers} from './dancers.js'
import {blocks,cityWidth,pavement,streetscape,animateStreet,streetSeed} from './city-map.js'
import {tonight,thisNight} from './night-out.js'
import {skyline,train} from './city-sky.js'
import {ground} from './city-pavement.js'
import {buildRow} from './city-fronts.js'
import {fronts} from './frontages.js'
import {afterDark} from './city-night.js'
import {buildPopUp} from './city-stage.js'
import {buildParty,circleCast} from './city-party.js'
import {neighbors} from './street-stories.js'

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
  function load(id,s){
    reset()
    const scene=new T.Scene()
    const evening=tonight(s,true)||thisNight(s)
    const party=evening?.party&&evening.area===id
    const rig=scenery(scene),members=streetscape(id,s.night,party)
    scene.background=new T.Color([0x40234c,0x172342,0xbb6162,0x201537][id])
    current={scene,members,id,profile:s}
    skyline(rig,id)
    current.train=train(rig,id)
    current.reflections=ground(rig,id)
    current.row=buildRow(rig,id,s)
    current.details=afterDark(rig,id,s)
    rig.finish()
    if(party)current.installation=buildParty(scene,id)
    const day=id===2
    const sky=new T.HemisphereLight(day?0xffd9b0:0xbfcfff,day?0xf08366:0x985ea0,day?1.59:1.224)
    const key=new T.DirectionalLight(day?0xffb26e:0xffcdb1,day?2.46:1.82)
    key.position.set(-3,6,4)
    const rim=new T.DirectionalLight(blocks[id].color,2.1)
    rim.position.set(2,3,-5)
    const fill=new T.DirectionalLight(day?0xffcd9b:0x8cb7ff,.61)
    fill.position.set(4,2,4)
    scene.add(sky,key,rim,fill)
    current.cast=dancers(scene,0,{street:members,look:s.look,seed:streetSeed(id,s.night)})
    current.faceLight=new T.PointLight(0xffedeb,0,4.7,1.8)
    scene.add(current.faceLight)
    const marker=(hue,r,thick)=>{
      const ring=new T.Mesh(new T.RingGeometry(r-thick,r,48),new T.MeshBasicMaterial({color:hue,transparent:true,opacity:.92,depthWrite:false}))
      ring.rotation.x=-Math.PI/2;scene.add(ring);return ring
    }
    current.ring=marker(0xd7ff50,.47,.026)
    current.dot=marker(0xffffdf,.24,.043)
    current.lamps=[]
    for(let i=0;i<5;i++){
      const lamp=new T.PointLight(fronts[blocks[id].places[i].id].light,3.82,4.99,1.77)
      lamp.position.set((i-2)*cityWidth,2.77,-1.149)
      scene.add(lamp);current.lamps.push(lamp)
    }
    first=true
  }
  function draw(hero,goal,dt,time,beat=time*2,meeting=null,visitor=null){
    still=settings().still
    const {scene,cast,members,row,train,ring,dot,reflections,details,faceLight}=current
    const chat=meeting?.mode==='chat',duet=meeting?.mode==='duet',show=meeting?.mode==='show'
    const photo=meeting?.mode==='photo',party=meeting?.mode==='party',together=photo||party
    const point=meeting?.point,trip=meeting?.trip
    if(w!==canvas.clientWidth||h!==canvas.clientHeight||current.shot!==meeting){
      w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight)
      current.shot=meeting;current.cut=time
      const scale=Math.min(chat||together?1:.92,1280/w,800/h)
      renderer.setSize(Math.floor(w*scale),Math.floor(h*scale),false)
      camera.clearViewOffset()
      camera.aspect=w/h
      camera.fov=chat?39:duet?43:show?45:mode===1?55:mode===2?43:camera.aspect<1?61:49
      if(chat){
        const portrait=w<=730&&h>490
        camera.setViewOffset(w,h,portrait?0:w*.245,portrait?h*.214:0,w,h)
      }
      if(trip){
        camera.fov=48
        camera.setViewOffset(w,h,0,h*(w<650?.094:.058),w,h)
      }
      if(duet)camera.setViewOffset(w,h,0,h*.056,w,h)
      if(show)camera.setViewOffset(w,h,0,h*(w<730?.109:.045),w,h)
      if(together){
        camera.fov=photo?34:43
        camera.setViewOffset(w,h,0,h*(h<480?.089:w<680?.098:.062),w,h)
        current.circle=circleCast(members,meeting)
      }
      camera.updateProjectionMatrix()
      first=true
    }
    const framing=mode===2?.82:Math.max(mode===1?1.24:1,.865*h/w)
    const desired=hero.x+(Math.abs(hero.x)<14?-Math.sin(hero.angle)*hero.gait*.55:0)
    eyeX+=(desired-eyeX)*(first||still?1:1-Math.exp(-7.5*dt))
    const z=hero.z
    const side=mode===2?1.46:Math.min(.94,w/h*.474)
    if(trip){
      const x=(trip.lead.x+trip.dj.x)/2,z=(trip.lead.z+trip.dj.z)/2
      const forward=trip.side*trip.dj.gait
      camera.position.set(x+forward*1.44,1.81,z+Math.max(5.72,3.24*h/w))
      look.set(x+forward*.32,1.63,z)
    }else if(chat){
      const portrait=w<=730&&h>490
      const dist=(portrait?3.65:2.3)+(still?0:.2*Math.exp(-6*(time-current.cut)))
      camera.position.set(point.x-.51*point.side,1.51,point.z+dist)
      look.set(point.x,portrait?1.495:1.26,point.z)
    }else if(duet){
      const center=point.x-point.side*.68
      camera.position.set(center+(still?0:.41*Math.sin(beat*.18)),1.35,point.z+Math.max(4,3.59*h/w))
      look.set(center,1.09,point.z)
    }else if(show){
      const orbit=still?0:Math.sin(beat*Math.PI/32)*Math.min(1,w/h)
      camera.position.set(orbit*1.07,2.06,Math.max(6.18,5.32*h/w))
      look.set(0,1.399,-.06)
    }else if(together){
      const sway=photo||still?0:.48*Math.sin(beat*Math.PI/16)
      camera.position.set(sway,photo?1.618:1.976,1.68+(photo?Math.max(3.08,3.98*h/w):Math.max(5.73,5.02*h/w)))
      look.set(0,photo?1.277:1.419,1.65)
    }else{
      camera.position.set(eyeX+side,mode===1?4.38:2.28,z+6.95*framing)
      look.set(eyeX-side*.088,mode===1?1.46:mode===2?1.604:2.135,z-.08)
    }
    camera.lookAt(look);camera.updateMatrixWorld()
    const t=still?0:time
    train(t);row(t,still?0:beat,settings().soft)
    details.draw(t,still?0:beat,duet?point:null)
    animateStreet(members,trip?.dj||hero,still?0:time,still?0:beat)
    let player=hero
    faceLight.intensity=0
    if(current.popUp)current.popUp.group.visible=show
    if(current.installation){
      current.installation.group.visible=!meeting||party
      if(current.installation.group.visible)current.installation.draw(still?0:beat,party?meeting:null,still,settings().soft)
    }
    if(trip){
      player=trip.dj
      trip.extras??=members.map(p=>p.key===point.key?trip.lead:p)
      faceLight.position.set(player.x-.5,2.37,player.z+1.46)
      faceLight.intensity=1.9
    }else if(show){
      const stage=current.popUp??=buildPopUp(scene,members,current.profile)
      stage.perform(meeting,beat,dt,still,settings().soft)
      player=stage.hero
      faceLight.position.set(1.44,2.91,.81)
      faceLight.intensity=4
    }else if(together){
      current.circle.perform(beat)
      player=current.circle.hero
      faceLight.position.set(.33,2.43,3.6)
      faceLight.intensity=photo?4.32:3.05
    }else if(meeting){
      const actor=neighbors[point.key],friend=members.find(m=>m.key===point.key)
      const stage=beat%8
      friend.gesture=actor.gesture
      friend.angle=Math.PI-point.side*(chat?.25:.12)
      friend.reaction=still?0:duet?.53*Math.max(0,Math.sin(stage*Math.PI/4)):.28+.2*Math.sin(time*1.3)
      friend.a=duet?.95:.12
      friend.move=duet?actor.move:null
      // Staging the pair never moves the walkable avatar or their next stop.
      player={...hero,x:chat?point.x+24:point.x-point.side*1.36,z:point.z+.02,
        angle:Math.PI+point.side*.12,gait:0,turn:0,a:.93,move:meeting.copy?actor.move:null}
      faceLight.position.set(point.x-.6*point.side,1.97,point.z+1.44)
      faceLight.intensity=chat?2.5:2
    }
    // Replace the existing model for a walk-up rather than drawing a
    // second copy at the regular's usual spot.
    if(visitor){
      visitor.cast??=members.map(m=>m.key===visitor.key?visitor.body:m)
      // Acknowledge a hello without steering the walkable character.
      const talking=visitor.phase==='hello'||visitor.phase==='answer'
      if(talking||visitor.gaze){
        const target=Math.atan2(hero.x-visitor.body.x,hero.z-visitor.body.z)-hero.angle
        const look=talking?Math.atan2(Math.sin(target),Math.cos(target))*.73:0
        const gaze=visitor.gaze??0
        visitor.gaze=gaze+(look-gaze)*(still?1:1-Math.exp(-6*dt))
        player={...hero,angle:hero.angle+visitor.gaze,gesture:'wave',
          reaction:still||!talking?0:Math.max(0,.83-visitor.elapsed*.88)}
      }
    }
    cast.stroll(player,beat,time,camera,show?current.popUp.guests:together?current.circle.extras:trip?.extras||visitor?.cast,show)
    ring.visible=!meeting
    ring.position.set(hero.x,.017,hero.z)
    dot.visible=!meeting&&!!goal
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
        const p=points.find(p=>p.kind!=='rail'&&p.kind!=='person'&&Math.abs((p.center??p.x)-spot.x)<cityWidth*.5)
      if(p)return {point:p}
    }
    if(ray.ray.intersectPlane(floor,spot))return {goal:pavement(spot.x,spot.z)}
    return {}
  }
  // Render only the 3D scene, with no menus or desktop in the souvenir.
  function photo(){
    if(!['photo','party'].includes(current?.shot?.mode))return null
    const frame=document.createElement('canvas')
    const lens=camera.clone()
    // A portrait screen pulls back to frame everyone. Use the full-size
    // landscape composition for keepsakes regardless of the original screen.
    const close=current.shot.mode==='photo'
    lens.clearViewOffset();lens.aspect=16/9;lens.updateProjectionMatrix()
    lens.position.z=1.68+(close?3.08:5.73)
    lens.lookAt(0,close?1.277:1.419,1.65)
    frame.width=1280;frame.height=720
    const width=canvas.width,height=canvas.height
    try{
      renderer.setSize(1280,720,false)
      renderer.render(current.scene,lens)
      frame.getContext('2d').drawImage(canvas,0,0)
      return frame
    }finally{renderer.setSize(width,height,false)}
  }
  return {load,draw,project,pick,photo,updateFlyers:s=>current?.details?.update(s),
    angle:i=>{mode=i;w=0;first=true},
    close:()=>{reset();renderer.dispose();renderer.forceContextLoss()}}
}
