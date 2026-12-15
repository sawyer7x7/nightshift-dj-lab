// Friends share a point in world space, converted into each dancer's local
// space before the arm solver runs. A duet has no effect on the score.
const {cos,sin,hypot,min,max,abs,atan2,PI}=Math
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
function reach(body,other,target,factor,side,style){
  const yaw=body.angle,c=cos(yaw),s=sin(yaw)
  const dx=target.x-body.x-side*target.gap,dz=target.z-body.z
  const turn=-atan2(other.x-body.x,body.z-other.z)-yaw
  const data=body.cueMate??={}
  data.side=side;data.x=(dx*c-dz*s)/body.s;data.z=(dx*s+dz*c)/body.s;data.y=target.y/body.s
  data.turn=atan2(sin(turn),cos(turn));data.amount=factor;data.kind=style
  body.duo=data
}
export function partnerDance(people,moods,beat){
  let pairs=0
  for(let i=0;i<moods.length;i++)people[i].duo=null
  for(let i=0;i<moods.length;i++){
    const a=moods[i],j=a.friend
    if(j<=i||!a.echo||!moods[j]?.echo||a.route?.away||moods[j].route?.away)continue
    const left=people[i],right=people[j],b=moods[j]
    if(left?.circle||right?.circle||left?.solo||right?.solo)continue
    const q=beat-(a.echo.start??a.echo.to-4)
    if(q<.69||q>3.33||!left||!right)continue
    const dx=right.x-left.x,dz=right.z-left.z
    // Keep dancing together without touching when a partner is too far
    // away or the pair would need to turn their backs on the booth.
    if(dx<.74||hypot(dx,dz)>1.165||abs(left.angle)>.82||abs(right.angle)>.82)continue
    if(a.echo.air||b.echo.air)continue
    const pick=(a.poseSeed+b.poseSeed+Math.floor(a.echo.start||0)*.259)%1
    if(pick>.81)continue
    const style=pick<.52?'five':'bump'
    const blend=smooth((q-.69)/1.24)*smooth((3.33-q)/1.19)
    const ratio=left.s/(left.s+right.s)
    const target={x:left.x+dx*ratio,z:left.z+dz*ratio-.149,gap:style==='five'?.031:.067,
      y:(style==='five'?1.49:1.26)*min(left.s,right.s)+.187*abs(left.s-right.s)}
    reach(left,right,target,blend,1,style)
    reach(right,left,target,blend,-1,style)
    pairs++
  }
  return pairs
}
export function turnTogether(out,p){
  const action=p.duo
  if(!action)return
  const v=action.amount,k=action.side,r=action.turn
  out.twist+=(max(-.55,min(.55,r*.39))-out.twist)*v
  out.headYaw+=(max(-.76,min(.76,r*.53))-out.headYaw)*v
  out.headRoll+=(k*.095-out.headRoll)*v
  out.headPitch+=(.041-out.headPitch)*v
  out.roll+=(-k*.085-out.roll)*v
  out.pitch+=(-.022-out.pitch)*v
  out.mouth+=.17*v
}
export function meetPartner(wrist,p,k){
  const a=p.duo
  if(!a||a.side!==k)return 0
  const v=a.amount
  wrist.x+=(a.x-wrist.x)*v
  wrist.y+=(a.y-wrist.y)*v+.041*sin(PI*v)
  wrist.z+=(a.z-wrist.z)*v-.054*sin(PI*v)
  return v
}
