import {palettes} from './look.js'
import * as T from './vendor/three.module.min.js'
// Animated gobos on the ground. One transparent pass regardless of venue size.
export function groundLights(scene,style,colors,w,d){
  const mat=new T.ShaderMaterial({
    uniforms:{one:{value:new T.Color(colors[0])},two:{value:new T.Color(colors[1])},beat:{value:0},low:{value:0},high:{value:0},
      span:{value:new T.Vector2(w,d)},mode:{value:style.floor},gain:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 coord;
      uniform vec3 one,two;uniform float beat,low,high,gain,mode;uniform vec2 span;
      void main(){
        vec2 p=(coord-.5)*span;
        float m=.5+.5*sin(.68*p.y+.79*p.x+beat*.29);
        float border=smoothstep(0.,.1,min(min(coord.x,1.-coord.x),min(coord.y,1.-coord.y)));
        float f=0.;
        if(mode<.5){
          float a=beat*.044;
          vec2 st=mat2(cos(a),-sin(a),sin(a),cos(a))*p*.76;
          st.x+=.2*sin(st.y+beat*.105);
          float r=length(fract(st)-.5);
          f=.35*(1.-smoothstep(.1,.51,r))+.65*(1.-smoothstep(.05+.07*low,.092+.083*low,r));
        }else if(mode<1.5){
          float x=abs(fract(p.y*.48+.31*sin(p.x*1.31+beat*.18)-beat*.15)-.5);
          f=1.-smoothstep(.018,.12+.056*high,x);
        }else if(mode<2.5){
          float r=length(p+vec2(.0,2.7));
          float x=abs(fract(r*.54-beat*.24)-.5);
          f=.2*(1.-smoothstep(.01,.31,x))+.64*(1.-smoothstep(.01,.037+.025*low,x));
        }
        gl_FragColor=vec4(mix(one,two,m),border*f*gain);
      }`
  })
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),mat)
  floor.position.set(0,.012,d*.5-6.21);floor.rotation.x=-Math.PI/2;floor.renderOrder=-2
  if(style.floor!==3)scene.add(floor)
  return (b,e,low,high,lift)=>{
    const u=mat.uniforms
    u.beat.value=b;u.low.value=low;u.high.value=high
    u.gain.value=(.21+.3*e+.25*lift)*(style.motion===2?.64:1)
  }
}
export function artistLights(style,colors,spotA,spotB,rim,beams,H){
  let tones=colors.map(n=>new T.Color(n)),palette=style.palette,brightness=1
  const v=style.vibe,speed=[1,.68,1.19,.48,1.16][v]*[1,1.27,.53][style.motion]
  const mood=[.93,.69,1.04,.75,.89][v]*(style.motion===2?.81:1)
  const down=new T.Vector3(0,-1,0),dir=new T.Vector3()
  function tint(c,phase){
    const q=((phase%1)+1)%1
    if(!style.palette)c.setHSL(q,.80,.61)
    else{
      const f=q*tones.length,j=Math.floor(f)
      c.copy(tones[j]).lerp(tones[(j+1)%tones.length],f-j)
    }
  }
  return (b,e,lo,hi,lift,id,change,soft)=>{
    if(style.palette!==palette){
      palette=style.palette;tones=palettes[palette][1].map(n=>new T.Color(n))
    }
    brightness+=((style.dimmer??100)*.01-brightness)*(soft?.025:.098)
    const time=b*speed
    const hue=(time*.009+id*.095+lift*.079+change*.147)%1
    const pulse=soft?.14:Math.exp(-5*(b%1)),dimmer=(.31+e*.66+pulse*.085+lift*.19)*mood*brightness
    tint(spotA.color,hue);tint(spotB.color,hue+.42);tint(rim.color,hue+.71)
    spotA.intensity=(54+32*lo)*dimmer;spotA.position.x=Math.sin(time*.25)*4
    spotB.intensity=(45+31*hi)*dimmer;spotB.position.z=Math.cos(time*.16)*4
    rim.intensity=.75+1.14*dimmer
    for(let i=0;i<beams.length;i++){
      const m=beams[i],k=i%2?1:-1,x=m.position.x,f=i/beams.length
      switch(style.beams){
        case 0: dir.set(Math.sin(i*2+time*.235)*(.91+e*4)-x*.58,-H+1,8+5*Math.sin(i*7+time*.173));break
        case 1: dir.set(x*(.72+.52*Math.cos(time*.21))+k*(.55+lo),-H+1,7+3.1*Math.cos(time*.13));break
        case 2: dir.set(4.1*Math.cos(f*6.28+time*.32)-x*.55,-H+1,8+5.7*Math.sin(f*6.28+time*.32));break
        case 3: dir.set(k*.32*e,-H+.4,2+.45*Math.sin(time*.14));break
        case 4: dir.set(-x*.28,-H+1,5+3*Math.sin(f+time*.089));break
      }
      m.scale.y=dir.length()
      m.scale.x=m.scale.z=style.beams===4?1.89:style.vibe===4?.53:.92
      m.quaternion.setFromUnitVectors(down,dir.normalize())
      tint(m.material.uniforms.tint.value,hue+f)
      m.material.uniforms.amount.value=(.264+.079*Math.cos(i+time*.37)+.066*hi+.08*lift)*dimmer*(style.beams===4?.61:1)
    }
  }
}
// The prism upgrade adds a pair of level towers and a short, opt-in burst
// of kinetic paper stars on the return of the low end.
export function prismShow(scene,rig,colors,width,height,seed,motion){
  const count=motion===2?34:91
  const shape=new T.Shape()
  for(let i=0;i<10;i++){
    const ang=i*Math.PI*.2,rad=i%2?.37:1
    if(!i)shape.moveTo(0,1);else shape.lineTo(Math.sin(ang)*rad,Math.cos(ang)*rad)
  }
  shape.closePath()
  const paint=new T.MeshBasicMaterial({side:T.DoubleSide})
  const stars=new T.InstancedMesh(new T.ShapeGeometry(shape),paint,count)
  stars.frustumCulled=false;stars.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const tones=colors.map(h=>new T.Color(h)),m=new T.Object3D()
  const pieces=Array.from({length:count},(_,i)=>{
    stars.setColorAt(i,tones[i%5])
    return {k:i%2?1:-1,g:3.556+5.01*seed(),speed:1.4+seed()*3.1,rot:seed()*8,vx:seed()*2.48,delay:seed()*.36,r:.028+seed()*.058}
  })
  stars.count=0;scene.add(stars)
  const bars=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),32)
  bars.frustumCulled=false;scene.add(bars)
  for(let k of [-1,1])rig.box(0x100f24,k*(width-1.567),height*.502,-8, .47,height*.69,.19)
  let age=10
  return (dt,b,e,lo,hi,lift,events)=>{
    if(events.some(v=>v.kind==='return'||v.kind==='mashup'||v.kind==='peak'))age=0
    age+=dt
    stars.count=age>4.1?0:count
    for(let i=0;i<stars.count;i++){
      const p=pieces[i],u=Math.max(0,age-p.delay)
      const y=1.46+p.g*u-4.905*u*u
      const r=u>0&&y>.037?p.r:0
      m.position.set(p.k*(width*.42-p.vx*u)+.16*Math.sin(p.rot+u*7),y,-6.68+p.speed*u)
      m.rotation.set(p.rot+u*5,p.rot+u*3.77,u*7.163)
      m.scale.setScalar(r);m.updateMatrix();stars.setMatrixAt(i,m.matrix)
    }
    if(stars.count)stars.instanceMatrix.needsUpdate=true
    m.rotation.set(0,0,0)
    for(let i=0;i<32;i++){
      const k=i%2?1:-1,j=i>>1
      const level=.12+e*.53+.42*(k<0?lo:hi)+.11*Math.sin(b*2)+lift*.37
      const power=level>j/16?1:.063
      m.position.set(k*(width-1.567),height*(.182+.0427*j),-7.885)
      m.scale.set(.36*power,height*.023,.028)
      m.updateMatrix();bars.setMatrixAt(i,m.matrix);bars.setColorAt(i,tones[Math.floor(j*5/16)])
    }
    bars.instanceMatrix.needsUpdate=true;bars.instanceColor.needsUpdate=true
  }
}
// A miniature record at the center of the circle. The soft-light setting
// keeps the cue static and the player's unlit floor remains completely dark.
export function circleLight(scene,style,colors){
  if(style.floor===3)return ()=>{}
  const mat=new T.ShaderMaterial({
    uniforms:{one:{value:new T.Color(colors[0])},two:{value:new T.Color(colors[1])},age:{value:0},alpha:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 p;void main(){p=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform vec3 one,two;uniform float age,alpha;
      float groove(float r,float offset,float w){return 1.-smoothstep(w,w+.019,abs(r-offset));}
      void main(){
        float r=length(p);
        float a=atan(p.y,p.x)+age*.31;
        float f=.22*(1.-smoothstep(.5,.99,r));
        f+=.79*groove(r,.771,.008)+.33*groove(r,.694,.003)+.52*groove(r,.263,.006);
        f+=.9*groove(r,.865,.022)*smoothstep(.31,.41,cos(24.*a));
        f+=.12*groove(r,.226,.221);
        vec3 c=mix(one,two,.5+.5*cos(a*2.));
        gl_FragColor=vec4(c,alpha*f);
      }`
  })
  const disc=new T.Mesh(new T.PlaneGeometry(1.95,1.95),mat)
  disc.rotation.x=-Math.PI/2;disc.renderOrder=-1;disc.visible=false
  scene.add(disc)
  return (circle,soft)=>{
    disc.visible=!!circle
    if(!circle)return
    disc.position.set(circle.x,.015,circle.z)
    mat.uniforms.age.value=soft?0:circle.age
    mat.uniforms.alpha.value=circle.fade*(soft?.49:.89)
  }
}
