// Stage gestures operate on a copy of the evaluated pose only. They never
// queue a musical event, alter a guest's motivation or advance the score.
import {touchControl} from './hands.js'
const {min,max,sin,cos,PI}=Math
const clip=x=>max(0,min(1,x))
const smooth=x=>{const u=clip(x);return u*u*(3-2*u)}
const windowed=(x,a,b,c,d)=>smooth((x-a)/(b-a))*smooth((d-x)/(d-c))
const mix=(a,b,f)=>a+(b-a)*f
export const stageCalls=[
  {name:'Clap',icon:'clap',lead:'Lead on 2 and 4',reply:'Listen for 6 and 8',prompt:'Clap on beats two and four. Leave room for their answer.',activity:'Clapping the backbeat',likes:[.42,.89,.45,.67,1,.51,.77,.54],events:['drums','transition']},
  {name:'Wave',icon:'wave',lead:'Sweep across the room',reply:'Watch the far side',prompt:'Ride a smooth blend. Trace a wave across the room.',activity:'Following the wave',likes:[1,.84,.18,.37,.52,.43,.78,.73],events:['blend','melody']},
  {name:'Sing back',icon:'sing',lead:'Point out the hook',reply:'Let the crowd sing',prompt:'Signal a hook, then let the room carry the next line.',activity:'Singing the hook back',likes:[.73,.56,.22,.81,.27,.64,1,.96],events:['vocal','mashup']},
  {name:'Get low',icon:'lift',lead:'Take it down',reply:'Look for the lift',prompt:'Start four counts before the bass comes back. Rise on five.',activity:'Following the bass drop',likes:[.11,.54,1,.61,.78,1,.29,.53],events:['break']}
]
const multiplier=(id,e)=>[.72+.28*e,1.05-.33*e,.89+.11*e,.46+.62*e][id]
const trigger=(id,events)=>events.some(e=>stageCalls[id].events.includes(e.kind))
const release=e=>['return','swap','peak'].includes(e.kind)
const busy=(body,m)=>!!(body.duo?.amount>.04||body.circle?.amount>.03||body.solo?.solo>.02||m.route?.away||m.prop?.amount>.02||m.recognized&&m.reaction>.42)
// Pick once on the first beat and use a different deterministic threshold
// each time. Do not draw from the simulation's pseudo-random stream.
export function responds(m,id,e,serial,match=false){
  const c=stageCalls[id],preference=c.likes[m.id]*.81+c.likes[m.secondaryId]*.19
  const want=clip(.078+.65*preference+.23*m.social+.16*m.a-.14*m.threshold+(match?.16:0))
  const threshold=(m.poseSeed*.821+m.social*.48+m.phase*.071+serial*.61803398875+id*.122)%1
  return threshold<clip((.19+.81*smooth(m.a/.65))*want*multiplier(id,e))&&m.a>.092
}
function cue(id,lead,hand,offset,delay){
  return {id,lead,hand,offset,delay,amount:0,age:0,voice:0,point:0,clap:0,amp:0,up:0,joined:false}
}
export function partAt(c,age){
  const a=age-c.delay
  if(c.lead)return windowed(a,-.26,.55,c.id===0?3.22:c.id===1?4.16:6.98,c.id===0?4.21:c.id===1?5.11:7.93)
  switch(c.id){
    case 0:return windowed(a,3.36,4.64,7.24,7.92)
    case 1:return windowed(a-c.offset*4.56,.21,1.3,1.65,3.21)
    case 2:return windowed(a,3.09,4.04,6.77,7.86)
    case 3:return windowed(a,.41,1.91,6.43,7.77)
  }
}
export class CrowdCalls{
  constructor(people,dj){
    this.people=people;this.dj=dj
    const span=Math.max(1,...people.filter(p=>!p.dj).map(p=>Math.abs(p.x)))
    this.span=span
    this.reset()
  }
  clear(){
    for(const p of this.people)p.cue=null
    this.current=null
  }
  reset(){
    this.clear();this.hearing=false;this.enabled=false;this.auto=false
    this.serial=0;this.manual=0;this.total=0;this.best=null;this.latest=null
    this.beat=0;this.nextAuto=12;this.pause=0
  }
  mode(enabled,auto=false){
    this.auto=enabled&&auto
    if(!enabled&&this.enabled)this.clear()
    this.enabled=enabled
  }
  ask(id,auto=false){
    if(!this.enabled||!this.hearing||this.current||!stageCalls[id])return false
    const start=Math.floor(this.beat+.083)+1
    this.current={id,auto,start,age:this.beat-start,count:0,hit:false,started:false,t:0,signal:false,groups:new Uint16Array(8)}
    this.nextAuto=start+48
    return true
  }
  begin(c,e,moods,t){
    c.started=true;c.t=t;this.serial++
    this.dj.cue=cue(c.id,true,1,0,0)
    for(let j=0;j<moods.length;j++){
      const p=this.people[j],m=moods[j]
      if(busy(p,m)||!responds(m,c.id,e,this.serial,c.signal))continue
      const offset=clip(.5+.5*p.x/this.span)
      const delay=.014+m.timing*.48+(c.id===0?.048:.19)*m.lag
      p.cue=cue(c.id,false,m.hand,offset,delay)
    }
  }
  end(c,t){
    this.latest={id:c.id,count:c.count,auto:c.auto,hit:c.hit,signal:c.signal,t:c.t,until:t+4}
    if(!c.auto){
      this.manual++
      this.total+=c.count
      if(!this.best||this.best.count<c.count)this.best={...this.latest,groups:[...c.groups]}
    }
    this.clear()
  }
  advance(beat,e,audio,events,t,moods){
    if(!this.enabled)return null
    if(beat+1<this.beat)this.clear()
    this.beat=beat
    const audible=!!audio?.pulse&&!audio.lost
    this.hearing=audible
    if(audible)this.pause=t
    if(!audible&&(audio?.lost||t-this.pause>.34)){
      if(this.current)this.clear()
      this.latest=null
      return null
    }
    if(!this.current&&audible&&this.auto&&beat>=this.nextAuto&&events.length){
      const id=stageCalls.findIndex((_,i)=>trigger(i,events))
      if(id>=0)this.ask(id,true)
    }
    const c=this.current
    if(!c)return this.latest&&this.latest.until>t?this.latest:null
    c.age=beat-c.start
    if(audible){
      if(c.age<4.65&&trigger(c.id,events))c.signal=true
      if(c.age>=3.45&&c.age<5&&events.some(release))c.hit=true
    }
    if(c.age>=8){
      if(c.started&&audible)this.end(c,t)
      else this.clear()
      return this.latest
    }
    if(c.age<-.25||!audible&&!c.started)return c
    if(!c.started)this.begin(c,e,moods,t)
    for(let j=0;j<this.people.length;j++){
      const p=this.people[j],u=p.cue
      if(!u)continue
      const m=moods[j]
      if(!u.lead&&busy(p,m)){p.cue=null;continue}
      u.age=c.age-u.delay
      u.amount=partAt(u,c.age)
      u.amp=c.id===3?(c.hit?1:clip(.18+e*.78)):.6+.4*e
      if(u.amount>.48&&!u.joined&&!u.lead&&audible){
        u.joined=true;c.count++;c.groups[m.id]++
      }
    }
    return c
  }
  report(){
    return this.best?{best:this.best,total:this.total,manual:this.manual}:null
  }
}
function aim(out,index,x,y,z,f){
  const v=out.wrist[index]
  v.x=mix(v.x,x,f);v.y=mix(v.y,y,f);v.z=mix(v.z,z,f)
}
export function leadFloor(out,p,m,t){
  const c=p.cue
  if(!c?.amount)return
  const b=c.age,a=c.amount,k=c.hand,d=c.lead,phase=b*PI
  c.voice=0;c.clap=0;c.point=0;c.up=0
  let force=a
  if(d)force*=1-max(touchControl(m,-1,t),touchControl(m,1,t))
  c.pose=force
  if(!force)return
  if(c.id===0){
    // Closed palms on the backbeat. Flutter open just after contact.
    const hit=smooth((1-cos(phase))*.5)**2
    const span=mix(.285,.032*p.thick,hit)
    c.clap=force
    const h=d?.204:.096+.154*m.poseSeed
    for(let i=0;i<2;i++)aim(out,i,(2*i-1)*span,h+.047*hit,-.328-.102*hit,force)
    out.pitch+=force*(.092-.081*hit)
    out.headPitch-=.071*hit*force
  }else if(c.id===1){
    const r=d?smooth(b/4)*2-1:sin((b-c.offset*4.56-1.41)*1.23)
    const near=d?.32:.25,level=d?.388:.467
    const amp=d?1:.69+.31*m.flair
    for(let i=0;i<2;i++){
      const j=2*i-1
      aim(out,i,near*j+r*.21,level*amp-.088*Math.abs(r)+j*r*.1,-.19,force)
    }
    out.roll-=.27*force*r
    out.headYaw-=.38*force*r
    out.twist-=.18*r*force
    out.x+=.038*r*force
  }else if(c.id===2){
    const give=smooth((b-2.4)/1.37),pulse=.5+.5*cos(phase*2-.32)
    const i=k>0?1:0
    if(d){
      aim(out,i,k*(.176+.042*give),.176+.013*pulse,-.028,force)
      aim(out,1-i,-.32+.235*give,.245-.178*give,-.41-.134*give,force)
      out.headRoll=(out.headRoll||0)-.14*k*give*force
      out.headYaw+=k*.38*give*force
      out.pitch+=force*(.125-.26*give)
      c.voice=force*(1-give);c.point=-k
    }else{
      aim(out,i,k*(.221+.13*sin(phase*.5)),.367+.115*pulse,-.209,force)
      aim(out,1-i,-k*.083,-.048,-.203,force)
      out.headPitch+=.173*force
      out.roll+=.198*force*k*sin(phase*.5)
      c.voice=force;c.point=k
    }
  }else{
    const low=windowed(b,.5,2.45,3.28,4.2),lift=windowed(b,3.35,4.12,5.16,6.55)
    const accent=(.5+.5*cos(phase*2))**2
    const crouch=d?.089:.206*(.81+m.poseSeed*.26)
    out.y-=force*low*crouch
    out.pitch+=force*(.103-low*.233+.153*lift)
    out.headPitch+=force*(.064+.15*low+.09*lift)
    c.up=lift*force*c.amp
    for(let i=0;i<2;i++){
      const j=2*i-1
      const h=d?.207-.084*low:-.088-.104*low
      aim(out,i,j*(.334+.081*lift+.09*j*sin(phase*.51)),mix(h,.38+.10*c.amp,lift*(.49+.51*c.amp))+.044*accent,-.341+.184*lift,force)
    }
  }
}
export function callExpression(out,p){
  const u=p.cue
  if(!u?.amount||!u.pose)return
  out.vowel=max(out.vowel,u.voice*(.53+.47*cos(u.age*PI*2)**2))
  out.browLift+=u.pose*.005+.006*u.up
  out.lookY+=u.pose*(p.dj?.003:.001)
  out.grin+=u.pose*.003
}
