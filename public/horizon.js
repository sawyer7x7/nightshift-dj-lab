import * as T from './vendor/three.module.min.js'
const {sin,cos,PI}=Math
const tau=PI*2
// A small palette ramp and quantized cloud shapes keep the sky in the
// same visual language as the faceted people. World space stops the sky
// from sliding when the booth camera looks back over the audience.
const skyPixel=`
varying vec3 dir;
uniform vec3 zenith,horizon;
uniform float dusk,clock,gain,sea,luna;
float hash(vec2 p){
  vec3 h=fract(vec3(p.xyx)*vec3(.1367,.1821,.1353));
  h+=dot(h,h.yzx+28.78);return fract((h.x+h.y)*h.z);
}
float cloud(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
void main(){
  vec3 n=normalize(dir);
  float height=smoothstep(-.07,.52,n.y);
  vec3 col=mix(horizon,zenith,height);
  vec2 p=n.xz/(1.+max(-.3,n.y));
  vec2 cell=p*176.3;
  float chance=hash(floor(cell));
  float star=smoothstep(.958,1.,chance)*(1.-smoothstep(.0,.21,length(fract(cell)-.5)));
  float radiance=.54+.31*sin(clock*.73+chance*897.2);
  col+=vec3(.72,.85,1.)*star*radiance*smoothstep(.042,.32,n.y)*(1.-.63*dusk);
  float glow=sin(8.*p.x+6.*p.y+clock*.016)*.071+sin(13.*p.x+clock*.023)*.032;
  float ribbon=n.y-.28-glow;
  float haze=exp(-abs(ribbon)*13.8)*(1.-dusk);
  col+=haze*mix(vec3(.008,.035,.111),vec3(.15,.017,.113),.5+.5*sin(16.*p.x+clock*.117))*(.63+.47*gain);
  float h=n.y+.036*sin(7.2*p.x+clock*.015);
  vec2 uv=vec2(p.x*8.+p.y*3.+clock*.017,h*26.);
  float depth=cloud(uv)*.63+cloud(uv*vec2(2.7,1.93))*.28+.09*cloud(uv*4.);
  float bank=smoothstep(.47,.75,depth)*smoothstep(.005,.14,h)*(1.-smoothstep(.2,.41,h));
  bank=floor(bank*6.)/6.;
  vec3 sunDir=normalize(mix(vec3(-.63,.21,-1.),vec3(.65,.286,-1.),luna));
  float sun=distance(n,sunDir);
  vec3 warmth=mix(vec3(1.,.50,.16),vec3(.226,.392,.64),luna);
  col+=warmth*(.024+.027*sea)/max(.043,sun);
  float radius=mix(.083,.054,luna);
  float stripes=smoothstep(.0,.002,abs(fract(n.y*76.)-.5)-.065);
  float disk=(1.-smoothstep(radius-.0012,radius+.0012,sun))*mix(1.,stripes,sea*(1.-smoothstep(.13,.198,n.y)));
  col=mix(col,mix(vec3(1.,.911,.423),vec3(.746,.929,1.),luna),disk);
  col=mix(col,mix(vec3(.161,.044,.159),vec3(.019,.028,.108),luna),bank*.51);
  col+=bank*(1.-smoothstep(.025,.198,h))*warmth*.28;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`
const seaPixel=`
varying vec3 pos;
uniform float clock,gain;
void main(){
  float away=-pos.z-12.5;
  vec2 p=pos.xz;
  float wave=p.y*5.81+sin(1.13*p.x+clock*.47)*.93+sin(p.x*1.713+p.y*.319+clock*.74);
  float foam=sin(wave-clock*.88)+sin(.752*p.x-p.y*4.5+clock*.63)*.63+cos(p.x*4.42+p.y*1.565+clock*.57)*.217;
  float fog=smoothstep(0.,41.,away);
  vec3 deep=mix(vec3(.014,.198,.221),vec3(.081,.072,.202),smoothstep(.44,7.,away));
  vec3 col=mix(deep,vec3(.412,.164,.296),fog);
  float ridge=smoothstep(.78+fog*.23,1.09+fog*.23,foam);
  col+=mix(vec3(.072,.292,.301),vec3(.41,.201,.183),fog)*ridge*.67;
  vec3 ray=normalize(pos-cameraPosition);
  float dusk=abs(ray.x-.63*ray.z+.041*sin(p.y*8.3+clock*.59));
  float sunlight=exp(-dusk*13.);
  col+=vec3(.93,.36,.11)*sunlight*(.12+.68*smoothstep(.28,1.,foam)+.095*gain);
  col+=vec3(.312,.513,.618)*(1.-smoothstep(0.,1.24,away))*smoothstep(-.074,.074,sin(away*5.37+p.x*.584+clock*1.35));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`
function ridge(scene,r,offset,height,color,sea){
  const vertices=[],colors=[],ink=new T.Color(color),peak=new T.Color(sea?0xe58488:0xaf5a91)
  function column(i,y,m){
    const x=i*1.67,z=offset+sin(i*.572)*1.04
    const c=ink.clone().lerp(peak,m)
    vertices.push(x,y,z);colors.push(c.r,c.g,c.b)
  }
  let prev=0
  for(let j=-42;j<43;j++){
    let h=(.53+.204*cos(j*.51)+.126*sin(j*.342)+.22*r())*height
    if(sea)h*=Math.max(0,Math.min(1,(Math.abs(j)-4)*.23))*Math.max(0,Math.min(1,(Math.abs(j+29)-6)*.28))
    else h+=3.15
    column(j-1,-2,0);column(j-1,prev,.028);column(j,h,.034)
    column(j-1,-2,0);column(j,h,.027);column(j,-2,0)
    prev=h
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,fog:false})))
}
export function summerSky(scene,rig,id,r){
  const beach=id===2,park=id===3,festival=id===4,roof=id===5
  const dusk=beach||park||roof,clock={value:0},gain={value:.1}
  const sky=new T.Mesh(new T.SphereGeometry(86,36,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{
      zenith:{value:new T.Color([0,0,0x542270,0x254d80,0x080827,0x22114c,0,0x0d0e38][id])},
      horizon:{value:new T.Color([0,0,0xff935c,0xffa586,0x722070,0xee635d,0,0x934d81][id])},
      clock,gain,dusk:{value:+dusk},sea:{value:+beach},luna:{value:+!dusk}
    },
    vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:skyPixel
  }))
  scene.add(sky)
  if(beach){
    const tide=new T.Mesh(new T.PlaneGeometry(140,59),new T.ShaderMaterial({
      uniforms:{clock,gain},vertexShader:'varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}',fragmentShader:seaPixel
    }))
    tide.position.set(0,.045,-42);tide.rotation.x=-PI/2;scene.add(tide)
    ridge(scene,r,-54,5.22,0x763d62,true)
    ridge(scene,r,-36,3.74,0x462641,true)
    for(const sign of [-1,1])for(let i=0;i<27;i++){
      const x=sign*(13+r()*23)
      rig.neon(i%6?0xffb97d:0xe77a94,x,.16+r()*.54,-33.7,.081,.097,.095)
    }
    for(const side of [-1,1])for(let i=0;i<23;i++){
      const x=side*(6.32+r()*9),z=-12.71+r()*7.8
      rig.shape('rock',i%3===0?0x695269:0x864e58,x,.091,z,.11+r()*.43,.076+r()*.26,.12+r()*.37,r()*6.2)
    }
  }else{
    ridge(scene,r,-47,roof?7.6:park?9:festival?12:14,roof?0x5a365e:0x431d54,false)
    ridge(scene,r,-33,roof?3.55:park?4:festival?6:8,roof?0x392447:0x25163d,false)
  }
  return (time,e)=>{clock.value=time;gain.value=e}
}
export function palmTree({shape},x,h,z,seed){
  const x0=x-h*.065
  shape('cyl',0x593240,x,h/2,z,.141,h,.156,0,0,.13)
  for(let j=1;j<9;j++)shape('cyl',0x6f3a44,x+h*(.5-j/9)*.13,h*j/9,z,.164,.091,.169,0,0,.13)
  for(let i=0;i<9;i++){
    const a=i*tau/9+.37*seed,dx=sin(a),dz=cos(a),reach=1+.24*cos(i*7.1+seed)
    const pitch=.42+.23*sin(i*3.1+seed),c=i%2?0x124347:0x235641
    for(let j=0;j<3;j++){
      const u=j*.866+.398,y=h+u*pitch-u*u*.244
      shape('rock',c,x0+dx*u*reach,y,z+dz*u*reach,(j===2?.219:.37)*reach,.093,.743*reach,a,-pitch+.452*u)
    }
    if(i%2)shape('rock',0x844638,x0+dx*.253,h-.11,z+dz*.253,.153,.202,.155)
  }
}
