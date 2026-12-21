import {rooms} from './engine.js'
import {regulars} from './regulars.js'
import {stores} from './store-list.js'
import {fronts} from './frontages.js'

const venue=i=>({id:'gig'+i,kind:'gig',room:i,name:rooms[i].name,tag:rooms[i].type})
const shop=key=>({id:key,key,kind:'shop',name:stores[key][1],tag:stores[key][0]})
const spot=(id,name,tag)=>({id,name,tag,kind:'spot'})
export const blocks=[
  {name:'East Line',color:'#ff91c3',route:'01',vibe:'Record shops & red velvet',people:['zig','vinyl'],
    places:[venue(0),shop('records'),spot('den','The Walkups','Home studio'),shop('artist'),venue(1)]},
  {name:'Factory Row',color:'#79ddff',route:'02',vibe:'Canals & warehouse clubs',people:['nate','ren'],
    places:[venue(2),shop('equipment'),spot('press','Moonwax','Edit a track'),shop('stage'),venue(5)]},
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
    ...b.places.map((p,i)=>{
      const center=(i-2)*cityWidth
      return {...p,center,x:center+fronts[p.id].door,z:-1.26,r:2.54}
    }),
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
// Two passing lanes behind the stalls and two pairs exploring the shops.
// A venue and career night always spawn the same cast, including after a load.
export const streetSeed=(district,night)=>551+district*37+Math.imul(night-1,3347)
export function streetscape(i,night=1,party=false){
  const points=addresses(i),seed=streetSeed(i,night)
  const cast=points.filter(p=>p.kind==='person').map((p,j)=>({
    ...walker(p.x,p.z,Math.PI-p.side*.45),row:0,key:p.key,host:true,side:p.side,gesture:j?'wave':'salute'
  }))
  for(let j=0;j<8;j++){
    const lane=j%2,side=lane?1:-1,crew=j>=4,buddy=j>=6
    const phase=((Math.imul(seed,41+lane*66)>>>0)%113)/113
    const stride=.54+((seed+j*17)>>>0)%7*.021
    const speed=.99+.41*phase
    const chatting=party||lane===((night+i)%2)
    const stop=chatting?5.12:7.23
    const z=crew?(buddy?1.33:.52):lane?-1.19:-.31
    const gap=lane?1.54+phase*3.76:4.6+phase*1.85
    const startAt=crew?(chatting?(24-stop)/speed+phase*3:1+phase*9):
      25+((night+i+lane)%3?-1:1)*gap+(j>>1)*22
    cast.push({...walker(0,z,side*Math.PI/2),row:crew?0:lane+1,dir:-side,side,
      speed,stride,crew,buddy,stop,party,baseZ:z,startAt,elapsed:0,join:0,
      gesture:['point','salute','heart','wave','snap','clap','float','punch'][((seed+j)>>>0)%8]})
  }
  animateStreet(cast,walker(),0)
  return cast
}

function route(p){
  if(!p.crew){
    p.x=p.side*(25-(p.elapsed*p.speed+p.startAt)%50)
    return [p.side*Math.PI/2,1]
  }
  // Arrive, turn in to chat, then walk back together to the night train.
  const span=24-p.stop,travel=span/p.speed,wait=p.party?17:8
  const now=(p.startAt+p.elapsed)%(2*travel+wait)
  const parked=now>=travel&&now<travel+wait
  const away=now>=travel+wait
  const d=parked?0:away?(now-travel-wait)*p.speed:span-now*p.speed
  p.x=p.side*(p.stop+(p.buddy?.52:-.42)+d)
  const angle=p.party?p.side*1.87:p.buddy?p.side*.93:Math.PI+p.side*.94
  return [parked?angle:p.side*(away?-1:1)*Math.PI/2,parked?0:1]
}

export function animateStreet(cast,hero,t,beat=t*2){
  for(const p of cast){
    const dt=p.clock===undefined?0:bound(t-p.clock,0,.18)
    p.clock=t
    const near=distance(hero,p)
    const joins=hero.dancing&&near<(p.host?5.45:p.crew?6.15:4.13)
    p.join=((p.join||0)+((joins?1:0)-(p.join||0))*(1-Math.exp(-dt*4.8)))
    const sway=Math.sin(beat*Math.PI/2+p.side)
    const toward=Math.atan2(p.x-hero.x,p.z-hero.z)
    p.move=p.join>.42&&hero.move?hero.move:null
    if(p.host){
      const close=Math.max(0,1-near/4)
      const yaw=Math.PI-p.side*.38
      const target=yaw+Math.max(close,p.join)*Math.atan2(Math.sin(toward-yaw),Math.cos(toward-yaw))
      turnTo(p,target,dt)
      p.reaction=Math.max((close*.87*(.5+.5*Math.sin(.87*t+p.side)))**2,p.join*(.32+.29*sway))
      p.a=.21+.12*Math.sin(t*.65+p.side)+p.join*.61
      continue
    }
    const old=p.x
    p.elapsed+=dt*(1-p.join)
    const [heading,moving]=route(p)
    // Let walkers step around a player who stops in their lane.
    const lane=Math.max(0,1-Math.abs(p.x-hero.x)/1.65)
    const avoid=bound(.83-Math.abs(p.baseZ-hero.z),0,.83)*lane
    const z=p.baseZ+(p.baseZ<hero.z?-1:1)*avoid
    const step=(z-p.z)*(1-Math.exp(-dt*6))
    p.z+=step
    const jog=Math.abs(p.x-old)
    if(dt>0)p.step+=Math.hypot(jog>1?p.speed*dt:jog,step)/p.stride
    const pace=moving*(1-p.join)
    if(!dt){p.gait=pace;p.angle=heading}
    else p.gait+=(pace-p.gait)*(1-Math.exp(-dt*14))
    const greets=!moving&&near<2.7
    const wave=greets?.38+.32*Math.sin(t*1.6+p.side):0
    const facing=p.join>.24||greets?toward:heading
    turnTo(p,facing,dt)
    p.a=.12+(1-p.gait)*((p.party?.46:.13)+.07*sway)+p.join*(p.party?.24:.56)
    p.reaction=Math.max(wave,(1-p.gait)*(p.join*.7+(p.party?.22:.1))*(.55+.45*sway))
  }
}
