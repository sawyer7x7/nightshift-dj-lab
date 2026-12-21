import {displayArt} from './city-paint.js'
const {PI,sin,cos}=Math
const ink=0x131421,iron=0x34323e,steel=0x797885,cream=0xffe3b6,gold=0xffbf64
const spectrum=[0xff6f71,0xffa15f,0xffd976,0x61edba,0x7ed9ff,0xa292ff]

export function record({shape},x,y,z,r,c,band=ink){
  shape('disc',band,x,y,z,r,.077,r,0,PI/2)
  shape('disc',c,x,y,z+.044,r*.35,.045,r*.35,0,PI/2,0,true)
  shape('cyl',ink,x,y,z+.073,r*.057,.021,r*.057,0,PI/2)
  for(let j=0;j<2;j++)shape('ring',j===0?0x4c4053:0x29283e,x,y,z+.04,r*(.67+.22*j),r*(.67+.22*j),.11)
}
export function vines({shape},x,y,z,r,id){
  const color=id===2?0x2e5044:0x245359
  shape('cyl',0xb35946,x,y+.174,z,.224,.348,.247)
  shape('cyl',0xf69962,x,y+.317,z,.259,.063,.253)
  for(let j=0;j<12;j++){
    const t=j*PI/6,h=.341+r()*.316
    shape('rock',j%2?color:0x4c8759,x+.23*sin(t),y+.466+r()*.249,z+.193*cos(t),.073,.062,h*.69,t,-.611-r()*.52)
  }
}

function mannequin({box,shape},x,z,j){
  const coat=[0x366554,0x9c563e,0x454b66][j],shirt=[0xe7d2a7,0x231e2e,0xe0a692][j]
  const y=1.39
  shape('cyl',steel,x,.38,z,.21,.055,.19)
  shape('cyl',iron,x,.73,z,.025,.72,.022)
  shape('cyl',steel,x,y+.34,z,.09,.17,.086)
  shape('rock',cream,x,y+.565,z,.143,.181,.143)
  shape('rock',j===1?iron:coat,x,y+.653,z-.015,.162,.118,.161)
  if(j!==1)box(coat,x,y+.636,z+.146,.247,.026,.159)
  box(shirt,x,y,z,.332,.577,.212)
  for(const k of [-1,1]){
    box(coat,x+k*.169,y,z,.127,.602,.281,0,0,k*.029)
    box(coat,x+k*.282,y+.026,z,.147,j===1?.363:.562,.195,0,0,k*.228)
    box(shirt,x+k*.118,y+.172,z+.138,.052,.248,.032,0,0,-k*.39)
    box(j===1?0x493540:0x262838,x+k*.109,.825,z,.207,.534,.22,0,0,k*.095)
    box(cream,x+k*.14,.535,z+.039,.154,.091,.302)
  }
  if(j===1){
    box(0x272433,x,y-.175,z+.169,.499,.155,.121)
    box(gold,x,y-.17,z+.241,.087,.039,.024)
  }
}
function monitor({box,shape},x,y,z,light){
  box(ink,x,y,z,.664,1.149,.42)
  for(const k of [-1,1]){
    const r=k===1?.148:.252,h=y+k*.255
    shape('disc',iron,x,h,z+.222,r,.039,r,0,PI/2)
    shape('ring',light,x,h,z+.244,r*.929,r*.929,.17,0,0,0,true)
    shape('bulb',ink,x,h,z+.221,r*.48,r*.48,.088)
  }
}
function couch({box,shape},x,z){
  const c=0xc46940
  const leg=0x572e27
  box(c,x,.793,z-.125,2.25,.84,.244)
  for(const k of [-1,1]){
    box(c,x+k*.578,.573,z+.116,1.121,.263,.602)
    box(leg,x+k*.926,.38,z+.18,.081,.356,.084,0,0,-k*.138)
    box(c,x+k*1.135,.694,z+.119,.254,.521,.641)
    box(k>0?0xe3af61:0x4d816d,x+k*.752,.933,z+.116,.449,.397,.159,0,-.2,.24*k)
  }
  shape('cyl',leg,x+1.55,.844,z,.031,1.08,.021)
  shape('cone',0xffc278,x+1.55,1.469,z,.251,.349,.222,0,0,0,true)
}
export function crate({box},x,y,z,r,color){
  box(0x543f37,x,y+.21,z,.82,.42,.598)
  for(let i=0;i<8;i++){
    const angle=-.155+i*.059
    box(i===7?color:spectrum[i%6],x,y+.449+(8-i)*.024,z-.203+i*.056,.698,.66,.028,0,angle)
    if(i<7)box(cream,x+.201*r(),y+.814+(8-i)*.021,z-.202+i*.056,.18,.068,.021,0,angle)
  }
  box(cream,x,y+.217,z+.302,.39,.162,.014)
  box(ink,x,y+.227,z+.314,.206,.044,.012)
}

function merchandise(rig,p,x,z,side,r,light){
  const {box,shape,neon}=rig
  switch(p.id){
    case 'artist': {
      for(let j=0;j<2;j++)mannequin(rig,x+.14+j*.954,z,j)
      box(iron,x-1.04,1.899,z,1.296,.056,.052)
      for(let k=0;k<5;k++){
        const xx=x-1.512+k*.222,h=1.23+r()*.122
        box(iron,xx,h+.328,z,.021,.515,.038)
        box([0x66404a,0x282727,0xbb9a65,0x535e67,0x752c24][k],xx,h,z,.186,.749,.31,.62)
      }
      break
    }
    case 'records':
      for(let i=-1;i<=1;i++)record(rig,x+i*1.094,1.089+.21*(i===0),z,.49,i?0xf8af52:0xe15d4a)
      break
    case 'press':
      record(rig,x-.143*side,1.38,z,.58,light)
      for(let i=0;i<5;i++)box(i%2?cream:0x42776e,x,.49+i*.069,z,1.019,.056,.294)
      break
    case 'archive':
      for(let k of [-1,1]){
        shape('disc',steel,x+k*.403,1.43,z,.397,.083,.383,0,PI/2)
        for(let j=0;j<5;j++){
          const a=j*PI*.4
          shape('disc',ink,x+k*.403+.226*cos(a),1.43+.226*sin(a),z+.058,.098,.017,.091,0,PI/2)
        }
        box(ink,x+k*.312,.77,z,.571,.44,.29)
        neon(k>0?0xf5a976:light,x+k*.312,.81,z+.15,.428,.187,.021)
      }
      break
    case 'equipment':
      for(const s of [-1,1])monitor(rig,x+s*1.394,1.145,z,light)
      for(let j=0;j<3;j++){
        box(ink,x,.712+j*.272,z,1.96,.26,.446)
        for(let k=0;k<12;k++){
          const u=x-.826+.151*k
          if(k<4)neon(k>2?gold:light,u,.721+j*.272,z+.231,.122,.09,.034)
          else shape('cyl',steel,u,.733+j*.272,z+.26,.052,.103,.056,0,PI/2)
        }
      }
      break
    case 'stage':
      for(let j=0;j<5;j++){
        const u=x+(j-2)*.668,dy=1.47+.42*cos(j*1.57)
        shape('cyl',steel,u,dy/2,z,.036,dy,.022)
        box(ink,u,dy,z,.429,.468,.29)
        shape('disc',spectrum[j],u,dy,z+.178,.153,.097,.157,0,PI/2,0,true)
        shape('ring',steel,u,dy,z+.234,.195,.192,.245)
      }
      break
    case 'den':
      for(let k=0;k<13;k++)box(spectrum[k%4],x+(k-6)*.107,.635,z,.092,.318+.19*r(),.198,0,0,k===12?-.147:0)
      break
    case 'home':
      couch(rig,x-.19,z)
      for(let j=0;j<3;j++)box(j===1?cream:0xc26e4d,x-1.621,.49+j*.128,z,.423,.123,.313)
      break
    case 'estate':
      for(let j=-1;j<=1;j++){
        const u=x+j*1.151,h=.55+j*.103
        box(cream,u,.458+h*.5,z,.863,h,.331)
        for(const k of [-1,1]){
          box(0x574156,u+k*.216,.57+h,z,.567,.086,.472,0,0,-k*.494)
          neon(gold,u+k*.24,.476+h*.52,z+.172,.161,.181,.018)
        }
        box(0x264343,u,.601,z+.179,.188,.276,.033)
      }
      break
    case 'business':
      for(let j=-1;j<=1;j++){
        const u=x+j*1.197,c=j?ink:light
        box(c,u,1.515,z,.716,.897,.144)
        for(let k of [-1,1])box(c,u+k*.387,1.72,z,.29,.284,.13,0,0,.41*k)
        for(let k=0;k<3;k++)neon(j?light:ink,u,1.656-.082*k,z+.081,.376-.06*k,.041,.028)
        for(let k=0;k<4;k++)box(k%2?c:steel,u,.546+k*.084,z,.69,.081,.282)
      }
      break
    case 'dates':
      box(iron,x,.723,z,3.86,.649,.321)
      for(let i=-1;i<=1;i++){
        box(ink,x+i*1.245,.925,z+.135,.92,.48,.115)
        neon(i===0?gold:light,x+i*1.245,1.032,z+.208,.737,.166,.019)
        box(steel,x+i*1.245,.805,z+.224,.587,.028,.017)
      }
      break
    case 'gig3':
      for(let i=0;i<2;i++){
        const u=x+side*.234*(i?1:-1)
        shape('bulb',i?0xe86957:cream,u,1.283,z,.217,.963,.136,0,0,side*(i?.38:.17))
        box(i?cream:0x368b8d,u,1.266,z+.136,.371,.22,.027,0,0,side*(i?.38:.17))
      }
      break
    case 'gig0':
      shape('cyl',0x5d4431,x,.907,z,.44,.085,.41)
      shape('cyl',iron,x,.614,z,.037,.641,.035)
      for(const k of [-1,1]){
        shape('cyl',0xd09b6e,x+.15*k,1.078,z,.057,.252,.059)
        neon(gold,x+.15*k,1.166,z,.095,.077,.086)
      }
      break
    case 'radio':
    case 'gig1':
      shape('ring',light,x,1.355,z,.761,.761,.22,0,0,0,true)
      for(let i=-4;i<=4;i++)neon(i%2?light:cream,x+i*.119,1.356,z+.02,.066,.151+Math.abs(cos(i*1.111))*.632,.067)
      break
    case 'gig4':
      for(let i=-2;i<=2;i++){
        const h=1.29+r()*.54
        shape('cyl',iron,x+i*.415,h/2,z,.055,h,.062)
        shape('rock',i%2?0x295442:0x627445,x+i*.415,h,z,.489,.599,.491)
      }
      break
    default:
      monitor(rig,x+side*.55,1.083,z,light)
  }
}

export function showcase(rig,p,style,x,w,side,r){
  const {box,neon,surface}=rig,{light,trim}=style
  const hi=p.id==='artist'||p.id==='gig4'
  const base=hi?.224:p.id==='records'?.596:.416,top=hi?2.78:p.id==='business'?2.255:2.376
  const cy=(base+top)/2,h=top-base
  const z=-2.59
  surface(x,cy,-3.254,w,h,Math.round(w*117),Math.round(h*117),(g,W,H)=>displayArt(g,W,H,p,r,side))
  box(trim,x,base/2,-2.976,w,base,.983)
  box(iron,x,base,-2.891,w+.093,.097,.908)
  for(const k of [-1,1]){
    box(trim,x+k*w*.5,cy,-2.896,.118,h+.124,.93)
    box(ink,x+k*w*.5,cy,z+.167,.062,h,.094)
  }
  box(trim,x,top,-2.87,w+.146,.138,.917)
  if(p.id!=='gig4')neon(hi?cream:light,x,top-.087,z,w-.082,.029,.062)
  merchandise(rig,p,x,z-.27,side,r,light)
  if(['den','gig0','home','equipment','estate','artist'].includes(p.id)){
    box(trim,x,top-.372,z+.14,w,.047,.092)
    const panes=side?3:5
    for(let i=1;i<panes;i++)box(iron,x+(i/panes-.5)*w,top-.179,z+.149,.043,.344,.057)
  }
  if(p.id==='gig4'){
    for(let i=-3;i<=3;i++)box(ink,x+i*.335,1.09,z+.19,.034,1.417,.046)
    box(ink,x,1.59,z+.19,w,.076,.056)
  }
}
