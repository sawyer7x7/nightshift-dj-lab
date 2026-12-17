import * as T from './vendor/three.module.min.js'
import {scenery} from './scenery.js'
import {neighbors} from './street-stories.js'
import {streetParties} from './night-out.js'

const {sin,cos,PI,max,min}=Math
const dark=0x15132a
const paint=['#ff628e','#ffaa68','#ffed8f','#81ffd4','#7fcfff','#ce90ff']

// An overnight installation at the center storefront. Keep the door, the
// two story windows and all walking lanes clear outside the performance.
export function buildParty(scene,id){
  const group=new T.Group()
  scene.add(group)
  const rig=scenery(group),{neon,box,shape,surface}=rig
  const {tone,second,name,prop}=streetParties[id]
  const ring=(x,y,z,r,col,rx=0)=>shape('ring',col,x,y,z,r,r,.18,0,rx,0,true)
  const disc=(x,y,z,r,col)=>shape('disc',col,x,y,z,r,.049,r,0,PI/2)
  surface(0,3.144,-1.807,6.6,.864,864,114,(g,w,h)=>{
    const fade=g.createLinearGradient(0,0,w,h)
    fade.addColorStop(0,second);fade.addColorStop(.42,'#fff7ce');fade.addColorStop(1,tone)
    g.fillStyle='#18112a';g.fillRect(0,0,w,h)
    g.strokeStyle=fade;g.lineWidth=5;g.strokeRect(4,4,w-8,h-8)
    g.font='italic 900 79px Arial Black, sans-serif'
    g.textAlign='center';g.textBaseline='middle'
    g.fillStyle=fade;g.shadowColor=tone;g.shadowBlur=18
    g.fillText(name.toUpperCase(),w/2,h*.55,w*.74)
    g.shadowBlur=0
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const height=25+39*(.5+.5*sin(i*2+id))
      g.fillRect(w/2+side*(345+i*16)-4,h/2-height/2,8,height)
    }
  })
  for(const k of [-1,1]){
    const c=k<0?tone:second
    for(let j=0;j<4;j++)neon(j%2?tone:second,k*(2.17+.21*j),2.478,-1.84,.063,.32,.038,0,0,-.39*k)
    // Break out the two speaker towers only while the circle is live.
    for(let j=0;j<12;j++){
      const y=3.54+.49*Math.sin(j/11*PI)
      shape('bulb',paint[(j+id)%6],k*(3.48+.35*j),y,-1.572,.04,.066,.04,0,0,0,true)
    }
    ring(k*1.51,.031,1.428,.166,c,PI/2)
    ring(k*1.51,.033,1.428,.102,c,PI/2)
  }
  const live=new T.Group()
  group.add(live)
  const front=scenery(live)
  for(const k of [-1,1]){
    const x=k*3.13,c=k<0?tone:second
    front.box(0x221e35,x,1.09,-1.04,.83,2.18,.724)
    front.box(dark,x,1.09,-.668,.766,2.083,.021)
    front.neon(c,x,2.146,-.609,.717,.05,.067)
    for(let j=0;j<3;j++){
      const z=-.613,y=.422+.677*j,r=j===2?.225:.315
      front.shape('disc',0x383548,x,y,z,r,.052,r,0,PI/2)
      front.shape('disc',dark,x,y,z+.048,r*.66,.065,r*.66,0,PI/2)
      front.shape('ring',c,x,y,z+.095,r,r,.128,0,0,0,true)
    }
  }
  front.finish()
  // Floating emblems are unique to each music style.
  if(prop==='record'){
    disc(0,1.51,-1.925,.864,dark)
    for(let i=0;i<5;i++)ring(0,1.51,-1.89,.81-i*.092,i%2?tone:'#68598b')
    disc(0,1.51,-1.88,.344,second);disc(0,1.51,-1.817,.059,dark)
    neon('#fff6de',.67,1.73,-1.806,.074,.942,.035,0,0,-.48)
  }else if(prop==='cabinet'){
    for(const side of [-1,1])for(let k=0;k<4;k++){
      const dx=side*(.923+.17*k)
      neon(k%2?tone:second,dx,1.28,-1.898,.077,1.14-.16*k,.063,0,0,.24*side)
    }
    disc(0,1.31,-1.899,.788,dark)
    ring(0,1.31,-1.85,.748,tone)
    for(let i=-3;i<=3;i++)neon(second,.126*i,1.31,-1.8,.072,.93-.24*Math.abs(i),.07)
  }else if(prop==='sun'){
    for(let k=0;k<12;k++){
      const h=k*.145-.798
      neon(paint[k>8?2:k>4?1:0],0,1.499+h,-1.88,2*Math.sqrt(.74-h*h),.079+.004*k,.06)
    }
    for(const sign of [-1,1])for(let i=0;i<4;i++)
      neon('#92ffe1',sign*(.292+i*.26),.37,-1.808,.32,.042,.018,0,0,(i%2?.28:-.28)*sign)
  }else{
    shape('bulb',0x9a58cb,0,1.434,-1.975,.69,.69,.44)
    for(let k=0;k<3;k++)shape('ring',k%2?second:tone,0,1.434,-1.811,1.16+k*.072,.46,.48,0,1.28,.22,true)
    shape('bulb',0xffd089,1.022,1.91,-1.74,.161,.161,.161,0,0,0,true)
  }
  rig.finish()
  const anim=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),48)
  const token=new T.Object3D()
  anim.frustumCulled=false
  for(let i=0;i<48;i++)anim.setColorAt(i,new T.Color(paint[(id+Math.floor(i/4))%6]))
  group.add(anim)
  const light=new T.PointLight(tone,1.38,5.5,1.76)
  light.position.set(0,2.11,.19);group.add(light)
  function draw(beat,playing,still,soft){
    live.visible=!!playing
    const kick=still?0:(1+cos(beat*2*PI))*.5
    const impact=soft||still?0:(playing?.pulse||0)
    const turn=still?0:beat*PI/32
    light.intensity=1.05+(playing?1.255:.36)+(soft?.24:.62)*kick+impact*2.24
    for(let i=0;i<48;i++){
      const a=turn+i*PI/24,r=playing?2.16:1.19
      const flash=(.5+.5*cos(i*PI/3-beat*PI/2))*(still?.39:1)
      const length=.086+.13*flash+impact*.244
      token.position.set(sin(a)*r,.027,1.49+cos(a)*r*.786)
      token.rotation.y=a
      token.scale.set(r*.102,.017,length)
      token.updateMatrix();anim.setMatrixAt(i,token.matrix)
    }
    anim.instanceMatrix.needsUpdate=true
  }
  return {group,draw}
}

const positions=[[-1.82,1.15],[1.87,1.18],[-1.19,-.32],[1.19,-.32],[-2.79,2.31],[2.79,2.31],[-3.91,.82],[3.91,.82],[.04,-.45]]
const moves=['jack','triple','shuffle','twoStep','upRock','heelToe','rock','glide','funk']
// Pose a separate cast using the existing skeletons. Walking and social
// positions are untouched when the photograph or music ends.
export function circleCast(members,scene){
  const key=scene.point.key,actor=neighbors[key],party=scene.mode==='party'
  let next=0
  const model=(x,z,angle,move,gesture)=>({x,z,angle,move,gesture,gait:0,step:0,turn:0,reaction:0,a:.23,host:true})
  const hero=model(.58,1.67,PI-.155,'twoStep','heart')
  const extras=members.map(p=>{
    if(p.key===key)return model(-.58,1.686,PI+.155,actor.move,actor.gesture)
    const i=next++,[x,z]=positions[i]
    return model(party?x:34+i,z,PI-Math.sign(x)*.72,moves[i],i%2?'wave':'clap')
  })
  const friend=extras[members.findIndex(p=>p.key===key)]
  if(!party){
    hero.portrait=friend.portrait=true
    hero.x=.48;friend.x=-.48
  }
  function perform(beat){
    if(!party){
      hero.move=scene.pose?'disco':'twoStep'
      friend.move=scene.pose?actor.move:'sway'
      hero.gesture=scene.pose?'wave':'heart'
      friend.gesture=scene.pose?'wave':'heart'
      hero.a=scene.pose?.67:.13;friend.a=hero.a
      hero.reaction=scene.pose?.87:.98;friend.reaction=scene.pose?.876:.98
      return
    }
    const {call=0,pulse=0,finish=false,reply=false}=scene
    for(const [i,p] of extras.entries()){
      if(p===friend)continue
      const groove=.5+.5*sin(beat*PI/4+i*3.77)
      p.reaction=min(.94,.12+.45*groove+.42*max(call,pulse))
      p.a=.39+.21*groove+(finish?.245:.154)*max(call,pulse)
    }
    friend.gesture=finish?'wave':'clap';hero.gesture=finish?'wave':'clap'
    friend.a=finish?.93:reply?.52:.75;hero.a=finish?.94:reply?.74:.45
    friend.reaction=finish?.95:min(1,.08+call)
    hero.reaction=finish?.88:min(1,.07+pulse)
    friend.angle=PI+(reply?.61:.126);hero.angle=PI-(reply?.126:.61)
    hero.move=reply?actor.move:'twoStep'
  }
  return {hero,extras,perform}
}
