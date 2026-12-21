import {patterns,patternArms,patternFoot} from './patterns.js'
// Extra vocabulary for the floor. All curves are continuous through the
// four-count cycle, with lifts ending at the transfer of weight.
const {sin,cos,PI,floor,max,min}=Math
const u=x=>max(0,min(1,x))
const smooth=x=>x*x*(3-2*x)
const blend=(a,b,v)=>a+(b-a)*v
export const extraSteps={
  ...patterns,
  strut:[1.14,.71,1.02,1.02,.77,.4,.56,.45,.67],
  liquid:[.93,.38,1.18,.64,.56,.78,.63,.91,.39],
  backStep:[.84,1.06,.77,1.19,1.02,.44,.67,.89,.61],
  upRock:[.92,.88,.64,.86,1.22,.92,.79,.66,.65],
  charleston:[.85,.78,.68,1.32,.81,.55,.49,.78,.61],
  pony:[.87,.67,.81,.96,1.13,.59,.36,.77,.71],
  glide:[1.3,.38,.85,.81,.72,.56,.48,1.14,.45],
  tut:[.37,.32,.58,.49,.63,.27,.88,.73,.69],
  bassDip:[.47,.86,.75,.44,1.57,1.13,.62,.36,.88]
}
export function foot(target,kind,b,k,side){
  if(patterns[kind])return patternFoot(target,kind,b,k,side)
  const lead=k===side
  const s=lead?1:-1
  const beat=b+(lead?0:1),q=beat-2*floor(beat/2)
  const f=u((q-.035)/.928),rise=sin(PI*f)**2
  let x=0,y=0,z=0,pitch=0,yaw=0
  if(kind==='strut'||kind==='backStep'){
    const bar=b-4*floor(b/4),cross=kind==='strut'
    const kick=u((bar-(lead?.046:1.046))/.89),step=u((bar-(lead?2.046:3.046))/.89)
    const first=sin(PI*kick)**2,last=sin(PI*step)**2
    const stance=smooth(kick)-smooth(step)
    x=cross?-.119*stance*s+.029*last:.051*stance-.054*first
    z=cross?-.163*stance*s-.063*first:.168*stance*s+.106*first-.05*last
    pitch=cross?.177*first-.094*last:.091*last+.152*first
    yaw=(cross?-.39:.24)*stance*s
    y=(cross?.081:.126)*first+.062*last
  }else if(kind==='liquid'){
    // Tracing a small figure eight with the free toe.
    x=-.047*rise+.042*sin(2*PI*f)*rise
    y=.037*rise;pitch=-.117*rise
    z=.097*cos(2*PI*f)*rise;yaw=.272*rise*s
  }else if(kind==='upRock'){
    // Two off-beat toe taps, then a kick to the diagonal.
    const tap=sin(u((q-.032)/.411)*PI)**2
    const kick=sin(u((q-.49)/.472)*PI)**2
    x=tap*.052+kick*.102;y=tap*.056+kick*.115
    z=tap*.109-kick*.183;pitch=-.08*tap+.162*kick;yaw=.18*tap-.216*kick
  }else if(kind==='glide'){
    const t=b-4*floor(b/4)
    const open=u((t-(lead?.034:1.034))/.931),close=u((t-(lead?3.034:2.034))/.931)
    const weight=smooth(open)-smooth(close),lift=sin(open*PI)**2+sin(close*PI)**2
    x=(weight-.5)*s*.232
    y=lift*.038
    z=.067*lift*s+.061*(weight-.5)
    yaw=.255*lift*s;pitch=.174*lift
  }else if(kind==='charleston'){
    const forward=s*cos((beat-q)*PI*.5)
    const swing=sin(2*PI*f)*rise
    x=-.081*rise+.042*swing
    y=.118*rise-.028*swing
    z=-.232*forward*rise+.045*swing
    pitch=.229*forward*rise
    yaw=-.27*rise+.12*swing
  }else if(kind==='pony'){
    // A triplet accent with a low second hop. The free leg tucks in
    // behind the weight-bearing leg before it returns to the floor.
    const hop=sin(PI*u((q-.018)*1.94))**2
    const rock=sin(PI*u((q-.556)*2.35))**2
    x=hop*.053-rock*.062;y=hop*.119+rock*.052
    z=.117*hop-.084*rock;pitch=.19*hop-.068*rock;yaw=.181*hop-.091*rock
  }else if(kind==='tut'){
    const tap=sin(PI*u((q-.056)*1.84))**2
    x=.046*tap;y=.041*tap;z=-.04*tap;pitch=.071*tap;yaw=-.27*tap
  }else{
    x=.063*rise;y=.09*rise;z=.071*s*rise;pitch=.112*rise;yaw=.066*rise
  }
  target[0]=x;target[1]=y;target[2]=z;target[3]=pitch;target[4]=yaw
}

const frames=[
  [.075,.078,-.31],[.35,.075,-.308],[.36,.354,-.279],[.081,.374,-.268],
  [.352,.363,-.271],[.372,-.099,-.208],[.088,-.092,-.232],[.086,.086,-.342]
]
export function arms(s,kind,mix,b,phase,k,side){
  if(mix<.0001)return
  if(patterns[kind])return patternArms(s,kind,mix,b,phase,k,side)
  let x,y,z
  const p=b*PI,r=k*side,w=sin(p+.26),slow=sin(p*.5+phase)
  if(kind==='strut'){
    // A relaxed arm follows the opposite leg. The elbow bends on the
    // forward swing and opens as the palm passes behind the hip.
    const swing=r*sin(p-.26)
    x=k*(.29+.059*r*cos(p)+.049*swing)-.063*sin(p*.5)
    y=-.259-.123*swing+.072*r*cos(p-.48)
    z=-.146+.254*swing
  }else if(kind==='liquid'){
    // A continuous ripple, from the lead hand across the chest to the other.
    const a=p*.5+r*.76
    x=k*.161+.242*side*sin(a)
    y=.061+.194*sin(2*a-.55)
    z=-.356+.077*cos(a)+.074*r
  }else if(kind==='backStep'){
    const a=cos(p-.08)*r
    x=k*(.31+.085*a)
    y=-.136+.187*cos(p+.22)*r
    z=-.216-.112*a-.073*sin(2*p-.53)
  }else if(kind==='upRock'){
    // Soften the turnaround of each accent before the kick.
    const stretch=(.5-.5*cos(2*p+.19))**1.45
    x=.281*k+.101*sin(p+.278)
    y=-.099+.251*stretch-.089*k*w
    z=-.279-.147*stretch+.119*k*cos(p)
  }else if(kind==='glide'){
    x=.33*k+.223*slow
    y=-.102+.213*cos(p*.5+k*1.2)
    z=-.277+.068*k*slow
  }else if(kind==='pony'){
    const pump=r*cos(p-.18)
    x=k*(.251+.083*pump)
    y=-.091+.182*pump+.069*sin(2*p-.4)
    z=-.263-.103*w*r
  }else if(kind==='charleston'){
    const kick=r*sin(p*.5-.17)
    x=k*(.243+.111*absSwing(w))
    y=-.282+.11*w+.1*kick
    z=-.171+.309*kick
  }else if(kind==='tut'){
    // Angular poses with a brief hold. Opposite hands trace different
    // halves of the pattern, keeping them apart whenever they cross.
    const beat=b*2+(k===side?0:3),n=beat-8*floor(beat/8),i=floor(n)
    const v=smooth(u((n-i-.07)/.69)),src=frames[i],dst=frames[(i+1)%8]
    x=k*blend(src[0],dst[0],v)
    y=blend(src[1],dst[1],v)
    z=blend(src[2],dst[2],v)
  }else{
    x=k*(.251+.086*cos(p))
    y=-.048+.215*cos(p+k*.52)
    z=-.292-.112*sin(p-.49)
  }
  s.x+=mix*(x-s.x);s.y+=mix*(y-s.y);s.z+=mix*(z-s.z)
}
const absSwing=w=>w*w

// A familiar move can return when a particular element comes back into
// the mix. Keep a guest's reaction independent of their outfit and body.
export function accent(p,now){
  const hit=p.lastHit
  if(!hit||hit.a<.76||now-hit.at>1.95)return
  if((p.poseSeed+hit.at*.19)%1>.62)return
  const type=hit.kind
  if((p.poseSeed*4.6+hit.at*.21)%1<.46){
    if(type==='drums')return p.id===4?'triple':'offbeat'
    if(type==='swap'||type==='return')return p.id===2?'heelDig':'lace'
    if(type==='peak')return 'hitStop'
    if(type==='melody'||type==='blend')return p.id===1?'boxRock':'fans'
    if(type==='mashup'||type==='vocal')return p.id===6?'swivel':'hitStop'
  }
  if(type==='drums')return p.id===4?'pony':'charleston'
  if(type==='swap'||type==='return'||type==='peak')return p.id===2||p.id===5?'bassDip':'pony'
  if(type==='melody'||type==='blend')return 'glide'
  if(type==='mashup'||type==='vocal')return p.id===6?'charleston':'tut'
}
