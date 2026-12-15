import {touchControl} from './hands.js'
import * as T from './vendor/three.module.min.js'
import {equalPower} from './layers.js'
const {PI,sin,cos,min,max}=Math
const unit=x=>min(1,max(0,x))
const controls={'Low EQ':'lo','Mid EQ':'mid','High EQ':'hi',Trim:'top',Fader:'volume'}
export const channelOrder=level=>level?[3,1,2,4]:[1,2]
const channelX=(i,count)=>((count-1)*.5-i)*.102
// The display reads only on-air deck data plus physical control movements.
// Its numbers and simulated pad motions are never given to the mix judge.
export class ConsoleFeed{
  constructor(){this.reset()}
  reset(){this.moved=new Map();this.last=null}
  touch(m,t){
    if(!m||!Number.isFinite(m.value)||!Number.isInteger(m.deck)||m.deck<0||m.deck>4)return
    const item={deck:m.deck,control:controls[m.label]||(m.label==='Crossfader'?'cross':m.type==='button'?'pad':'fx'),t,value:unit(m.value)}
    this.moved.set(item.deck+item.control,item);this.last=item
  }
  live(now,decks){
    const channels=Array.from({length:4},(_,i)=>({id:i+1,on:false}))
    for(const d of decks){
      const item=channels[d.id-1]
      if(!item||d.is_audible!==true)continue
      item.on=true
      if(Number.isFinite(d.eq_low))item.lo=unit(d.eq_low)
      if(Number.isFinite(d.volume))item.volume=unit(d.volume)
      if(Number.isFinite(d.get_level))item.meter=unit(d.get_level)
    }
    let x
    for(const [key,v] of this.moved){
      if(now-v.t>8){this.moved.delete(key);continue}
      if(v.control==='cross')x=v.value
      else if(v.deck>0&&v.control!=='pad'){
        const ch=channels[v.deck-1]
        if(ch[v.control]==null||now-v.t<.2)ch[v.control]=v.value
      }
    }
    const age=this.last?now-this.last.t:30
    const hand=age<1.1?{...this.last,age}:null
    return {channels,x,hand}
  }
}
export function boothFeed(x,lowA,lowB){
  const levels=equalPower(x)
  return {x,channels:[0,1].map(i=>({id:i+1,on:levels[i]>.015,lo:(i?lowB:lowA)?.5:.05,volume:levels[i]}))}
}
export function animateDesk(scene,z,y,colors,level,scale,art){
  const channels=channelOrder(level),count=channels.length
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false}),96)
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const m=new T.Object3D(),color=new T.Color()
  scene.add(mesh)
  function rect(c,x,dy,dz,w,h,d,yaw=0,light=1){
    m.position.set(x*scale,y+dy,z+dz*scale)
    m.rotation.y=yaw
    m.scale.set(w*scale,h,d*scale);m.updateMatrix()
    mesh.setMatrixAt(mesh.count,m.matrix);mesh.setColorAt(mesh.count++,color.setHex(c).multiplyScalar(light))
  }
  const n=level>=2?.219:.184
  const dial=['lo','mid','hi','top']
  const state=channels.map(()=>({volume:.65,lo:.5,mid:.5,hi:.5,top:.5,meter:0}))
  let x=.5
  const phases=[0,PI*.5]
  return (audio,dt,e,soft=false)=>{
    mesh.count=0
    const board=audio?.board
    const a=1-Math.exp(-dt*16)
    const music=audio?.pulse&&!audio.lost
    const fallback=music?min(1,.116+e*.59+.27*(audio.thump||0)):0
    for(let i=0;i<count;i++){
      const id=channels[i],ch=board?.channels?.[id-1],s=state[i]
      const cx=channelX(i,count)
      const vol=ch?.volume??(ch?.on||!board&&id===1?.78:.018)
      s.volume+=a*(vol-s.volume)
      const meter=music?(ch?.meter??(ch?.on||!board&&id===1?fallback*(.15+.85*vol):0)):0
      s.meter+=(meter-s.meter)*(meter>s.meter?a:a*.48)
      const volume=-.235+s.volume*.197
      rect(0x9fa4b4,cx,.022,volume,.074,.024,.033)
      rect(0x161120,cx,.035,volume,.074,.004,.008)
      for(let j=0;j<4;j++){
        const q=dial[j],v=ch?.[q]??.5
        s[q]+=(v-s[q])*a
        const angle=(.5-s[q])*4.712
        rect(j===0?colors[i%2]:0xdeddeb,cx+.013*sin(angle),.067,.039+j*.073+.013*cos(angle),.006,.006,.021,angle)
      }
      for(let j=0;j<8;j++)rect(j<5?0x48e7ab:j<7?0xffc332:0xff4966,cx-.038,.014,-.234+j*.025,.012,.008,.016,0,
        s.meter>(j+.2)/8?(soft?.49:.9):.054)
    }
    x+=((board?.x??.5)-x)*a
    rect(0xc9c9d9,.093-.186*x,.028,-.289,.034,.021,.054)
    rect(0x15122a,.093-.186*x,.041,-.289,.008,.003,.05)
    for(const k of [-1,1]){
      const id=k===1?0:1,cx=k*.599,slot=board?.channels?.[id]
      const on=slot?.on||board?.channels?.[id+2]?.on||!board&&music&&id===0
      if(on&&music)phases[id]+=dt*(soft?1.346:3.491)
      const q=phases[id]
      if(art)art[id].rotation.z=PI-q
      rect(0xf0eee2,cx+sin(q)*n*.717,art?.087:.071,.015+cos(q)*n*.717,.007,.007,.042,q,on?1:.45)
      rect(on?0xbaff57:0x343242,cx-.233*k,.04,-.178,.031,.006,.011)
      const press=board?.hand
      if(press?.control==='pad'&&press.age<.31&&(press.deck-1)%2===id){
        rect(0xffefee,cx-.103*k,.035,-.28,.057,.008,.039,0,soft?.45:.94)
      }
    }
    mesh.instanceColor.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true
  }
}
// Reach toward the touched side of the desk. Repeated packets from one
// encoder should hold a hand there instead of restarting the reach.
export function followControl(next,hand,t){
  if(!hand||next.control?.t===hand.t&&next.control?.control===hand.control&&next.control?.deck===hand.deck)return
  const key=hand.control+hand.deck
  if(key!==next.controlKey||t-(next.handAt??-1)>.76){next.controlAt=t;next.controlKey=key}
  next.handAt=t-hand.age
  next.control=hand
}
export function playDesk(wrist,p,owner,t,k,scale,home){
  const cmd=owner.control
  const v=touchControl(owner,k,t)
  if(!v)return
  const ctrl=cmd.control
  const dx=ctrl==='cross'?(cmd.value-.5)*.186:ctrl==='pad'?k*.494:k*((cmd.deck>2?.153:.051)+.01)
  const dz=ctrl==='cross'?-.279:ctrl==='volume'?-.235+.198*cmd.value:ctrl==='pad'?-.277:
    ({lo:.038,mid:.105,hi:.172,top:.253})[ctrl]??.09
  const pad=ctrl==='pad',slider=ctrl==='volume'||ctrl==='cross'
  const contact=pad?.062:slider?.084:.129
  const y=((home?1.017:1.1)+(p.look.height-3)*.037+contact)/p.s
  wrist.x+=((dx*scale+(pad?.028:slider?.013:.011)*k)/p.s-wrist.x)*v
  wrist.y+=(y-wrist.y)*v+.018*sin(v*PI)
  wrist.z+=(-((home?.564:.582)+dz*scale)/p.s+(pad?.121:slider?.095:.068)-wrist.z)*v
}
