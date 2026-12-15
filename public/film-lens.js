// A camera move is evaluated from the beat within the shot. The stage calls
// this before culling the crowd so every new angle shows the correct cast.
const {sin,cos,max,min,PI}=Math
const camIndex=[0,0,5,8,1,6,3,4,6,2]
export const viewNumber=shot=>shot.home?shot.cam-1:camIndex[shot.cam]
const smooth=v=>v*v*(3-2*v)

export function composeFilm(camera,world,shot,still){
  const {cam,fraction,block,part}=shot
  const progress=smooth(fraction)
  const u=still?0:progress*2-1,sign=(block+part)%2?1:-1
  const slim=max(0,min(1,(1.46-camera.aspect)/.9))
  const side=u*sign
  const eye=(x,y,z,tx,ty,tz)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)}
  let fov=49+20*slim
  if(world.room===8){
    if(cam===1){
      // Leave the bedroom wall open for the artist sign.
      camera.position.x+=.56*side;camera.position.z-=.38*u
      camera.lookAt(0,1.13,-1.1)
      fov=48+6*slim-3*u
    }else if(cam===2){
      const reach=1.9+.52*slim
      eye(.61*side,1.48-.144*u,world.Z+reach-.13*u,0,1.26,world.Z+.075)
      fov=42+7*slim
    }else{
      camera.position.x+=.23*side
      fov=48+19*slim-4*u
    }
  }else{
    const {table,W,H,room,stats}=world
    const small=room===0,open=room===4||room===7,ground=1.08
    if(cam===1){
      const d=small?2.42:open?11.64:room===6?9.57:6.76
      const sweep=side*(small?1.12:open?3.58:2.15)
      eye(sweep,(small?2.92:open?5.23:3.98)-u*.68,d-(small?.81:1.98)*u,
        -.15*side,small?1.89:2.27,-8)
      fov=51+17*slim-3.9*u
    }else if(cam===2){
      const a=side*.47,reach=2.167+.42*slim
      eye(sin(a)*reach,table+.53-.245*u,-7.94+cos(a)*reach,0,table+.335,-7.94)
      fov=41+5*slim-3.6*u
    }else if(cam===3){
      const zoom=2.75/min(1.7,max(.73,camera.aspect))
      eye(.276*side,table+zoom,-6.976-.225*u,.113*side,table+.066,-7.35)
      fov=51-3.83*u
      camera.rotateZ(-.069*side)
    }else if(cam===4){
      eye(-.92*side,2.55-.17*u,-7.48,.35*side,ground,-1.48+u)
      fov=58+11.5*slim-3.4*u
    }else if(cam===6){
      const arc=sign*(.451+u*.645)
      eye(sin(arc)*W*.817,small?3.42:H-.88-.42*u,-4.16+cos(arc)*(small?2.87:4.12),
        .39*side,1.435,-5.38)
      fov=58+19*slim
    }else if(cam===7){
      if(!stats.circle)eye(1.69*side,1.325+.17*u,-6.27,.42*side,1.23,-2.76)
      fov=56+19*slim
    }else if(cam===9){
      const span=[3.34,6.15,5.76,5.76,10.1,6.23,8.11,9.55][room]
      const x=(sign<0?-1:1)*span*(.939+.059*u)
      eye(x,2.78-.28*u,small?-.12:1.45-1.12*u,0,1.93,-6.45)
      fov=53+19*slim-5*u
    }else if((cam===5||cam===8)&&stats.focus){
      const g=stats.focus,framed=cam===5
      if(!g.cheer){
        const angle=.22*side-g.angle*.71,range=framed?1.636:1.289+slim*.235
        const height=g.height*(framed?.93:1.394)
        eye(g.x+sin(angle)*range,height+.117*u,g.z-cos(angle)*range,g.x,height,g.z)
      }
      fov=framed?76+6*slim-3*u:45+9*slim-3*u
    }
  }
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
