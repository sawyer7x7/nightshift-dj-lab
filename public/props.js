import {color,palettes,hex} from './look.js'

const {PI,sin,cos}=Math
const black=0x171524,wood=0x78473f,metal=0x879193,white=0xffe9ca,red=0xff4756
export function objects(scene,rig,options,A){
  const {shape,box,neon,surface}=rig,h=options.look.home,pal=palettes[options.look.stage.palette][1]
  const accent=color(h.accent),linen=color(h.linen),ink=0x201d34
  const anim=[]
  const disk=(c,x,y,z,r,d=.033,l=false)=>shape('disc',c,x,y,z,r,d,r,0,PI*.5,0,l)
  const pebble=(c,x,y,z,w,H=w,d=w)=>shape('bulb',c,x,y,z,w,H,d)
  function head(c,x,y,z,size=.09){
    pebble(c,x,y,z,size,size,size)
    for(const k of [-1,1])pebble(black,x+size*.36*k,y+.01,z+size*.91,size*.111)
    pebble(0xf5647b,x,y-.021,z+.97*size,size*.171,size*.081,size*.09)
  }
  function star(x,y,z,size,c,bright=false){
    for(let j=0;j<5;j++){
      const a=j*2*PI/5
      shape('cone',c,x-.54*size*sin(a),y+.54*size*cos(a),z,.42*size,1.21*size,.422*size,0,0,a,bright)
    }
    shape('bulb',c,x,y,z,.69*size,.72*size,.46*size,0,0,0,bright)
  }
  if(h.overhead)for(let j=0;j<6;j++){
    const x=(j<3?-1:1)*(1.76+.596*(j%3)),y=3.133-.267*Math.abs(sin(j*1.671)),z=-1.193-.345*cos(j*2.511)
    box(metal,x,(y+3.845)*.5,z,.013,3.845-y,.013)
    const c=pal[j%5]
    if(h.overhead===1)star(x,y,z,j%2?.119:.16,c,true)
    if(h.overhead===2){
      shape('bulb',j%2?0xffcf85:white,x,y,z,.134,.143,.134,0,0,0,true)
      for(let i=-2;i<=2;i++){
        const w=.144*Math.sqrt(1-(i*.383)**2)
        shape('disc',j%2?0xd37c4a:metal,x,y+.052*i,z,w,.009,w)
      }
      shape('cyl',wood,x,y-.173,z,.023,.083,.023)
    }
    if(h.overhead===3){
      for(let k=-2;k<=2;k++)shape('bulb',j%2?0xffdefa:0xabe4fb,x+.086*k,y-.028*k*k,z+.06*sin(k),.136,.13,.119,0,0,0,true)
    }
    if(h.overhead===4){
      shape('ring',c,x,y,z,.229,.215,.194,.23,PI*.42,.06,true)
      shape('ring',c,x,y-.093,z,.162,.163,.153,.23,PI*.42,.06,true)
    }
  }
  const toy=h.plush
  if(toy){
    const x=-3.38*A,z=-.948,y=.694
    if(toy===1){
      star(x,y+.203,z,.213,0xf7c749)
      for(const k of [-1,1])pebble(ink,x+k*.044,y+.224,z+.09,.014)
      box(0xc76b44,x,y+.183,z+.111,.045,.012,.008)
    }
    if(toy===2){
      shape('cyl',white,x,y+.206,z,.091,.292,.091)
      shape('cone',red,x,y+.441,z,.107,.201,.107)
      disk(black,x,y+.229,z+.079,.054)
      disk(0x81e9e2,x,y+.229,z+.099,.042)
      for(const k of [-1,1])shape('cone',red,x+k*.093,y+.111,z,.071,.23,.047,0,0,k*.37)
    }
    if(toy===3){
      box(white,x,y+.184,z,.151,.189,.156);box(accent,x,y+.329,z,.263,.164,.15)
      box(ink,x,y+.332,z+.076,.199,.116,.029)
      for(const k of [-1,1]){
        neon(0x62f5dd,x+.054*k,y+.337,z+.097,.031,.044,.015)
        box(metal,x+.068*k,y+.057,z,.092,.124,.161)
        pebble(linen,x+.114*k,y+.211,z,.045,.104,.049)
      }
      box(ink,x,y+.459,z,.012,.118,.014);pebble(red,x,y+.512,z,.026)
    }
    if(toy===4){
      const c=0xc88155
      pebble(c,x,y+.15,z,.156,.168,.137);head(c,x,y+.327,z,.148)
      for(const k of [-1,1]){
        pebble(c,x+.117*k,y+.422,z,.072);pebble(c,x+.129*k,y+.082,z+.108,.084)
        pebble(0xfbb29c,x+.126*k,y+.079,z+.176,.041)
      }
      pebble(white,x,y+.16,z+.113,.076,.088,.037)
    }
    if(toy===5){
      shape('cone',accent,x,y+.082,z,.141,.18,.141,0,0,0,true)
      shape('disc',metal,x,y+.191,z,.223,.065,.223);head(0x89e6ce,x,y+.261,z,.108)
      for(let j=0;j<11;j++)pebble(pal[j%5],x+.209*sin(j*.571),y+.183,z+.209*cos(j*.571),.018)
    }
  }
  if(h.sidecar){
    const x=-2.354*A,z=.783,y=.598,n=h.sidecar
    box(wood,x,y-.056,z,.922,.108,.583)
    for(const k of [-1,1])for(const j of [-1,1])box(black,x+.36*k,.279,z+.20*j,.052,.57,.055,0,0,k*.083)
    if(n===1)for(let j=0;j<6;j++){
      box(pal[j%5],x,y+.045*j+.024,z,.468,.042,.363,sin(j)*.189)
      box(white,x,y+.045*j+.024,z+.016,.458,.025,.369,sin(j)*.189)
    }
    if(n===2){
      shape('disc',metal,x,y+.014,z,.259,.024,.259)
      for(let j=0;j<3;j++){
        const cx=x+.25*(j-1),cz=z+.132*cos(j*3)
        shape('cyl',j===1?0xe45256:white,cx,y+.106,cz,.079,.174,.079)
        shape('disc',wood,cx,y+.196,cz,.069,.01,.069)
        shape('ring',white,cx+.081,y+.117,cz,.053,.054,.067)
      }
    }
    if(n===3){
      box(black,x,y+.274,z,.79,.53,.414)
      const f=surface(x,y+.288,z+.211,.718,.446,262,161,()=>{})
      neon(pal[0],x,y+.531,z+.181,.72,.016,.045)
      anim.push(t=>{
        const c=f.ctx
        c.fillStyle='#0b3148';c.fillRect(0,0,262,161)
        for(let i=0;i<34;i++){
          c.fillStyle=i%3?'#297880':'#299571'
          c.fillRect(8*i,129+17*sin(i*2.8),6,80)
        }
        for(let i=0;i<17;i++){
          c.beginPath();c.arc(33+(i%3)*73+6*sin(t+i),155-(i*19+t*16)%155,1+i%3,0,2*PI)
          c.strokeStyle='#8de9f6';c.lineWidth=1;c.stroke()
        }
        for(let i=0;i<5;i++){
          const x=126+98*sin(t*(.34+.038*i)+i*1.87),y=22+i*22+8*sin(t+i)
          c.save();c.translate(x,y);c.scale(Math.sign(cos(t*(.34+.038*i)+i*1.87)),1)
          c.beginPath();c.ellipse(0,0,13,7,0,0,2*PI);c.moveTo(-7,0);c.lineTo(-22,8);c.lineTo(-22,-8)
          c.fillStyle=i%2?'#ff895e':'#f1cb59';c.fill();c.fillStyle='#151632';c.fillRect(7,-3,3,3);c.restore()
        }
        f.tex.needsUpdate=true
      })
    }
    if(n===4){
      box(ink,x,y+.074,z,.694,.151,.472)
      for(const [r,c] of [[.212,metal],[.183,black],[.076,0xe85b56],[.012,white]])shape('disc',c,x-.074,y+.185-r*.133,z,r,.028,r)
      box(metal,x+.183,y+.211,z,.019,.028,.345,.29)
    }
    if(n===5){
      box(ink,x,y+.068,z,.758,.118,.439)
      for(let i=0;i<15;i++){
        box(white,x-.325+i*.046,y+.136,z+.082,.041,.042,.198)
        if(i%7!==2&&i%7!==6)box(black,x-.305+i*.046,y+.155,z+.039,.022,.036,.111)
        neon(pal[i%5],x-.329+i*.043,y+.134,z-.114,.03,.022,.067)
      }
    }
  }
  const n=h.corner
  if(n){
    const x=3.411*A,z=-.952
    if(n===1){
      pebble(0xdda453,x,.314,z,.296,.322,.105)
      pebble(0xbd673e,x,.562,z,.222,.246,.102)
      box(wood,x,1.049,z,.094,.899,.091)
      box(0xca8351,x,1.56,z,.148,.236,.077,0,0,.18)
      disk(black,x,.45,z+.087,.094)
      for(let k=-2;k<=2;k++)box(metal,x+k*.017,.881,z+.103,.004,1.336,.005)
      for(let i=0;i<9;i++)box(metal,x,.773+i*.079,z+.058,.084,.012,.012)
      for(const k of [-1,1])box(ink,x+.167*k,.097,z,.052,.097,.404)
    }else if(n===2||n===4){
      const arcade=n===2
      box(black,x,.917,z,.864,1.805,.683)
      for(const k of [-1,1])box(arcade?accent:linen,x+.422*k,.926,z,.079,1.861,.761)
      box(ink,x,1.759,z+.36,.8,.196,.17)
      surface(x,1.753,z+.461,.743,.168,312,70,g=>{
        g.fillStyle=arcade?'#f974b8':'#7af8e8';g.fillRect(0,0,312,70)
        g.fillStyle='#1c1832';g.font='italic 900 43px Arial';g.textAlign='center';g.fillText(arcade?'GRAVITY':'LIFT FM',156,53)
      })
      if(arcade){
        const game=surface(x,1.303,z+.349,.663,.585,168,148,()=>{})
        anim.push(t=>{
          const g=game.ctx
          g.fillStyle='#120e32';g.fillRect(0,0,168,148)
          for(let j=0;j<54;j++){g.fillStyle=j%2?'#72fcef':'#ffae93';g.fillRect((j*71)%166,(j*38+t*64)%148,2,4)}
          for(let j=0;j<4;j++){
            const px=78+57*sin(t*1.39+j),py=(j*33+t*35)%154
            g.fillStyle=hex(pal[j]);g.fillRect(px,py,11,7);g.fillRect(px-3,py-3,15,3)
          }
          g.fillStyle='#ffcc79';g.fillRect(66+55*cos(t),113,18,7);g.fillRect(72+55*cos(t),108,6,19)
          game.tex.needsUpdate=true
        })
        box(ink,x,.918,z+.413,.86,.119,.325)
        shape('cyl',metal,x-.226,1.06,z+.513,.021,.169,.021);pebble(red,x-.226,1.149,z+.513,.057)
        for(let j=0;j<4;j++)shape('cyl',pal[j],x+j*.076,1,z+.495,.033,.052,.033)
        box(metal,x,.474,z+.358,.304,.245,.036)
        for(let j=0;j<2;j++)neon(red,x-.071+j*.136,.476,z+.377,.052,.136,.02)
      }else{
        for(let i=0;i<4;i++)for(let j=0;j<6;j++){
          const cx=x-.3+j*.119,cy=.788+i*.214
          shape('cyl',pal[(i+j)%5],cx,cy,z+.346,.042,.159,.042)
          box(white,cx,cy,z+.387,.049,.056,.014)
          neon(0xa8e8ff,cx,cy-.095,z+.383,.106,.009,.043)
        }
        box(ink,x,.392,z+.358,.616,.187,.072)
        neon(0x79ddff,x,.392,z+.4,.497,.084,.031)
      }
    }else{
      box(wood,x,.852,z,.817,1.696,.682)
      for(let i=0;i<5;i++){
        const y=.211+i*.24
        box(i%2?black:ink,x,y,z+.343,.734,.219,.048)
        for(let j=0;j<6;j++)disk(j<4?metal:pal[j-1],x-.29+.113*j,y+.016,z+.383,.031)
        neon(0xb3d862,x-.102,y-.063,z+.375,.432,.017,.016)
      }
      if(n===3){
        for(const k of [-1,1]){
          disk(black,x+k*.181,1.43,z+.386,.189,.061)
          disk(metal,x+k*.181,1.43,z+.418,.152,.024)
          disk(black,x+k*.181,1.43,z+.436,.046)
          for(let j=0;j<3;j++)disk(0x443345,x+k*.181+.084*cos(j*2.09),1.43+.084*sin(j*2.09),z+.441,.04)
        }
      }else for(let i=0;i<4;i++)for(let j=0;j<8;j++)neon(pal[(i+j)%5],x-.273+j*.078,1.283+.085*i,z+.35,.06,.063,.033)
    }
  }
  return anim
}
