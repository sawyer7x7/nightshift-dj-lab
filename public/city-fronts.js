import {blocks,cityWidth} from './city-map.js'
import {random} from './audience.js'
import {palmTree} from './horizon.js'
import {scenery} from './scenery.js'
import * as T from './vendor/three.module.min.js'
import {fronts} from './frontages.js'
import {masonry,shopSign,glassPane} from './city-paint.js'
import {crate,record,showcase,vines} from './city-display.js'
import {drawCover} from './record-art.js'

const {PI,sin,cos}=Math
const ink=0x141521,iron=0x332f3c,steel=0x676478,cream=0xffdfb6,gold=0xffc362
const rainbow=[0xff5375,0xff9f52,0xffe496,0x65f1ac,0x75d9ff,0xa993ff]

function doorway(rig,x,p,{trim,light},mark){
  const {box,neon,surface,shape}=rig
  const id=p.id,steps=id==='den',club=p.kind==='gig'
  const bottom=steps?.276:.065,top=steps?2.657:id==='artist'?2.794:2.447,y=(bottom+top)*.5,h=top-bottom
  const lift=id==='gig1'||id==='equipment',metal=id==='business'||id==='gig5'
  const w=club?1.675:id==='artist'?1.24:steps?1.406:1.328
  const twin=club||steps||id==='equipment'
  const frame=lift?steel:trim
  box(ink,x,y,-3.26,w,h,.205)
  for(const k of [-1,1]){
    box(frame,x+k*(w*.5+.067),y,-2.85,.127,h+.117,1.218)
    box(iron,x+k*(w*.5+.15),y,-2.47,.092,h,.106)
  }
  box(frame,x,top,-2.789,w+.321,.138,1.13)
  for(let i=0;i<(twin?2:1);i++){
    const dx=x+(twin?(i-.5)*w/2:0),span=w/(twin?2:1)
    box(lift?0x757780:metal?0x42444d:trim,dx,y,-3.033,span-.025,h-.022,.116)
    if(lift){
      for(let n=0;n<6;n++)box(0x505165,dx+(n-2.5)*.11,y,-2.968,.014,h-.18,.011)
      neon(light,dx,y+.28,-2.943,.138,.623,.021)
    }else if(metal){
      for(let n=0;n<14;n++)box(iron,dx,bottom+.142+n*.152,-2.954,span-.05,.033,.076)
      box(ink,dx,y+.25,-2.907,span*.77,.416,.058)
      neon(light,dx,y+.25,-2.866,span*.67,.305,.04)
    }else{
      const glass=steps||club?.96:h-.75
      box(ink,dx,top-.269-glass*.5,-2.951,span-.156,glass+.111,.046)
      if(steps||club)neon(steps?0xa55a3e:0x56222f,dx,top-.27-glass*.5,-2.911,span-.213,glass,.038)
      else surface(dx,top-.27-glass*.5,-2.89,span-.213,glass,136,212,(g,W,H)=>glassPane(g,W,H,p))
      box(frame,dx,top-.555,-2.86,span-.16,.04,.062)
      if(steps||club){
        box(ink,dx,bottom+.464,-2.956,span-.182,.65,.049)
        box(trim,dx,bottom+.464,-2.909,span-.243,.578,.052)
      }
    }
    box(gold,dx+span*(i?-.326:.326),y-.14,-2.841,.049,club?.505:.297,.103)
  }
  if(steps){
    for(let i=0;i<3;i++)box(0x866050,x,.046+.091*i,-1.928-.297*i,1.966,.092,.307)
    for(const k of [-1,1]){
      for(let i=0;i<5;i++)box(ink,x+k*.92,.451,-1.865-.2*i,.039,.773,.036)
      box(ink,x+k*.92,.872,-2.248,.065,.062,1.036,0,.157)
      shape('bulb',gold,x+k*.92,.827,-1.87,.09,.086,.087)
    }
  }else{
    box(iron,x,.036,-2.468,w+.254,.072,1.055)
    box(cream,x,.076,-1.949,w+.238,.022,.052)
  }
  const label=club?'DOORS  '+mark:p.tag.toUpperCase()
  surface(x,id==='home'?2.122:top-.172,-2.216,w+.192,.255,237,38,(g,W,H)=>{
    g.fillStyle='#161520';g.fillRect(0,0,W,H)
    g.fillStyle=light;g.textAlign='center';g.font='bold 27px monospace'
    g.fillText(label,W/2,H*.747,W*.91)
  })
}

function board({box,surface},x,y,z,w,h,p,edge=iron){
  box(edge,x,y,z-.193,w+.139,h+.126,.36)
  surface(x,y,z,w,h,720,108,(g,W,H)=>shopSign(g,W,H,p))
}
function canopy({box},x,y,w,fabric,alternate,n=14){
  box(ink,x,y-.067,-2.68,w,.111,1.34)
  for(let j=0;j<n;j++){
    const u=x+((j+.5)/n-.5)*w,c=j%2?fabric:alternate
    box(c,u,y,-2.478,w/n+.008,.092,1.493,0,.203)
    box(c,u,y-.198,-1.751,w/n+.009,.197,.076)
  }
}
function spinner({scene},x,y,z,size,c,motion){
  const spin=new T.Group()
  scene.add(spin)
  const rig=scenery(spin)
  record(rig,0,0,0,size,c)
  for(let i=0;i<4;i++)rig.neon(cream,size*.67,.047*i,.089,.16+.042*i,.016,.025)
  rig.finish();spin.position.set(x,y,z)
  motion.push(t=>{spin.rotation.z=-t*.694})
}
function arch({box,neon},x,y,z,r,trim,light){
  for(let k=0;k<24;k++){
    const a=(k+.5)*PI/24
    box(trim,x+r*cos(a),y+r*sin(a),z,.187,.14*r,.229,0,0,a)
    neon(light,x+(r-.059)*cos(a),y+(r-.059)*sin(a),z+.122,.024,.139*r,.024,0,0,a)
  }
}
function truss({box},x,y,z,w,h,finish=steel){
  const a=Math.atan2(h,w)
  box(finish,x,y+h/2,z,w,.082,.179);box(finish,x,y-h/2,z,w,.082,.179)
  for(let k of [-1,1])box(finish,x,y,z,.061,.068,Math.hypot(h,w),PI/2,k*a)
}
function roofLine({box},x,y,c){
  box(c,x,y,-3.711,7.61,.196,2.6)
  box(ink,x,y-.144,-2.573,7.552,.065,.163)
}
function windowBank({box,neon},x,y,z,n,w,h,c){
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)/2)*w
    box(ink,u,y,z,.878*w,h+.14,.164)
    neon(i%4===1?0x4d3c42:c,u,y,z+.089,w*.762,h,.031)
    box(iron,u,y,z+.12,.056,h,.061)
    box(iron,u,y+.081,z+.126,w*.877,.066,.06)
    box(steel,u,y-h*.5-.084,z+.108,w*.942,.097,.331)
  }
}

function east(rig,x,p,style,motion,r){
  const {box,neon,shape}=rig,{trim,light,height:h}=style
  switch(p.id){
    case 'gig0':
      roofLine(rig,x,h,trim)
      box(trim,x,3.121,-2.53,6.47,1.011,1.535)
      board(rig,x,3.125,-1.747,5.812,.727,p,gold)
      for(const k of [-1,1]){
        for(let j=0;j<26;j++)shape('bulb',j%2?gold:cream,x+(j-12.5)*.24,3.12+k*.456,-1.7,.038,.038,.045,0,0,0,true)
        box(trim,x+2.05*k,2.475,-2.51,2.551,.172,1.221)
        for(let j=0;j<2;j++){
          const u=x+k*(.978+j*.73)
          shape('cyl',gold,u,.435,-1.98,.042,.811,.043)
          shape('disc',iron,u,.048,-1.98,.163,.069,.144)
          shape('bulb',gold,u,.872,-1.98,.085,.085,.086)
        }
        box(0x922439,x+k*1.33,.669,-1.98,.691,.078,.078)
      }
      break
    case 'records':
      roofLine(rig,x,h,0x4a2d24)
      box(trim,x,3.149,-2.929,7.283,.947,1.03)
      board(rig,x+.683,3.166,-2.345,5.304,.774,p,trim)
      canopy(rig,x+1.127,2.582,4.825,0x30534d,0xe6b674,16)
      box(iron,x-2.24,3.129,-2.307,.121,1.381,.627)
      spinner(rig,x-2.304,3.339,-1.921,.893,0xff814a,motion)
      for(let j=0;j<2;j++)crate(rig,x+.388+j*.84,0,-2.028,r,j?0xd15851:0xf2af59)
      vines(rig,x+2.932,0,-2.023,r,0)
      break
    case 'den':
      roofLine(rig,x,h,0x57312a)
      windowBank(rig,x,4.391,-3.21,5,1.26,1.327,0xffb26b)
      board(rig,x,3.142,-2.394,4.233,.625,p,0x9d6c47)
      // Two landings of a cast-iron fire escape and a flight of stairs.
      for(let j=0;j<2;j++){
        const y=3.68+j*1.939
        box(ink,x,y,-2.869,5.76,.067,.912)
        for(let i=0;i<27;i++)box(iron,x+(i-13)*.214,y+.319,-2.382,.03,.643,.032)
        box(ink,x,y+.637,-2.375,5.781,.052,.077)
      }
      for(let j=0;j<=11;j++)box(ink,x+1.937-j*.178,3.741+j*.165,-2.43,.248,.064,.718)
      for(let k=0;k<2;k++)box(ink,x+.932,4.634+k*.53,-2.15,2.767,.072,.079,0,0,-.734)
      for(let k of [-1,1]){
        box(iron,x+3.387*k,2.734,-2.986,.083,5.392,.117)
        shape('bulb',gold,x+1.145*k,2.131,-2.206,.103,.157,.113,0,0,0,true)
        box(ink,x+1.145*k,2.297,-2.225,.264,.061,.262)
      }
      // Small rooftop tank above the alley.
      for(const k of [-1,1])box(iron,x-2.17+.57*k,h+.469,-5.076,.163,1.116,.197)
      shape('cyl',0x795341,x-2.17,h+1.361,-5.076,.831,1.426,.842)
      for(let i=0;i<4;i++)shape('cyl',ink,x-2.17,h+.759+.414*i,-5.076,.862,.054,.861)
      shape('cone',0x393139,x-2.17,h+2.35,-5.076,1.007,.615,1.015)
      break
    case 'artist':
      roofLine(rig,x,h,0xe6d3ae)
      box(trim,x,3.238,-2.755,7.216,.869,1.184)
      board(rig,x-.925,3.236,-2.131,4.069,.856,p,ink)
      for(let j=0;j<3;j++){
        const u=x-2.495+j*1.423
        shape('cyl',ink,u,2.657,-2.306,.089,.235,.087,0,.36)
        shape('cyl',cream,u,2.546,-2.349,.088,.019,.086,0,.36,0,true)
      }
      // Open clothes rail beside the shop.
      for(let j=0;j<2;j++)box(steel,x+2.62+j*.815,.734,-1.941,.047,1.425,.055)
      box(iron,x+3.011,1.451,-1.932,.905,.071,.044)
      for(let i=0;i<5;i++){
        const u=x+2.716+i*.149
        box(ink,u,1.34,-1.931,.04,.221,.032)
        box([0xa08a72,0x992c32,0xe2c694,0x607066,0x344465][i],u,.951,-1.934,.112,.633,.391,.353)
      }
      for(let j=0;j<6;j++)box(ink,x+1.53+j*.289,3.373,-2.119,.085+.022*j,.994,.122,0,0,-.341)
      break
    case 'gig1':
      windowBank(rig,x,3.961,-3.112,11,.612,.556,0x7ec1c2)
      board(rig,x,3.054,-2.16,5.788,.826,p)
      for(const k of [-1,1]){
        box(trim,x+k*3.05,2.13,-2.901,.48,4.26,1.296)
        for(let j=0;j<3;j++)neon(light,x+k*(3.05+j*.123),2.041,-2.219,.05,3.973,.058)
      }
      aerial(rig,x+1.693,h-.1,light)
      break
  }
}
function aerial({shape,box},x,y,c){
  for(const side of [-1,1])box(steel,x+side*.241,y+.71,-4,.061,1.42,.085,0,0,side*.199)
  for(let j=0;j<6;j++)box(iron,x,y+j*.23,-4,.799-j*.106,.074,.046)
  shape('bulb',gold,x,y+1.453,-4,.095,.095,.095,0,0,0,true)
  for(let j=0;j<3;j++)shape('ring',j<2?c:0xff768d,x,y+1.453,-4,.32+j*.24,.32+j*.24,.14,0,0,0,true)
}

function factory(rig,x,p,{height:h,light,trim},motion){
  const {box,neon,shape}=rig
  switch(p.id){
    case 'gig2':
      // Shuttered side bays surround a lit entrance below street level.
      roofLine(rig,x,h,ink)
      for(const k of [-1,1]){
        const u=x+k*2.456
        for(let j=0;j<20;j++)box(j%2?ink:iron,u,.433+j*.12,-2.263,1.515,.118,.103,0,.17)
        neon(light,u,1.519,-2.188,1.193,.031,.051)
        for(let j=0;j<3;j++)for(const d of [-1,1]){
          neon(light,u+d*.196,1.194+j*.265,-2.171,.443,.065,.05,0,0,d*.477)
        }
        box(iron,x+k*1.481,1.194,-2.313,.222,2.386,.591)
        neon(light,x+k*1.434,1.043,-1.992,.037,2.02,.048)
        box(ink,x+k*.943,.569,-2.19,.058,.955,.109)
        box(steel,x+k*.943,1.024,-2.312,.064,.062,.791,0,.257)
      }
      arch(rig,x,2.057,-2.117,1.474,iron,light)
      board(rig,x,3.834,-2.263,4.411,.723,p,ink)
      break
    case 'equipment':
      roofLine(rig,x,h,steel)
      windowBank(rig,x-.39,h-.36,-3.211,8,.737,.326,0x82aebc)
      board(rig,x-.64,3.103,-2.103,5.541,.839,p)
      box(steel,x,2.565,-2.544,7.281,.144,1.413)
      for(const k of [-1,1]){
        box(iron,x+3.294*k,2.01,-2.317,.163,4.021,.133)
        for(let n=0;n<5;n++)neon(gold,x+k*3.292,.201+n*.181,-2.218,.173,.062,.029,0,0,k*.28)
      }
      for(let n=0;n<4;n++)box(n===0?gold:ink,x+2.774,2.805+n*.198,-2.287,.691,.127,.481)
      // The bench meter is visible through the repair shop's clerestory.
      for(let j=0;j<16;j++)neon(j>12?0xfd7548:light,x-2.878+.245*j,2.54,-1.809,.176,.043,.066)
      for(let k=0;k<2;k++){
        const u=x-2.211-k*.873
        box(ink,u,h+.269,-4.21,.764,.678,.979)
        for(let j=0;j<4;j++)box(steel,u,h+.101+j*.113,-3.716,.67,.053,.056)
      }
      break
    case 'press':
      // A warm, curved marquee and a record breaking the roof line.
      for(let j=0;j<4;j++){
        box(trim,x,h-.336+j*.105,-3.121,7.229-j*.641,.129,1.192)
        neon(j===2?cream:light,x,h-.337+j*.105,-2.503,7.196-j*.641,.026,.049)
      }
      board(rig,x,3.14,-2.083,5.792,.834,p,0x303a3d)
      spinner(rig,x,h+.448,-3.17,.756,0xff765e,motion)
      for(const k of [-1,1])for(let j=0;j<3;j++){
        const u=x+k*(3.221+.199*j)
        box(iron,u,1.841,-2.603,.19,3.419,.343)
        neon(j===1?cream:light,u,1.841,-2.422,.045,3.262,.028)
      }
      break
    case 'stage':
      board(rig,x+.323,3.035,-2.134,5.245,.832,p,ink)
      for(let j=-3;j<=3;j++)truss(rig,x+j*1.012,3.793,-2.327,1.012,.404)
      for(let k=0;k<2;k++){
        const u=x-2.551+k*.685
        box(ink,u,3.125,-2.5,.553,.39,.45,0,0,k?.32:-.32)
        shape('disc',k?0xf887b8:light,u,3.044,-2.262,.147,.106,.147,0,1.26,0,true)
      }
      for(const k of [-1,1]){
        for(let j=0;j<2;j++)box(steel,x+k*(3.197+j*.357),1.871,-2.147,.084,3.746,.082)
        for(let j=0;j<7;j++)box(steel,x+k*3.373,.345+j*.489,-2.132,.046,.598,.052,0,0,(j%2?1:-1)*.625)
      }
      // Moving-head colour inside the window. No beams pass through a player.
      for(let i=0;i<5;i++){
        const pivot=new T.Group(),u=x+1.139+(i-2)*.668,dy=1.47+.42*cos(i*1.57)
        const geo=new T.ConeGeometry(.145,.672,8)
        geo.translate(0,-.336,0)
        const material=new T.MeshBasicMaterial({color:rainbow[i],transparent:true,opacity:.45,
          blending:T.AdditiveBlending,depthWrite:false})
        const beam=new T.Mesh(geo,material)
        pivot.add(beam);pivot.position.set(u,dy,-2.593);rig.scene.add(pivot)
        motion.push((t,beat,soft)=>{
          pivot.rotation.z=(soft?.24:.59)*sin(beat*PI/8+i*.75)
          material.opacity=soft?.26:.32+.21*Math.exp(-(beat%1)*4)
        })
      }
      break
    case 'gig5':
      roofLine(rig,x,h,iron)
      windowBank(rig,x,4.172,-3.144,9,.718,.54,0xf19558)
      for(const k of [-1,1]){
        const u=x+k*2.763
        box(0x884431,u,1.33,-2.385,1.071,2.668,.36)
        for(let j=0;j<5;j++)box(0x4a3032,u-.392+j*.192,1.33,-2.198,.073,2.58,.083)
        box(steel,u+k*.267,1.33,-2.132,.084,2.655,.061)
        box(ink,x+1.518*k,.481,-1.964,.141,.979,.123)
        for(let j=0;j<3;j++)neon(gold,x+1.518*k,.161+j*.287,-1.887,.137,.086,.036)
      }
      board(rig,x,3.145,-2.116,4.159,.702,p,ink)
      for(let j=0;j<2;j++){
        const u=x-2.162+j*.888,y=h+.813+j*.278
        shape('cyl',0x5c3b39,u,h,-4.448,.265,(y-h)*2,.284)
        shape('cyl',iron,u,y,-4.448,.311,.173,.316)
        shape('cyl',cream,u,y-.25,-4.448,.286,.163,.296)
      }
      break
  }
}

function gable({box},x,y,z,w,pitch,c){
  const half=w*.5
  // Fill the triangular end behind the roof boards.
  for(let j=0;j<18;j++){
    const dy=half*Math.tan(pitch)/18
    box(c,x,y+(j+.5)*dy,z-.13,w*(1-j/18),dy+.013,1.741)
  }
  for(const k of [-1,1]){
    box(c,x+k*half*.5,y+half*.5*Math.tan(pitch),z,half/Math.cos(pitch)+.118,.167,2.96,0,0,-k*pitch)
  }
}
function coast(rig,x,p,{height:h,light,trim},r){
  const {box,neon,shape}=rig
  switch(p.id){
    case 'gig3':
      gable(rig,x,h,-3.63,7.57,.232,0x814432)
      for(let i=0;i<53;i++){
        const u=(i-26)*.141,v=1-Math.abs(i-26)/26
        box(i%3?0xcb8d46:0xe2a355,x+u,h-.058+.812*v,-2.286,.161,.211+.27*r(),.691,0,-.174)
      }
      for(const k of [-1,1]){
        const u=x+k*2.977
        shape('cyl',0x754a2a,u,1.6,-2.028,.122,3.195,.107)
        for(let j=0;j<4;j++)shape('cyl',0xeecd89,u,1.056+j*.064,-2.028,.131,.049,.127)
        shape('ring',0xff5e47,u,1.494,-1.838,.426,.426,1.46)
        for(let j=0;j<4;j++)box(cream,u+.427*cos(j*PI/2),1.495+.427*sin(j*PI/2),-1.776,.185,.157,.066)
      }
      board(rig,x,2.989,-2.031,4.297,.727,p,trim)
      break
    case 'home':
      roofLine(rig,x,h,0xc9876a)
      board(rig,x+.167,3.061,-2.194,4.814,.742,p,cream)
      canopy(rig,x,2.606,6.885,0xcb684f,cream,12)
      for(const k of [-1,1]){
        vines(rig,x+k*2.896,.04,-2.108,r,2)
        for(let j=0;j<3;j++){
          const u=x+k*(2.631+j*.231),v=1.475+.431*r()
          box(0x7c5231,u,v+.347,-2.015,.036,.773,.044)
          shape('cone',0xe9b770,u,v,-2.01,.177,.389,.168)
          shape('bulb',gold,u,v-.171,-2.01,.091,.139,.096,0,0,0,true)
        }
      }
      break
    case 'radio':
      for(let j=0;j<4;j++){
        box(cream,x,h-.393+j*.144,-3.373,6.859-j*.588,.136,1.33)
        box(0xc56a4c,x,h-.337+j*.144,-2.681,6.867-j*.586,.083,.092)
      }
      board(rig,x,3.133,-2.085,5.839,.824,p,cream)
      aerial(rig,x-1.254,h,light)
      for(const k of [-1,1]){
        shape('disc',0x7c3e36,x+k*3.13,3.124,-2.159,.367,.119,.367,0,PI/2)
        shape('ring',cream,x+k*3.13,3.124,-2.084,.292,.296,.132)
        for(let j=-2;j<=2;j++)box(cream,x+k*3.13,3.124+j*.09,-2.087,.441-.037*Math.abs(j),.035,.058)
      }
      break
    case 'estate':
      gable(rig,x,h-.144,-3.553,7.348,.286,0x473443)
      gable(rig,x,h-.247,-3.408,7.364,.286,0xf2e2ba)
      board(rig,x-.43,3.123,-2.409,4.866,.727,p,0x916537)
      for(let k of [-1,1]){
        const u=x+k*3.207
        shape('cyl',cream,u,1.831,-2.317,.138,3.46,.143)
        for(let j=0;j<2;j++)box(cream,u,.237+j*3.242,-2.317,.477,.246,.436)
        vines(rig,x+k*2.871,0,-2.015,r,2)
      }
      box(trim,x,3.638,-2.727,7.072,.151,1.217)
      shape('disc',trim,x,4.071,-2.561,.378,.161,.378,0,PI/2)
      shape('disc',cream,x,4.071,-2.456,.298,.058,.298,0,PI/2)
      for(let j=0;j<4;j++)box(trim,x,4.071,-2.413,.026,.612,.042,0,0,j*PI*.25)
      break
    case 'gig4':
      for(let k of [-1,1]){
        const u=x+k*1.128
        box(0x6d5542,u,1.589,-2.294,.293,3.165,.406)
        shape('bulb',cream,u,3.403,-2.294,.155,.227,.172,0,0,0,true)
        for(let j=0;j<3;j++){
          const v=x+k*(2.053+j*.66)
          shape('cyl',0x4a3928,v,1.526,-3.174,.134,3.11,.152)
          for(let i=0;i<4;i++){
            shape('rock',i%2?0x627849:0x375d41,v+.48*sin(i*1.51),3.339+r()*1.237,-3.174+.3*cos(i*1.27),.87,.763,.839)
          }
        }
      }
      arch(rig,x,1.493,-2.154,2.446,trim,light)
      board(rig,x,3.027,-1.971,4.394,.641,p,trim)
      break
  }
}

function station(rig,x,p,{height:h,light,trim}){
  const {box,neon,shape}=rig
  switch(p.id){
    case 'gig6':
      for(let j=0;j<3;j++){
        const radius=2.857-j*.252
        arch(rig,x,1.506,-2.304+j*.139,radius,trim,j===1?gold:light)
        for(const k of [-1,1])box(trim,x+radius*k,.784,-2.303+j*.139,.188,1.562,.218)
      }
      shape('disc',0x553569,x,h+.487,-3.868,1.241,.339,1.244,0,PI/2)
      shape('disc',0xffd69a,x,h+.487,-3.666,1.076,.048,1.059,0,PI/2,0,true)
      shape('disc',0x563765,x+.409,h+.722,-3.619,.951,.109,.929,0,PI/2)
      shape('ring',light,x,h+.482,-3.302,1.845,.412,.537,0,0,.212,true)
      board(rig,x,3.024,-1.879,4.985,.717,p)
      break
    case 'business':
      // Aluminium corner strips, latches and tyres turn the counter into
      // a converted merch trailer. The open hatch shelters the shirts.
      box(ink,x,h-.296,-3.221,7.223,.56,1.421)
      for(const k of [-1,1]){
        const u=x+3.34*k
        box(steel,u,1.96,-2.326,.152,3.639,.261)
        for(let j=0;j<5;j++)box(cream,u,.32+j*.766,-2.165,.266,.164,.139)
        for(let j=0;j<2;j++){
          const v=x-.978+k*(.724+j*.883)
          shape('disc',ink,v,.411,-2.303,.43,.303,.392,0,PI/2)
          shape('disc',steel,v,.411,-2.125,.247,.064,.246,0,PI/2)
          shape('disc',ink,v,.411,-2.06,.094,.061,.097,0,PI/2)
        }
      }
      box(steel,x-1.17,.337,-2.303,4.34,.1,.174)
      box(steel,x,3.622,-2.303,6.782,.1,.174)
      board(rig,x-.661,3.036,-2.123,4.423,.693,p)
      box(iron,x-1.11,2.448,-2.337,4.519,.15,1.365,0,-.119)
      neon(light,x-1.12,2.484,-1.65,4.492,.062,.041)
      for(let j=0;j<5;j++)neon(j===2?0xed684c:gold,x+(j-2)*1.382,3.606,-2.148,.188,.068,.086)
      break
    case 'archive':
      roofLine(rig,x,h,trim)
      for(let j=0;j<6;j++)neon(rainbow[j],x,h-.622+j*.075,-2.681,6.945-j*.164,.052,.041)
      board(rig,x,3.114,-2.153,5.837,.851,p,ink)
      for(const k of [-1,1]){
        for(let y=0;y<11;y++)box(y%2?trim:steel,x+3.332*k,.262+y*.323,-2.436,.674,.283,.594)
        for(let j=0;j<5;j++)neon(rainbow[j],x+k*3.332,1.729+j*.326,-2.124,.586,.041,.029)
      }
      for(let j=0;j<3;j++)shape('ring',rainbow[j+2],x,4.114,-4.182+j*.026,1.682-j*.331,1.41-j*.268,.57,0,0,0,true)
      break
    case 'dates':
      roofLine(rig,x,h,iron)
      windowBank(rig,x+.45,h-.316,-3.101,8,.663,.29,0xc89177)
      board(rig,x+.738,3.008,-2.139,4.712,.751,p)
      box(iron,x,2.462,-2.337,7.223,.143,1.419)
      for(let j=0;j<2;j++)neon(j===0?0x6ca9fd:light,x,2.477-j*.074,-1.625,7.2,.048,.064)
      // A clock marks the calendar counter, visible from further down the row.
      const u=x-2.379,y=3.236
      shape('disc',ink,u,y,-2.063,.731,.257,.731,0,PI/2)
      shape('disc',cream,u,y,-1.904,.634,.077,.634,0,PI/2,0,true)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        box(trim,u+.545*sin(a),y+.545*cos(a),-1.853,.026,j%3===0?.146:.085,.029,0,0,-a)
      }
      box(ink,u-.116,y+.122,-1.826,.053,.382,.041,0,0,.78)
      box(ink,u+.21,y+.121,-1.825,.036,.514,.035,0,0,-1.05)
      shape('bulb',ink,u,y,-1.79,.058,.057,.054)
      break
    case 'gig7':
      for(const k of [-1,1]){
        const u=x+k*2.861
        for(let j=-1;j<=1;j+=2)box(steel,u+j*.36,h*.698,-2.014,.107,h*1.396,.119)
        for(let j=0;j<7;j++){
          const a=.451+j*.677
          box(steel,u,a,-2.008,.084,.958,.09,0,0,j%2?.815:-.815)
          shape('bulb',j%2?light:cream,u,a,-1.912,.08,.085,.087,0,0,0,true)
        }
      }
      for(let j=-2;j<=2;j++)truss(rig,x+j*1.136,4.417,-2.316,1.136,.54)
      for(let j=-3;j<=3;j++){
        const u=x+j*.661
        box(ink,u,3.932,-2.257,.433,.471,.386)
        shape('disc',rainbow[(j+3)%6],u,3.928,-2.047,.169,.042,.166,0,PI/2,0,true)
      }
      board(rig,x,3.066,-2.072,4.861,.721,p,ink)
      break
  }
}

function parcel(rig,p,id,i,motion,career){
  const {box,surface}=rig
  const x=(i-2)*cityWidth,style=fronts[p.id],r=random(183+id*117+i*37)
  const {height:h,wall,trim,door}=style
  box(wall,x,h/2,-5.62,7.589,h,4.499)
  surface(x,h/2,-3.336,7.568,h,668,Math.round(h*88),(g,w,y)=>masonry(g,w,y,style,r))
  if(Math.abs(door)>1){
    showcase(rig,p,style,x-Math.sign(door)*1.139,4.281,0,r)
  }else{
    for(const k of [-1,1])showcase(rig,p,style,x+door*.5+k*2.16,2.244-k*door,k,r)
  }
  doorway(rig,x+door,p,style,blocks[id].route+'.'+(i+1))
  for(const k of [-1,1]){
    const u=x+3.539*k
    box(trim,u,1.274,-2.889,.327,2.548,.925)
    box(trim,u,.196,-2.851,.497,.392,1.17)
  }
  if(id===0)east(rig,x,p,style,motion,r)
  else if(id===1)factory(rig,x,p,style,motion)
  else if(id===2)coast(rig,x,p,style,r)
  else station(rig,x,p,style)
  // A saved sleeve appears at the used record shop. The portrait windows
  // in the middle of each block stay free for friends and street parties.
  if(p.id==='records'&&career?.label?.items?.length){
    const cover=career.label.items[0]
    box(ink,x+1.13,1.413,-2.46,1.199,1.199,.088)
    surface(x+1.13,1.413,-2.406,1.144,1.144,320,320,(g,w,h)=>drawCover(g,w,h,cover))
  }
  if(p.kind==='gig'&&career?.shows?.[p.room]>=3){
    surface(x+door,1.737,-2.812,1.221,.603,336,166,(g,w,h)=>{
      g.fillStyle='#1a131f';g.fillRect(0,0,w,h)
      g.strokeStyle='#d9a364';g.lineWidth=6;g.strokeRect(5,5,w-10,h-10)
      g.textAlign='center';g.fillStyle='#f5bd68';g.font='bold 31px monospace'
      g.fillText('R E S I D E N T',w/2,54,300)
      g.fillStyle='#fff6d0';g.font='italic 900 59px Arial'
      g.fillText(career.name,w/2,122,295)
    })
  }
}

export function buildRow(rig,id,career){
  const r=random(181+id*51),motion=[]
  const {box,neon,shape,surface}=rig
  const b=blocks[id]
  b.places.forEach((p,i)=>parcel(rig,p,id,i,motion,career))
  for(let j=0;j<6;j++){
    const x=(j-2.5)*cityWidth
    if(id===2){palmTree(rig,x,4.79+r()*1.19,-2.31,149+j);continue}
    box(iron,x,1.931,-2.349,.126,3.862,.122)
    box(ink,x,3.861,-1.95,.293,.117,1.14)
    neon(cream,x,3.798,-1.521,.241,.063,.373)
    if(j%2)for(let k=0;k<6;k++)neon(rainbow[k],x,1.57+.117*k,-2.22,.148,.085,.045)
  }
  for(let side of [-1,1]){
    const x=20.43*side,c=blocks[(id+side+4)%4]
    box(iron,x,1.65,1.16,.16,3.3,4.34)
    neon(c.color,x-side*.12,3.27,1.16,.083,.123,4.416)
    for(let j=0;j<3;j++)neon(c.color,x-side*.13,1.64,-.68+j*1.93,.072,3.16,.042)
    box(ink,x,3.381,1.16,2.547,.25,4.528)
    surface(x-side*1.091,2.842,1.25,4.291,.749,480,84,(g,w,h)=>{
      g.fillStyle='#111023';g.fillRect(0,0,w,h)
      g.fillStyle=c.color;g.textAlign='center';g.font='900 47px Arial'
      g.fillText(c.route+' / '+c.name.toUpperCase(),w*.5,h*.7,w*.96)
    },-side*1.126)
    for(let j=0;j<4;j++)shape('rock',id===2?0x6d5056:0x30203c,x+side*(1+j),1,-9,.73,2+r()*2.49,4)
    for(let j=0;j<6;j++)box(iron,x-side*.58,1.421,-1.21+j*.881,.141,2.829,.133)
  }
  // A single translucent layer picks up the glow of the storefronts.
  const {m}=surface(0,2.91,-1.61,39,3.99,1950,200,(g,w,h)=>{
    for(let j=0;j<5;j++){
      const cx=(j+.5)*390,y=88,c=fronts[b.places[j].id].light
      const light=g.createRadialGradient(cx,y,0,cx,y,143)
      light.addColorStop(0,c+'27');light.addColorStop(1,c+'00')
      g.fillStyle=light;g.fillRect(cx-143,0,286,200)
    }
  },0,true)
  m.material.blending=T.AdditiveBlending
  return (t,beat=t*2,soft=false)=>motion.forEach(fn=>fn(t,beat,soft))
}
