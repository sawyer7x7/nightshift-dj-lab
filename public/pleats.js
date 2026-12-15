const {sin,cos,max,min,exp,PI,atan2}=Math
// Express the solved knees relative to the waistband. A turning skirt
// trails the waist, then lifts over the thigh under each individual fold.
export function kneeUnderHem(out,body,pose,knee){
  const dx=knee.x-pose.x,dy=knee.y-pose.y,dz=knee.z-pose.z
  const a=pose.waistTwist,b=pose.hipRoll
  const x=dx*cos(a)-dz*sin(a)
  out.x=x*cos(b)+dy*sin(b)
  out.y=dy*cos(b)-x*sin(b)
  out.z=dz*cos(a)+dx*sin(a)
  return out
}
export function skirtPose(p,o,t){
  const q=p.hem??={yaw:o.waistTwist,roll:o.hipRoll,x:o.x,t}
  const delta=t-q.t
  const f=delta<0||delta>.46?1:1-exp(-max(0,delta)*8)
  q.yaw+=(o.waistTwist-q.yaw)*f;q.roll+=(o.hipRoll-q.roll)*f;q.x+=(o.x-q.x)*f;q.t=t
  q.turn=max(-.344,min(.344,q.yaw-o.waistTwist))
  q.sway=max(-.174,min(.174,1.6*(q.x-o.x)+.23*(q.roll-o.hipRoll)))
  return q
}
export function fold(out,p,first,second,s,i,n){
  const turn=2*PI*i/n,a=turn+s.turn*.25
  const x=sin(a),z=-cos(a)
  const rootX=p.hip*1.032*x,rootZ=.135*p.size*z
  const left=(first.x-rootX)*x+(first.z-rootZ)*z
  const right=(second.x-rootX)*x+(second.z-rootZ)*z
  const leg=left>right?first:second
  const push=max(0,max(left,right)+.13*p.thick)
  const flare=min(1.12,max(.115,.14+.93*atan2(push,max(.082,-leg.y))+.19*Math.abs(s.turn)+s.sway*x))
  const reach=.306*(1+.029*cos(turn*4))
  const side=sin(flare)*reach,pitch=cos(flare)*reach
  const drag=s.turn*.23
  out.x=rootX+.5*(x*side-z*drag);out.y=.027-.5*pitch;out.z=rootZ+.5*(z*side+x*drag)
  out.flare=flare;out.height=reach+.012;out.turn=a
  out.hemX=rootX+x*side-z*drag;out.hemY=.027-pitch;out.hemZ=rootZ+z*side+x*drag
  out.width=PI*(max(p.hip,.14*p.size)+side*.84)/n*1.23
  return out
}
export function pleatPanels({part,tube,box,tint}){
  const pair=[{},{}],v={}
  return {
    foldKnee(p,pose,i,knee){kneeUnderHem(pair[i],p,pose,knee)},
    draw(p,pose,t){
      const n=p.near?16:10,m=skirtPose(p,pose,t)
      const c=p.leg,d=tint(c,.77)
      part(tube,c,0,-.106,.008,p.hip*1.249,.258,.181*p.size)
      for(let i=0;i<n;i++){
        fold(v,p,pair[0],pair[1],m,i,n)
        part(tube,i%2?c:d,v.x,v.y,v.z,v.width,v.height,.019,m.turn*.644,v.flare,-v.turn)
        if(p.near)part(box,p.accent,v.hemX,v.hemY+.016,v.hemZ,v.width*1.92,.015,.034,m.turn*.644,v.flare,-v.turn)
      }
    }
  }
}
