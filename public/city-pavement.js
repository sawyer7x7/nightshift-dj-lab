import * as T from './vendor/three.module.min.js'
import {random} from './audience.js'

const near=['#302336','#14233a','#6c4250','#211939']
const far=['#443b55','#34495f','#a96654','#40375f']
const bright=['#fcab65','#a2e0ff','#ffeac5','#d7a2ff']
function tiles(g,w,h,id){
  const r=random(309+id),unit=w/50
  const band=(c,z,d)=>{g.fillStyle=c;g.fillRect(0,h*.31+unit*z,w,d*unit)}
  g.fillStyle=near[id];g.fillRect(0,0,w,h)
  const wood=id===2,slab=unit*(wood?.35:.94)
  for(let row=-1;row<h/slab;row++){
    for(let j=-1;j<65;j++){
      const x=slab*(j+.5*(row%2))*(wood?6:1.14),y=slab*row
      g.fillStyle=far[id]+(43+Math.floor(211*r())).toString(16)
      g.fillRect(x,y,slab*(wood?6:1.14)-.94,slab-1)
      g.fillStyle='#debcff1a';g.fillRect(x,y,slab*.96,.92)
      if(wood)for(let k=0;k<4;k++)g.fillRect(x+r()*slab*3.6,y+r()*slab,slab*r()*1.93,.71)
    }
  }
  if(!wood){
    band(near[id]+'a8',.91,2.56)
    band('#14132a',.87,.049);band('#111227',3.49,.053)
    for(let x=0;x<w;x+=unit*.57){
      g.fillStyle='#a6afcf44';g.fillRect(x,h*.31+unit*1.014,unit*.28,unit*.05)
      g.fillRect(x,h*.31+unit*3.357,unit*.28,unit*.05)
    }
    for(let j=0;j<5;j++){
      const start=w*.5+(j-2)*7.8*unit
      for(let k=-2;k<3;k++){
        g.fillStyle=bright[id]+'3a';g.fillRect(start+k*.415*unit-unit*.118,h*.31+unit*1.2,.23*unit,1.98*unit)
      }
    }
  }
  band('#131226',4.016,.097);band(bright[id]+'97',4.136,.039)
  band(near[id],4.73,6)
  for(let j=0;j<5;j++)for(let side of [-1,1]){
    const x=w/2+(j-2)*7.8*unit+side*2*unit
    const y=h*.31-unit*2.3
    const tint=g.createRadialGradient(x,y,.03,x,y,unit*3.4)
    tint.addColorStop(0,bright[id]+'af');tint.addColorStop(.78,bright[id]+'14');tint.addColorStop(1,bright[id]+'00')
    g.fillStyle=tint;g.fillRect(x-unit*3.4,0,unit*6.8,h)
  }
  for(let i=0;i<32000;i++){
    g.fillStyle=i%2?'#02092f52':'#feeacd2b'
    g.fillRect(r()*w,r()*h,r()*3.5,r()*1.4)
  }
}
// A small mirrored pass gives moving feet, signs and train lights their
// own reflection. Resolve the glossy layer in linear light on the paving.
export function ground(rig,id){
  // Keep the shop-front UVs fixed. The wide portrait camera also sees a
  // second strip in front of the walkable curb.
  const surface=rig.surface(0,-.003,8.28,50,24,2048,492,(g,w,h)=>tiles(g,w,h,id))
  const {m,tex}=surface
  m.rotation.x=-Math.PI/2;m.material.dispose()
  tex.magFilter=T.LinearFilter;tex.wrapT=T.MirroredRepeatWrapping
  const mirror=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(352,210,{depthBuffer:true})
  const uniforms={road:{value:tex},puddle:{value:target.texture},amount:{value:[.44,.52,.18,.39][id]}}
  m.material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 st;
      varying vec4 clip;
      void main(){
        st=vec2(uv.x,uv.y*2.-1.);clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec4 clip;
      uniform sampler2D road;
      uniform sampler2D puddle;
      uniform float amount;
      float hash(vec2 a){return fract(sin(dot(a,vec2(29.679,57.301)))*734.17);}
      void main(){
        vec3 asphalt=texture2D(road,st).rgb;
        vec2 pos=clip.xy/clip.w*.5+.5;
        pos.y=1.-pos.y;
        vec2 q=st*vec2(571.,644.);
        vec2 a=floor(q);
        float noise=hash(a);
        float wet=max(.01,.64*noise+.56*hash(floor(q*.16))+.16*sin(q.x*.37)*sin(q.y*.087));
        float n=hash(floor(q*vec2(2.3,1.2)))-.5;
        pos+=vec2(n*.014,(noise-.5)*.039);
        vec3 lights=texture2D(puddle,pos).rgb*.42;
        lights+=texture2D(puddle,pos+vec2(.002,.018)).rgb*.29;
        lights+=texture2D(puddle,pos-vec2(.002,.016)).rgb*.29;
        vec3 result=asphalt*(.76+noise*.39)+sqrt(lights)*amount*wet*.55;
        gl_FragColor=vec4(result,1.);
        #include <colorspace_fragment>
      }`
  })
  function reflect(renderer,camera,look){
    const width=Math.max(128,Math.round(renderer.domElement.width*.39))
    const height=Math.max(96,Math.round(renderer.domElement.height*.39))
    if(width!==target.width||height!==target.height)target.setSize(width,height)
    mirror.copy(camera);mirror.position.y*=-1;mirror.lookAt(look.x,-look.y,look.z)
    m.visible=false
    try{
      renderer.setRenderTarget(target)
      renderer.render(rig.scene,mirror)
    }finally{
      renderer.setRenderTarget(null);m.visible=true
    }
  }
  return {reflect,dispose:()=>target.dispose()}
}
