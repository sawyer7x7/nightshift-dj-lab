import {addresses,walker,advance} from './city-map.js'
import {rooms} from './engine.js'
import {momentAt} from './night-out.js'

const smallTalk={
  zig:'I take the best pictures right before the drop. Everyone holds their breath.',
  vinyl:'I brought a record with a long intro. Listen for the little guitar halfway in.',
  nate:'I like to stand near the subs. You can feel when one bassline gives way to the next.',
  ren:'My first time here I played the closer first. Rough hour after that.',
  mila:'I always start at the edge. A long, easy groove pulls me in.',
  ellis:'I can tell when the floor’s good. Nobody comes outside for a break.',
  ara:'When the drums cut out, watch the ceiling. That’s my cue.',
  solis:'Last train’s a long way off. Leave us some room to build.'
}
const memory={
  swap:'I felt that bass swap through the soles of my shoes.',
  return:'That first kick back in made us all jump.',
  break:'I loved having room to breathe in that breakdown.',
  peak:'I was right up front for that lift.',
  blend:'I could’ve danced to that blend for hours.',
  transition:'I liked the way you brought in the next tune.',
  melody:'That melody’s still in my head.',
  vocal:'I’m still singing that vocal.',
  drums:'That drum switch got me moving.',
  mashup:'You made those two tracks sound like one.'
}
export function walkLine(s,key){
  const last=s.history[0]
  const guest=last?.friends?.find(f=>f.key===key)
  if(!guest?.kind||!memory[guest.kind])return smallTalk[key]
  const stamp=momentAt(guest.t)
  return 'Remember '+stamp+' at '+rooms[last.id].name+'? '+memory[guest.kind]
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
