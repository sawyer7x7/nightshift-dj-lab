import * as T from './vendor/three.module.min.js'
import {scenery,consoleGear} from './scenery.js'
import {neighbors} from './street-stories.js'
import {contributor} from './city-listening.js'
import {palettes} from './look.js'
import {regulars} from './regulars.js'

const {PI,sin,cos}=Math
const ink=0x151126
const cast=[
  [1.49,1.61,.81],[2.52,-.63,.47],[3.55,.39,1.01],[2.57,1.45,1.81],[3.85,2.14,2.22]
]
const moves=['salsa','shuffle','funk','crossStep','jack','rock','bounce','sway']

// Build lazily, on the first invitation. The booth shares the normal street
// renderer and disposal path. Nothing from the walk cycle is overwritten.
export function buildPopUp(scene,members,s){
  const group=new T.Group()
  scene.add(group)
  const rig=scenery(group),{box,shape,neon,surface}=rig
  const colors=palettes[s.look.stage.palette][1]
  const y=1.16+(s.look.artist.height-3)*.037,z=-.387
  const play=consoleGear(rig,z,y,colors,0,.94)
  box(ink,0,(y-.11)*.5,z,2.11,y-.11,.77)
  for(const k of [-1,1]){
    neon(colors[k===1?0:1],k*1.026,(y-.12)*.5,.006,.044,y-.12,.037)
    const x=k*1.34
    box(0x29233d,x,.66,z,.521,1.32,.644)
    box(ink,x,.66,z+.326,.473,1.256,.022)
    for(let j=0;j<3;j++){
      const r=j===2?.117:.19,top=.286+.39*j
      shape('disc',0x3b3851,x,top,z+.342,r,.024,r,0,PI/2)
      shape('disc',ink,x,top,z+.367,r*.565,.026,r*.565,0,PI/2)
      shape('ring',colors[j%2],x,top,z+.39,r,r,.17,0,0,0,true)
    }
  }
  neon(colors[0],0,y-.16,.012,2.09,.035,.024)
  neon(colors[1],0,.061,.012,2.09,.027,.024)
  const front=surface(0,y*.48,.022,1.95,.47,540,130,()=>{})
  const sign=surface(0,3.13,-2.056,6.58,.849,950,128,()=>{})
  const stageSkin=new T.PointLight(colors[0],2.1,5.6,2)
  stageSkin.position.set(-2.21,2.68,1.33)
  group.add(stageSkin)
  const lights=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),18)
  const obj=new T.Object3D()
  lights.frustumCulled=false;group.add(lights)
  for(let j=0;j<18;j++)lights.setColorAt(j,new T.Color(colors[j%colors.length]))
  rig.finish()
  let previous=null
  function print({ctx:g,tex},line,tint){
    const {width:w,height:h}=g.canvas
    g.fillStyle='#130e21';g.fillRect(0,0,w,h)
    g.strokeStyle=tint;g.lineWidth=6;g.strokeRect(5,5,w-10,h-10)
    g.font='italic 900 '+Math.round(h*.66)+'px Arial Black, Arial, sans-serif'
    g.textAlign='center';g.textBaseline='middle';g.shadowColor=tint;g.shadowBlur=17
    g.fillStyle=tint;g.fillText(line.toUpperCase(),w*.5,h*.549,w*.918)
    g.shadowBlur=0;g.fillStyle='#fffbe2';g.fillText(line.toUpperCase(),w*.5,h*.506,w*.918)
    tex.needsUpdate=true
  }
  const guests=members.map((m,i)=>{
    const side=i%2?1:-1
    const [x,z,angle]=cast[i>>1],pal=neighbors[m.key]
    return {x:x*side,z,side,angle:PI-side*angle,turn:0,gait:0,step:0,host:!!m.host,
      gesture:pal?.gesture||['clap','punch','heart','point','sing','wave'][i%6],
      move:pal?.move||moves[i-2],a:.4,reaction:0,lane:pal?contributor[m.key].lane:(i*3)%8}
  })
  const hero={x:0,z:-.838,gait:0,step:0,turn:0,angle:PI,a:.55}
  function perform(show,beat,dt,still,soft){
    const pulse=still?0:(1+cos(beat*PI*2))*.5
    const {point,title,mask=0,level=.4}=show
    if(previous!==show){
      const pal=neighbors[point.key]
      print(sign,title,pal.color)
      print(front,s.name+' + '+regulars[point.key].name,pal.color)
      previous=show
    }
    const alpha=1-Math.exp(-dt*4)
    for(const [i,g] of guests.entries()){
      const hit=!!(mask&(1<<g.lane))
      g.a+=(Math.min(.99,.15+level*(.56+i%4*.056)+(hit?.19:0))-g.a)*alpha
      const lift=hit?Math.max(0,sin((beat-i*.25)*PI/4)):0
      g.reaction+=(Math.min(.91,.036+.22*level+lift*(.19+level*.57))-g.reaction)*alpha
    }
    hero.a+=(Math.min(.91,level*.9+.18)-hero.a)*alpha
    for(let i=0;i<18;i++){
      const amp=.036+(.5+.5*cos(beat*PI/2-i*.69))*.105*level+pulse*.034
      obj.position.set((i-8.5)*.093,.124+amp*.5,.025)
      obj.scale.set(.062,amp,.015);obj.updateMatrix();lights.setMatrixAt(i,obj.matrix)
    }
    lights.instanceMatrix.needsUpdate=true
    stageSkin.intensity=2.85+level*(soft?.5:1.61)
    play({pulse:true,thump:pulse},still?0:dt,level,soft)
  }
  return {group,guests,hero,perform}
}
