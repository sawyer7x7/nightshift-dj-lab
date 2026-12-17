import {addresses,walker,advance} from './city-map.js'
import {gigChat} from './night-out.js'

const smallTalk={
  zig:'I get my best shots right before the drop.',
  vinyl:'I almost stopped at the record shop again.',
  nate:'I like standing near the subs. You can feel the kick.',
  ren:'I played my closer first once. Long hour after that.',
  mila:'I like to start out dancing near the edge.',
  ellis:'It’s nice walking past the line on my night off.',
  ara:'I always end up watching the lights when I go out.',
  solis:'We’ve got plenty of time before the last train.'
}
export function walkLine(s,key){
  const chat=gigChat(s,key)
  return chat?chat.line+' '+chat.aside:smallTalk[key]
}

// The walk is staged separately from free movement. Both bodies use the
// regular distance-based footwork and face in toward each other on arrival.
export function walkPair(pick){
  const door=addresses(pick.area).find(p=>p.kind==='gig'&&p.room===pick.walk)
  const side=Math.sign(door.x),along=-side*Math.PI/2
  const lead=walker(side*3.22,2.17,along),dj=walker(side*2.19,3.19,along)
  const leadGoal={x:door.x+.62*side,z:.84,angle:Math.PI+.52*side}
  const djGoal={x:door.x-.62*side,z:1.14,angle:Math.PI-.45*side}
  lead.host=true;lead.gesture='wave';lead.a=.15;dj.a=.11;dj.step=.72
  let reached=false,time=0
  function update(dt,skip=false){
    if(skip&&!reached){
      for(const [body,target] of [[lead,leadGoal],[dj,djGoal]]){
        Object.assign(body,target,{gait:0,speed:0,turn:0,facing:target.angle})
      }
    }
    const a=advance(lead,dt*.79,{},leadGoal)
    const b=advance(dj,dt*.79,{},djGoal)
    reached=a&&b
    if(reached)time+=dt
    lead.reaction=reached?Math.min(.81,time*2)*(.74+.26*Math.sin(time*3)):0
    return reached
  }
  return {lead,dj,door,side,update}
}
