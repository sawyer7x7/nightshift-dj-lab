// Local +Y runs from the heel of the hand toward the fingers. Closing
// fingers curl toward -Z. Each link has constant length at every curl.
const {sin,cos,min,max,abs,PI}=Math
const limit=x=>min(1,max(0,x))
const mix=(a,b,w)=>a+(b-a)*w
const sizes=[.975,1.06,1,.814]
export const fingerPoints=()=>Array.from({length:19},()=>({x:0,y:0,z:0}))
function joint(q,previous,length,curl,yaw){
  const d=cos(curl)*length
  q.x=previous.x+d*sin(yaw)
  q.y=previous.y+d*cos(yaw)
  q.z=previous.z-length*sin(curl)
}
export function poseFingers(v,k,curl,spread,extend,type='',weight=0,pulse=0){
  let c=0
  const pinch=type==='dial'?weight:0
  const key=type==='pad'?weight:0
  const slide=type==='fader'?weight:0
  const platter=type==='jog'?weight:0
  for(let j=0;j<4;j++){
    const a=j-1.5,scale=sizes[j],q=v[c]
    q.x=a*k*.021;q.y=[.041,.047,.044,.036][j];q.z=-.002*abs(a)
    const yaw=k*(a*(.04+spread*.142+platter*.08)+(j===0?pinch*.18:.05*pinch))
    let grip=limit(curl*(.91+j*.067))
    if(j===0)grip*=1-extend
    grip=mix(grip,[.59,.45,.52,.66][j],pinch)
    grip=mix(grip,j===0?.078+.125*pulse:.67+.055*j,key)
    grip=mix(grip,j<=1?.21:.48+.061*j,slide)
    grip=mix(grip,.058+.055*j,platter)
    const knuckle=.065+grip*1.08,mid=knuckle+.051+1.30*grip
    joint(v[c+1],v[c],.035*scale,knuckle,yaw)
    joint(v[c+2],v[c+1],.024*scale,mid,yaw)
    joint(v[c+3],v[c+2],.018*scale,mid+grip*.81,yaw)
    c+=4
  }
  const q=v[16]
  q.x=-.029*k;q.y=-.006;q.z=-.008
  const fold=limit(curl*.86+pinch*.33)
  joint(v[17],q,.044,.30+fold*.49,-k*(.76+.23*spread-.19*fold))
  joint(v[18],v[17],.037,.23+.54*fold+pinch*.35,k*(-.49-.18*spread+1.49*fold+.66*pinch))
  return v
}
const turn=t=>{const x=limit(t);return x*x*(3-2*x)}
export const sideFor=cmd=>cmd.deck===0?1:cmd.deck%2?-1:1
export function touchControl(owner,k,t){
  const cmd=owner.control
  if(!cmd||sideFor(cmd)!==k)return 0
  return turn((t-owner.controlAt)/.172)*turn((1.08-t+owner.handAt)/.465)
}

export function gripFor(owner,k,t,beat,contact){
  const pulse=.5+.5*cos(beat*PI*2-.26)
  const cmd=owner.control
  const physical=touchControl(owner,k,t)
  const age=t-(owner.playedAt??-12),show=turn(age/.154)*turn((1.47-age)/.456)
  let type='jog',strength=.76,turning=.082*sin(beat*1.47+k)
  if(physical>0){
    type=cmd.control==='pad'?'pad':cmd.control==='cross'||cmd.control==='volume'?'fader':'dial'
    strength=physical
    if(type==='dial')turning=(cmd.value-.5)*1.2*physical
  }else if(show&&owner.move==='swap'){
    type='dial';turning=.37*k*sin(age*3.25)*show;strength=show
  }else if(show&&['blend','transition'].includes(owner.move)){
    type='fader';strength=show
  }else if(show&&['vocal','drums','melody','mashup'].includes(owner.move)){
    type='pad';strength=show
  }else{
    // Free gestures between moves. The controls themselves still display
    // only activity reported by the decks or the playable simulation.
    const cycle=beat*.185+owner.phase+k*1.571
    strength=.55+.45*Math.abs(sin(cycle))
    if(sin(cycle)<0){type='fader';strength*=Math.min(1,-sin(cycle)*3)}
    else strength*=Math.min(1,sin(cycle)*3)
  }
  return {type,amount:contact*strength,turning:turning*contact,pulse}
}

export function easeWrist(p,i,target,t){
  const prev=p.contacts??=[null,null]
  const last=prev[i]
  if(last){
    const dt=t-last.t
    if(dt>0&&dt<.19)target.lerp(last.at,Math.exp(-dt*23))
    last.at.copy(target);last.t=t
  }else prev[i]={t,at:target.clone()}
}
