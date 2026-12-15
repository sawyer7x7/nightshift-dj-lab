import * as T from './vendor/three.module.min.js'
const {sin,cos,abs,max,min}=Math
const limit=v=>max(0,min(1,v))
const ease=t=>t*t*(3-2*t)
const fromEuler=(q,x,y,z)=>q.setFromEuler(angles.set(x,y,z,'YXZ'))
const angles=new T.Euler(),world=new T.Vector3()
export const flexWeight=h=>1-ease(limit((h-.035)/.735))

// Two torso segments share a pivot under the ribs. Express the pelvis in
// chest coordinates so attachments and the cloth shader use the same turn.
export function chestRig(){
  return {high:new T.Quaternion(),low:new T.Quaternion(),between:new T.Quaternion(),base:new T.Vector3(),offset:new T.Vector3(),pivot:new T.Vector3(),rise:[0,0],forward:[0,0],width:[0,0]}
}
export function solveChest(rig,pose,body,mood,beat){
  const {high,low,between,offset,base,pivot}=rig
  const h=body.torso*.408
  const weight=body.dj?.58:1
  const stiff=[3,4,8,11,13,16].includes(body.look.outfit)?.82:1
  const turn=stiff*weight
  fromEuler(high,pose.pitch,pose.twist,pose.roll)
  fromEuler(low,pose.pitch*(1-.71*turn),pose.twist+(pose.waistTwist-pose.twist)*.83*turn,pose.roll+(pose.hipRoll-pose.roll)*.8*turn)
  pivot.set(0,h,0).applyQuaternion(low)
  offset.set(0,h,0).applyQuaternion(high)
  offset.subVectors(pivot,offset)
  base.set(pose.x,pose.y+.011,pose.z).add(offset)
  between.copy(high).invert()
  pivot.copy(offset).negate().applyQuaternion(between)
  between.multiply(low)
  // The clavicle rises for an overhead hand. A reaching arm also slides
  // forward around the ribs. Keep these changes smooth through the beat.
  for(let i=0;i<2;i++){
    const k=2*i-1,w=pose.wrist[i]
    const up=ease(limit((w.y+.09)/.56))
    const reach=ease(limit((-w.z-.155)/.36))
    const cross=limit((.077-k*w.x)/.21)
    const accent=sin(beat*Math.PI+mood.phase)*mood.a*k
    rig.rise[i]=.018*accent+up*.039+.008*cross
    rig.forward[i]=-.041*reach-.026*cross-.008*accent
    rig.width[i]=-.017*up-.024*cross-.006*reach
  }
  return rig
}
export function clothPoint(out,rig,x,y,z,h){
  const w=flexWeight(h)
  if(w===0)return out.set(x,y,z)
  world.set(x,y,z).applyQuaternion(rig.between).add(rig.pivot)
  return out.set(x,y,z).lerp(world,w)
}
// Follow the toe through outward pivots. The hips keep some influence so
// crossing the ankles doesn't snap the knee to a new side of the leg.
export function kneeGuide(out,p,i,k){
  const yaw=.47*p.footYaw[i]+.22*p.waistTwist
  const x=k*.15-sin(yaw)
  return out.set(x,.026,-max(.76,cos(yaw)))
}
// Deform one shirt in its own physical units, after correcting for the
// different width, depth and length of each cut.
export const shirtVertex=`
attribute vec4 lowerSpine;
attribute vec4 spineOffset;
vec3 nsTurn(vec3 v){
  return v+2.0*cross(lowerSpine.xyz,cross(lowerSpine.xyz,v)+lowerSpine.w*v);
}
vec3 nsShape(){
  return max(vec3(.0001),vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)));
}
float nsBend(float y){return 1.0-smoothstep(.035,.770,y);}
`
export const shirtNormal=`
  vec3 nsScale=nsShape();
  vec3 nsNormal=objectNormal/nsScale;
  objectNormal=mix(nsNormal,nsTurn(nsNormal),nsBend(position.y))*nsScale;
`
export const shirtPosition=`
  vec3 nsSize=nsShape();
  vec3 nsHem=vec3(0.,spineOffset.w,0.);
  vec3 nsLocal=transformed*nsSize+nsHem;
  vec3 nsLower=nsTurn(nsLocal)+spineOffset.xyz;
  transformed=(mix(nsLocal,nsLower,nsBend(position.y))-nsHem)/nsSize;
`
