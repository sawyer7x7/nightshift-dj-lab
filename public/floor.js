// A handful of guests have a clear path from the rear row. Reserve each
// lane for its owner so they can walk both ways without crossing bodies.
const clamp=n=>Math.min(1,Math.max(0,n))
const smooth=n=>clamp(n)**2*(3-2*clamp(n))
const limits=[
  [2.92,4.53,'bar'],[5.85,8.06,'bar'],[5.55,8.38,'shore'],[5.48,8.8,'lawn'],
  [8.72,12.12,'rail'],[4.59,7.45,'rail'],[5.86,8.04,'bar'],[5.58,8.46,'terrace']
]
export class Floor {
  constructor(layout,people,room){
    this.routes=[];this.draws={};this.arrivals=0;this.returns=0;this.pairs=0
    if(!limits[room]||!layout.length)return
    const [width,edge,label]=limits[room]
    this.label=label
    const last=layout.reduce((a,b)=>Math.max(a,b.row),0)
    if(last<2)return
    for(const [i,slot] of layout.entries()){
      const {x,z,row,angle}=slot
      if(row!==last||!Number.isFinite(z)||!Number.isFinite(angle)||Math.abs(x)>width||edge-z<1.69)continue
      if(this.routes.some(r=>Math.abs(r.x-x)<.915))continue
      if(layout.some((p,j)=>i!==j&&p.z>z-.1&&Math.abs(p.x-x)<.76))continue
      const p=people[i],q=p.poseSeed
      const distance=edge-z-.27*(.5+.5*Math.sin(i*17.32))
      const dir=x>0?1:-1,bar=label==='bar'
      const atEdge=(this.routes.length+room)%4===0
      const edgeAngle=dir*(bar?2.24+.73*q:.24+q*.74)
      const route={i,x,distance,dir,angle,edgeAngle,heading:atEdge?edgeAngle:angle,
        mode:atEdge?'edge':'floor',offset:atEdge?distance:0,gait:0,step:0,turn:0,
        stepSize:.39+.093*q,period:.49+.111*p.timing+.058*q,since:0,away:atEdge,
        due:atEdge?4.61+10.9*q:8.05+q*27,visits:0,reason:null,entered:0}
      p.route=route
      this.routes.push(route)
    }
    this.limit=Math.max(1,Math.ceil(this.routes.length*.48))
  }
  depart(w,now,inbound,reason){
    w.mode=inbound?'in':'out';w.since=now;w.away=true;w.reason=reason
    w.facing=inbound?0:w.dir*Math.PI
    w.from=inbound?w.edgeAngle:w.angle;w.to=inbound?w.angle:w.edgeAngle
    // Start and finish in double support. Equal length steps let both
    // shoes meet the floor without a half-stride jump at the end of a walk.
    const steps=Math.max(4,2*Math.round(w.distance/(w.stepSize*2)))
    w.stride=w.distance/steps
    w.duration=steps*w.period+.49
  }
  travel(w,now){
    if(w.mode!=='in'&&w.mode!=='out')return
    const inbound=w.mode==='in',t=now-w.since-.61,ramp=.49
    const duration=w.duration
    const a=clamp(t/ramp),b=clamp((duration-t)/ramp)
    const area=t<ramp?ramp*a*a*.5:t>duration-ramp?duration-ramp-ramp*b*b*.5:t-ramp*.5
    const traveled=w.distance*clamp(area/(duration-ramp))
    const before=smooth((t+.61)/.61),after=smooth((t-duration)/.59)
    w.heading=w.from+(w.facing-w.from)*before+(w.to-w.facing)*after
    w.turn=Math.sin(before*Math.PI)+Math.sin(after*Math.PI)
    w.gait=smooth(a)*smooth(b)
    w.offset=inbound?w.distance-traveled:traveled
    w.step=traveled/w.stride
    if(t<duration+.59)return
    w.since=now;w.heading=w.to;w.gait=0;w.turn=0;w.away=!inbound
    if(inbound){
      w.mode='floor';w.offset=0;w.due=now+21+12*Math.abs(Math.sin(w.i+w.visits*4))
      this.arrivals++
      if(w.visits)this.returns++
      if(w.reason){
        const hit=this.draws[w.reason.kind]??={n:0,t:w.reason.t}
        hit.n++
      }
    }else{
      w.mode='edge';w.offset=w.distance;w.visits++
      w.due=now+4+7*Math.abs(Math.sin(w.i*4+w.visits))
    }
  }
  step(now,people,playing,energy,stats){
    let out=0,rest=0,coming=0,leaving=0
    for(const w of this.routes)if(w.away)out++
    for(const w of this.routes){
      const p=people[w.i]
      if(w.mode==='floor'){
        const worn=p.stamina<.24||now<p.restUntil
        const cool=p.excitement<.34||Math.abs(p.ideal-energy)>.38
        const due=now>=w.due&&(cool||worn||now-w.due>18+15*p.social)
        if(playing&&out<this.limit&&due&&!p.pending&&now>p.until+1&&p.reaction<.1){
          this.depart(w,now,false,null);out++
        }
      }else if(w.mode==='edge'){
        const fav=p.lastHit&&p.lastHit.at>=w.since-.45&&p.taste.favorites.includes(p.lastHit.kind)
        const social=people[p.friend]
        const welcome=social&&!social.route?.away&&social.a>.48&&p.social>.59
        if(playing&&now>w.since+1.1&&(
          fav||now>w.due&&(welcome||p.excitement>.4||now>w.due+9&&energy>.22)
        ))this.depart(w,now,true,fav?p.lastHit:null)
      }
      if(w.mode==='in'||w.mode==='out')this.travel(w,now)
      if(w.mode==='edge')rest++
      if(w.mode==='in')coming++
      if(w.mode==='out')leaving++
    }
    stats.edge=rest;stats.coming=coming;stats.leaving=leaving;stats.spot=this.label
  }
  report(){
    const best=Object.entries(this.draws).sort((a,b)=>b[1].n-a[1].n)[0]
    return {arrivals:this.arrivals,returns:this.returns,spot:this.label,
      hook:best?{kind:best[0],...best[1]}:null,pairs:this.pairs}
  }
}

// Replace a dancer's local pose with a walking gait during transit. The root
// moves forward along -Z. The foot moves backward by exactly the same distance
// during each support phase. Arms oppose the legs, with the original IK applied
// after blending into and out of the walk.
export function walking(out,w,body){
  const f=w.gait,twist=w.turn,amp=clamp(f+twist)
  if(amp<.001)return
  const phase=w.step/2,theta=phase*Math.PI*2
  const mix=(a,b,v)=>a+(b-a)*v
  out.x=mix(out.x,-.032*Math.sin(theta),f)
  out.z=mix(out.z,0,f)
  out.y=mix(out.y,.883-.018*Math.cos(2*theta),f)
  out.waistTwist=mix(out.waistTwist,.073*Math.cos(theta),f)
  out.hipRoll=mix(out.hipRoll,.069*Math.sin(theta),f)
  out.twist=mix(out.twist,-.125*Math.cos(theta),f)
  out.roll=mix(out.roll,.037*Math.sin(theta),f)
  out.pitch=mix(out.pitch,-.066,f)
  out.headYaw=mix(out.headYaw,-out.twist*.67,f)-.27*w.dir*twist
  out.headPitch=mix(out.headPitch,.027+.027*Math.cos(2*theta),f)
  for(let i=0;i<2;i++){
    const k=i*2-1,foot=out.ankles[i],hand=out.wrist[i]
    const u=(phase+i*.5)%1,flight=Math.max(0,u*2-1)
    const z=u<.5?2*u-.5:.5+flight-2*smooth(flight)
    const up=Math.sin(Math.PI*flight)
    foot.set(mix(foot.x,k*body.stance*.77,f),mix(foot.y,.081+.122*up,f)+(k===w.dir?.055:.009)*twist,
      mix(foot.z,z*w.stride/body.s,f))
    out.footPitch[i]=mix(out.footPitch[i],-.33*up*Math.cos(flight*Math.PI),f)
    out.footYaw[i]=mix(out.footYaw[i],-k*.078,f)
    hand.x=mix(hand.x,k*(body.shoulder+.063),amp)
    hand.y=mix(hand.y,-.50+.043*Math.cos(theta*2),amp)
    hand.z=mix(hand.z,-.09-k*.182*Math.cos(theta),amp)
  }
}
