import {rooms} from './engine.js'
import {regulars} from './regulars.js'
import {stores} from './store-list.js'

const venue=i=>({id:'gig'+i,kind:'gig',room:i,name:rooms[i].name,tag:rooms[i].type})
const shop=key=>({id:key,key,kind:'shop',name:stores[key][1],tag:stores[key][0]})
const spot=(id,name,tag)=>({id,name,tag,kind:'spot'})
export const blocks=[
  {name:'East Line',color:'#ff91c3',route:'01',vibe:'Record shops & red velvet',people:['zig','vinyl'],
    places:[venue(0),shop('records'),spot('den','The Walkups','Home studio'),shop('artist'),venue(1)]},
  {name:'Factory Row',color:'#79ddff',route:'02',vibe:'Canals & warehouse clubs',people:['nate','ren'],
    places:[venue(2),shop('equipment'),spot('press','Moonwax','Make a record'),shop('stage'),venue(5)]},
  {name:'Coral Point',color:'#ffb375',route:'03',vibe:'Palm shade & sunset funk',people:['mila','ellis'],
    places:[venue(3),shop('home'),spot('radio','Swell FM','Cue Lab'),shop('estate'),venue(4)]},
  {name:'Station 09',color:'#ccabff',route:'04',vibe:'Lunar lights & star shows',people:['ara','solis'],
    places:[venue(6),shop('business'),spot('archive','Afterglow','Mix journal'),spot('dates','Launchpad','Calendar'),venue(7)]}
]
export const cityWidth=7.8
export const limits={west:-18.95,east:18.95,north:-1.59,south:4.36}
const landing=[-3.24,3.24]
export const friends=blocks.flatMap(b=>b.people)
export function addresses(index){
  const b=blocks[index]
  return [
    ...b.places.map((p,i)=>({...p,x:(i-2)*cityWidth,z:-1.26,r:2.54})),
    ...b.people.map((key,i)=>({id:key,key,name:regulars[key].name,tag:'Street session',kind:'person',x:landing[i],z:.82,r:2.33,side:i?1:-1})),
    ...[-1,1].map(d=>{
      const to=(index+d+4)%4
      return {id:d>0?'next':'prev',kind:'rail',to,name:blocks[to].name,tag:'Free night train',x:d*18.47,z:1.24,r:3.28}
    })
  ]
}
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function nearest(who,list){
  let best=null,d=Infinity
  for(const o of list){
    const m=distance(who,o)
    if(m<o.r&&m<d){d=m;best=o}
  }
  return best
}
export function landingFor(p){
  if(p.kind==='person')return {x:p.x-.71*p.side,z:p.z+.73,angle:.72*-p.side}
  return {x:p.x,z:p.z+(p.kind==='rail'?0:1.07),angle:p.kind==='rail'?-Math.sign(p.x)*Math.PI/2:0}
}
export function walker(x=0,z=2.44,angle=Math.PI){
  return {x,z,angle,speed:0,step:0,stride:.647,gait:0,turn:0,dir:1}
}
const bound=(n,a,b)=>Math.max(a,Math.min(b,n))
export function pavement(x,z){
  return {x:bound(x,limits.west,limits.east),z:bound(z,limits.north,limits.south)}
}
function turnTo(p,a,dt){
  const gap=Math.atan2(Math.sin(a-p.angle),Math.cos(a-p.angle))
  if(Math.abs(gap)>.03)p.dir=Math.sign(gap)
  p.turn+=(Math.min(1,Math.abs(gap)/2)-p.turn)*(1-Math.exp(-14*dt))
  p.angle+=bound(gap,-dt*10,dt*10)
  if(Math.abs(p.angle)>2*Math.PI)p.angle%=2*Math.PI
}
// Return true exactly when a walk-to reaches its destination. Phase is
// integrated from ground distance so shoes keep their grip at low frame rates.
export function advance(p,dt,axis,goal=null){
  const left=goal?distance(p,goal):0
  const x=goal?goal.x-p.x:axis.x,z=goal?goal.z-p.z:axis.z
  const m=Math.hypot(x,z)
  const desired=m>.001?(axis.quick?4.19:2.64):0
  p.speed=desired?Math.min(desired,p.speed+dt*18):0
  const step=goal?Math.min(p.speed*dt,left):p.speed*dt
  const next=m>.001?pavement(p.x+x*step/m,p.z+z*step/m):p
  const length=distance(next,p)
  const arrival=!!goal&&left<=step+.001
  const target=arrival&&Number.isFinite(goal.angle)?goal.angle:m>.001?Math.atan2(-x,-z):null
  if(target!==null)p.facing=target
  turnTo(p,p.facing??p.angle,dt)
  p.stride+=(.64+.13*Number(!!axis.quick)-p.stride)*(1-Math.exp(-dt*10))
  p.gait+=((length>.00001?1:0)-p.gait)*(1-Math.exp(-dt*21))
  p.step+=length/p.stride
  p.x=next.x;p.z=next.z
  return arrival
}
export function streetscape(i){
  const points=addresses(i)
  const cast=points.filter(p=>p.kind==='person').map((p,j)=>({
    ...walker(p.x,p.z,Math.PI-p.side*.45),row:0,key:p.key,host:true,side:p.side,gesture:j?'wave':'salute'
  }))
  for(let j=0;j<8;j++){
    const dir=j%2?1:-1
    cast.push({...walker(0,j<4?-1.38+.13*(j%2):-.426+(j%2)*.27,-dir*Math.PI/2),row:j<4?2:1,dir,
      paceOffset:(j*17.16+i*13.1)%47,speed:1.06+(j*73%8)*.091,gait:1,stride:.56+j%4*.032})
  }
  return cast
}
export function animateStreet(cast,hero,t){
  for(const p of cast){
    if(p.host){
      const close=Math.max(0,1-distance(hero,p)/4)
      p.turn=0
      const greeting=close*.89*(.5+.5*Math.sin(.87*t+p.side))
      p.reaction=greeting*greeting
      const target=Math.atan2(hero.x-p.x,hero.z-p.z)
      const yaw=-p.side*.38
      p.angle=Math.PI+yaw+close*Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))
      p.a=.24+.17*Math.sin(t*.65+p.side)
    }else{
      const walk=t*p.speed
      p.x=p.dir*((p.paceOffset+walk)%47-23.5)
      p.step=(walk+p.paceOffset)/p.stride
    }
  }
}
