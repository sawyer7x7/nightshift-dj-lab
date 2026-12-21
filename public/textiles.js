import {shirtVertex,shirtPosition,shirtNormal} from './spine.js'
import * as T from './vendor/three.module.min.js'

// Print directly into the cloth material, so the design is wrapped around a
// dancer, follows their spine and covers the back when the camera is at stage.
export function printedCloth(geo,source,count){
  const ink=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('printSetting',ink)
  geo.setAttribute('garment',new T.InstancedBufferAttribute(new Uint8Array(count),1).setUsage(T.DynamicDrawUsage))
  for(const key of ['lowerSpine','spineOffset'])geo.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage))
  const mat=source.clone()
  mat.customProgramCacheKey=()=> 'nightshift-fabrics-4'
  mat.onBeforeCompile=shader=>{
    source.onBeforeCompile(shader)
    const vary='varying vec4 clothFit; varying vec4 clothInk;\n'
    shader.vertexShader=shirtVertex+'attribute vec4 printSetting; attribute float garment;\n'+vary+shader.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+shirtNormal)
      .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${shirtPosition}
      clothFit=vec4(position,garment);
      clothInk=printSetting;
    `)
    shader.fragmentShader=vary+clothPattern+'\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 printed=nsCloth(diffuseColor.rgb,clothFit.xyz,clothInk);
      diffuseColor.rgb=nsTailor(printed,clothFit,clothInk.rgb);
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
  a.printSetting.setXYZW(vest.count,c.r,c.g,c.b,p.look.fabric||0)
  // Five low bits identify the cut. The remaining three select its badge.
  a.garment.setX(vest.count,(p.look.outfit||0)+32*(p.look.logo||0))
}
export function finishCloth(vest){
  if(!vest.count)return
  for(const k of ['printSetting','lowerSpine','spineOffset','garment']){
    const a=vest.geometry.attributes[k]
    a.clearUpdateRanges();a.addUpdateRange(0,vest.count*a.itemSize);a.needsUpdate=true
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
  }else if(n<8.5){
    float h=p.y+.15*sin(5.2*p.x+1.83)+.126*cos(7.*p.y*p.x);
    float band=nsThread(h,.143,aa);
    float phase=floor((h+.143)*24.)*.874;
    vec3 spectrum=.13+.87*pow(.5+.5*cos(vec3(phase)+vec3(.3,4.4,2.23)),vec3(1.85));
    c=mix(c,spectrum,band);
    c=mix(c,trim,nsThread(abs(h)-.178,.009,aa));
  }else if(n<9.5){
    vec2 stripe=abs(fract(p*4.5+.5)-.5)/4.5;
    float weft=nsThread(stripe.x,.045,aa)+nsThread(stripe.y,.045,aa);
    c=mix(c,trim,weft*.34);
    c*=1.-.35*nsThread(min(stripe.x,stripe.y)-.065,.009,aa);
    c+=vec3(.106,.091,.071)*nsThread(min(stripe.x,stripe.y),.003,aa);
  }else if(n<10.5){
    vec2 q=floor(p*58.);
    float grain=fract(sin(dot(q,vec2(17.16,38.31)))*702.1);
    float wear=.5+.19*sin(p.x*18.+sin(p.y*14.))+.21*grain+.1*sin(147.*p.y);
    c=c*(.67+.55*wear)+vec3(.065,.061,.053)*wear*wear;
    float seam=nsThread(abs(p.x)-.36,.01,aa)+nsThread(p.y-.27,.008,aa);
    c+=vec3(.083,.07,.057)*seam;
  }else{
    // Work jacket yoke, double-stitched patch pockets and a woven tab.
    vec2 q=abs(vec2(abs(p.x)-.197,p.y-.04));
    float pocket=max(q.x-.103,q.y-.129);
    c*=1.-.29*(1.-smoothstep(-aa,aa,pocket))*step(.01,-pos.z);
    float sew=nsThread(pocket,.005,aa)*step(.01,-pos.z)+nsThread(p.y-.237,.0045,aa);
    c=mix(c,trim,.44*sew);
    c=mix(c,vec3(.52,.18,.092),nsThread(p.x-.246,.042,aa)*nsThread(p.y-.083,.021,aa)*step(.01,-pos.z));
  }
  // Keep distant prints legible without crawling sub-pixel grid lines.
  return mix(c,base,smoothstep(.023,.071,aa)*.77);
}
// Cut trims in the same undeformed coordinates as the fabric. Flat meshes
// here would sink into the rib cage or float in space on a twisting step.
vec3 nsTailor(vec3 c,vec4 fit,vec3 trim){
  float x=fit.x*.47,y=fit.y,u=abs(x);
  float aa=clamp(max(fwidth(x),fwidth(y))*.55,.001,.085);
  float focus=1.-smoothstep(.019,.067,aa);
  int code=int(fit.w+.5),cut=code%32,badge=code/32;
  if(cut>7||aa>=.067)return c;
  vec3 dye=mix(trim,c,.18);
  vec3 ecru=vec3(.69,.60,.46);
  vec3 a=c;
  bool jacket=cut==1||cut==3||cut==4||cut==5;
  float hem=nsThread(y-.033,.058,aa);
  if(jacket){
    a*=1.-.34*hem;
    a=mix(a,dye,nsThread(y-.092,.009,aa)*.68);
    if(cut==3)a=mix(a,ecru,nsThread(y-.048,.008,aa)*.74);
  }
  if(fit.z<0.){
    if(jacket){
      float seam=cut==4?.131+.097*smoothstep(.52,1.,y):.0;
      if(cut==4)a=mix(a,dye,1.-smoothstep(seam-aa,seam+aa,u));
      float line=u-seam;
      a*=1.-.67*nsThread(line,.021,aa);
      a=mix(a,ecru,nsThread(line,.003,aa)*.53);
      // Pockets, piping and a left chest patch.
      float lip=y-.216+.39*(u-.273);
      float width=nsThread(u-.282,.088,aa);
      a=mix(a,dye,nsThread(lip,.022,aa)*width);
      a*=1.-.68*nsThread(lip+.02,.009,aa)*width;
      if(cut==1||cut==3){
        float shoulder=y-.932+.35*(u-.187);
        a=mix(a,dye,nsThread(shoulder,.023,aa)*smoothstep(.16,.31,u));
        a=mix(a,ecru,nsThread(shoulder-.04,.006,aa)*smoothstep(.16,.31,u)*.6);
      }
      if(cut==3){
        vec2 p=vec2(x-.213,y-.685);
        float crest=length(p);
        a=mix(a,dye,nsThread(crest,.089,aa));
        float stitch=nsThread(crest-.092,.008,aa);
        float n=min(abs(abs(p.x)-.034),.64*abs(p.x-.689*p.y));
        float glyph=nsThread(n,.009,aa)*nsThread(p.y,.05,aa)*nsThread(p.x,.042,aa);
        a=mix(a,ecru,.89*max(stitch,glyph));
      }else if(cut==5){
        float pouch=max(abs(y-.241)-.13,u-.335+.56*max(y-.212,0.));
        a*=1.-.24*nsThread(pouch,.009,aa);
      }
    }else if(cut==0||cut==6){
      a=mix(a,dye,nsThread(y-.699,.063,aa)*nsThread(u,.217,aa));
      a=mix(a,ecru,.78*nsThread(y-.586,.009,aa)*nsThread(u,.135,aa));
    }else{
      a=mix(a,dye,nsThread(y-.552-.47*u,.044,aa));
    }
    if(badge>0){
      vec2 b=vec2(-x-(jacket?.202:0.),y-(jacket?.67:.455));
      float mark=0.;
      if(badge==1)mark=nsThread(abs(b.x-.32*b.y)-.044,.021,aa)*nsThread(b.y,.093,aa);
      if(badge==2){
        float r=length(b);
        mark=nsThread(r,.059,aa)+nsThread(r-.092,.016,aa)*smoothstep(-.15,.3,cos(9.*atan(b.y,b.x)));
      }
      if(badge==3)mark=nsThread(b.x-.57*b.y+.034*sign(b.y),.032,aa)*nsThread(b.y,.112,aa);
      if(badge==4){
        float plate=nsThread(b.x,.14,aa)*nsThread(b.y,.056,aa);
        a=mix(a,vec3(.015,.012,.022),.88*plate);
        mark=plate*max(nsThread(b.y,.009,aa),nsThread(b.x-.05,.017,aa)*nsThread(b.y,.039,aa));
      }
      if(badge==5)mark=nsThread(length(vec2(b.x,1.13*b.y-.76*abs(b.x)+.026)),.09,aa);
      a=mix(a,mix(dye,ecru,.36),mark);
    }
  }else if(cut==3||cut==7){
    a=mix(a,dye,nsThread(u-.099,.048,aa)*nsThread(y-.608,.171,aa));
  }else if(cut==0||cut==5){
    a=mix(a,dye,nsThread(length(vec2(x,y-.623))-.143,.017,aa));
  }else if(cut==1||cut==4){
    a=mix(a,dye,nsThread(y-.752,.041,aa)*nsThread(u,.359,aa));
  }
  return mix(c,a,focus);
}
`
