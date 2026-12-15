import {blocks,cityWidth} from './city-map.js'
import {random} from './audience.js'
import {palmTree} from './horizon.js'
import {scenery} from './scenery.js'
import * as T from './vendor/three.module.min.js'

const {PI,sin,cos}=Math
const ink=0x121225,iron=0x2c293f,steel=0x626075,cream=0xffdfba,gold=0xffcd74,lemon=0xdcff51
const rainbow=[0xff5375,0xff9f52,0xffe496,0x65f1ac,0x75d9ff,0xa993ff]
const paint=[
  ['#ff666e','#ffa465','#f399ef','#82e9f6','#c8e466'],
  ['#98ee8a','#94deff','#f7b771','#9a8bf5','#ff623e'],
  ['#ff9e6c','#98fff0','#ffe368','#fcaeba','#9cffa8'],
  ['#ffa6c4','#d3ff6a','#97edff','#b2a0ff','#ffdb43']
]
const facings=[
  [0x682347,0x783831,0x4d345f,0x264561,0x4b424c],
  [0x273734,0x424769,0x733f31,0x2d2750,0x653445],
  [0xcc624b,0x436573,0xcc7157,0x975465,0x46714a],
  [0x572a63,0x6e7244,0x273556,0x373459,0x766049]
]
function logotype(g,w,h,place,c,i){
  const grad=g.createLinearGradient(0,0,w,h)
  grad.addColorStop(0,'#170f24');grad.addColorStop(.39,'#242035');grad.addColorStop(1,'#0a0b1d')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  g.lineWidth=3;g.strokeStyle=c+'88';g.strokeRect(6,6,w-12,h-12)
  g.fillStyle=c
  for(const sign of [-1,1]){
    g.save();g.translate(w*.5+sign*w*.441,h*.5);g.scale(sign,1)
    if(place.kind==='gig'){
      for(let j=0;j<3;j++)g.fillRect(-24,(-1+j)*13,48-Math.abs(j-1)*9,5)
    }else if(i===1||i===3){
      for(let j=0;j<3;j++){g.beginPath();g.arc(0,0,5+j*9,0,PI*2);g.stroke()}
    }else for(let j=0;j<3;j++){
      g.beginPath();g.moveTo(-17+j*12,-14);g.lineTo(-8+j*12,0);g.lineTo(-17+j*12,14);g.stroke()
    }
    g.restore()
  }
  const fancy=['gig0','gig3','gig6','home'].includes(place.id)
  const name=fancy?place.name:place.name.toUpperCase()
  g.font=fancy?'italic bold 69px Georgia,serif':(i===4||i===1?'italic ':'')+'900 62px Arial Black,Arial,sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  g.fillStyle=c;g.shadowColor=c;g.shadowBlur=18
  g.fillText(name,w*.5,h*.526,w*.762)
  g.fillStyle='#fff7da';g.shadowBlur=4
  g.fillText(name,w*.5,h*.492,w*.762)
  g.shadowBlur=0
  g.fillStyle='#0a092120'
  for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1)
}
function windowArt(g,w,h,c,place,r,side){
  const fill=g.createLinearGradient(0,0,0,h)
  fill.addColorStop(0,'#100d23');fill.addColorStop(.45,c+'cf');fill.addColorStop(1,'#1c142e')
  g.fillStyle=fill;g.fillRect(0,0,w,h)
  g.fillStyle='#1b142985';g.fillRect(0,0,w,h)
  for(let i=0;i<480;i++){
    g.fillStyle=i%2?'#190c284a':'#ffe9c821'
    g.fillRect(r()*w,r()*h,r()*6,r()*4)
  }
  if(place.kind==='gig'){
    for(let i=0;i<32;i++){
      const x=i*w/31,v=h*(.05+r()*.49)
      g.fillStyle=i%5===0?'#ffffba67':c+'bb'
      g.fillRect(x,h*.82-v,7,v)
    }
    g.font='900 29px Arial';g.textAlign='center';g.fillStyle='#fff3df'
    g.fillText((side===1?place.tag:'LIVE').toUpperCase(),w*.5,h*.36,w*.91)
    g.font='bold 15px monospace';g.fillText('N I G H T  /  '+String(place.room+1).padStart(2,'0'),w*.5,h*.48)
    g.fillStyle='#1b112d'
    for(let j=0;j<15;j++){
      const x=r()*w,y=h*(.7+.24*r())
      g.beginPath();g.arc(x,y,10,0,PI*2);g.fill();g.fillRect(x-13,y+10,26,h)
    }
  }else if(place.id==='den'){
    for(let j=0;j<12;j++){
      const xx=w*(j/11),yy=r()*h*.62
      g.fillStyle='#3e1b46';g.fillRect(xx,yy,29,h)
      for(let u=0;u<30;u++)if(r()>.45){g.fillStyle=r()>.6?'#ffe3ba':'#ed5a88';g.fillRect(xx+4+6*(u%3),yy+4+Math.floor(u/3)*10,3,5)}
    }
  }else if(place.id==='records'||place.id==='archive'){
    for(let j=0;j<12;j++){
      const x=4+(j%4)*78,y=4+Math.floor(j/4)*80
      g.fillStyle=['#fd9053','#4e2b6e','#1b383b','#ba4770'][Math.floor(r()*4)];g.fillRect(x,y,73,73)
      for(let u=0;u<9;u++){
        g.fillStyle=u%2?'#ffa52c68':'#dffbb045'
        g.fillRect(x+r()*46,y+r()*46,10+r()*12,10+r()*13)
      }
      g.font='bold 9px monospace';g.fillStyle='#fff6be';g.fillText(['HELIOS','AQUA','LOVE','GROOVE'][j%4],x+6,y+12)
    }
  }else{
    for(let j=0;j<10;j++){
      g.strokeStyle=j%2?c+'79':'#ffebb089';g.lineWidth=3.5;g.beginPath()
      g.moveTo(0,h*(.337+.02*j))
      g.bezierCurveTo(w*.32,h*(.97-.02*j),w*.65,h*(.03+j*.018),w,h*(.48-j*.008));g.stroke()
    }
  }
  g.fillStyle='#100f313a';g.fillRect(0,0,w,h)
  for(let i=0;i<4;i++){
    g.fillStyle='#fffede0b';g.beginPath()
    const x=w*r()
    g.moveTo(x,0);g.lineTo(x+22,0);g.lineTo(x-65,h);g.lineTo(x-120,h);g.fill()
  }
}
function record({shape},x,y,z,r,c,band=ink){
  shape('disc',band,x,y,z,r,.077,r,0,PI/2)
  shape('disc',c,x,y,z+.044,r*.35,.045,r*.35,0,PI/2,0,true)
  shape('cyl',ink,x,y,z+.073,r*.057,.021,r*.057,0,PI/2)
  for(let j=0;j<2;j++)shape('ring',j===0?0x4c4053:0x29283e,x,y,z+.04,r*(.67+.22*j),r*(.67+.22*j),.11)
}
function display(rig,x,p,c,side,id,r){
  const {box,neon,shape,surface}=rig
  const z=-2.911
  surface(x,1.41,z-.262,2.364,1.742,312,240,(g,w,h)=>windowArt(g,w,h,c,p,r,side))
  for(const k of [-1,1]){
    box(ink,x+k*1.193,1.408,z,.09,1.917,.93)
    box(iron,x,1.41+k*.924,z,2.48,.088,.953)
    neon(k>0?cream:c,x,1.41+k*.861,z+.026,2.3,.017,.042)
  }
  if(p.id==='artist'){
    for(let j=-1;j<=1;j++){
      const u=x+j*.686,y=1.34+.15*(j===0)
      const col=rainbow[j+1+(side===1?3:0)]
      box(ink,u,y-.335,z,.049,1.18,.111)
      shape('cyl',steel,u,.565,z,.221,.065,.23)
      shape('cyl',iron,u,y+.35,z,.103,.172,.086)
      box(col,u,y,z,.412,.671,.24)
      box(ink,u,y+.303,z+.01,.164,.079,.25)
      box(c,u,y-.24,z,.414,.055,.253)
      for(const k of [-1,1])box(col,u+k*.242,y+.176,z,.133,.313,.25,0,0,k*.36)
    }
  }else if(p.id==='records'||p.id==='press'||p.id==='archive'){
    for(let j=0;j<3;j++){
      const px=x-.6+j*.58
      box(rainbow[j+3*(side>0)],px,1.01,z,.73,.712,.136,0,0,.075*(j-1))
      record(rig,px+.067,1.06,z+.12,.314,j===1?lemon:c)
    }
  }else if(p.id==='equipment'||p.id==='stage'||p.kind==='gig'){
    const cx=x+side*(p.kind==='gig'?.86:.675)
    box(ink,cx,1.056,z,.548,1.06,.539)
    for(let k=0;k<2;k++){
      shape('disc',iron,cx,.821+k*.468,z+.279,.194,.036,.194,0,PI/2)
      shape('ring',c,cx,.821+k*.468,z+.312,.151,.151,.15,0,0,0,true)
    }
    if(p.kind!=='gig')for(let j=0;j<3;j++){
      const u=x-side*.43
      box(ink,u,.787+j*.29,z,1.133,.228,.617)
      for(let k=0;k<8;k++)neon(k%2?gold:c,u-.48+.139*k,.802+j*.29,z+.321,.082,.071,.03)
    }
  }else if(p.id==='home'||p.id==='den'||p.id==='estate'){
    box(id===2?0xec9a69:0x8e4368,x,.852,z,1.49,.286,.524);box(c,x,1.138,z-.163,1.5,.52,.221)
    for(let k=0;k<2;k++)box(k?cream:c,x+(k?-.46:.51),1.163,z,.354,.35,.148,0,0,.215)
    shape('cyl',iron,x+side*.875,1.13,z,.035,1.18,.051)
    shape('cone',gold,x+side*.875,1.739,z,.208,.32,.206,0,0,0,true)
  }else{
    for(let j=0;j<7;j++){
      const h=.3+r()*.758
      neon(rainbow[j%6],x+(j-3)*.247,.56+h/2,z,.19,h,.167)
    }
  }
}
function crown(rig,x,y,id,p,c,face,r,motion){
  const {shape,box,neon,scene}=rig
  if(p.id==='den'){
    box(face,x,y+.354,-5,5.79,.686,2.78)
    for(let j=0;j<7;j++){
      const u=x+(j-3)*.748
      box(iron,u,y+.346,-3.59,.631,.514,.111)
      for(let k=0;k<2;k++)neon(r()>.35?0xe59568:0x573566,u+(k?-.15:.15),y+.363,-3.5,.224,.362,.084)
    }
    neon(c,x,y+.716,-3.51,5.874,.066,.13)
    box(iron,x+2.3,y+.981,-4.52,1.199,.42,1.09)
    for(let j=0;j<2;j++)box(iron,x-1.7+j*.24,y+1.04,-4.88,.037,1.21+j*.35,.04)
    for(let j=0;j<5;j++)box(steel,x-1.583,y+1.322+j*.104,-4.88,.772+j*.067,.016,.026)
  }else if(p.id==='records'||p.id==='press'){
    const rotate=new T.Group();scene.add(rotate);const table=scenery(rotate)
    record(table,0,0,0,.8,c)
    table.neon(gold,.57,.03,.09,.15,.025,.03);table.neon(gold,.56,.09,.09,.12,.023,.03)
    table.finish();rotate.position.set(x,y+.459,-3.49)
    motion.push(t=>{rotate.rotation.z=-t*.646})
    for(let j=0;j<5;j++)for(const k of [-1,1]){
      const h=.092+.14*(1+cos(j*1.25))+(4-j)*.048
      neon(rainbow[j],x+(1.21+j*.33)*k,y+.04+h*.5,-3.47,.224,h,.087)
    }
  }else if(['radio','gig1','archive'].includes(p.id)){
    for(const side of [-1,1])box(steel,x+side*.241,y+.71,-4,.061,1.42,.085,0,0,side*.199)
    for(let j=0;j<6;j++)box(iron,x,y+j*.23,-4,.799-j*.106,.074,.046)
    shape('bulb',gold,x,y+1.453,-4,.095,.095,.095,0,0,0,true)
    for(let j=0;j<3;j++)shape('ring',j<2?c:0xff768d,x,y+1.453,-4,.32+j*.24,.32+j*.24,.14,0,0,0,true)
    for(const k of [-1,1]){
      shape('cyl',iron,x+k*2,y+.435,-4,.082,.81,.087)
      shape('cyl',steel,x+k*2,y+.79,-4,.646,.156,.637,0,.49,k*.36)
    }
  }else if(['gig6','gig7','dates','business'].includes(p.id)){
    shape('rock',face,x,y,-5.094,2.39,1.106,2.19)
    for(let j=0;j<4;j++)shape('ring',rainbow[j+1],x,y-.164,-4.09+j*.013,1.611+j*.39,1.452+j*.178,.517,0,0,0,true)
  }else if(id===2){
    for(let j=0;j<2;j++)box(j?0x80475b:face,x,y+.285,-4.561-j*1.57,6.429,.153,2.215,0,(j?1:-1)*.314)
    for(let j=0;j<21;j++){
      const cx=x+(j-10)*.307
      box(cream,cx,y+.226,-4.49,.044,.316,2.225,0,-.314)
    }
  }else if(p.id==='gig0'||p.id==='artist'){
    for(let i=0;i<6;i++){
      box(face,x,y+i*.079,-3.831,6.05-i*.862,.106,.64)
      neon(i%2?c:cream,x,y+i*.079,-3.494,6.05-i*.862,.022,.03)
    }
  }else{
    for(let j=0;j<2;j++){
      const u=x+(j?.673:-1.69),h=.34+r()*1.52
      shape('cyl',steel,u,y+h*.5,-5.65,.293,h,.275)
      shape('cyl',ink,u,y+h,-5.65,.37,.101,.334)
      shape('cyl',c,u,y+h-.103,-5.65,.317,.048,.309,0,0,0,true)
      box(iron,u+.67,y+.281,-4.552,.975,.581,1.049)
    }
  }
}
function vines({shape},x,y,z,r,id){
  const color=id===2?0x2e5044:0x245359
  shape('cyl',0xb35946,x,y+.174,z,.224,.348,.247)
  shape('cyl',0xf69962,x,y+.317,z,.259,.063,.253)
  for(let j=0;j<12;j++){
    const t=j*PI/6,h=.341+r()*.316
    shape('rock',j%2?color:0x4c8759,x+.23*sin(t),y+.466+r()*.249,z+.193*cos(t),.073,.062,h*.69,t,-.611-r()*.52)
  }
}
function foyer(rig,x,p,c,face,i,id,r,motion){
  const {box,neon,shape,surface}=rig
  const h=[3.976,3.614,3.749,3.533,3.97][i]+(id===1?.127:0)
  const mark=blocks[id].route+'.'+(i+1)
  box(face,x,h*.5,-5.598,7.562,h,4.276)
  box(ink,x,1.285,-3.42,6.943,2.53,.229)
  for(const side of [-1,1]){
    const x0=x+side*3.512
    box(face,x0,1.397,-3.041,.629,2.794,1.442)
    for(let j=0;j<9;j++)box(iron,x0,.18+j*.299,-2.307,.557,.023,.025)
    box(iron,x0,1.343,-2.261,.121,2.554,.087)
    if(id!==2)neon(c,x0,1.419,-2.199,.049,2.135,.061)
    box(face,x+side*2.012,.269,-2.843,2.491,.54,.814)
    display(rig,x+side*2.02,p,c,side,id,r)
    box(iron,x+side*.749,1.161,-2.888,.167,2.346,1.069)
    box(0x342842,x+side*.329,1.156,-2.979,.619,2.25,.113)
    neon(side===1?0x713b53:0x864558,x+side*.331,1.462,-2.898,.513,1.19,.058)
    for(let j=0;j<5;j++)box(0x4f273e,x+side*.33,1.986-j*.061,-2.84,.515,.036,.064)
    box(gold,x+side*.129,1.13,-2.79,.047,.338,.109)
    neon(c,x+side*.607,1.23,-2.795,.028,2.1,.06)
    if(p.kind==='gig'){
      for(let j=0;j<2;j++){
        const xp=x+side*(.85+.62*j)
        shape('cyl',0xb58349,xp,.412,-2.041,.03,.824,.032)
        shape('cyl',gold,xp,.068,-2.041,.142,.083,.145)
        shape('bulb',gold,xp,.832,-2.041,.072,.072,.073,0,0,0,true)
      }
      box(0xa4214c,x+side*1.12,.68,-2.041,.58,.077,.078)
    }else if(p.id!=='den'||side<0)vines(rig,x+side*3.07,0,-2.045,r,id)
    for(let j=0;j<7;j++)shape('bulb',j%2?c:cream,x+side*(.341+j*.479),2.487,-1.924,.039,.042,.039,0,0,0,true)
  }
  if(p.id==='den')vines(rig,x+1.11,0,-2.16,r,id)
  box(iron,x,.074,-2.626,1.588,.148,.752)
  neon(c,x,.131,-2.238,1.498,.027,.032)
  const header=p.kind==='gig'?'DOORS  /  '+mark:p.tag.toUpperCase()
  surface(x,2.267,-2.184,1.813,.266,244,36,(g,w,h)=>{
    g.fillStyle='#170e26';g.fillRect(0,0,w,h);g.fillStyle=c
    g.textAlign='center';g.font='bold 22px monospace';g.fillText(header,w/2,25,w*.949)
  })
  const cloth=p.id==='artist'||p.id==='gig0'||id===2
  if(cloth){
    for(let j=0;j<20;j++){
      const u=x-3.443+j*.363
      const fill=j%2?cream:face
      box(fill,u,2.672,-2.446,.37,.129,1.432,0,.185)
      box(fill,u,2.503,-1.746,.37,.194,.092)
    }
  }else{
    box(iron,x,2.576,-2.619,7.272,.229,1.376)
    neon(c,x,2.59,-1.922,7.239,.049,.044)
  }
  box(iron,x,3.139,-2.917,7.328,.944,1.369)
  surface(x,3.144,-2.198,6.597,.845,770,99,(g,w,h)=>logotype(g,w,h,p,c,i))
  box(face,x,h-.117,-3.327,7.479,.246,1.386)
  neon(c,x,h-.052,-2.622,7.391,.047,.028)
  crown(rig,x,h,id,p,c,face,r,motion)
}

export function buildRow(rig,id){
  const r=random(181+id*51),motion=[]
  const {box,neon,shape,surface}=rig
  const b=blocks[id]
  b.places.forEach((p,i)=>foyer(rig,(i-2)*cityWidth,p,paint[id][i],facings[id][i],i,id,r,motion))
  for(let j=0;j<6;j++){
    const x=(j-2.5)*cityWidth
    if(id===2){
      palmTree(rig,x,4.79+r()*1.19,-2.31,149+j);continue
    }
    box(iron,x,1.96,-2.317,.156,3.92,.151)
    box(ink,x,3.86,-1.95,.282,.104,1.264)
    neon(cream,x,3.78,-1.49,.241,.087,.444)
    if(j%2)for(let k=0;k<6;k++)neon(rainbow[k],x,1.57+.117*k,-2.22,.148,.085,.045)
    if(j===5)continue
    for(let k=0;k<=15;k++){
      const q=k/16,v=x+q*cityWidth
      const y=3.771-.216*sin(PI*q)
      box(iron,v+cityWidth/32,y,-1.714,cityWidth/16+.015,.02,.023,0,0,-.087*cos(q*PI))
      shape('cyl',iron,v,y-.045,-1.714,.027,.09,.029)
      shape('bulb',rainbow[(k+j)%6],v,y-.113,-1.714,.047,.065,.052,0,0,0,true)
    }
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
  // Rows of canopy bulbs share a single halo texture. Lights glow softly
  // after dusk without needing a separate shadow pass for each fixture.
  const {m}=surface(0,2.91,-1.61,39,3.99,1950,200,(g,w,h)=>{
    for(let j=0;j<5;j++){
      for(let k=0;k<16;k++){
        const x=(j+k/16)*390,y=62+10*sin(PI*k/16)
        const halo=g.createRadialGradient(x,y,0,x,y,25)
        const hue=['#ff758c','#ffb974','#ffe595','#88fdb2','#78dcfe','#a363ff'][(k+j)%6]
        halo.addColorStop(0,hue+'e8');halo.addColorStop(.21,hue+'46');halo.addColorStop(1,hue+'00')
        g.fillStyle=halo;g.fillRect(x-25,y-25,50,50)
      }
      const cx=(j+.5)*390,y=88
      const light=g.createRadialGradient(cx,y,0,cx,y,143)
      light.addColorStop(0,paint[id][j]+'38');light.addColorStop(1,paint[id][j]+'00')
      g.fillStyle=light;g.fillRect(cx-143,0,286,200)
    }
  },0,true)
  m.material.blending=T.AdditiveBlending
  return t=>motion.forEach(fn=>fn(t))
}
