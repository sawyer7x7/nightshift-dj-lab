import {AccentCheck} from './accent-check.js'
// A small, serializable description of the master. No deck IDs, controller
// messages, titles, room state or player inventory can influence this layer.
export const listeningVersion=1
const unit=x=>Math.max(0,Math.min(1,x))
const scale=(v,a,b)=>unit((v-a)/(b-a))
const change=(a,b)=>(Math.abs(a.body-b.body)+Math.abs(a.lead-b.lead)+Math.abs(a.edge-b.edge)+Math.abs(a.air-b.air))*.5
const block=()=>({dt:0,low:0,body:0,lead:0,edge:0,air:0,power:0,pulse:0,upper:0})
function add(a,b){
  a.dt+=b.dt;a.low+=b.low
  a.body+=b.body;a.lead+=b.lead;a.edge+=b.edge;a.air+=b.air
  a.power+=b.power;a.pulse+=b.pulse;a.upper+=b.upper
}
function windowOf(rows,n){
  const a=block()
  for(let i=Math.max(0,rows.length-n);i<rows.length;i++)add(a,rows[i])
  const total=a.body+a.lead+a.edge+a.air
  // Ignore the noise floor. Normalize the shape above 155 Hz independently
  // so a gain move or an isolated bass change cannot fake a new top layer.
  const audible=total>.012*Math.sqrt(a.power*a.dt)
  const norm=audible?1/total:0
  return {low:a.low/Math.max(.0001,a.low+total),body:a.body*norm,lead:a.lead*norm,edge:a.edge*norm,air:a.air*norm,
    db:10*Math.log10(Math.max(1e-10,a.power/a.dt)),pulse:a.pulse/a.dt,upper:a.upper/a.dt,audible}
}
export class MasterContext{
  constructor(){this.accent=new AccentCheck();this.clear()}
  clear(){
    this.accent.clear();this.bassLine=null;this.low=0;this.bassPresent=false
    this.slice=block();this.slices=[];this.history=[];this.current=null
    this.age=0;this.quiet=0;this.motion=this.shift=this.surge=this.jump=0
  }
  sample(t,dt,s,clock,low,body,lead,edge,air){
    if(!s.pulse){
      this.quiet+=dt
      if(this.quiet>.32&&this.age)this.clear()
      return {v:listeningVersion,pulse:0,upper:0,flow:0,motion:0,shift:0,surge:0,jump:0}
    }
    this.quiet=0
    const step=Math.max(0,Math.min(.3,dt))
    this.age+=step
    const tension=Math.max(clock.split||0,this.accent.step(t,step,s.bpm,s.level,low,body,lead,edge,air))
    const upper=s.bpm?scale(clock.upper,.16,.68):0
    const pulse=s.bpm?Math.max(scale(clock.value,.14,.62),upper*.91):0
    const a=this.slice
    a.dt+=step;a.power+=s.level*s.level*step;a.low+=Math.sqrt(Math.max(0,low))*step
    a.pulse+=pulse*step;a.upper+=upper*step
    a.body+=Math.sqrt(Math.max(0,body))*step;a.lead+=Math.sqrt(Math.max(0,lead))*step
    a.edge+=Math.sqrt(Math.max(0,edge))*step;a.air+=Math.sqrt(Math.max(0,air))*step
    if(a.dt>=.49999){
      this.slices.push(a);this.slice=block()
      if(this.slices.length>4)this.slices.shift()
      const now=windowOf(this.slices,4),short=windowOf(this.slices,1)
      const previous=this.current
      this.current=now
      // Measure a bass break relative to the rest of the record. Turning
      // every band down together should never queue a bass-return event.
      this.bassLine??=now.low
      // A long bass-free passage can pull the running reference to zero.
      // Let the absolute share confirm a return before normalizing again.
      this.bassPresent=short.low>.055
      this.low=short.low/Math.max(.069,this.bassLine)
      this.bassLine+=(now.low-this.bassLine)*(now.low>this.bassLine?.24:.052)
      if(this.slices.length===4){
        const h=this.history
        let motion=0
        // Compare roughly 2, 4, 8 and 16 seconds back. A slow crossfade
        // can be nearly identical to the previous half-second at every step.
        for(const lag of [4,8,16,32]){
          const old=h.at(-lag)
          if(now.audible&&old?.audible)motion=Math.max(motion,change(now,old))
        }
        this.motion=scale(motion,.054,.237)
        const recent=h.at(-3)
        this.shift=recent?.audible&&now.audible?scale(change(now,recent),.05,.19):0
        this.surge=recent?unit(.56*scale(now.db-recent.db,1.1,5.3)+.44*scale(now.pulse-recent.pulse,.08,.5)):0
        this.jump=previous?Math.abs(short.db-previous.db):0
        h.push(now)
        if(h.length>32)h.shift()
      }
    }
    const c=this.current
    const continuity=unit((c?.pulse||0)*.78+pulse*.22)
    const flow=continuity*(.72+.28*(c?.upper||0))*(1-.72*scale(this.jump,3.2,9))*(1-.76*tension)
    return {v:listeningVersion,pulse,upper,flow,tension,split:clock.split||0,low:this.low,bassPresent:this.bassPresent,motion:this.motion,shift:this.shift,surge:this.surge,
      jump:this.jump,db:c?.db??null,color:c?.audible?[c.body,c.lead,c.edge,c.air]:null}
  }
}
