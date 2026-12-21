import {patterns,travel,bodyGroove} from './patterns.js'
import {characterMotion} from './gestures.js'
import {clearTorso} from './contact.js'
import {pocketMotion} from './pocket.js'
import {extraSteps,foot,arms} from './footwork.js'
import * as T from './vendor/three.module.min.js'
const {sin,cos,PI,min,max}=Math,TAU=2*PI
const limit=x=>min(1,max(0,x)),smooth=x=>x*x*(3-2*x)
const mix=(a,b,x)=>a+(b-a)*x
const orient=new T.Vector3(),reach=new T.Vector3(),poleDir=new T.Vector3()
// Two-bone chain with an explicit bend direction. Endpoints stay on the reachable
// sphere, even on narrow frames, tall characters, or a high-energy reach.
export function hinge(start,end,pole,joint,upper,lower){
  reach.subVectors(end,start)
  const len=reach.length()
  if(len<1e-6)reach.set(0,-1,0);else reach.multiplyScalar(1/len)
  const d=max(Math.abs(upper-lower)+.005,min(upper+lower-.001,len))
  if(d!==len)end.copy(start).addScaledVector(reach,d)
  const mid=(upper*upper-lower*lower+d*d)/(2*d)
  poleDir.copy(pole).addScaledVector(reach,-reach.dot(pole))
  if(poleDir.lengthSq()<.00001){
    orient.set(1,0,0)
    if(Math.abs(reach.x)>.95)orient.set(0,0,1)
    poleDir.copy(orient).addScaledVector(reach,-reach.dot(orient))
  }
  joint.copy(start).addScaledVector(reach,mid).addScaledVector(poleDir.normalize(),Math.sqrt(max(0,upper*upper-mid*mid)))
  return joint
}
// Lateral, depth, lift, toe roll, ankle yaw. Travel only happens while airborne.
// Downbeats are the weight-bearing part of a step.
export function step(target,kind,b,k,side){
  if(extraSteps[kind])return foot(target,kind,b,k,side)
  let t=b+(k===side?0:1),x=0,z=0,y=0,tilt=0,yaw=0
  const which=k===side?1:-1
  if(kind==='vStep'||kind==='salsa'||kind==='runner'){
    // A four-count phrase. The first pair of transfers opens the stance.
    // Each planted foot stays at its old mark until its own second lift.
    const lead=k===side,q=b-4*Math.floor(b/4)
    const a=limit((q-(lead?.05:1.05))/.874),d=limit((q-(lead?2.05:3.05))/.874)
    const tap=sin(a*PI)**2+sin(d*PI)**2,travel=smooth(a)-smooth(d)
    if(kind==='vStep'){
      x=-.059+travel*.166;z=.103-.219*travel;y=tap*.082
      yaw=.39*travel-.137;tilt=.17*tap
    }else if(kind==='runner'){
      const forward=travel*2-1
      z=-.111*forward*which-.092*tap;x=.033*tap;y=tap*.177
      tilt=(.051+.192*which*forward)*tap;yaw=.08*forward
    }else{
      const forward=travel-.5
      z=forward*which*.275;x=-.036*travel
      y=tap*.067;tilt=.192*tap;yaw=-forward*which*.447
    }
  }else if(kind==='shuffle'||kind==='jack'||kind==='stomp'){
    const q=t-2*Math.floor(t/2)
    const h=limit((q-.10)/.77),v=sin(PI*h)**2
    const back=kind==='shuffle'?-1:1
    z=v*back*(kind==='stomp'?-.135:.169);x=.058*v
    y=(kind==='stomp'?.159:kind==='jack'?.112:.089)*v
    tilt=.22*v*back;yaw=-.27*v
  }else if(kind==='twoStep'||kind==='skate'){
    // Step out, bring the other foot across, reverse, close. Each foot
    // moves in its own beat. Keep the other heel planted until touchdown.
    const q=b-4*Math.floor(b/4),lead=k===side
    const h=limit((q-(lead?.045:1.045))/.89),j=limit((q-(lead?3.045:2.045))/.89)
    const v=sin(PI*h)**2+sin(PI*j)**2,wide=smooth(h)-smooth(j)
    x=(wide-.5)*which*(kind==='skate'?.162:.128)
    z=(wide-.5)*which*(kind==='skate'?-.14:.031)+.041*v
    y=(kind==='skate'?.099:.063)*v;tilt=.18*v;yaw=.11*wide*which
  }else{
    const q=t-2*Math.floor(t/2),u=limit((q-.046)/.91)
    const v=sin(PI*u)**2
    y=v*(kind==='bounce'?.045:.019);tilt=.145*v
    if(kind==='rock'){z=.07*v*which;x=.035*v;y=.054*v}
    if(kind==='heelToe'){
      const pivot=sin(u*PI*2)*v
      z=-.061*v;x=.052*pivot;y=.043*v
      yaw=.47*pivot;tilt=.23*pivot
    }else if(kind==='crossStep'){
      x=-.154*v;z=-.164*v;y=.076*v;tilt=.17*v;yaw=-.39*v
    }else if(kind==='kickStep'){
      const kick=sin(PI*limit((q-.235)/.52))**2
      z=.079*v-.327*kick;x=.056*v;y=.104*v+.063*kick
      tilt=.07*v+.31*kick;yaw=.176*v
    }else if(kind==='funk'){
      const rock=sin(2*PI*u)*v
      z=-.109*v-.024*rock;y=.067*v;x=.048*rock
      yaw=.474*rock;tilt=.141*v
    }else if(kind==='disco'){
      x=.116*v;z=.086*v*which;y=.063*v;tilt=-.105*v;yaw=.262*v
    }else if(kind==='vogue'){
      x=-.117*v;z=-.111*v*which;y=.05*v;tilt=.068*v;yaw=.253*v
    }else if(kind==='wave'){
      x=.057*v;z=.031*v;y=.038*v;tilt=.109*v
    }else if(kind==='pivot'){
      const q=sin(PI*2*u)*v
      x=.066*q;z=-.133*v;y=.097*v;tilt=-.217*q;yaw=.473*q
    }else if(kind==='shoulders'){
      z=.027*v;y=.008*v;tilt=.06*v
    }
  }
  target[0]=x;target[1]=y;target[2]=z;target[3]=tilt;target[4]=yaw
}
// Direction, depth, roll, twist, bend amount and arm accents in each dance.
const steps={
  ...extraSteps,
  runner:[.61,.93,.89,.84,1.18,1.03,.41,.76,.94],
  salsa: [.87,1.12,1.21,1.51,.91,.57,.57,.53,.48],
  vStep: [.87,1,.89,1.37,1.14,.91,.54,.93,.69],
  funk:  [.81,.98,1.24,.93,1.21,1,.49,.42,.88],
  disco: [1.19,.42,1.15,1.26,.88,.52,.89,.99,.88],
  vogue: [.73,.59,1.15,1.46,.77,.62,.94,.62,.77],
  wave:  [1.12,.47,1.44,.53,.61,1.17,.58,.94,.57],
  pivot: [.76,.84,1.15,1.64,1.13,.91,.33,.67,.77],
  heelToe:[.77,.37,.83,1.4,.74,.73,.27,.41,.47],
  crossStep:[.72,.61,1.01,1.53,.91,.71,.4,.87,.73],
  kickStep:[.65,.87,.73,.73,1.21,1.32,.52,1.01,.96],
  shoulders:[.72,.46,1.58,.89,.51,.62,.65,.32,.39],
  sway:   [1.34,.23,.90,.86,.49,.41,.2,.42,.35],
  roll:   [1.05,.82,1.34,1.24,.73,.69,.41,.65,.67],
  rock:   [.86,1.24,.61,1.43,.85,.66,.48,.53,.35],
  twoStep:[1.22,.32,.82,1.22,.92,.72,.42,.85,.52],
  skate:  [1.27,.59,1.1,1.04,1.18,.9,.51,1.14,.77],
  shuffle:[.81,.61,.72,1.31,1.15,1.15,.3,.86,.88],
  stomp:  [.61,.8,.76,.57,1.54,1.1,.64,.64,.5],
  bounce: [.56,.42,.51,.62,1.61,.83,.83,.52,.96],
  jack:   [.9,1.27,1.13,1.1,1.14,1.19,.73,.82,1.13]
}
export function bodyParts(){
  return {ankles:[new T.Vector3(),new T.Vector3()],footPitch:[0,0],footYaw:[0,0],
    wrist:[new T.Vector3(),new T.Vector3()],a:new Float32Array(5),b:new Float32Array(5),params:new Float32Array(9)}
}
export function pose(out,p,body,beat,t,dj=false,booth=false){
  const handling=dj?Number(booth):0
  const a=p.a,track=p.tracking,active=p.reaction,gesture=p.gesture,side=p.side
  const base=(beat-p.timing)*(p.half?.5:1),id=p.poseSeed??.5
  // Swing within a beat, preserving the timing of each planted downbeat.
  // A half-time dancer keeps the same weight transfer through drum fills.
  const b=base+(dj?0:(.5-id)*.123*sin(PI*base)**2)
  const time=TAU*b,phase=p.phase,breath=sin(t*2.17*p.rate+phase),beatAmp=.5+.5*cos(time)
  const w=smooth(p.weight),m=out.params
  for(let i=0;i<m.length;i++)m[i]=mix(steps[p.old][i],steps[p.style][i],w)
  const h=sin(time*.5-.38+.41*sin(phase))*side,slow=sin(time*.25+phase),lean=sin(time*.5+phase)*.5+.5
  const cross=mix((p.old==='twoStep'||p.old==='skate'||p.old==='glide')?1:0,(p.style==='twoStep'||p.style==='skate'||p.style==='glide')?1:0,w)
  const groove=mix(h*.81+slow*.19,-cos(time*.25-.42)*side,cross)
  const sway=a*p.sway
  const shoulderStyle=mix(Number(p.old==='shoulders'),Number(p.style==='shoulders'),w)*a
  const toeStyle=mix(Number(p.old==='heelToe'),Number(p.style==='heelToe'),w)*a
  const styleAmount=style=>(Number(p.old===style)*(1-w)+Number(p.style===style)*w)*a
  const run=styleAmount('runner'),salsa=styleAmount('salsa'),vStep=styleAmount('vStep')
  const funk=styleAmount('funk'),disco=styleAmount('disco'),vogue=styleAmount('vogue'),waveArm=styleAmount('wave'),pivot=styleAmount('pivot')
  const swingStep=styleAmount('charleston'),pony=styleAmount('pony'),slide=styleAmount('glide')
  const strut=styleAmount('strut'),liquid=styleAmount('liquid')
  const back=styleAmount('backStep'),rock=styleAmount('upRock')
  const quiet=dj?0:(1-smooth(limit(a*2.31)))*(1-active)
  const listen=quiet*(.44+.56*(.5+.5*sin(t*.77*p.rate+phase)))
  const tut=styleAmount('tut'),dipBass=styleAmount('bassDip')
  const lockPulse=Math.pow(beatAmp,4),drive=sin(time*.5-.58)
  const pump=gesture==='punch'||gesture==='jump'
  const hop=gesture==='jump'?active:0
  const launch=limit((b-2*Math.floor(b/2)-.56)/.88)
  const air=hop*(.121+.082*p.flair)*4*launch*(1-launch)
  const dip=.018+beatAmp*a*m[4]*.086*p.elastic+hop*.066*beatAmp+(pump?.047*active:0)
  out.x=(groove*.103*m[0]*sway+.018*sin(t*.94+phase)*(1-a))*(1-.39*handling)
  out.z=a*.055*m[1]*cos(time*.5+phase)+.022*a*beatAmp
  out.waistTwist=.172*m[3]*sway*slow
  out.hipRoll=-.108*groove*a*m[2]
  out.waistTwist+=.179*salsa*cos(time*.5)+pivot*.352*drive
  out.z+=vStep*.082*cos(time*.25+.22)+.039*run*drive+waveArm*.041*cos(time*.5)
  out.x+=salsa*.038*sin(time*.5-.21)+vogue*.037*drive
  out.hipRoll+=.117*salsa*sin(time*.5+.041)+funk*.038*drive
  out.waistTwist+=swingStep*.23*sin(time+.31)+tut*.162*sin(time*.5)
  out.x+=slide*.041*groove+pony*.032*side*cos(time*.5-.17)
  out.z+=swingStep*.052*cos(time*.25)
  out.hipRoll+=pony*.069*drive
  out.waistTwist+=strut*.28*cos(time*.25-.24)+liquid*.17*slow+back*.17*sin(time*.25)
  out.hipRoll+=strut*.122*drive+back*.084*cos(time*.5)-.074*listen*side
  out.z+=back*.069*sin(time*.25)+rock*.046*sin(time-.58)
  out.x+=listen*.067*side
  const oldPhrase=patterns[p.old]?a*(1-w):0,newPhrase=patterns[p.style]?a*w:0
  if(oldPhrase)travel(out,p.old,b,side,oldPhrase)
  if(newPhrase)travel(out,p.style,b,side,newPhrase)
  // At full lift the standing leg, rather than the swinging leg, takes
  // the dancer's weight. The lean starts slightly before the foot leaves.
  let support=0,maxHip=.95+air
  for(let i=0;i<2;i++){
    const k=i*2-1,foot=out.ankles[i]
    step(out.a,p.old,b,k,side);step(out.b,p.style,b,k,side)
    // Latch stride on takeoff. Changes in the intensity envelope should not
    // move a planted foot while the rest of the pose blends between styles.
    const liveEffort=a*p.stride*(1-.88*handling)
    const liftFoot=mix(out.a[1],out.b[1],w)
    const lock=p.footLock??=[liveEffort,liveEffort]
    if(liftFoot>.001||a<.03||booth)lock[i]=mix(lock[i],liveEffort,1-Math.exp(-16*(p.dt||.016)))
    const effort=lock[i]
    foot.set(k*(body.stance+effort*mix(out.a[0],out.b[0],w)),.081+air+effort*mix(out.a[1],out.b[1],w),
      .019*k*side+effort*mix(out.a[2],out.b[2],w))
    const holds=p.contacts??=[{},{}],hold=holds[i]
    const yaw=-k*(.15+a*mix(out.a[4],out.b[4],w)),x=foot.x,z=foot.z
    const grounded=liftFoot<=.0005&&air<.0001
    const delta=b-hold.beat
    if(!dj&&!booth&&delta>=0&&delta<.39){
      if(grounded&&hold.fixed){
        // Keep the loaded foot still, including when the next style uses
        // a completely different stance or starts with a different leg.
        foot.x=hold.x;foot.z=hold.z;out.footYaw[i]=hold.yaw
      }else{
        if(hold.fixed){
          hold.lift=hold.beat
          hold.dx=hold.x-hold.baseX;hold.dz=hold.z-hold.baseZ
          hold.angle=hold.yaw-hold.baseYaw
        }
        // Release the displacement over the next swing. A quick double
        // tap keeps any remainder until the next time the foot lifts.
        const rest=1-smooth(limit((b-hold.lift)/.47))
        foot.x+=rest*hold.dx;foot.z+=rest*hold.dz
        out.footYaw[i]=yaw+rest*hold.angle
      }
    }else{
      hold.lift=b-1;hold.dx=hold.dz=hold.angle=0
      out.footYaw[i]=yaw
    }
    hold.fixed=grounded;hold.beat=b;hold.x=foot.x;hold.z=foot.z;hold.yaw=out.footYaw[i]
    hold.baseX=x;hold.baseZ=z;hold.baseYaw=yaw
    out.footPitch[i]=a*mix(out.a[3],out.b[3],w)+hop*.148*sin(PI*launch)
    support-=k*limit(effort*liftFoot/.095)
  }
  out.x=mix(out.x,support*body.stance*.686,Math.abs(support)*.38*(1-.84*handling))
  out.hipRoll+=.055*support
  for(let i=0;i<2;i++){
    const k=i*2-1,foot=out.ankles[i]
    const dx=foot.x-out.x-k*body.hip*.49,dz=foot.z-out.z+k*body.hip*.49*sin(out.waistTwist)
    maxHip=min(maxHip,foot.y+Math.sqrt(max(.04,.858**2-dx*dx-dz*dz))-k*body.hip*.49*sin(out.hipRoll))
  }
  out.y=min(maxHip,.922-dip+air+.003*breath+.032*pony*sin(time*2-.6)-dipBass*.072*(.5+.5*cos(time*.5-.42)))
  out.y-=.035*rock*(.5+.5*cos(time*2+.21))+.009*back*(.5+.5*cos(time*.5))
  out.roll=(-.17*m[2]*groove+.058*slow)*sway+active*.065*sin(time*.5)
  out.twist=(.334*m[3]*sin(time*.5+.45)*side+.111*sin(time*.25+phase))*sway-p.turn*.23
  out.roll+=shoulderStyle*.169*sin(time+.53)
  out.twist+=shoulderStyle*.185*cos(time-.36)+toeStyle*.132*sin(time)
  out.pitch=-(.045+.043*a+.087*m[5]*a*(.5+.5*sin(time-.37))+.04*active)+.009*breath
  out.roll+=funk*.126*side*drive+.127*waveArm*sin(time*.5-.84)
  out.twist+=salsa*.196*drive+vogue*.227*sin(time*.25)+pivot*.201*sin(time*.5+.85)
  out.pitch+=.155*waveArm*sin(time*.5-.4)-.083*run+.136*funk*lockPulse-.078*vStep*cos(time*.5)
  out.twist+=swingStep*.218*drive+tut*.109*(2*lockPulse-1)
  out.pitch+=dipBass*(.232*sin(time*.5+.24)-.096)+pony*.047*sin(time)
  out.roll+=slide*.081*side*sin(time*.25-.91)+swingStep*.073*drive
  // Separate shoulder, chest and head accents keep the body in motion
  // even when the beat is carried by a very small foot tap.
  out.roll+=.059*listen*side-.058*support+.16*liquid*cos(time*.25-.51)+strut*.067*drive
  out.twist+=strut*.219*sin(time*.25-.64)+back*.138*sin(time*.5-.22)
  out.pitch+=.129*liquid*sin(time*.5-.33)-rock*.118*(.5+.5*cos(time*2+.44))
  const shoulder=.035*track*sin(time*.5+phase+.57)*p.flair
  out.roll+=shoulder*(.62+id)-.02*listen*cos(t*.85+phase)
  out.pitch+=.042*a*(.37-id)*sin(time*2+.6)
  if(booth){out.pitch-=.089*handling;out.twist*=1-.57*handling}
  out.neck=-.018+.003*breath+.008*track*(1-beatAmp)
  out.headYaw=-out.twist*.56-.63*p.turn+.105*slow*track+.063*sin(.9*t+phase)
  out.headPitch=.027+.105*a-.147*track*sin(time+.5)*p.elastic+.082*active+handling*(-.21+.14*sin(time*.125))
  out.headRoll=-out.roll*.48+.08*a*cos(time*.5+phase)
  out.headPitch+=.128*waveArm*sin(time*.5-1.1)+.061*funk*lockPulse
  out.headRoll+=.07*vogue*side*drive+.062*salsa*cos(time*.5)
  out.headPitch+=dipBass*.229*sin(time*.5-.22)+tut*.094*lockPulse
  out.headRoll+=swingStep*.082*side*drive+slide*.124*sin(time*.25+.6)
  out.headPitch+=.079*rock*sin(time*2-.16)+.09*liquid*sin(time*.5-1.21)+.061*listen*cos(t*.93+phase)
  out.headRoll+=.09*strut*cos(time*.5-.31)+.079*back*sin(time+.84)
  out.headYaw+=.069*liquid*sin(time*.25+.4)+.127*listen*cos(.65*t+phase)
  if(oldPhrase)bodyGroove(out,p.old,b,side,oldPhrase)
  if(newPhrase)bodyGroove(out,p.style,b,side,newPhrase)
  if(gesture==='sing')out.headPitch+=active*.17
  const focus=gesture==='float'||gesture==='sing'||gesture==='heart'?active:0
  out.blink=max(limit((Math.cos((t+phase)*1.57*p.rate)-.985)*101),focus*limit(.47+.82*sin(time*.25+phase)))
  p.tut=limit(tut*1.55)
  p.frameTilt=tut?1.43*Math.tanh(3.9*sin(time*.5+.06)):0
  out.mouth=.008+p.smile*.114+active*(gesture==='sing'?.73:gesture==='jump'?.6:.19)*(.65+.35*sin(time*2))
  // Let weight settle over one leg. This slow accent travels from the ribcage
  // to the free wrist and releases as an intentional gesture takes over.
  const carry=dj?0:(1-active)*a*(.48+.52*sin(time*.125+phase))
  const leading=sin(time*.5+phase*.42-.24)*p.hand
  out.roll+=carry*(.039*leading+.036*p.hand)
  out.twist+=carry*.083*sin(time*.5+phase*.42-.49)
  out.headRoll-=carry*.029*leading
  out.headPitch+=carry*.041*cos(time-.42-id*.64)
  for(let i=0;i<2;i++){
    const k=i*2-1,main=k===p.hand,s=out.wrist[i],reach=body.shoulder
    const swing=sin(time*.5+phase+k*1.46),wave=sin(time*.25+phase+k*1.3)
    const other=main?1:.64+.3*slow
    const high=a*m[6]*(.75+.27*lean)*other
    const spread=(.11+.14*swing)*a*m[7]
    const across=.092*a*(1+groove*k)
    let x=k*(reach+.064+spread-across)
    let y=-.575+.25*a+.13*swing*a*m[8]+high*.31
    let z=-.058-.228*a-.082*high+.146*wave*a*m[5]
    // A bent guard on house and funk steps, loose arcs for softer styles.
    const guard=max(0,high)*1.22
    y+=guard*.142+(p.poseSeed??.5)*a*.132-.036*groove*k*a
    z-=.069*guard
    x+=k*guard*.063*wave
    if(p.style==='roll'||p.old==='roll'){
      const wRoll=a*(Number(p.old==='roll')*(1-w)+Number(p.style==='roll')*w)
      x=mix(x,k*.127,wRoll)
      y=mix(y,-.16+.103*sin(time+k*PI/2),wRoll)
      z=mix(z,-.325+.069*cos(time+k*PI/2),wRoll)
    }
    if(shoulderStyle>.001||toeStyle>.001){
      const amount=limit((shoulderStyle+toeStyle)*1.5)
      x=mix(x,k*(reach+.058+.085*wave),amount)
      y=mix(y,-.157+.063*k*sin(time+.32)+.082*swing,amount)
      z=mix(z,-.276+.128*k*cos(time+.28),amount)
    }
    if(run+vStep+pivot>.001){
      const weight=limit(run+vStep+pivot),stride=cos(time*.5+.156)*k*side
      x=mix(x,k*(reach+.032-.078*stride),weight)
      y=mix(y,-.234+.203*stride+.046*beatAmp,weight)
      z=mix(z,-.19-.241*stride-.077*run,weight)
    }
    if(funk+salsa>.001){
      const f=limit(funk+salsa),rock=cos(time*.5+k*1.41)
      x=mix(x,k*(reach+.043+rock*.124)+.096*h,f)
      y=mix(y,-.187+.166*rock+.171*lockPulse*funk-.033*salsa,f)
      z=mix(z,-.308+.101*k*sin(time*.5)+.043*lockPulse,f)
    }
    if(disco>.001){
      const reachUp=main?.5+.5*sin(time*.5-.62):.1
      x=mix(x,k*(main?-.013+.441*reachUp:.172),disco)
      y=mix(y,-.34+.813*reachUp,disco)
      z=mix(z,-.176-.112*reachUp,disco)
    }
    if(vogue>.001){
      const count=b+(k===side?0:2),q=count-4*Math.floor(count/4)
      const i=Math.floor(q),u=smooth(limit((q-i-.06)/.6))
      const poses=[[.138,.187,-.193],[.331,.41,-.13],[.069,.354,-.076],[.378,-.097,-.338]]
      const first=poses[i],next=poses[(i+1)%4]
      x=mix(x,k*mix(first[0],next[0],u),vogue)
      y=mix(y,mix(first[1],next[1],u),vogue)
      z=mix(z,mix(first[2],next[2],u),vogue)
    }
    if(waveArm>.001){
      const a=time*.25+phase+k*1.1
      x=mix(x,k*(reach+.145+.128*cos(a)),waveArm)
      y=mix(y,-.003+.341*sin(a),waveArm)
      z=mix(z,-.31+.146*cos(a),waveArm)
    }
    if(extraSteps[p.style]||extraSteps[p.old]){
      s.set(x,y,z)
      const effort=limit(a*1.34)
      if(p.old!==p.style&&extraSteps[p.old])arms(s,p.old,effort*(1-w),b,phase,k,side)
      if(extraSteps[p.style])arms(s,p.style,effort*(p.old===p.style?1:w),b,phase,k,side)
      x=s.x;y=s.y;z=s.z
    }
    if(!dj){
      // Small personal gestures disappear as the big phrases take over.
      // No extra reactions are added to the score or the promoter report.
      const easy=(1-smooth(limit((a-.19)*1.56)))*(1-active)
      if(main&&id<.36){
        const hip=easy*(.68+.29*sin(.82*t+phase))
        x=mix(x,k*(body.hip+.049),hip)
        y=mix(y,-(body.torso??.411)+.1,hip)
        z=mix(z,-.089,hip)
      }else if(!main&&id>.64){
        const collar=easy*(.5+.49*sin(.74*t+phase))
        x=mix(x,k*.115,collar)
        y=mix(y,-.129+.026*slow,collar)
        z=mix(z,-.228,collar)
      }else{
        const tick=easy*track*(.26+.74*id)
        y+=.124*tick*(.6+.4*sin(time-.03+k*.49))
        x+=.04*k*tick*slow
        z-=.096*tick
      }
      const settle=carry*(main?.23:1)*(.4+.6*id)*smooth(limit((y+.49)*3.1))
      x+=settle*k*(.044-.042*leading)
      y-=settle*(.118+.036*cos(time*.5+phase*.42-.74))
      z+=settle*.031
      // Keep a relaxed wrist outside the torso on broader builds.
      if(y<.015&&Math.abs(x)<reach+.061&&z>-.32){
        const near=limit(1-Math.abs(x)/(reach+.061))*limit((.015-y)*16)
        z-=near*Math.max(0,z+.247)
      }
    }
    const dance=active*(.8+.32*p.flair)
    let X=x,Y=y,Z=z,f=limit(dance)
    if(gesture==='wheel'){
      const turn=time*.5+phase+k*1.66
      X=k*(.271+.144*cos(turn));Y=.196+.271*sin(turn);Z=-.272-.091*cos(turn)
    }else if(gesture==='pull'){
      X=k*(reach+.05+.156*beatAmp);Y=-.069+.277*beatAmp;Z=-.304-.131*beatAmp
    }else if(gesture==='salute'){
      X=k*.106;Y=.191+.022*slow;Z=-.149
      if(!main)f*=.12
    }else if(gesture==='snap'){
      const finger=.5+.5*cos(time)
      X=k*(reach+.132+.083*wave);Y=.027+.123*swing+.095*finger;Z=-.223-.072*wave
      if(!main)f*=.6
    }else if(gesture==='wind'){
      X=k*.072;Y=-.019+k*.115*sin(time*.5);Z=-.322+k*.116*cos(time*.5)
    }else if(gesture==='heart'){
      X=k*.048;Y=.365+.041*slow;Z=-.206+.046*h
    }else if(gesture==='clap'){
      X=k*(.034+.26*(.5-.5*cos(time)));Y=.068+.07*slow;Z=-.383
    }else if(gesture==='punch'){
      f*=main?1:.38
      X=k*(reach+.035+.072*wave);Y=.16+.31*(1-beatAmp);Z=-.33+.17*(1-beatAmp)
    }else if(gesture==='jump'||gesture==='wave'){
      X=k*(reach+.145+.13*wave)+.17*h;Y=.51+.099*wave;Z=-.128-.076*beatAmp
      if(gesture==='wave'){X+=.13*cos(time*.5);Y-=.09+.09*cos(time*.5+k);if(!main)f*=.73}
    }else if(gesture==='sing'){
      X=main?.051*k:k*(.36+.14*cos(time*.5));Y=main?.14:.29+.18*wave;Z=main?-.243:-.19
    }else if(gesture==='point'){
      X=k*(.09+.14*lean);Y=.255+.172*sin(time*.5);Z=-.51
      if(!main)f*=.18
    }else if(gesture==='float'||gesture==='trace'){
      const tracing=gesture==='trace'
      X=k*(.37+.138*wave)+.149*h
      Y=.103+(tracing?.23:.36)*sin(time*.25+phase+k*.82);Z=-.255-.131*wave
      if(tracing&&!main)f*=.49
    }
    if(p.route?.portrait){
      // Keep both faces clear of hands in a close-up. In the quiet pose
      // the heart sits at chest level. Freestyle opens toward the lens.
      f=1
      if(gesture==='heart'){
        X=k*.067;Y=-.13+.014*slow;Z=-.302
      }else{
        const outer=k*p.route.x<0
        X=k*(outer?.43+.084*wave:.249+.03*wave)
        Y=outer?.324+.073*slow:-.261+.064*beatAmp
        Z=outer?-.181:-.205
      }
    }
    if(gesture==='clap'&&active>.42)f=min(1,f*1.93)
    s.set(mix(x,X,f),mix(y,Y,f),mix(z,Z,f))
    // During consecutive gestures, blend from the last drawn wrist instead
    // of teleporting from a fist pump straight into a clap.
    if(p.gesture!==p.drawnGesture){
      p.poseChange=t;p.drawnGesture=p.gesture
      if(p.handHistory)p.fromPose=p.handHistory.map(hand=>hand.clone())
    }
    if(p.fromPose&&t-p.poseChange<.21)s.lerp(p.fromPose[i],1-smooth(limit((t-p.poseChange)/.21)))
    if(!p.handHistory)p.handHistory=[new T.Vector3(),new T.Vector3()]
    p.handHistory[i].copy(s)
    if(dj&&booth){
      const onDeck=.5+.5*sin(phase+time*.063+k*1.55)
      const gain=[.35,1,.06,.35,.29,.75,.93,.4][body.look.performance]??.35
      const lift=main?gain*limit((onDeck-.75)*5)*limit(1.8*a):0
      const monitor=!main&&body.look.phones!==2?limit((onDeck-.867)*10):0
      let dx=k*(.19+.19*lean)-out.x,dy=-.076-.084*beatAmp*a,dz=-.405-.064*swing
      dx=mix(dx,k*.155,monitor);dy=mix(dy,.226,monitor);dz=mix(dz,-.014,monitor)
      dy=mix(dy,.43+.097*wave,lift);dz=mix(dz,-.19,lift)
      const age=t-(p.playedAt??-20),v=smooth(limit(age/.185))*smooth(limit((1.53-age)/.44))
      if(v){
        const cue=p.move
        if(cue==='blend'||cue==='swap'||cue==='transition'){
          const change=cue==='swap'?k*.094:main?k*(.119-.206*limit(age)):.129*k
          dx=mix(dx,change,v);dy=mix(dy,-.175+.014*cos(time),v);dz=mix(dz,-.466+.059*k*sin(time*.5),v)
        }else if(['vocal','melody','mashup','drums'].includes(cue)&&main){
          dx=mix(dx,k*(.389+.061*sin(time)),v)
          dy=mix(dy,-.183-.019*beatAmp,v);dz=mix(dz,-.334+.025*sin(time),v)
        }else if(['return','peak'].includes(cue)&&main){
          dx=mix(dx,k*(.215+.16*wave),v);dy=mix(dy,.461+.097*wave,v);dz=mix(dz,-.23,v)
        }
      }
      const signature=body.look.performance
      const open=signature>=4&&main?.69*smooth(limit(a*1.38))*smooth(limit((onDeck-.22)/.5))*(1-v):0
      s.set(mix(s.x,dx,handling*(1-open)),mix(s.y,dy,handling*(1-open)),mix(s.z,dz,handling*(1-open)))
    }
  }
  if(!dj){characterMotion(p,out,body,beat,t)
    p.openPalm=max(p.openPalm||0,(1-active)*(styleAmount('fans')+.49*styleAmount('lace')))
    pocketMotion(out,p,beat);clearTorso(out,body)}
  return out
}
