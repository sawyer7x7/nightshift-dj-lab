// Movement phrases in musical time. Feet return to a load-bearing
// position at each beat. Mirroring changes the leader, never the tempo.
const {sin,cos,PI,floor,max,min}=Math
const progress=t=>max(0,min(1,t))
const curve=t=>t*t*(3-2*t)
const count=(b,n)=>b-n*floor(b/n)
const lift=t=>sin(PI*t)**2
const step=(b,when,duration=1)=>progress(((b-when)/duration-.043)/.914)
export const patterns={
  boxRock: [1.04,.61,.77,1.15,.92,.58,.53,.71,.76],
  heelDig: [.61,.66,1.14,.97,.82,.77,.72,.67,.84],
  triple:  [1.07,.68,1.17,1.23,1.08,.41,.68,.73,.62],
  offbeat: [.72,.88,1.24,.81,1.18,1.23,.7,.62,.72],
  fans:    [.91,.42,1.27,1.12,.52,.39,.91,.97,.8],
  swivel:  [.58,.71,.71,1.17,.81,.91,.72,.69,.73],
  hitStop: [.49,.64,.61,.82,.96,.77,.76,.8,.69],
  lace:    [1.09,.87,.91,1.34,1.04,.73,.52,1.11,.79]
}

export function patternFoot(target,kind,b,k,side){
  const lead=k===side,s=lead?1:-1
  const q=count(b+(lead?0:1),2),t=step(q,0),v=lift(t)
  let x=0,z=0,y=0,yaw=0,pitch=0
  if(kind==='boxRock'){
    // Two steps forward, two to the side, two back and two to close.
    const m=count(b,8),first=lead?0:1,last=1-first
    const a=step(m,first),c=step(m,2+first),d=step(m,4+first),e=step(m,6+last)
    const tap=lift(a)+lift(c)+lift(d)+lift(e)
    x=.162*s*(curve(c)-curve(e)-.5)
    z=-.21*(curve(a)-curve(d)-.5)
    y=.078*tap;pitch=.108*(lift(a)-lift(d))+.064*(lift(c)+lift(e))
    yaw=.129*s*(curve(a)-curve(d))+.105*tap
  }else if(kind==='heelDig'){
    // Hit the heel with a raised toe on the 'and' before recovery.
    const push=curve(step(q,0,.5)),pull=curve(step(q,.5,.5))
    const tap=push-pull,h=lift(step(q,0,.5))+lift(step(q,.5,.5))
    x=.088*tap;z=-.201*tap
    y=.012*tap+.069*h;pitch=.271*tap;yaw=.214*tap-.062*h
  }else if(kind==='triple'){
    // Quick, quick, slow. The second foot follows half a beat behind,
    // then leads on the return. Stagger the feet for clearance.
    const bar=count(b,4)
    const a=step(bar,lead?0:.5,.5),c=step(bar,1),d=step(bar,lead?2.5:2,.5),e=step(bar,3)
    const micro=curve(a)-curve(d)
    const wide=lead?curve(c)-curve(d):curve(a)-curve(e)
    const slow=lead?lift(c):lift(e),short=lift(a)+lift(d)
    x=s*(.086*micro+.096*wide-.091)+.025*slow
    y=.061*short+.094*slow
    z=-.047*s*(micro+wide-1)-.085*slow+.035*short
    yaw=.178*s*(micro+wide-1)+.11*slow;pitch=.107*short-.101*slow
  }else if(kind==='offbeat'){
    // High heel behind, low chest in front. Keep the supporting leg soft.
    const tuck=lift(step(q,.114,.87))
    x=-.055*tuck+.024*sin(2*PI*t)*v
    y=.139*tuck+.029*v;z=.195*tuck;pitch=-.247*tuck;yaw=-.193*tuck
  }else if(kind==='fans'){
    x=.047*v;z=-.072*v;pitch=.082*v;y=.044*v;yaw=.137*v
  }else if(kind==='swivel'){
    // Alternate right and left knee swirls, each led from the toe.
    const w=sin(2*PI*t)*v
    x=.095*w;z=-.053*v;y=.064*v;pitch=.112*v;yaw=-.466*w+.11*v
  }else if(kind==='hitStop'){
    const press=lift(step(q,0,.628))
    x=.092*press;y=.093*press;z=-.107*press;pitch=.209*press;yaw=.193*press
  }else if(kind==='lace'){
    // A rear hook and open recovery across the supporting heel.
    const drift=sin(2*PI*t)*v
    x=-.187*v+.046*drift;y=.112*v-.047*drift;z=.211*v+.053*drift
    pitch=-.248*v;yaw=-.288*v+.072*drift
  }
  target[0]=x;target[1]=y;target[2]=z;target[3]=pitch;target[4]=yaw
}

// Chest-space hand paths are independent of leg length and costume.
export function patternArms(s,kind,mix,b,phase,k,side){
  const r=k*side,p=b*PI
  let x,y,z
  if(kind==='boxRock'){
    const a=sin(p-.27)*r
    x=k*(.244+.112*cos(p*.25+r*.91))
    y=-.148+.176*a+.111*cos(p*.5+.62)
    z=-.277-.144*a-.053*sin(p*.25)
  }else if(kind==='heelDig'){
    const low=sin(p-.11)*r,reach=.5+.5*cos(p*2+.4)
    x=k*(.306+.115*reach-.113*low)
    y=-.173-.177*low+.088*reach
    z=-.262+.191*low-.051*reach
  }else if(kind==='triple'){
    const cross=sin(p*.5-.59)*side
    x=k*.239+.155*cross
    y=.086*r+.183*sin(p-.47)*r+.052*cos(p*2+.67)
    z=-.261-.081*cos(p+.56)*r-.057*cross
  }else if(kind==='offbeat'){
    const up=sin(p-.38)*r
    x=k*(.256+.061*cos(p*2-.17))
    y=-.144+.26*up+.048*sin(p*2)
    z=-.217-.214*up-.073*cos(p-.53)*r
  }else if(kind==='fans'){
    const arc=p*.5-.36+r*.71
    x=k*(.345+.263*cos(arc))+.044*side*sin(p*.25)
    y=.134+.339*sin(arc)
    z=-.255-.078*sin(p*.5+r*.73+.18)
  }else if(kind==='swivel'){
    const wave=side*sin(p+.32)
    x=k*.283+.173*wave
    y=-.073+.172*wave*k+.043*cos(2*p+.3)
    z=-.311-.122*cos(p+.11)*r
  }else if(kind==='hitStop'){
    // Snap to the next position, then hold until the following count.
    const beat=count(b+(r>0?0:2),4),n=floor(beat)
    const a=curve(progress((beat-n-.19)/.556))
    const start=locks[n],end=locks[(n+1)%4]
    x=k*(start[0]+a*(end[0]-start[0]))
    y=start[1]+a*(end[1]-start[1])
    z=start[2]+a*(end[2]-start[2])
  }else{
    const balance=cos(p-.28)*side
    x=k*(.418+.097*cos(p*2+.52))+.152*balance
    y=-.082+.151*k*balance+.076*sin(p*2+.43)
    z=-.174-.213*sin(p-.53)*r
  }
  s.x+=mix*(x-s.x);s.y+=mix*(y-s.y);s.z+=mix*(z-s.z)
}
const locks=[[.288,-.231,-.379],[.101,.023,-.247],[.372,.278,-.134],[.547,.014,-.238]]

export function travel(out,kind,b,side,a){
  if(!a)return
  const p=b*PI
  switch(kind){
    case 'boxRock':
      out.x-=.072*a*side*cos(.25*p)
      out.z-=.084*a*cos(.25*p-2.35)
      out.waistTwist+=.128*a*sin(p*.25+.34)
      break
    case 'heelDig':
      out.hipRoll+=.114*a*side*sin(p+.12)
      out.z+=.046*a*sin(p-.25)**2
      break
    case 'triple':
      out.x-=.069*a*side*cos(.5*p)
      out.hipRoll+=.127*a*side*sin(p+.4)
      out.waistTwist+=.227*a*side*sin(p-.27)
      break
    case 'offbeat':
      out.z+=.085*a*cos(2*p-.02)
      out.hipRoll-=.138*a*side*sin(p-.35)
      break
    case 'fans':
      out.waistTwist+=.24*a*side*sin(.5*p-.92)
      break
    case 'swivel':
      out.waistTwist+=.342*a*side*sin(p-.14)
      out.x+=.036*a*side*sin(2*p+.36)
      break
    case 'hitStop':
      out.z-=.063*a*lift(step(count(b,1),0,.628))
      break
    case 'lace':
      out.hipRoll+=.096*a*side*sin(p-.02)
      out.waistTwist+=.252*a*side*cos(p-.62)
      break
  }
}

export function bodyGroove(out,kind,b,side,a){
  if(!a)return
  const p=PI*b
  switch(kind){
    case 'boxRock':
      out.twist+=.152*a*side*sin(.25*p+.27)
      out.headYaw-=.211*a*side*cos(.25*p+.64)
      break
    case 'heelDig':
      out.pitch+=.107*a*cos(2*p-.36)
      out.headRoll+=.096*a*side*sin(p-.18)
      break
    case 'triple':
      out.roll-=.098*a*side*sin(p-.22)
      out.twist+=.158*a*side*sin(.5*p+.64)
      out.headPitch+=.076*a*sin(2*p+.47)
      break
    case 'offbeat':
      out.pitch+=.115*a*(cos(2*p-.37)-.25)
      out.roll+=.137*a*side*sin(p+.35)
      out.headPitch-=.111*a*cos(2*p-.81)
      break
    case 'fans':
      out.roll+=.143*a*side*sin(.5*p+.21)
      out.headYaw+=.304*a*side*sin(.5*p-.53)
      out.headPitch+=.084*a*cos(.5*p)
      break
    case 'swivel':
      out.twist-=.198*a*side*sin(p-.11)
      out.headRoll+=.083*a*side*cos(p-.53)
      break
    case 'hitStop':{
      const hit=a*lift(step(count(b,1),0,.628))
      out.pitch+=.137*hit;out.twist+=.121*hit*side
      out.headPitch+=.152*hit
      break
    }
    case 'lace':
      out.roll-=.165*a*side*cos(p-.08)
      out.twist-=.225*a*side*sin(p+.77)
      out.headYaw+=.207*a*side*sin(p+.24)
  }
}
