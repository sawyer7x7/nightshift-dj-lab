import {equalPower} from './layers.js'
import {beatsInLoop} from './pair-music.js'

// Every action uses the fast deck's grid. Schedule sound on the audio
// clock first, then sample the same score for the mixer and instructions.
const {min,max,floor}=Math
const smooth=t=>{t=max(0,min(1,t));return t*t*(3-2*t)}
export const fadeAt=b=>.5*smooth((b-16)/6)+.5*smooth((b-48)/8)
export const exampleBeats=64
export const teachersByPair={halo:'ren',cherry:'zig',metro:'vinyl',gravity:'solis'}
export const walk=[
  [0,'Hear the drift','Both records are in cue. B runs fast and its kick arrives early. Follow the gap.','pairCue'],
  [4,'Match the speed','The tempo is matched. Can you still hear two separate attacks?','matchBpm'],
  [8,'Bring the kicks together','Pull B back. Count the next eight beats. The distance between the kicks should stay small.','matchPhase'],
  [16,'Open the blend','Listen to the master. Bring B to the middle with its bass and hook off. A still leads.','pairFade'],
  [24,'Keep A in charge','Two drum lines and one bass. Give the floor a few beats to settle.','pairMaster'],
  [28,'Prepare the lows','Count four beats. Trade the lows on the next one while both records stay in the mix.','pairTrade'],
  [32,'Pass the bass','B now carries the weight. Listen for how the kick sits against the new bass.','b1'],
  [36,'Leave a gap','Mute the outgoing hook. Follow the backing parts for a bar.','a3'],
  [40,'Let B answer','Bring the second hook in alone. Can you pick out the melody above the two backing tracks?','b3'],
  [48,'Send A home','Fade fully to B over eight beats. Keep all four of its parts playing.','pairFade'],
  [56,'Ride the new groove','Leave the fader alone. Compare the weight of B on its own to the middle of the blend.','pairMaster']
]
const responses=[[24,'blend'],[32,'swap'],[40,'vocal'],[55,'transition']]
export const questions={
  halo:['The tempos matched but you could still hear a double kick. What changed next?','The position of B.','The level of A.',0,'The nudge changed where the attacks met while the speeds stayed the same.'],
  cherry:['What made room for the new hook?','Turning up both bass lines.','Muting A’s hook a bar early.',1,'A bar without either hook made room for the horn line on B.'],
  metro:['When did the bass move across?','At the start of bar nine, halfway through the blend.','After A had completely faded out.',0,'B carried the bass before the hook changed hands. Both drum parts stayed on.'],
  gravity:['B plays at 80 BPM. How many of A’s 160 BPM beats fit one bar of B?','Four.','Eight.',1,'Count one slow beat for every two fast beats. The swap landed on a shared one.']
}
export const stepOf=b=>Math.max(0,walk.findLastIndex(part=>b>=part[0]))
export const offsetAt=(m,b)=>b<8?.21+min(4,b)*1.8*m.ratio/m.bpm:0
export function showExample(m,t,previous=t){
  const b=t/m.step
  m.speed=m.target+(b<4?1.8:0)
  m.origin=t;m.offset=b+offsetAt(m,b)
  m.monitor=b<16?'both':'master'
  m.x=fadeAt(b)
  m.gates[0][1]=b<32;m.gates[1][1]=b>=32
  m.gates[0][3]=b<36;m.gates[1][3]=b>=40
  m.nextTrade=b>=28&&b<32?32*m.step:null
  for(const [pos,kind] of responses)if(previous<pos*m.step&&t>=pos*m.step)m.cue(pos*m.step,kind)
  m.at=t
  return m.clock(t)
}
// Rebuild the sources on a chapter jump. Future scheduled voices get
// stopped too. Nothing is routed through the practice reward code.
export function playExample(player,b=0){
  const {ac,session:m}=player
  b=max(0,min(63,b))
  const when=ac.currentTime+.042
  player.exampleAnchor=b*m.step+.000001
  player.start=when-b*m.step
  player.meter.reset()
  m.drain();showExample(m,b*m.step)
  for(const {source,bus} of player.voices||[]){
    bus.gain.cancelScheduledValues(ac.currentTime)
    bus.gain.setTargetAtTime(0,ac.currentTime,.005)
    try{source.stop(when)}catch{}
  }
  player.voices=[]
  const at=beat=>player.start+beat*m.step
  function program(node,current,moves=[]){
    const g=node.gain
    g.cancelScheduledValues(ac.currentTime)
    g.setTargetAtTime(current,when-.014,.004)
    for(const [beat,v] of moves)if(beat>b)g.setTargetAtTime(v,at(beat),.004)
  }
  program(player.masterOutput,+(b>=16),[[16,1]])
  program(player.monitor,b<16?.295:0,[[16,0]])
  const fade=[]
  for(const [start,n] of [[16,6],[48,8]])for(let i=1;i<=n*16;i++){
    const beat=start+i/16
    fade.push([beat,equalPower(fadeAt(beat))])
  }
  for(let i=0;i<2;i++){
    const deck=player.decks[i]
    program(deck.main,equalPower(m.x)[i],fade.map(([n,v])=>[n,v[i]]))
    deck.lanes.forEach((lane,k)=>{
      const changes=k===1?[[32,i]]:k===3?[[i?40:36,i]]:[]
      program(lane.stem,+m.gates[i][k],changes)
      const rate=lane.buffer.duration/(m.step*beatsInLoop)
      function voice(start,adjust){
        const source=ac.createBufferSource(),bus=ac.createGain()
        const first=at(start)
        source.buffer=lane.buffer;source.loop=true
        source.playbackRate.value=rate*(i&&start<4?1+1.8*m.ratio/m.bpm:1)
        if(i&&start<4)source.playbackRate.setValueAtTime(rate,at(4))
        source.connect(bus)
        bus.connect(lane.stem);bus.connect(player.monitor)
        bus.gain.value=0;bus.gain.setTargetAtTime(1,first,.003)
        if(adjust)bus.gain.setTargetAtTime(0,Math.max(first,at(8)-.006),.003)
        const pos=(start+(i?offsetAt(m,start):0))/beatsInLoop
        source.start(first,(pos-floor(pos))*lane.buffer.duration)
        if(adjust)source.stop(at(8)+.02)
        player.voices.push({source,bus})
        source.onended=()=>{source.disconnect();bus.disconnect()}
      }
      voice(b,i===1&&b<8)
      if(i===1&&b<8)voice(8,false)
    })
  }
}
