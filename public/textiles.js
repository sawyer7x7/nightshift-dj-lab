import {shirtVertex,shirtPosition,shirtNormal} from './spine.js'
import * as T from './vendor/three.module.min.js'

// Print directly into the cloth material, so the design is wrapped around a
// dancer, follows their spine and covers the back when the camera is at stage.
export function printedCloth(geo,source,count){
  const ink=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('printSetting',ink)
  for(const key of ['lowerSpine','spineOffset'])geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage))
  const mat=source.clone()
  mat.customProgramCacheKey=()=> 'nightshift-fabrics-2'
  mat.onBeforeCompile=shader=>{
    source.onBeforeCompile(shader)
    const vary='varying vec3 clothFit; varying vec4 clothInk;\n'
    shader.vertexShader=shirtVertex+'attribute vec4 printSetting;\n'+vary+shader.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+shirtNormal)
      .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${shirtPosition}
      clothFit=position;
      clothInk=printSetting;
    `)
    shader.fragmentShader=vary+clothPattern+'\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.rgb=nsCloth(diffuseColor.rgb,clothFit,clothInk);
    `)
  }
  return [geo,count,mat]
}
export function writePrint(vest,p,rig,hem=0){
  const a=vest.geometry.attributes
  const q=rig?.between,v=rig?.pivot
  a.lowerSpine.setXYZW(vest.count,q?.x??0,q?.y??0,q?.z??0,q?.w??1)
  const scale=p.s??1
  a.spineOffset.setXYZW(vest.count,(v?.x||0)*scale,(v?.y||0)*scale,(v?.z||0)*scale,hem*scale)
  const c=p.thread??=new T.Color(p.shirt===p.accent?0xfff0bc:p.accent)
  vest.geometry.attributes.printSetting.setXYZW(vest.count,c.r,c.g,c.b,p.look.fabric||0)
}
export function finishCloth(vest){
  if(!vest.count)return
  for(const k of ['printSetting','lowerSpine','spineOffset']){
    const a=vest.geometry.attributes[k]
    a.clearUpdateRanges();a.addUpdateRange(0,vest.count*4);a.needsUpdate=true
  }
}
const clothPattern=`
float nsThread(float t,float width,float aa){return 1.-smoothstep(width-aa,width+aa,abs(t));}
vec3 nsCloth(vec3 base,vec3 pos,vec4 ink){
  vec2 p=vec2(pos.x*.47,pos.y-.48);
  float aa=clamp(max(fwidth(p.x),fwidth(p.y))*.59,.0007,.064);
  float n=ink.w;
  vec3 trim=ink.rgb;
  float brim=smoothstep(.38,.56,abs(pos.z));
  float neck=1.-smoothstep(.01,.28,length(vec2(p.x,p.y-.516)));
  vec3 c=base*(1.-.19*neck);
  if(n<.5)return c;
  if(n<1.5){
    float line=abs(fract((p.x+.012*sin(p.y*5.))/.089)-.5);
    c=mix(c,trim,.56*nsThread(line*.089,.0051,aa));
  }else if(n<2.5){
    vec2 q=sin(3.141593*p*6.1+vec2(.5,0.));
    c=mix(c,trim,.88*smoothstep(-aa*13.,aa*13.,q.x*q.y));
  }else if(n<3.5){
    float h=p.y+.116*sin(p.x*6.-.52)+.074*cos(p.y*6.+p.x*2.);
    float strip=fract((h+.47)*5.);
    c=mix(c,trim,.79*nsThread((strip-.5)*.2,.028,aa));
    c=mix(c,vec3(.94,.71,.48),.83*nsThread((strip-.23)*.2,.0065,aa));
  }else if(n<4.5){
    // A striped sunset with a reflection on the water.
    float h=p.y+.071;
    float sun=length(vec2(p.x,h-.174));
    float ridge=.041*sin(p.x*18.)+.013*cos(p.x*46.);
    float edge=smoothstep(-aa,aa,h-ridge);
    vec3 sky=mix(vec3(.89,.082,.195),c,smoothstep(-.015,.46,h));
    float stripe=nsThread((fract(h*22.)-.5)/22.,.0157,aa);
    vec3 warm=mix(trim,vec3(1.,.785,.246),smoothstep(.04,.4,h));
    sky=mix(sky,warm,(1.-smoothstep(.239-aa,.239+aa,sun))*max(stripe,smoothstep(.16,.26,h)));
    vec3 sea=mix(c*.55,trim,.64*stripe*(1.-smoothstep(0.,.28,abs(p.x+.04*sin(h*12.))))*smoothstep(-.47,-.01,h));
    c=mix(c,mix(sea,sky,edge),brim);
  }else if(n<5.5){
    vec2 q=floor((p+.27)*7.);
    float r=fract(sin(dot(q,vec2(13.949,93.23)))*4867.);
    vec2 uv=(fract((p+.27)*7.)-.5)/7.;
    float crossLight=abs(uv.x)*abs(uv.y)*40.+.19*length(uv);
    float spark=nsThread(crossLight,.006+step(.78,r)*.006,aa);
    c=mix(c,mix(trim,vec3(.95,.84,.57),r),spark*step(.22,r));
    vec2 v=mat2(.9239,.3827,-.3827,.9239)*vec2(p.x,p.y-.037);
    float ring=nsThread(length(vec2(v.x,.0+v.y*3.6))-.389,.016,aa*2.);
    float planet=length(v);
    float edge=1.-smoothstep(.171-aa,.171+aa,planet);
    c=mix(c,trim,.91*edge*brim);
    c=mix(c,vec3(1.,.77,.34),ring*(1.-edge*step(0.,v.y))*brim);
  }else if(n<6.5){
    vec2 tile=vec2(p.x*9.,p.y*11.);
    vec2 uv=fract(tile)-.5;
    float flip=.5+.5*sin(dot(floor(tile),vec2(2.11,5.2)));
    float plane=smoothstep(.14,.92,flip);
    float light=smoothstep(.65,1.,sin(dot(floor(tile),vec2(.79,.681))));
    c=mix(c,mix(mix(c*.65,trim,plane),vec3(.91,.88,.83),light*.69),
      nsThread(max(abs(uv.x),abs(uv.y)),.435,aa*8.));
  }else if(n<7.5){
    vec2 d=p-vec2(-.086,.062);
    float r=length(d);
    float q=atan(d.y,d.x)+6.6*r;
    float swirls=.5+.5*sin(5.*q+sin(q*6.)*.56+sin(38.*r)*.62);
    c=mix(c,trim,smoothstep(.18,.94,swirls));
    c=mix(c,vec3(.68,.59,.36),.44*nsThread(swirls-.49,.087,aa*3.));
  }else{
    float h=p.y+.15*sin(5.2*p.x+1.83)+.126*cos(7.*p.y*p.x);
    float band=nsThread(h,.143,aa);
    float phase=floor((h+.143)*24.)*.874;
    vec3 spectrum=.13+.87*pow(.5+.5*cos(vec3(phase)+vec3(.3,4.4,2.23)),vec3(1.85));
    c=mix(c,spectrum,band);
    c=mix(c,trim,nsThread(abs(h)-.178,.009,aa));
  }
  // Keep distant prints legible without crawling sub-pixel grid lines.
  return mix(c,base,smoothstep(.023,.071,aa)*.77);
}
`
