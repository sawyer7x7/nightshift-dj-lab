import * as T from './vendor/three.module.min.js'
const {PI}=Math
// Flares and haze use one transparent draw. Sprites are built in view
// space so their size stays tied to the rig and depth still occludes them.
function haze(scene,sources){
  const quads=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const positions=[],dims=[],hues=[]
  for(const [x,y,z,w,h,phase,amount,kind] of sources){
    positions.push(x,y,z);dims.push(w,h);hues.push(phase,amount,kind)
  }
  quads.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(positions),3))
  quads.setAttribute('sizeXY',new T.InstancedBufferAttribute(new Float32Array(dims),2))
  quads.setAttribute('tone',new T.InstancedBufferAttribute(new Float32Array(hues),3))
  quads.instanceCount=sources.length
  const uniform={a:{value:new T.Color()},b:{value:new T.Color()},heat:{value:0},clock:{value:0},kick:{value:0},wash:{value:0}}
  const shader=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:uniform,
    vertexShader:`
      attribute vec3 anchor,tone;attribute vec2 sizeXY;
      uniform vec3 a,b;uniform float heat,clock,kick,wash;
      varying vec2 at;varying vec3 col;varying float amount,fog;
      void main(){
        vec3 center=anchor;
        float f=clock*.38+tone.x*27.7;
        if(tone.z>.5){
          center.x+=.49*sin(f)+.16*sin(2.713*f);
          center.y+=.151*cos(f*1.1)+.16*wash;
        }
        vec4 point=viewMatrix*vec4(center,1.);
        float depth=smoothstep(.86,3.3,-point.z);
        point.xy+=position.xy*sizeXY*(tone.z>.5?(1.+.11*sin(f*1.6)+.23*wash):(.84+.17*heat+.089*kick));
        gl_Position=projectionMatrix*point;
        at=position.xy*2.;col=mix(a,b,.5+.5*sin(tone.x*7.2+clock*.22));
        col=sqrt(col)*.92+.04;
        amount=depth*tone.y*(.57+.41*heat+.18*kick+.38*wash);
        fog=tone.z;
      }`,
    fragmentShader:`
      varying vec2 at;varying vec3 col;varying float amount,fog;
      void main(){
        float r=dot(at,at);
        float edge=max(0.,1.-r);
        float halo=edge*edge*edge;
        if(fog<.5){
          float side=1.-smoothstep(.0,.046,abs(at.y));
          float ray=side*pow(max(0.,1.-abs(at.x)),3.);
          halo=.93*exp(-r*140.)+.234*exp(-r*12.)+.076*halo+.133*ray;
        }
        gl_FragColor=vec4(col,halo*amount);
      }`})
  const layer=new T.Mesh(quads,shader)
  layer.frustumCulled=false;layer.renderOrder=3;scene.add(layer)
  return (time,lo,e,accent,one,two)=>{
    uniform.a.value.copy(one);uniform.b.value.copy(two)
    uniform.clock.value=time;uniform.heat.value=e;uniform.kick.value=lo;uniform.wash.value=accent
  }
}
export function stageWings(scene,rig,W,H,sw,id,beams,one,two,random){
  const {box,shape,neon}=rig
  const festival=id===4,open=[2,3,5].includes(id),pub=id===0
  const ink=0x13131f,steel=0x515466,black=0x0c0b18
  const effects=[]
  for(let j=0;j<beams.length;j++){
    const {x,y,z}=beams[j].position
    effects.push([x,y,z+.112,pub?1.35:2.41,pub?.96:1.65,j/beams.length,open?.69:.94,0])
  }
  const n=pub?6:festival?14:10
  for(let j=0;j<n;j++){
    const x=(j/(n-1)*2-1)*(W-.63),f=.77+random()*.5
    effects.push([x,1.06+random()*.42,-6.61+random()*.13,3.7*f,.989*f,random(),open?.068:.121,1])
  }
  // Backcloth, front riser, truss braces and step lights.
  if(!pub){
    for(let k=0;k<12;k++){
      const side=k%2?1:-1,x=side*(sw*.5+(k>>1)*.165+.051)
      box(k%4<2?ink:0x242235,x,H*.513,-10.12,.231,H*.89,.27,side*.24)
    }
  }
  box(black,0,H*.091,-9.642,sw,H*.171,.134)
  for(const side of [-1,1]){
    const cx=(W-.175)*side
    for(let j=0;j<5;j++){
      box(j%2?black:ink,side*W*(.1+j*.2),.406,-6.417,W*.195,.642,.068)
      neon(j%2?one:two,side*W*(.1+j*.2),.137,-6.377,W*.146,.024,.017)
    }
    for(let j=0;j<6;j++){
      box(ink,side*(2.05+j*.039),.958,-7.61+j*.033,.386,.18,.31,-.218*side)
    }
    if(!pub){
      const start=sw*.5+.29,span=W-.97-start
      if(span>.24)for(let j=0;j<3;j++){
        const x=side*(start+span*j*.39)
        box(ink,x,H*.596,-9.812,.13,H*.56,.12)
        neon(j%2?two:one,x,H*.66,-9.737,.044,H*(.22+.073*j),.021)
      }
    }
    for(let j=0;j<4;j++){
      const x=side*(1.84+(W-2.34)*j/3)
      const c=j%2?two:one
      box(black,x,.94,-7.15,.289,.216,.329,0,-.416)
      shape('disc',steel,x,1.061,-7.016,.129,.062,.129,0,PI*.25)
      shape('disc',c,x,1.082,-6.989,.101,.062,.101,0,PI*.25,0,true)
      effects.push([x,1.136,-6.87,1.63,1.43,(side+1)*.53+j*.16,.63,0])
    }
    if(festival){
      const x=side*11.48
      box(black,x,4.521,-8.122,3.81,7.97,.171,-side*.24)
      for(let i=0;i<3;i++){
        const low=6.43+i*.259
        box(ink,side*low,2.355,-8.5,.19,3.412,.19)
      }
      const y=H*.932
      for(let j=0;j<10;j++){
        const x=side*(j+.38)*W/10
        box(steel,x,H+.309,-8.375,.053,1.02,.052,0,0,j%2?.963:-.963)
        neon(j%2?two:one,x,H+.518,-8.248,W*.078,.061,.042)
      }
      box(black,cx,y,-7.938,.401,1.279,.543)
    }
  }
  if(festival)for(let k=0;k<2;k++)neon(k?two:one,0,H+.55+k*.095,-8.288,2*W,.026,.044)
  return haze(scene,effects)
}
