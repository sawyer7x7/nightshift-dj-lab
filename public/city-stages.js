// One low-resolution mural per wall, with separate physical columns, fixtures
// and trusses. The murals are painted just once when entering a location.
const {PI,sin,cos}=Math
const iron=0x28252c,metal=0x58525a,rust=0x713926,red=0xa13724,ink=0x14131a
function masonry(g,w,h,pier,r){
  const row=pier?11:17
  g.fillStyle=pier?'#312738':'#2b2027';g.fillRect(0,0,w,h)
  const brick=pier?['#49363c','#503738','#62423f','#42303a']:['#51403a','#3b2f31','#593933','#48333a']
  for(let j=0;j<=h/row;j++){
    const y=j*row
    for(let x=j%2?-row:0;x<w;x+=row*2){
      g.fillStyle=brick[Math.floor(r()*4)]
      g.fillRect(x,y,row*2-1,row-1)
      g.fillStyle='#eaba8712';g.fillRect(x+2,y+1,r()*row*1.7,2)
      if(r()<.34){g.fillStyle='#110c1655';g.fillRect(x+1,y+row-3,row*1.8,2)}
    }
  }
  for(let i=0;i<175;i++){
    g.fillStyle=i%3?'#0000001e':'#d0955914'
    g.fillRect(r()*w,r()*h*.69,1+r()*6,h*.08+r()*h*.52)
  }
  const wash=g.createLinearGradient(0,0,0,h)
  for(const [v,c] of [[0,'#100c1beb'],[.27,'#120a1966'],[.69,'#18101c55'],[1,'#0a0813ed']])wash.addColorStop(v,c)
  g.fillStyle=wash;g.fillRect(0,0,w,h)
}
function flyers(g,x,y,r,handbill){
  const colors=['#b79a76','#c05a3d','#b4945e','#85668d','#5b9392']
  for(let i=0;i<9;i++){
    g.save();g.translate(x+r()*96,y+r()*47);g.rotate((r()-.5)*.32)
    g.fillStyle='#150f1a';g.fillRect(-1,-1,39,54)
    g.fillStyle=colors[i%5];g.fillRect(0,0,36,51)
    g.fillStyle='#241a25';g.font='bold 9px Arial'
    g.fillText(['RAW','SIDE B','LOUD','LATE',handbill][i%5],2,10,32)
    g.beginPath();g.arc(18,25,12,0,PI*2);g.fill()
    g.fillStyle=colors[i%5];g.fillRect(3,21,30,4);g.fillRect(3,27,30,1)
    g.fillStyle='#261b24';g.fillRect(2,39,32,3);g.fillRect(2,44,25,1)
    g.restore()
  }
}
function harbor(g,w,h,r,rear){
  // Manhattan-style setbacks across the river, a lit suspension bridge, and
  // cold steel mullions. Everything stays behind the glass at reverse angles.
  const y=h*.128,floor=h*.62
  g.save();g.beginPath();g.rect(0,y,w,floor-y);g.clip()
  const sky=g.createLinearGradient(0,y,0,floor)
  sky.addColorStop(0,'#162448');sky.addColorStop(.72,'#775b7c');sky.addColorStop(.89,'#ff9461');sky.addColorStop(.92,'#77485c');sky.addColorStop(1,'#211f3a')
  g.fillStyle=sky;g.fillRect(0,y,w,floor-y)
  for(let i=0;i<55;i++){
    const x=i*w/53,bw=w/54+r()*9,bh=(.034+.21*r()**2)*h,top=floor-h*.059-bh
    g.fillStyle=i%3?'#302941':'#3e3752';g.fillRect(x,top,bw,bh+4)
    if(i%5===2){g.fillRect(x+bw*.23,top-7,bw*.54,8);g.fillRect(x+bw*.5,top-17,1,18)}
    for(let j=top+4;j<floor-h*.068;j+=6)for(let k=x+2;k<x+bw-3;k+=5)if(r()<.52){
      g.fillStyle=r()>.63?'#deb16c':'#8c8db8'
      g.fillRect(k,j,2,3)
    }
    g.fillStyle='#f5b87280';g.fillRect(x,floor-h*(.055+r()*.034),bw*.42,1.5)
  }
  if(rear){
    g.fillStyle='#191c34';g.fillRect(0,h*.49,w,5)
    for(const k of [.29,.71]){
      const x=w*k
      g.fillRect(x-6,h*.24,12,h*.362);g.fillRect(x-12,h*.247,24,4)
      g.fillStyle='#ff644c';g.fillRect(x-1,h*.231,3,4);g.fillStyle='#191c34'
    }
    for(let i=0;i<109;i++){
      const x=i*w/108,t=.45-.198*((i/108-.5)/.21)**2
      g.fillStyle='#191c34';g.fillRect(x,h*t,1,h*(.49-t))
      g.fillStyle='#ffcd86';g.fillRect(x-1,h*t,3,3)
    }
  }
  const n=rear?24:32,b=w/n
  for(let j=0;j<n;j++){
    g.fillStyle=['#324fae27','#09225258','#afddff12','#16283742'][Math.floor(r()*4)];g.fillRect(j*b,y,b,h)
    g.fillStyle='#191a29';g.fillRect(j*b,y,j%4?3:8,h)
  }
  for(let j=0;j<7;j++){g.fillStyle='#1a1b2b';g.fillRect(0,y+j*(floor-y)/6-2,w,j%3?2:6)}
  g.restore()
}
function building(rig,width,H,depth,pier,r){
  const {surface}=rig
  for(const side of [-1,1,0]){
    const rear=side===0
    const z=rear?depth:-.37
    const widthM=rear?width*2:2*(depth+.37)
    surface(width*side,H/2,z,widthM,H+.22,1280,pier?480:300,(g,w,h)=>{
      masonry(g,w,h,pier,r)
      if(pier)harbor(g,w,h,r,rear)
      else{
        const band=h*.57
        g.fillStyle='#3b141ca4';g.fillRect(0,band,w,h)
        g.fillStyle='#a6634594';g.fillRect(0,band,w,3)
        g.fillStyle='#79563f';g.font='bold 74px Impact, sans-serif'
        g.fillText(rear?'04':'ESSEX CUT',80,band-24)
        for(let s=0;s<4;s++)flyers(g,s*287+143,h*.409,r,'04')
      }
      const n=pier?7:9
      for(let i=0;i<n;i++){
        const x=(i+.5)/n*w,top=h*(pier?.68:.35)
        const light=g.createRadialGradient(x,top,0,x,top,w*.091)
        light.addColorStop(0,pier?'#ffac465b':'#eb4d2767');light.addColorStop(1,'#7c170000')
        g.fillStyle=light;g.fillRect(x-w*.1,0,w*.2,h)
      }
      g.fillStyle='#0f0d17';g.fillRect(0,h*.94,w,h)
    },rear?PI:-side*PI/2)
  }
}
function plaque(rig,x,y,z,w,h,turn,big,small,pier){
  rig.surface(x,y,z,w,h,512,148,(g,W,H)=>{
    g.fillStyle=pier?'#c7873a':'#b5301f';g.fillRect(0,0,W,H)
    g.fillStyle=pier?'#201c25':'#25131b';g.fillRect(5,5,W-10,H-10)
    g.fillStyle=pier?'#efb451':'#f17948';g.textAlign='center'
    g.font='900 92px Arial';g.fillText(big,W/2,94,465)
    g.font='bold 20px monospace';g.fillText(small,W/2,125,465)
    for(let i=0;i<412;i++){g.fillStyle=i%3?'#19162074':'#fcaa391a';g.fillRect((i*71)%512,(i*9.7)%148,4+i%11,2)}
  },turn)
}
function basement(rig,W,H,wall){
  const {box,shape,neon}=rig
  for(let j=0;j<7;j++){
    const z=-8.18+j*2.95
    box(iron,0,H-.038,z,wall*2,.214,.35)
    box(ink,0,H-.164,z,wall*2,.06,.46)
    for(const k of [-1,1]){
      const x=k*(wall-.25)
      box(metal,x,H*.5,z,.39,H,.47)
      box(red,x,.75,z,.404,1.49,.492)
      box(ink,x,1.38,z,.409,.18,.51)
      neon(0xe56032,x*.94,H*.66,z,.07,.083,1.53)
      shape('cyl',iron,k*4.07,H-.311,z,.189,.121,.187,0,PI/2)
      if(j%2===0){
        box(ink,k*3,H-.284,z,2.1,.17,.31)
        neon(0xfaa85c,k*3,H-.382,z,1.91,.039,.189)
      }
    }
    if(j%2===1)neon(0xdf3921,0,H-.225,z,1.63,.041,.08)
  }
  for(const k of [-1,1]){
    for(let i=0;i<3;i++){
      const x=(4.07+i*.315)*k,a=i===0?.164:.069
      shape('cyl',i===1?iron:i===0?rust:red,x,H-.304,0,a,21,a,0,PI/2)
    }
    const x=k*(W-.13)
    shape('cyl',red,x,1.95,6.02,.115,3.92,.115)
    shape('ring',red,x,1.24,5.8,.22,.22,.31,0)
    box(iron,x,1.24,5.8,.413,.037,.041)
    for(let i=0;i<3;i++)box(iron,x,1.2*i+.1,6.02,.369,.076,.326)
    // Speakers stacked on salvaged road cases flank the riser.
    box(ink,k*3.32,1.21,-7.46,1.91,.75,.78)
    for(let i=0;i<2;i++)shape('cyl',metal,k*(2.92+i*.821),1.18,-7.06,.283,.044,.283,0,PI*.5)
    for(let i=0;i<8;i++)box(i%2?iron:rust,k*3.32,1.07+i*.048,-7.015,1.84,.015,.023)
  }
  for(let i=0;i<12;i++){
    const y=.12+i*.205,z=7.25+i*.26
    box(iron,-4.4,y,z,2.44,.241,.29);box(0xa69267,-4.4,y+.113,z-.142,2.44,.019,.04)
    if(i%2===0)box(ink,-3.23,y+.5,z,.053,1,.05)
  }
  box(rust,-3.23,2.22,8.783,.059,.069,4.06,0,-.66)
  box(ink,-4.35,3.25,10.61,1.79,2.15,.33)
  neon(0xf14227,-4.35,3.9,10.39,1,.21,.046)
  plaque(rig,0,2.99,10.48,5.62,1.66,PI,'CELLAR 04','E S S E X    C U T     /     N Y',false)
  for(const k of [-1,1])plaque(rig,k*4.52,2.94,-9.48,1.88,.68,-k*.23,'04','ESSEX CUT',false)
}
function warehouse(rig,W,H,wall){
  const {box,shape,neon}=rig
  const length=2*wall
  for(let j=0;j<6;j++){
    const z=-9.62+j*4.01
    box(iron,0,H-1.33,z,length,.204,.212)
    box(rust,0,H-1.22,z,length,.056,.31)
    for(let i=-7;i<=7;i++){
      box(metal,i*1.29,H-.661,z,.092,1.89,.119,0,0,i%2?.814:-.814)
    }
    for(const k of [-1,1]){
      const x=k*(wall-.27)
      box(metal,x,H*.5,z,.35,H,.25)
      for(const p of [-1,1])box(iron,x,H*.5,z+p*.137,.58,H,.08)
      box(0xba782c,x,.96,z,.6,1.92,.416)
      for(let i=0;i<5;i++)box(ink,x,.15+i*.36,z,.62,.144,.431)
      box(rust,x*.83,H-2.32,z,.222,3.77,.196,0,0,k*1.013)
      box(ink,x*.57,H-1.994,z,.039,1.22,.044)
      shape('cone',iron,x*.57,H-2.66,z,.484,.34,.484)
      shape('disc',0xffba65,x*.57,H-2.84,z,.394,.07,.394,0,0,0,true)
      box(iron,x*.967,H*.368,z+1.45,.61,.289,3)
      neon(0xf99d43,x*.93,H*.338,z+1.45,.051,.068,2.86)
    }
  }
  for(const k of [-1,1]){
    box(iron,k*(wall-.9),2.93,0,1.74,.18,21)
    for(let i=-10;i<=10;i++)box(iron,k*(wall-1.69),3.45,i,.055,.96,.05)
    box(metal,k*(wall-1.69),3.95,0,.07,.083,21)
    box(metal,k*(wall-1.69),3.43,0,.05,.06,21)
    plaque(rig,k*(wall-1.79),3.49,-3.605,3.16,.86,-k*PI*.5,'PIER 19','HUDSON    /    NY',true)
    for(let i=0;i<8;i++){
      const x=k*(3.11+i*.493)
      box(0xe59f43,x,.58,-6.32,.197,.458,.043,0,0,.424)
    }
  }
  plaque(rig,0,2.54,10.39,6.45,1.26,PI,'PIER 19','H U D S O N     W A R E H O U S E',true)
  for(const k of [-1,1])plaque(rig,k*6.17,4.86,-9.45,2.22,.89,-k*.158,'19','NY  /  DOCK',true)
}
export function cityStage(rig,kind,W,H,wall,r){
  const pier=kind==='pier'
  const {box,neon}=rig
  building(rig,wall,H,10.85,pier,r)
  box(ink,0,H+.176,0,wall*2,.287,23)
  box(0x241b26,0,H*.5,-11,wall*2,H+1,.5)
  if(pier)warehouse(rig,W,H,wall)
  else basement(rig,W,H,wall)
  // Concrete slab seams and worn lane markings. Keep dancers' contact shadows
  // and the player-selected floor projection visible above the surface.
  for(let j=-3;j<=5;j++)box(0x0c0e15,0,.001,j*2.06,wall*2,.002,.027)
  for(let j=-3;j<=3;j++)box(0x101018,j*2.37,.001,1,.026,.002,20)
  for(const k of [-1,1]){
    for(let i=0;i<19;i++)box(0x816644,k*W*.84,.002,-5.7+i*.846,.063,.002,.39+r()*.34)
    box(iron,k*2.05,.53,9.99,3.74,1.1,.74)
    box(metal,k*2.05,1.112,9.99,3.89,.062,.85)
    neon(pier?0xe8aa55:0xe04428,k*2.05,1.069,9.553,3.88,.029,.029)
  }
}
