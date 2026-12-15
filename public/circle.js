// A 16-count floor moment. Only a guest who already reacted to a favorite
// can take the center. No new reactions, score inputs or random draws.
const {abs,cos,sin,min,max,PI,hypot,atan2}=Math
const clamp=n=>min(1,max(0,n))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const wrap=a=>atan2(sin(a),cos(a))
const mix=(x,y,v)=>x+v*(y-x)
const styles=[
  ['glide','liquid','float'],['heelToe','charleston','wind'],
  ['bassDip','upRock','punch'],['tut','funk','point'],
  ['skate','runner','clap'],['stomp','pony','wheel'],
  ['strut','disco','sing'],['vogue','backStep','trace']
]
const otherStyles=[
  ['boxRock','fans','trace'],['triple','lace','point'],
  ['heelDig','offbeat','pull'],['swivel','hitStop','snap'],
  ['triple','offbeat','wind'],['lace','upRock','punch'],
  ['strut','fans','wave'],['hitStop','swivel','wheel']
]
// Reserve clearance to the sides and behind each witness. Interpolate the
// radius down if someone else, including someone on a walking route, is near.
function ring(layout,people,i){
  const center=layout[i],members=[]
  let directions=0,awake=0
  for(let j=0;j<layout.length;j++){
    const p=people[j],v=layout[j]
    if(j===i||p.route||abs(v.x-center.x)>1.86||abs(v.z-center.z)>1.86)continue
    const dx=v.x-center.x,dz=v.z-center.z,d=hypot(dx,dz)
    if(d<.6||d>1.8)continue
    if(p.a>.14&&p.tracking>.19)awake++
    directions|=dx<-.48?1:dx>.48?2:0
    directions|=dz<-.45?4:dz>.45?8:0
    const turn=wrap(atan2(dx,dz)-v.angle)
    const pivot=max(-2.34,min(2.34,turn*.79))
    const space=min(.29,max(.06,1.415-d))
    members.push({j,turn,pivot,dx:dx/d*space,dz:dz/d*space,lag:p.poseSeed*.37,
      clap:(p.poseSeed+.5*p.social)%1>.32,side:pivot>0?1:-1})
  }
  if(members.length<4||awake<3||(directions&3)!==3||!(directions&12))return null
  // Check all paths, including the slightly staggered start times. Neighbors
  // already close in a dense venue are never pushed closer by this move.
  const movers=new Map(members.map(m=>[m.j,m]))
  for(const m of members){
    const v=layout[m.j]
    let cap=1
    for(let j=0;j<layout.length;j++){
      if(j===m.j||abs(layout[j].x-v.x)>1.24||abs(layout[j].z-v.z)>1.24)continue
      const dx=v.x-layout[j].x,dz=v.z-layout[j].z,d=hypot(dx,dz)
      const approach=-(dx*m.dx+dz*m.dz)/d
      if(approach>0){
        // Reserve space for another member who could be stepping toward
        // this one. Ignore any extra room their movement may create.
        const other=movers.get(j)
        const toward=other?max(0,(dx*other.dx+dz*other.dz)/d):0
        cap=min(cap,clamp((d-.815)/(approach+toward)))
      }
    }
    m.cap=cap
  }
  for(const m of members){m.dx*=m.cap;m.dz*=m.cap}
  return members
}
export class DanceCircle{
  constructor(layout){this.layout=layout;this.reset()}
  reset(){
    this.active=null;this.last=null;this.due=0;this.count=0;this.probe=0
  }
  invite(people,now,beat){
    const picks=[]
    for(let j=0;j<people.length;j++){
      const p=people[j],v=this.layout[j],hit=p.lastHit
      if(v.row!==1||abs(v.x)>3.17||!hit||now-hit.at>1.48||now<hit.at+.18||hit.a<.71||
        !p.taste.favorites.includes(hit.kind)||p.a<.28||p.tracking<.42||p.stamina<.22||
        p.restUntil>now||p.route||p.prop||p.echo||p.join)continue
      const weight=hit.a+.45*p.social+.25*p.a-.071*abs(v.x)-(this.last===j?.74:0)
      picks.push({j,weight})
    }
    for(const {j} of picks.sort((a,b)=>b.weight-a.weight)){
      const members=ring(this.layout,people,j)
      if(!members)continue
      const p=people[j],where=this.layout[j],hit=p.lastHit
      const [first,second,accent]=(this.count%2?otherStyles:styles)[p.id]
      const start=Math.ceil((beat-.07)/4)*4
      this.active={j,x:where.x,z:where.z,kind:hit.kind,t:hit.t,at:now,start,now:beat,age:beat-start,
        name:where.name||p.taste.name,taste:p.taste.name,members,first,second,accent,
        spin:(p.id===1||p.id===3||p.id===4||p.id===7)&&!p.half,side:p.side}
      this.due=now+24+11*p.poseSeed
      this.last=j;this.count++
      return
    }
  }
  update(people,beat,now,playing,energy){
    if(!Number.isFinite(beat)||this.layout.length<10)return null
    if(!this.active&&playing&&energy>.26&&now>=this.due&&now>=this.probe){
      this.probe=now+.15
      this.invite(people,now,beat)
    }
    const c=this.active
    if(!c)return null
    if(beat<c.now-1||beat>c.now+4||now-c.at>22){this.active=null;return null}
    const dt=max(0,now-(c.seen??now))
    c.seen=now
    c.quiet=playing?0:(c.quiet||0)+dt
    if(c.quiet>.48||now-c.at>15){
      if(c.age<0){this.active=null;return null}
      // If the music drops out, blend back through exactly the same steps.
      c.leaving=true
    }
    if(c.leaving){
      c.age=c.age<4?c.age-dt*2.16:c.age+dt*2.66
      if(c.age<0){this.active=null;return null}
    }else c.age=max(c.age,beat-c.start)
    c.now=beat
    if(c.age>=16){this.active=null;return null}
    if(c.age<0)return null
    const u=c.age
    c.fade=smooth(u/2.7)*smooth((16-u)/2.7)
    c.solo=smooth((u-2.6)/1.65)*smooth((13.15-u)/1.25)
    for(const m of c.members){
      const travel=min(u,16-u)-m.lag
      m.count=u;m.foot=clamp((travel-.37)/2.97)
      m.blend=smooth(travel/.5)
      m.cheer=smooth((travel-2.61)/1.45)
      m.amount=smooth(m.foot)
      m.x=m.dx*m.amount;m.z=m.dz*m.amount;m.angle=m.pivot*m.amount
    }
    return c
  }
}
// A planted foot holds its last world position until lift-off. Convert the
// two alternating landing places back into the current hip frame for IK.
export function stepAround(out,body,state,spin=false){
  const u=state.foot,angle=state.angle,dx=state.x,dz=state.z
  const yaw=body.angle+angle
  const v=state.blend*(1-state.cheer)
  let support=0
  const total=spin?8:5
  for(let i=0;i<2;i++){
    const k=i*2-1,f=out.ankles[i],first=k*state.side>0?0:1
    const n=u*total,step=first+2*Math.floor((n-first)/2)
    const progress=clamp(n-step),air=sin(PI*progress)
    const from=step<2?0:step>=total?1:(step-.47)/total
    const to=step<0?0:step>=total-2?1:(step+1.53)/total
    const at=spin?mix(from,to,smooth(progress)):mix(smooth(from),smooth(to),smooth(progress))
    const delta=state.pivot*at-angle
    const x=(state.dx*at-dx)/body.s,z=(state.dz*at-dz)/body.s
    const stance=k*body.stance*(spin?.73:.915)
    f.x=mix(f.x,cos(yaw)*x-sin(yaw)*z+stance*cos(delta),v)
    f.z=mix(f.z,sin(yaw)*x+cos(yaw)*z-stance*sin(delta),v)
    f.y=mix(f.y,.081+air*(spin?.094:.079),v)
    out.footYaw[i]=mix(out.footYaw[i],delta-k*.087,v)
    out.footPitch[i]=mix(out.footPitch[i],-.136*sin(PI*progress*2),v)
    support-=k*air
  }
  out.x=mix(out.x,.049*support,v);out.y=mix(out.y,.897-.031*abs(support),v)
  out.z=mix(out.z,0,v);out.waistTwist*=1-.75*v
  out.hipRoll=mix(out.hipRoll,support*.062,v)
}
export function supporter(out,body,mood,m){
  const v=m.blend,t=2*PI*(m.count-mood.timing),bounce=.5+.5*cos(t)
  if(!v)return
  stepAround(out,body,m)
  const gaze=m.turn-m.angle,tilt=min(.39,max(-.39,gaze*.38))
  out.twist=mix(out.twist,tilt+.102*sin(t*.5+mood.phase),v*.91)
  out.headYaw=mix(out.headYaw,min(.78,max(-.78,gaze-out.twist)),v)
  out.headPitch=mix(out.headPitch,-.078-.113*bounce+.043*cos(t*.25+mood.phase),v*.86)
  out.roll=mix(out.roll,.061*sin(t*.5+mood.phase),v*.69)
  out.mouth+=m.cheer*(.14+.14*bounce)
  if(mood.prop)return
  for(let i=0;i<2;i++){
    const k=i*2-1,hand=out.wrist[i]
    const clap=m.clap,peak=.5-.5*cos(t*(mood.half?.5:1))
    const x=clap?k*(.035+.251*peak):k*(body.shoulder+.079+.068*sin(t*.5))
    const y=clap?.053+.067*sin(t*.5+mood.phase):k===mood.hand?.254+.153*bounce:-.073+.131*sin(t*.5)
    const z=clap?-.395:-.277-.056*bounce
    hand.set(mix(hand.x,x,m.cheer),mix(hand.y,y,m.cheer),mix(hand.z,z,m.cheer))
  }
}
// Reuse the dancer's build and personal timing. Change only the rendered pose.
export function soloMood(p,c){
  const u=c.age,swap=smooth((u-7.44)/1.18)
  const m=c.mood??={...p,footLock:null,contacts:null,handHistory:null,fromPose:null}
  m.style=c.second;m.old=c.first;m.weight=swap
  m.a=.78+.2*p.a;m.tracking=.99;m.turn=0;m.dt=p.dt
  m.gesture=c.accent;m.reaction=smooth((u-9.46)/.67)*smooth((12.72-u)/.93)
  m.smile=.94;m.stride=max(.96,p.stride);m.flair=max(1.02,p.flair);m.prop=p.prop
  return m
}
export function spotlight(out,other,body,c){
  const v=c.solo,u=c.age
  for(const key of ['x','y','z','waistTwist','hipRoll','roll','twist','pitch','neck','headYaw','headPitch','headRoll','mouth']){
    out[key]=mix(out[key],other[key],v)
  }
  for(let i=0;i<2;i++){
    out.ankles[i].lerp(other.ankles[i],v);out.wrist[i].lerp(other.wrist[i],v)
    out.footPitch[i]=mix(out.footPitch[i],other.footPitch[i],v)
    out.footYaw[i]=mix(out.footYaw[i],other.footYaw[i],v)
  }
  if(!c.spin||u<=5.77||u>=10.35)return 0
  const w=smooth((u-5.77)/.49)*smooth((10.35-u)/.49)
  const pivot=c.side*2*PI,foot=clamp((u-6.17)/3.78),angle=pivot*foot
  stepAround(out,body,{side:c.side,foot,angle,pivot,dx:0,dz:0,x:0,z:0,blend:w,cheer:0},true)
  out.headYaw=mix(out.headYaw,.57*c.side*sin(PI*2*foot),w)
  out.twist=mix(out.twist,.31*c.side*sin(PI*2*foot+.12),w)
  out.pitch=mix(out.pitch,-.043,w)
  for(let i=0;i<2;i++){
    const hand=out.wrist[i],k=2*i-1
    hand.x=mix(hand.x,k*(.17+.184*cos(PI*2*foot)),w)
    hand.y=mix(hand.y,.125+.21*k*sin(PI*2*foot),w)
    hand.z=mix(hand.z,-.341,w)
  }
  return angle
}
