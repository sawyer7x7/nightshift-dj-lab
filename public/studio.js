import {postcard} from './postcard.js'
import {drawCover} from './record-art.js'
import {tape} from './tape.js'
import {flyer} from './flyers.js'
import {extras} from './upgrade.js'
import {architecture} from './architecture.js'
import {lounge,wallArt,lampAndPlants} from './furniture.js'
import {objects} from './props.js'
import * as T from './vendor/three.module.min.js'
import {random,dancers} from './dancers.js'
import {palettes,color,hex} from './look.js'
import {consoleGear} from './scenery.js'
import {orbit} from './orbit.js'

function landscape(view,r){
  return (g,w,h,side=false)=>{
    const fill=(c,x,y,W,H)=>{g.fillStyle=c;g.fillRect(x,y,W,H)}
    const disk=(c,x,y,rad)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill()}
    const sky=g.createLinearGradient(0,0,0,h)
    const gradients=[['#151348','#612b97','#fd7093'],['#473584','#fd7c6a','#ffe198'],['#080d3b','#194b7d','#6dd4e0'],['#0d1451','#b340a6','#85cfee']]
    gradients[view].forEach((c,i)=>sky.addColorStop(i*.5,c));fill(sky,0,0,w,h)
    for(let i=0;i<236;i++){
      const x=r()*w,y=r()*.59*h
      fill(i%2?'#fff1b5':'#bdd4ff',x,y,1+r()*2,1+r()*2)
      if(i%14===0){fill('#ffe9ae',x-4,y,9,1);fill('#ffe9ae',x,y-4,1,9)}
    }
    g.shadowColor='#ff9893';g.shadowBlur=34
    if(!side)disk(view===1?'#ffeaa4':'#fff3bf',w*.695,h*.32,view===1?65:46)
    g.shadowBlur=0
    if(view===3&&!side){
      disk('#ed65d1',w*.68,h*.34,43)
      g.strokeStyle='#73ffff';g.lineWidth=5;g.beginPath();g.ellipse(w*.69,h*.33,81,16,-.33,0,Math.PI);g.stroke()
    }
    if(view===0||view===2){
      for(let j=0;j<3;j++)for(let i=0;i<28;i++){
        const x=i*w/27+r()*10-12,y=h*(.36+r()*.34+j*.13)
        const c=['#4c347e','#302562','#171843'][j]
        if(view===2){
          g.fillStyle=['#164971','#122f44','#0b2040'][j];g.beginPath();g.moveTo(x,y-68);g.lineTo(x-44,h);g.lineTo(x+44,h);g.fill()
        }else{
          fill(c,x,y,46,h);if(i%3===0)fill(c,x+10,y-38,4,44)
          if(i%4===0)fill('#ff6594',x,y,37,4)
          for(let k=0;k<4;k++)for(let n=0;n<16;n++)if(r()<.66)fill(n%5?'#faab7b':'#4ae0ff',x+5+k*8,y+9+n*12,4,5)
        }
      }
    }else{
      fill('#2d5489',0,h*.56,w,h*.44)
      for(let i=0;i<540;i++){
        const x=r()*w,y=r()*h*.44
        fill(Math.abs(x-w*.695)<19+r()*71?'#ffc384':i%2?'#4186c3':'#353c87',x,h*.56+y,8+24*r(),1+3*r())
      }
    }
  }
}
function poster(id,variant,r){
  return (g,W,H)=>{
    const colors=['#ec5777','#7fe7c3','#ffae4f','#a086f1']
    const c=colors[id],bg=['#43153e','#132f55','#4b2153','#211440'][id]
    g.fillStyle=bg;g.fillRect(0,0,W,H);g.translate(W*.5,H*.48)
    switch(variant){
      case 0:
        for(let i=0;i<24;i++){
          g.fillStyle=i%2?'#f9dcaa':c;g.rotate(.263);g.fillRect(-6,-112,12,73)
        }
        g.fillStyle=bg;g.beginPath();g.arc(0,0,32,0,7);g.fill()
        g.fillStyle=c;g.beginPath();g.arc(0,0,16,0,7);g.fill();break
      case 1:
        for(let i=0;i<113;i++){g.fillStyle='#ddd9ff';g.fillRect(r()*256-128,r()*274-137,2,2)}
        g.fillStyle=c;g.beginPath();g.arc(0,0,69,0,7);g.fill()
        g.lineWidth=7;g.strokeStyle='#fff0b5';g.beginPath();g.ellipse(0,0,107,21,-.44,0,3.27);g.stroke();break
      case 2:
        for(let i=0;i<20;i++){g.fillStyle=i%2?'#fcd775':'#cea054';g.beginPath();g.arc(0,0,96-4*i,0,7);g.fill()}
        g.fillStyle=bg;g.beginPath();g.arc(0,0,27,0,7);g.fill();break
      case 3:
        for(let i=0;i<7;i++)for(let j=0;j<7;j++){
          g.fillStyle=(i+j)%3===0?'#f3aa93':(i+j)%4===2?'#fcde80':c
          g.beginPath();g.arc(i*30-90,j*30-90,14,0,Math.PI*(r()>.5?2:1));g.fill()
        }
    }
    g.font='italic 1000 38px Arial';g.fillStyle='#fff6da';g.textAlign='center'
    g.fillText((variant===0?['GROOVE','MIDNIGHT','SOLAR','SIDE B']:['ORBIT','TIDE','LUNA','DAYBREAK'])[id],0,-134,224)
    g.font='bold 17px Consolas';g.fillText(['FRIDAY   /   23:00','FREE ENTRY   *   04','SOUL    +    BASS','RADIO   /   108.0'][id],0,151)
  }
}
export function studio(scene,camera,rig,options,settings={}){
  const {box,neon,shape,sign,surface}=rig
  const {look,gear={},section}=options,style=look.home
  const pal=palettes[look.stage.palette][1],r=random(65234),dark=0x181529,white=0xffe6cb
  const paint=color(style.walls),linen=color(style.linen),accent=color(style.accent)
  const A=style.layout===1?-1:1,Z=style.layout===2?.14:-.94
  const lodge=options.property==='pines',sea=options.property==='cove',orbitRoom=options.property==='orbit',loft=options.property==='loft'
  const garden=options.property==='atrium'
  const warm=lodge?0xff9548:orbitRoom?0x888eec:0xffb876
  const lightColor=style.accent===0?0x7686ff:accent
  const lamp=(c,x,y,z,i,d)=>{
    const l=new T.PointLight(c,i,d,1.6);l.position.set(x,y,z);scene.add(l);return l
  }
  const hemi=new T.HemisphereLight(0xe3e2ff,0x755476,1.06)
  const key=new T.DirectionalLight(0xffddc5,.97);key.position.set(2,4,3)
  scene.background=new T.Color(0x171533)
  scene.add(hemi,key)
  if(sea){hemi.color.set(0xfff3ca);hemi.intensity=1.43;key.color.set(0xffc488);key.intensity=1.44}
  if(orbitRoom){hemi.color.set(0x988aff);key.color.set(0x83faff)}
  if(lodge)hemi.color.set(0xffd9bc)
  if(garden){hemi.color.set(0xb4ffda);key.color.set(0xffd7a3);key.intensity=1.57}
  const soft=new T.DirectionalLight(0xffeccd,section==='artist'?1.77:.54)
  soft.position.set(-1,1.5,3.5);scene.add(soft)
  if(section==='artist')lamp(pal[1],-1.21,1.754,.68,4,3)
  const deskGlow=lamp(0xb4f4ed,0,1.22,Z+.78,2.8,2.65)
  if(orbitRoom)lamp(0xff9fcd,1.2,2.26,1.36,3.16,3.738)
  if(garden)lamp(0x5cfaca,0,2.45,-3.34,7.84,5.5)
  const edge=lamp(lightColor,2.03*A,2.55,-1.72,7.1,5.25)
  const bedGlow=lamp(warm,-2.85*A,1.61,-1.27,4.9,4.23)
  const back=lamp(0x8a7eff,-.32,2.95,-2.71,4,4.2)
  // Floorboards, skirting and a three-sided room.
  const floor=[0xa56845,0x664344,0x595770,0x24253c,0x493451][style.wood]
  box(dark,0,-.092,0,8.75,.16,7.56)
  for(let j=0;j<20;j++)for(let k=0;k<6;k++){
    const n=.9+.18*r()
    const w=style.wood===3?.717:1.44
    for(let q=0;q<(style.wood===3?2:1);q++){
      const x=-4.32+(k*(style.wood===3?2:1)+q+.5)*w
      const c=style.wood===3?((k*2+q+j)%2?0x343049:0xa29ab3):new T.Color(floor).multiplyScalar(n).getHex()
      box(c,x,-.028,-3.12+j*.353,w-.005,.062,.35)
    }
  }
  const {wide}=architecture(scene,rig,options,landscape(style.view,r),r,A)
  const animations=objects(scene,rig,options,A)
  wallArt(rig,options,A)
  // Diffusers and wall-mounted records make the side views distinct.
  for(let k of [-1,1]){
    const side=k*A
    if(k<0&&style.sign||sea)continue
    for(let i=0;i<9;i++){
      const x=side*(loft||lodge||orbitRoom?4.065:4.146),z=-.81+i*.168
      if(k===1)box(i%2?0x653f45:0x895745,x,1.918,z,.083,2.328,.116)
      else if(i%3===0)for(let j=0;j<2;j++){
        const y=2.029+j*.579,z2=-1.164+i*.212
        shape('disc',dark,x,y,z2,.264,.041,.264,0,0,Math.PI*.5)
        shape('disc',pal[(i+j)%5],x-side*.031,y,z2,.109,.022,.109,0,0,Math.PI*.5)
        shape('disc',dark,x-side*.046,y,z2,.021,.011,.021,0,0,Math.PI*.5)
      }
    }
    if(k===1)for(let j=0;j<3;j++)neon(pal[j],side*4.08,2.054,-.462+.349*j,.037,1.11+.379*sin(2*j),.043)
  }
  const won=(options.shows||[]).map((v,i)=>v?i:null).filter(v=>v!=null).reverse()
  if(options.posterId!=null)won.unshift(...won.splice(won.indexOf(options.posterId),1))
  let used=0
  for(let i=0;i<4;i++){
    const x=(i<2?-1:1)*(2.556+.956*(i%2)),y=2.34+(i%2?.19:-.067)
    if(lodge&&x*A<0||style.display&&x*A>0)continue
    if(options.personalCover&&!style.display&&x*A>0&&i%2===0){
      const record=options.personalCover
      box(record.spins?.length>=3?0xffbb43:dark,x,y,-3.17,.946,.946,.092)
      surface(x,y,-3.115,.876,.876,384,384,(g,w,h)=>drawCover(g,w,h,record))
      continue
    }
    if(style.posters!==4&&(!wide||i%2===0)){
      if(wide){for(const k of [-1,1])box(dark,x+k*.344,3.098,-3.209,.019,1.122,.019)}
      box(dark,x,y,-3.184,.874,1.235,.114)
      const venue=style.posters===0?won[used++]:undefined
      const face=venue==null?poster(i,style.posters,r):(g,W,H)=>flyer(g,W,H,venue,options.name,options.shows[venue],venue===options.posterId?options.posterKey:undefined)
      surface(x,y,-3.115,.777,1.133,256,352,face)
    }
  }
  if(style.posters===0&&!used&&won.length){
    box(dark,.78*A,2.481,-2.949,.594,.849,.064)
    surface(.78*A,2.481,-2.91,.56,.799,256,352,(g,W,H)=>flyer(g,W,H,won[0],options.name,options.shows[won[0]],options.posterKey))
  }
  if(style.lights!==3)for(let i=0;i<=46;i++){
    const x=-4.08+i*.1775,y=3.52-.272*Math.abs(sin(i/14.66*Math.PI))
    const c=style.lights===0?pal[i%5]:style.lights===1?0xffca71:0x87dafa
    box(dark,x,y,-2.958,.197,.014,.019,0,0,-.266*cos(i/14.66*Math.PI)*Math.sign(sin(i/14.66*Math.PI)))
    if(i%2===0)shape('bulb',c,x,y-.074,-2.944,.041,.065,.041,0,0,0,true)
  }
  function plant(x,y,z,size){
    shape('cyl',0xd6745a,x,y+.119*size,z,.165*size,.244*size,.165*size)
    shape('cyl',dark,x,y+.247*size,z,.133*size,.028*size,.133*size)
    for(let j=0;j<13;j++){
      const f=j*2.356,reach=(.035+.124*r())*size
      shape('rock',j%2?0x308461:0x64ab53,x+reach*sin(f),y+(.39+.25*r())*size,z+reach*cos(f),.078*size,.226*size,.065*size,f,.35+.41*r())
    }
  }
  // Bedspread, pillows and the little bedside lamp.
  const bed=-2.99*A
  lounge(rig,options,A)
  lampAndPlants(rig,options,A)
  // Record crates, a display cabinet and collectibles.
  const shelf=2.989*A
  const crate=(x,y,z,n=25)=>{
    box(0x704a3d,x,y+.1,z,.695,.2,.413)
    for(let j=0;j<n;j++)box(j%3===2?0xe2c29b:j%6===0?dark:pal[j%5],x-.319+j*.643/n,y+.218,z,.015,.378+r()*.045,.351,0,0,.031*sin(j+.4))
    for(const k of [-1,1])box(0x946043,x+.34*k,y+.177,z,.026,.357,.414)
    box(0x936441,x,y+.153,z+.215,.714,.305,.031)
    box(dark,x,y+.215,z+.232,.176,.053,.008)
  }
  for(let i=0;i<3;i++)box(0x553643,shelf,.109+i*.563,-2.596,2.015,.072,.726)
  for(const k of [-1,0,1])box(0x523440,shelf+k*.952,.671,-2.606,.068,1.188,.715)
  for(const k of [-1,1]){
    crate(shelf+.471*k,.148,-2.541)
    if(style.shelf===0)crate(shelf+.471*k,.718,-2.541)
    else if(style.shelf===1){
      box(dark,shelf+.471*k,.907,-2.424,.771,.326,.185)
      for(let j=0;j<8;j++)for(let i=0;i<3;i++)neon(pal[(j+i)%5],shelf+.471*k-.293+.081*j,.821+.083*i,-2.32,.061,.055,.024)
    }else if(style.shelf===2)plant(shelf+.48*k,.712,-2.551,.67)
    else{
      shape('cyl',0xd49b39,shelf+.48*k,.856,-2.52,.061,.26,.061)
      shape('bulb',0xfbd975,shelf+.48*k,.99,-2.52,.147,.147,.147)
      box(dark,shelf+.48*k,.767,-2.52,.347,.096,.315)
    }
  }
  for(const [i,show] of (options.tapes||[]).entries()){
    if(!show)continue
    const x=shelf+(i-1.5)*.458
    box(dark,x,.722,-2.224,.434,.278,.069)
    surface(x,.723,-2.184,.424,.261,480,295,(g,w,h)=>tape(g,w,h,show))
  }
  const count=options.trophies||0
  for(let i=0;i<count;i++){
    const x=shelf+(i-3.5)*.213
    shape('disc',0xffc259,x,1.438,-2.262,.09,.023,.09,0,Math.PI/2)
    shape('cyl',warm,x,1.342,-2.264,.014,.148,.014)
    box(dark,x,1.297,-2.254,.166,.035,.124)
  }
  plant(2.354*A,1.267,-2.711,.632)
  crate(2.667*A,0,-.799)
  if(gear.crate)for(let i=0;i<2;i++)crate((style.corner?2.537:3.47)*A,.424*i,style.corner?.016:-.724)
  const rugZ=1.148
  if(style.rug<=1){
    shape('disc',dark,0,.016,rugZ,1.489,.022,1.489)
    for(let j=0;j<7;j++){
      const d=1.423-.134*j
      shape('ring',style.rug===1?pal[j%5]:j%3===0?paint:0x393550,0,.031,rugZ,d,d,.158,0,Math.PI/2)
    }
    shape('disc',style.rug===1?warm:accent,0,.031,rugZ,.493,.013,.493)
    shape('disc',dark,0,.039,rugZ,.067,.018,.067)
  }else if(style.rug===2||style.rug===3){
    for(let j=0;j<8;j++)for(let i=0;i<10;i++){
      box((j+(style.rug===2?i:0))%2?linen:accent,-1.711+i*.38,.025,rugZ-.994+j*.28,.379,.022,.276)
    }
  }
  // Baked contact shadows and pools of reflected window light.
  const occlusion=surface(0,.014,.26,8.43,6.917,1024,864,(g,w,h)=>{
    g.setTransform(w/8.43,0,0,h/6.917,w*.5,h*.5-.26*h/6.917)
    function shade(x,z,dx,dz,opacity=.56,c='12,6,24'){
      g.save();g.translate(x,z);g.scale(dx,dz)
      const gradient=g.createRadialGradient(0,0,0,0,0,1)
      gradient.addColorStop(0,'rgba('+c+','+opacity+')')
      gradient.addColorStop(.55,'rgba('+c+','+opacity*.77+')')
      gradient.addColorStop(1,'rgba('+c+',0)')
      g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore()
    }
    shade(0,-1.516,2.37,2,.27,'138,92,255')
    shade(-3*A,.362,1.28,1.311,.2,'254,104,120')
    shade(bed,-1.236,1.67,2.27,.88);shade(bed,-.07,1.38,.64,.62)
    shade(shelf,-2.704,1.68,1,.94);shade(0,Z+.546,1.85,.922,.72)
    shade(2.667*A,-.79,.66,.473,.72)
    if(gear.crate||style.corner)shade(3.47*A,-.858,.83,.831,.75)
    if(style.sidecar)shade(-2.354*A,.783,.914,.617,.77)
    if(style.plant)shade(1.992*A,-1.507,.563,.562,.66)
    for(let k of [-1,1]){
      shade(k*1.109,Z+.551,.358,.764,.86)
      shade(k*4.023,-.54,.59,5,.44)
    }
    shade(0,-3.116,6.713,.853,.58)
  },0,true)
  occlusion.m.rotation.x=-Math.PI/2
  let tail,cat
  if(style.companion!==3){
    cat=[0xf18f39,0x29212d,0xf4dfc7][style.companion]
    const x=bed-.225*A,z=-.468
    shape('bulb',cat,x,.835,z,.325,.161,.224)
    shape('bulb',cat,x+.186*A,.971,z+.112,.17,.149,.145)
    for(const k of [-1,1]){
      shape('cone',cat,x+.186*A+.093*k,1.087,z+.119,.059,.143,.072)
      box(dark,x+.186*A+.067*k,.977,z+.24,.051,.012,.014,0,0,k*.14)
      shape('bulb',white,x+.186*A+.083*k,.744,z+.195,.067,.042,.074)
    }
    shape('bulb',0xd26567,x+.186*A,.955,z+.257,.021,.014,.016)
    tail=new T.Mesh(new T.CylinderGeometry(.034,.057,.381,7).translate(0,.19,0),new T.MeshLambertMaterial({color:cat}))
    tail.position.set(x-.259*A,.802,z+.078);scene.add(tail)
  }
  const height=1.017+(look.artist.height-3)*.037,desk=Z+.564
  const W=gear.deck>=2?2.67:2.44
  for(const k of [-1,1]){
    box(dark,k*(W/2-.109),.439,desk,.125,height-.141,.705)
    box(0x4b3440,k*(W/2-.108),.053,desk,.275,.103,.806)
  }
  const finish=[0x915644,0x558da3,0x2a273b,0x302645,0x884734][style.console]
  box(finish,0,height-.141,desk,W,.124,.829)
  animations.push(...extras(scene,rig,options,A,desk,W,height))
  neon(lightColor,0,height-.139,desk+.421,W*.98,.031,.012)
  const meters=consoleGear(rig,desk,height,pal,gear.deck||0,.779,options.mat)
  for(const k of [-1,1]){
    const x=k*(W/2-.136),s=gear.monitor?.217:.148
    box(dark,x,height+.04,desk+.038,s*1.68,.273+s,s*1.6)
    shape('cyl',gear.monitor?warm:pal[1],x,height-.013,desk+.038+s*.82,s*.64,.022,s*.64,0,Math.PI/2)
    shape('cyl',0x30253e,x,height-.013,desk+.062+s*.82,s*.416,.025,s*.416,0,Math.PI/2)
    shape('cyl',white,x,height+.158,desk+.038+s*.82,s*.274,.016,s*.274,0,Math.PI/2)
  }
  if(gear.stream){
    shape('cyl',dark,-1.46,1.033,desk+.29,.019,2.06,.019)
    shape('ring',white,-1.46,2.104,desk+.29,.267,.267,.1,0,0,0,true)
    box(dark,-1.46,2.039,desk+.296,.145,.201,.036)
    neon(0xff3555,-1.414,2.106,desk+.325,.026,.018,.012)
  }
  const frontZ=desk+(style.console===2?.471:.311)
  const display=surface(0,.612,frontZ,1.574,.534,672,256,()=>{})
  box(dark,0,.61,frontZ-.034,1.652,.619,.057)
  // The other leg of the desk holds the optional Night Line ticket.
  if(options.cityPass){
    const foil=options.cityPass===2,x=-A*(W/2-.125),y=.66
    const label=surface(x,y,desk+.477,.498,.293,420,240,(g,w,h)=>{
      const edge=foil?'#ffde82':'#aaddff'
      g.fillStyle='#0b0a1b';g.fillRect(0,0,w,h)
      g.strokeStyle=edge;g.lineWidth=8;g.strokeRect(9,9,w-18,h-18)
      for(let j=0;j<6;j++){
        g.fillStyle=['#fe5c8e','#ff934f','#ffda60','#58fcad','#54c8ff','#9553f9'][j]
        g.fillRect(15,24+j*9,w-30,9)
      }
      g.fillStyle='#fff6ee';g.font='italic 900 59px Arial';g.textAlign='center'
      g.fillText('NIGHT LINE',w/2,145,363)
      g.fillStyle=edge;g.font='bold 37px Consolas'
      g.fillText(foil?'08 / FOIL EDITION':'08 / FIRST PRESS',w/2,195,w-40)
    })
    label.m.rotation.z=A*.091
    box(0xffc577,x,y+.146,desk+.489,.077,.053,.021)
  }
  if(options.card){
    const c=options.card
    // A clipped postcard on the near leg, clear of the record screen.
    const x=A*(W/2-.116),y=.636
    const frame=surface(x,y,desk+.454,.51,.319,480,300,(g,w,h)=>postcard(g,w,h,c.room,options.name,c))
    frame.m.rotation.z=-A*.079
    box(0xffbc68,x,y+.161,desk+.463,.058,.046,.02)
    box(dark,x,y+.154,desk+.48,.042,.016,.018)
  }
  const projection=orbit(display.ctx,r,look.stage,pal)
  const print=options.photo?new Image():null
  if(print)print.src=options.photo
  let orb
  if(gear.mirror){
    box(dark,1.503,3.351,-.77,.018,.684,.018)
    orb=new T.Mesh(new T.IcosahedronGeometry(.285,1),new T.MeshStandardMaterial({color:0xe1d2fc,metalness:.24,flatShading:true,roughness:.31}))
    orb.position.set(1.503,3.014,-.77);scene.add(orb)
    for(let j=0;j<52;j++)shape('bulb',pal[j%5],4.142,r()*3.5,-2.76+r()*4,.017,.024,.023,0,0,0,true)
  }
  rig.finish()
  options.playerZ=Z
  const crowd=dancers(scene,8,options)
  let lastPanel=-1
  function draw(b,body,e,lift,t,dt,bpm,audio,events,cam){
    const pulse=settings.soft?.24:audio?.thump??.27
    if(t-lastPanel>.057){
      for(const animate of animations)animate(t,pulse,e)
      projection(settings.soft?t:b,settings.soft?.41:e,pulse,settings.soft?.2:audio?.shimmer??.2,settings.soft?0:lift,0,settings.soft?null:audio?.bands)
      if(print?.naturalWidth&&print.complete){
        const g=display.ctx
        g.fillStyle='#110f20';g.fillRect(105,0,462,256)
        g.drawImage(print,113,3,446,250)
      }
      display.tex.needsUpdate=true;lastPanel=t
    }
    if(tail)tail.rotation.set(.59+.29*sin(t*2.15),0,A*(1.28+.19*sin(t*1.7)))
    if(orb)orb.rotation.y=t*.46
    edge.intensity=5.28+1.08*sin(t*.44)+e*1.81;back.intensity=3.8+e*1.21
    bedGlow.intensity=4.53+.23*sin(t*1.58);deskGlow.intensity=1.03+pulse*.71+lift*.56
    const portrait=section==='artist'
    meters(audio,dt,e,settings.soft)
    const stats=crowd.update(body,e,lift,dt,bpm,audio,events,portrait?'artist':'home')
    const drift=settings.still?0:sin(t*.172),narrow=camera.aspect<1.25
    if(options.visitor){
      const width=narrow?Math.max(1.94,1.56/Math.max(.54,camera.aspect)):1.75
      camera.position.set(.39+drift*.084,1.51,Z+width)
      camera.lookAt(.45,1.236,Z-.05)
    }else if(portrait){
      const head=(1.531+[.024,.015,-.027,-.008,-.039,0,.034,-.031][look.artist.build])*(1.025+.044*(look.artist.height-3))
      if(options.closeup){camera.position.set(0,head+.041,2.569);camera.lookAt(0,head+.028,1.54)}
      else{
        const extra=(options.runway?.129:0)+Math.max(0,look.artist.height-3)*.077
        camera.position.set(.026,1.191,4.06+extra);camera.lookAt(0,.936,1.527)
      }
    }else if(cam===1){
      camera.position.set(1.16+.22*drift,1.648,Z+2.105);camera.lookAt(0,1.269,Z+.041)
    }else if(cam===2){
      camera.position.set(-1.22*A,1.64,2.28);camera.lookAt(bed,1.096,-.806)
    }else if(cam===3){
      camera.position.set((style.corner?1.764:2.344)*A,1.555,1.2);camera.lookAt(shelf,1.532,-2.34)
    }else{
      const d=narrow?6.17:garden?5.83:orbitRoom?5.747:sea?5.14:lodge?5.38:4.81
      const x=loft?-1.22:garden?.57:orbitRoom?-.58:sea?1.015:lodge?-1.31:1.494
      camera.position.set(A*(x+.262*drift),loft?2.324:orbitRoom?2.41:sea?2.392:2.736,d)
      camera.lookAt(0,section==='home'?1.28:wide||lodge?1.135:1.022,-1.279)
    }
    return stats
  }
  return {draw,crowd}
}
const {cos,sin}=Math
