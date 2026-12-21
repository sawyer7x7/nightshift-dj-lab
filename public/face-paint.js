import {liners,lips} from './look.js'
import * as T from './vendor/three.module.min.js'

// Parametric illustration on the low-poly head. Skin, eyelids and the lip
// line share the same surface as the jaw at every camera angle. Dynamic
// values follow the visible order of the instance matrices, including cuts.
const iris=[0x805237,0x458294,0xa5bdbe,0x669261,0x8962af,0xbe883c].map(c=>new T.Color(c))
const vectors=['featuresEye','featuresBrow','featuresLook','featuresVoice','featuresPigment']
const vertex=vectors.map(k=>'attribute vec4 '+k+';').join('\n')
const vary='varying vec3 vMaskPos;\n'+vectors.map(k=>'varying vec4 v'+k+';').join('\n')
const fill=vectors.map(k=>'v'+k+'='+k+';').join('\n')

export function paintedHeads(g,count){
  g.paint=vectors.map(k=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
    g.setAttribute(k,a);return a
  })
}

export function paintFace(mesh,p,out,mood){
  const i=mesh.count,attrs=mesh.geometry.paint
  const [d,w,h,tilt]=p.socket,[amount,arch,tail,drift]=p.brow
  const look=p.look,color=iris[look.iris]||iris[0]
  attrs[0].setXYZW(i,d,w,h*out.aperture,tilt)
  attrs[1].setXYZW(i,amount,arch,tail,drift)
  attrs[2].setXYZW(i,out.lookX,out.lookY,out.browLift,out.browTilt)
  attrs[3].setXYZW(i,mood.smile,out.mouth,out.vowel,(look.detail||0)+8*(look.lip||0))
  attrs[4].setXYZW(i,color.r,color.g,color.b,(look.beard||0)+8*(look.liner||0))
}

export function uploadFaces(mesh){
  if(!mesh.count)return
  for(const attr of mesh.geometry.paint){
    attr.clearUpdateRanges();attr.addUpdateRange(0,mesh.count*4);attr.needsUpdate=true
  }
}
export function faceProgram(shader){
  shader.vertexShader=vertex+'\n'+vary+'\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vMaskPos=vec3(position.x*0.122,position.y,position.z);
    ${fill}
    transformed.y-=max(featuresVoice.y-0.18,0.0)*0.011*(1.0-smoothstep(-0.139,-0.066,position.y));
    #include <project_vertex>
  `)
  shader.fragmentShader=vary+'\n'+paintLibrary+'\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec4 illustration = drawFeatures(diffuseColor.rgb);
    diffuseColor.rgb=illustration.rgb;
    totalEmissiveRadiance+=vec3(0.74,0.87,0.91)*illustration.a;
  `)
}

function tintTable(list){
  return list.slice(1).map(([,color],i)=>{
    const v=new T.Color(color)
    return 'if(n<'+(i+1.5)+')return vec3('+[v.r,v.g,v.b].map(a=>a.toFixed(5)).join(',')+');'
  }).join('\n')+'\nreturn vec3(0.);'
}
const paintLibrary=`
vec3 nsLiner(float n){${tintTable(liners)}}
vec3 nsLips(float n){${tintTable(lips)}}
float nsInk(float distanceInside,float aa) {
  return smoothstep(-aa,aa,distanceInside);
}
float nsSpot(vec2 v,vec2 wh){
  vec2 q=v/wh;
  float t=max(0.0,1.0-dot(q,q));
  return t*t;
}
vec4 drawFeatures(vec3 skin){
  vec2 pos=vMaskPos.xy;
  vec2 p=vec2(abs(pos.x),pos.y);
  float side=sign(pos.x);
  float aa=clamp(max(fwidth(pos.x),fwidth(pos.y))*.56,.00062,.0062);
  float front=nsInk(-vMaskPos.z-.39,.085);
  if(front<.001||p.y>.099)return vec4(skin,0.);
  float spark=0.;
  vec3 c=skin;
  vec4 brow=vfeaturesBrow,eye=vfeaturesEye,gaze=vfeaturesLook;
  float smile=vfeaturesVoice.x,talk=clamp(vfeaturesVoice.y,0.,1.),vowel=vfeaturesVoice.z;
  float linerCode=floor((vfeaturesPigment.w+.25)/8.);
  float lipCode=floor((vfeaturesVoice.w+.25)/8.);
  float beard=vfeaturesPigment.w-8.*linerCode;
  float detail=vfeaturesVoice.w-8.*lipCode;
  vec3 dark=vec3(.012,.006,.019);
  vec3 hair=dark*.56+skin*vec3(.127,.097,.109);
  float blush=nsSpot(p-vec2(.062,-.035),vec2(.057,.036));
  float bridge=nsSpot(p-vec2(.003,-.009),vec2(.029,.057));
  c*=1.+vec3(.22,-.045,-.02)*blush+vec3(.115)*bridge;
  c+=vec3(.019,.002,.003)*blush;
  c*=1.-.21*nsSpot(p-vec2(.005,-.041),vec2(.027,.012));
  c*=1.-.17*nsSpot(p-vec2(.015,-.091),vec2(.034,.023));
  c*=1.+.134*nsSpot(p-vec2(.01,-.112),vec2(.053,.019));
  // Curved eyelids and a clipped iris. The eyelash remains when the eye closes.
  if(p.y>-.036){
    vec2 center=vec2(eye.x,.0015);
    vec2 d=p-center;
    float x=d.x/eye.y;
    float tilt=eye.w*d.x;
    float y=d.y-tilt;
    float h=eye.z;
    float curve=1.-x*x;
    float upper=.0135*h*curve-.001+.0019*x*h;
    float lower=-.0095*h*curve-.001;
    float extent=eye.y-abs(d.x);
    float opening=min(extent,min(y-lower,upper-y));
    float lid=nsInk(opening,aa)*smoothstep(.04,.19,h);
    float orbit=nsSpot(d-vec2(0.,.0045),vec2(.042,.026));
    c*=1.-.24*orbit;
    vec2 pupil=vec2(d.x-side*gaze.x,d.y-gaze.y-.0012);
    float r=length(pupil*vec2(1.,.923));
    float lit=.57+.71*smoothstep(-.008,.006,-pupil.y);
    vec3 pigment=vfeaturesPigment.rgb*lit;
    vec3 white=vec3(.718,.643,.596)*(.57+.43*smoothstep(-.001,.01,upper-y));
    vec3 base=mix(white,dark,nsInk(.0131-r,aa));
    base=mix(base,pigment,nsInk(.0116-r,aa));
    base=mix(base,dark*.54,nsInk(.0066-r,aa));
    float shine=nsInk(.00305-length(pupil-vec2(side*.0037,.0048)),aa);
    shine+=.41*nsInk(.00165-length(pupil+vec2(side*.0041,.0044)),aa);
    base=mix(base,vec3(.92,.857,.764),shine*.72);
    spark=shine*lid*.39;
    c=mix(c,base,lid);
    float edge=abs(y-upper-.00038);
    float lash=nsInk(min(extent+.0024,.00205+max(0.,x)*.00089-edge),aa);
    c=mix(c,hair,.36*nsInk(min(extent-.0011,.0013-abs(y-lower)),aa));
    c=mix(c,dark,lash*.96);
    if(linerCode>.5){
      vec3 inkColor=nsLiner(linerCode);
      float wing=max(0.,x-.78);
      float extra=upper*(1.-smoothstep(.82,1.07,x))+.0021+.018*wing;
      float width=(.0029+.0021*smoothstep(-.7,.92,x))*(1.-smoothstep(1.,1.56,x));
      float lineArt=nsInk(min(min((x+1.)*.02,(1.52-x)*.02),width-abs(y-extra-.002)),aa);
      float shadow=nsSpot(vec2(d.x-.007,y-upper-.007),vec2(.03,.009));
      c=mix(c,inkColor,shadow*.39);
      c=mix(c,inkColor,lineArt*.96);
    }
    float crease=nsInk(min(extent-.002,.00088-abs(y-upper-.0064)),aa);
    c*=1.-crease*.27;
    float liner=nsInk(min(.018-abs(d.x),.0015-abs(y-lower+.004)),aa);
    c+=vec3(.048,.027,.016)*liner;
    // Tapered eyebrows. Asymmetry is tied to attention and surprise.
    float browT=(d.x+.031)/.065;
    float centerY=.032+gaze.z+brow.w+.024*gaze.w*side;
    float slope=brow.y-.074*smile+.5*gaze.w*side;
    float rise=slope*min(d.x+.009,.024)+brow.z*max(d.x-.015,0.)-.0015*x*x;
    float thick=brow.x*(.57-.295*smoothstep(.53,1.,browT));
    float ink=nsInk(min(.0325-abs(d.x-.0015),thick-abs(p.y-centerY-rise)),aa);
    if(detail>3.5&&side>0.)ink*=1.-nsInk(.0034-abs(d.x-.007+.37*(p.y-centerY)),aa);
    c=mix(c,hair,ink);
  }
  if(p.y<-.005){
    float jaw=nsInk(-p.y-.094+.81*max(p.x-.041,0.),aa*3.);
    float goatee=nsInk(min(.034-p.x,-.101-p.y),.005);
    if(beard>.5&&beard<1.5)c=mix(c,hair,.31*jaw);
    if(beard>2.5&&beard<3.5)c=mix(c,hair,.96*jaw);
    if(beard>3.5)c=mix(c,hair,.95*goatee);
    if(beard>1.5){
      float line=-.057-.32*p.x+.004*sin(p.x*94.);
      float width=.0076-.003*smoothstep(.02,.05,p.x);
      float lipHair=nsInk(min(.049-p.x,width-abs(p.y-line)),aa);
      c=mix(c,hair,.96*lipHair);
    }
    float w=(.028+.01*smile)*(1.-.28*vowel);
    float t=p.x/w,q=max(0.,1.-t*t);
    float mouth=p.y+.075-(.00035+.008*smile+.0012*side*gaze.w)*min(t*t,1.2);
    float high=(.0011+.005*talk)*q;
    float low=-(.0018+.020*talk+.0035*vowel)*q;
    float edge=w-p.x;
    float line=nsInk(min(edge+.0004,min(mouth-low,high-mouth)+.00067),aa);
    vec3 lip=skin*vec3(.79,.37,.45)+vec3(.021,.002,.004);
    if(lipCode>.5)lip=mix(lip,nsLips(lipCode),lipCode<1.5?.58:.87);
    c=mix(c,lip,.88*nsInk(min(edge,.0049*q-abs(mouth-high)),aa));
    c=mix(c,lip,.72*nsInk(min(edge,.007*q-abs(mouth-low)),aa));
    float tooth=nsInk(min(mouth-high+.008*talk+.0016*smile,edge-.0022),aa)*smoothstep(.46,.79,smile+.81*talk);
    vec3 inside=mix(vec3(.036,.006,.018),vec3(.664,.567,.46),tooth);
    inside+=vec3(.12,.018,.031)*nsSpot(vec2(p.x,mouth-low-.002),vec2(.021,.004))*talk;
    c=mix(c,inside,line);
    c+=(lipCode>.5?vec3(.138,.067,.061):vec3(.054,.026,.018))*nsSpot(vec2(p.x,mouth-low+.004),vec2(.018,.0026));
  }
  return vec4(mix(skin,c,front),spark*front);
}
`
