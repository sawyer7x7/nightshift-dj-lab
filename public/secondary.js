// Damped motion in the local head frame. Small, fixed integration steps
// keep the same weight at 24, 60 and 120 frames per second.
const {max,min,sin,cos}=Math
const clamp=(v,k)=>max(-k,min(k,v))
export function followHead(p,out,t){
  const roll=out.roll+out.headRoll,yaw=out.twist+out.headYaw,pitch=out.pitch+out.headPitch
  const x=out.x-.595*roll+.084*yaw,z=out.z+.552*pitch
  let a=p.swing
  if(!a||t<a.t||t-a.t>.39)a=p.swing={t,x,z,r:roll,f:pitch,side:-roll*.39,back:-pitch*.42,vx:0,vz:0}
  const dt=t-a.t
  if(dt>.00001){
    const n=Math.ceil(dt*100),h=dt/n
    const turn=clamp((x-a.x)/dt,1.6),lean=clamp((z-a.z)/dt,1.36)
    for(let i=1;i<=n;i++){
      const r=a.r+(roll-a.r)*i/n,f=a.f+(pitch-a.f)*i/n
      const u=clamp(-r*.56-turn*.168,.45),v=clamp(-f*.52+lean*.133,.33)
      a.vx+=h*((u-a.side)*146-12*a.vx)
      a.vz+=h*((v-a.back)*125-11.5*a.vz)
      a.side=clamp(a.side+h*a.vx,.49);a.back=clamp(a.back+h*a.vz,.38)
    }
    a.x=x;a.z=z;a.t=t;a.r=roll;a.f=pitch
  }
  out.hairSide=a.side;out.hairDepth=a.back
}
// Pivot from the pin at the upper end of a hanging piece.
export function hang(tip,x,y,z,length,roll,pitch){
  const r=cos(roll)*length
  tip.x=x+sin(roll)*length;tip.y=y-r*cos(pitch);tip.z=z-r*sin(pitch)
  return tip
}
