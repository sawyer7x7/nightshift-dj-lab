const {abs,sin,cos,min,max,sqrt}=Math
const clamp=x=>min(1,max(0,x))
// The actual eight-sided sole has a half depth of 157 mm, with the first
// vertex 22.5 degrees from centre and the ankle 38 mm behind the midpoint.
const sole=.157*cos(Math.PI/8),offset=.038,drop=.069
export const clearance=angle=>drop*cos(angle)-offset*sin(angle)+sole*abs(sin(angle))

export function plantFeet(out,p,mood,beat){
  const breath=mood.pocket
  const roll=p.dj||mood.route?.away||p.solo||p.circle||mood.echo||!breath?0:
    (.042*breath.bend+.119*breath.pop)*mood.tracking*(1-mood.reaction)
  const clock=Math.cos((beat-mood.timing)*(mood.half?.5:1)*Math.PI)*mood.side
  let reach=out.y
  for(let i=0;i<2;i++){
    const k=i*2-1,foot=out.ankles[i]
    const lift=max(0,foot.y-.081)
    const touch=clamp(1-lift/.03)
    // Lift an unweighted heel on an accent and pivot about the toe rather
    // than the ankle. Keep a separate floor clearance for platform soles.
    const pitch=out.footPitch[i]-roll*touch*(.5+.5*k*clock)
    out.footPitch[i]=pitch
    const radius=.002+(p.look.shoeType===2?.001:0)
    const base=clearance(pitch)+radius
    foot.y=max(base,.069+radius+lift)
    if(touch>0&&pitch){
      const toe=pitch<0?-offset-sole:-offset+sole
      const shift=(drop*sin(pitch)+toe*(1-cos(pitch)))*touch
      foot.x+=shift*sin(out.footYaw[i]);foot.z+=shift*cos(out.footYaw[i])
    }
    const width=k*p.hip*.49
    const dx=foot.x-out.x-width*cos(out.waistTwist),dz=foot.z-out.z+width*sin(out.waistTwist)
    // Solve the hip height after the last dance, walking and solo blends.
    // Both feet can now be reached without shortening a shin or sliding.
    reach=min(reach,foot.y+sqrt(max(.001,.859**2-dx*dx-dz*dz))-width*sin(out.hipRoll))
  }
  out.y=reach
}
// Transport a comfortable elbow plane from an arm reaching straight
// forward to its actual direction. This avoids the singularity when a
// hand crosses a fixed pole, especially during waves and salutes.
export function armPole(pole,k,matrix,start,end,meet=0,booth=false){
  const m=matrix.elements
  const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z
  const length=sqrt(dx*dx+dy*dy+dz*dz)||1
  if(length>.571&&meet<=0&&!booth){
    const t=(.571+.043*(1-Math.exp(-23.256*(length-.571))))/length
    end.set(start.x+t*dx,start.y+t*dy,start.z+t*dz)
  }
  const x=(m[0]*dx+m[1]*dy+m[2]*dz)/length
  const y=(m[4]*dx+m[5]*dy+m[6]*dz)/length
  const z=(m[8]*dx+m[9]*dy+m[10]*dz)/length
  const rest=ease((-y-.22)*1.41)*ease((length-.22)*3.11)
  const lateral=k*(.76+.62*clamp(-k*x*1.62)+.29*clamp(y*1.7)-.49*meet-.34*rest)
  const down=-.65-.3*meet-.22*rest
  // Shortest rotation from local -Z to the wrist. The arm cannot point
  // directly behind the torso. Cap the denominator for unusual targets.
  const c=(lateral*x+down*y)/max(.09,1-z)
  const u=lateral-x*c,v=down-y*c,w=(1-z)*c
  return pole.set(m[0]*u+m[4]*v+m[8]*w,m[1]*u+m[5]*v+m[9]*w,m[2]*u+m[6]*v+m[10]*w)
}
const ease=t=>{const q=clamp(t);return q*q*(3-2*q)}
export function clearTorso(out,body){
  const width=body.shoulder*1.04+.058,depth=.132*(body.size||1)+.057
  for(let i=0;i<2;i++){
    const s=out.wrist[i]
    if(abs(s.x)>width*1.15||s.z<-.29)continue
    const overlap=ease((.15-s.y)/.076)*ease((s.y+.582)/.126)
    if(overlap){
      // Expand near the chest along its elliptical cross-section, so the
      // same gesture also clears a hooded jacket and broader shoulders.
      const d=sqrt((s.x/width)**2+(s.z/depth)**2+.0001)
      if(d<1.12){
        const correction=overlap*(d<.95?1.035-d:(1.12-d)**2/.34)/max(.1,d)
        s.x+=s.x*correction;s.z+=s.z*correction
      }
    }
    const face=ease((s.y-.062)/.077)*ease((.435-s.y)/.058)*ease((.184-abs(s.x))/.074)
    s.z-=face*max(0,s.z+.209)
  }
}
