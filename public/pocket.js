// Three continuous movement accents from the audio meter. No new mix events
// or grades are inferred here. A singer follows midrange pressure, which may
// also be keys, a guitar, or a lead. No source separation is assumed.
const {exp,max,min,sin,cos,PI}=Math
const unit=x=>max(0,min(1,x))
const slide=(a,b,s,dt)=>a+(b-a)*(1-exp(-s*dt))
const feel=[
  [.48,.26,.94], [.89,.69,.56], [1,.24,.21], [.65,.87,.47],
  [.36,1,.27], [.97,.58,.32], [.27,.29,1], [.39,.73,.81]
]
export function pocket(p){
  const weights=feel[p.id],second=feel[p.secondaryId]||weights
  const blend=.16*p.openness
  const favor=i=>unit(((1-blend)*weights[i]+second[i]*blend)*(.87+.25*p.poseSeed))
  const manner=(Math.floor(p.poseSeed*8)+p.id*3+(p.secondaryId||0))%8
  const solo=unit((p.flair-.69)*1.57)
  return {manner,solo,bass:favor(0),high:favor(1),melody:favor(2),speed:13+13*p.rate-8*p.lag,
    low:0,tick:0,tone:0,bend:0,pop:0,reach:0,swing:0,nod:0}
}


class Envelope{
  constructor(){this.mean=0;this.fast=0;this.accent=0;this.last=0}
  hear(value,dt){
    const v=unit(value||0)
    this.mean=slide(this.mean,v,2.8,dt)
    this.fast=slide(this.fast,v,v>this.fast?55:14,dt)
    const strength=max(0,this.fast-this.mean-.021)
    const attack=max(0,this.fast-this.last)*min(2,.03/max(.001,dt))
    this.accent=max(this.accent*exp(-11.5*dt),unit(1.93*strength+.63*attack))
    this.last=this.fast
    return this.accent
  }
}
export class BandFeel{
  constructor(){
    this.bass=new Envelope();this.high=new Envelope();this.mid=new Envelope()
    this.low=0;this.top=0;this.body=0
  }
  sample(audio,dt){
    const active=audio?.pulse&&!audio.lost
    const bass=active?audio.thump??.39*(audio.bass||0):0
    const top=active?audio.shimmer??0:0
    const body=active?audio.melody??0:0
    this.low=this.bass.hear(bass,dt)
    this.top=this.high.hear(top,dt)
    this.body=this.mid.hear(body,dt)
    if(!active)this.low=this.top=this.body=0
    return this
  }
  listen(p,dt){
    const f=p.pocket??=pocket(p)
    const awake=p.tracking*(.32+.68*unit(p.a*1.8))
    const speed=f.speed
    f.low=slide(f.low,this.low*f.bass*awake,speed,dt)
    f.tick=slide(f.tick,this.top*f.high*awake,1.24*speed,dt)
    f.tone=slide(f.tone,(.49*this.body+.56*this.mid.fast)*f.melody*awake,10,dt)
    // The first movement is carried at the hips and collar. The head follows.
    f.bend=slide(f.bend,f.low,speed*(.48+.44*p.elastic),dt)
    f.pop=slide(f.pop,f.tick,speed*.93,dt)
    f.reach=slide(f.reach,f.tone,6,dt)
    f.nod=slide(f.nod,f.bend,10.7,dt)
    f.swing=slide(f.swing,f.pop,11,dt)
  }
}

export function pocketMotion(out,p,beat){
  const f=p.pocket
  if(!f)return
  const u=(beat-p.timing)*(p.half?.5:1)*PI,hand=p.hand
  const side=cos(u-.24)*p.side
  const air=p.gesture==='jump'?1-p.reaction:1
  const free=(1-p.reaction)*(1-(p.prop?.amount||0))
  const low=f.bend*air,high=f.pop,lift=f.reach
  // A bass impact compresses the supporting leg. The head and shoulders
  // rebound at different rates. The foot targets stay put.
  out.y-=low*(.069+.035*p.elastic)
  out.pitch+=.11*(f.nod-1.34*low)
  out.headPitch+=.31*f.nod-.39*low
  out.roll+=.119*high*side+.039*lift*sin(u*.5+p.phase)
  out.twist+=.142*(f.swing-1.67*high)*hand
  out.headRoll+=.14*(f.swing-high)*side
  out.headYaw+=.077*lift*sin(.5*u+.46+p.phase)
  out.headPitch+=.083*lift*(.62+.38*cos(.5*u+.12+p.phase))
  out.mouth+=lift*(p.id===6?.29:.071)*(.66+.34*cos(u*2+p.phase))
  for(let i=0;i<2;i++){
    const k=i*2-1,main=k===hand?1:.54,s=out.wrist[i]
    const arc=sin(.5*u+p.phase-.78*k)
    const flick=(.55+.45*k*side)*f.tick
    s.x+=free*k*(.068*lift*arc+.053*flick)
    s.y+=free*(.16*flick-.052*low+(.128+.151*arc)*lift*main)
    s.z-=free*(flick*.067+.086*lift*main+.044*low)
  }
}
