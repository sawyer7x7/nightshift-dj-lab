import * as T from './vendor/three.module.min.js'
import {palettes,color,hex} from './look.js'
const {PI,cos,sin}=Math
const iron=0x17172a,silver=0x8c90a4,brass=0xba824c,warm=0xffb55d,wood=0x76423a
export function extras(scene,rig,options,A,desk,width,height){
  const {box,neon,shape,surface}=rig,{look,gear:g={},property}=options
  const h=look.home,pal=palettes[look.stage.palette][1],accent=color(h.accent)
  const anim=[]
  if(g.agency){
    const x=-1.99*A,z=1.29
    for(const side of [-1,1])box(iron,x+side*.41,.4,z,.062,.8,.53)
    box(wood,x,.806,z,1.02,.061,.596)
    box(0x29232c,x-.18,.881,z+.105,.436,.085,.294)
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)box(0xcbbba8,x-.23+i*.081,.929,z+.05+j*.072,.052,.017,.04)
    box(iron,x-.34,.967,z+.087,.103,.089,.4)
    for(const side of [-1,1])box(iron,x-.34,.95,z+.087+side*.173,.145,.118,.111)
    neon(0xff6949,x-.047,.907,z+.263,.034,.019,.014)
    for(let i=0;i<4;i++)box(i%2?0xc0b4a6:0xeee1b9,x+.256,.86+i*.016,z+.08,.274,.014,.343,.07*i)
    for(const k of [-1,1])box(iron,x+.36*k,1.21,z-.227,.03,.804,.056)
    box(0x544238,x,1.37,z-.205,1,.592,.046)
    surface(x,1.37,z-.17,.95,.54,338,192,(ctx,w,h)=>{
      ctx.fillStyle='#caaf87';ctx.fillRect(0,0,w,h)
      ctx.fillStyle='#221e2c';ctx.font='900 28px Arial';ctx.fillText('BOOKINGS',9,31)
      for(let j=0;j<21;j++){
        const x=8+j%7*46,y=42+Math.floor(j/7)*49
        ctx.fillStyle=['#f7f1d6','#c0cec1','#fa9768','#eec37d'][j%4];ctx.fillRect(x,y,42,43)
        ctx.fillStyle='#242535';ctx.font='bold 16px monospace';ctx.fillText(j+1,x+5,y+18)
        if(options.shows?.[j%8])ctx.fillRect(x+6,y+30,27,5)
      }
    })
  }
  const face=desk+.419,H=height-.179
  if(h.console===1){
    for(const k of [-1,1]){
      for(let i=0;i<3;i++)neon(i===1?0xbbfffa:0x6ad8f5,(width*.435+k*i*.063)*k,H*.53,face-.043,.019,H*.985,.045)
      box(silver,k*width*.438,.058,desk,.522,.063,.824)
    }
    neon(0x8afff7,0,H*.376,face-.041,width-.34,.024,.026)
    neon(0xbde5ff,0,H+.1,face,width,.019,.027)
  }else if(h.console===2){
    box(0x393549,0,H*.485,desk,width-.047,H,.778)
    // The LED panel sits in front of the case lid.
    for(let j=0;j<3;j++)box(silver,0,.072+j*.372,face-.017,width,.063,.056)
    for(const side of [-1,1]){
      box(silver,side*(width*.5-.034),.459,face-.017,.057,.823,.058)
      box(iron,side*(width*.5-.191),.461,face+.016,.196,.184,.043)
      box(silver,side*(width*.5-.191),.489,face+.041,.135,.063,.039)
      for(const yy of [.092,.788])for(let j=0;j<3;j++)shape('bulb',silver,side*(width*.5-.044-.034*j),yy,face+.021,.011,.012,.015)
    }
  }else if(h.console===3){
    for(let i=0;i<5;i++){
      neon(pal[i],0,.174+.049*i,face-.174,width*.849,.026,.037)
      for(const side of [-1,1])neon(pal[i],side*(width*.395+.042*i),H*.532,face,.024,H*.894,.031,0,0,side*.124)
    }
  }else if(h.console===4){
    box(wood,0,.152,desk,width,.144,.796)
    for(let i=0;i<27;i++){
      const x=width*(i/26-.5)*.976
      box(i%2?0x915a41:0x542f32,x,.522,face-.257,.055,.724,.094)
    }
    for(const side of [-1,1])box(brass,side*(width*.465),H+.022,face,.168,.074,.042)
  }
  if(g.marbles){
    const x=-1.661,y=2.929,z=-.676
    shape('bulb',warm,x,y,z,.114,.114,.114,0,0,0,true)
    box(iron,x,3.351,z,.018,.84,.018)
    const spheres=[]
    for(let i=0;i<4;i++){
      const r=.216+i*.098
      shape('ring',silver,x,y,z,r,r,.046,.02,PI*.42)
      const m=new T.Mesh(new T.IcosahedronGeometry(.039+i*.007,1),new T.MeshBasicMaterial({color:pal[i]}))
      scene.add(m);spheres.push(m)
    }
    anim.push(t=>{
      for(const [i,m] of spheres.entries()){
        const a=t*(1.1-i*.173)+i*2.4,r=.216+i*.098
        m.position.set(x+cos(a)*r,y+sin(a)*.249*r,z+sin(a)*.969*r)
      }
    })
  }
  if(g.broadcast){
    const x=3.513*A,z=-2.524
    box(wood,x,1.571,z,.556,.407,.308)
    box(iron,x,1.578,z+.159,.511,.363,.021)
    for(let i=0;i<8;i++)box(silver,x-.173+i*.029,1.572,z+.186,.022,.301,.034)
    neon(warm,x+.138,1.649,z+.174,.134,.062,.012)
    for(const k of [-1,1])shape('disc',silver,x+.146+k*.045,1.524,z+.181,.036,.046,.036,0,PI*.5)
    box(silver,x-.19*A,1.925,z,.013,.591,.016,0,0,A*.29)
    neon(red,x+.208,1.693,z+.193,.021,.021,.016)
  }
  if(g.pads||g.rack){
    const x=(width*.5+.29)*A
    if(g.pads){
      box(iron,x,.521,desk,.12,.932,.57)
      box(wood,x,.077,desk,.534,.095,.528)
      box(iron,x,height-.098,desk,.673,.111,.789)
      for(let j=0;j<4;j++)for(let i=0;i<4;i++)neon(pal[(j*3+i)%5],x-.183+.112*i,height-.031,desk-.292+.097*j,.083,.032,.079)
      for(let j=0;j<11;j++){
        box(0xf6e7cf,x-.243+.048*j,height-.027,desk+.187,.046,.048,.191)
        if(j%7!==3&&j%7!==6)box(iron,x-.227+.048*j,height+.01,desk+.163,.026,.037,.132)
      }
    }
    if(g.rack){
      const q=-x
      box(0x4b2f33,q,.572,desk,.628,1.061,.618)
      for(let j=0;j<4;j++){
        box(iron,q,.178+j*.163,desk+.338,.583,.149,.09)
        for(let i=0;i<5;i++)shape('disc',silver,q-.231+i*.114,.191+j*.163,desk+.391,.024,.036,.024,0,PI*.5)
        neon(j%2?warm:accent,q,.146+j*.163,desk+.384,.494,.008,.014)
      }
      const screen=surface(q,.931,desk+.343,.531,.223,257,117,()=>{})
      anim.push((t,pulse)=>{
        const c=screen.ctx
        c.fillStyle='#100b24';c.fillRect(0,0,257,117)
        for(let i=0;i<16;i++)for(let j=0;j<10;j++){
          const bright=2+5*pulse+3*sin(t*3+i*.654)>j
          c.fillStyle=bright?j<6?'#7cebb8':j<8?'#f2e895':'#fd6652':'#293344'
          c.fillRect(9+i*15,98-9*j,11,7)
        }
        screen.tex.needsUpdate=true
      })
    }
  }
  if(property==='pines'){
    const x=-3.05*A
    // The fire is recessed over the hearth with a stone surround.
    for(let i=0;i<9;i++)for(let j=-2;j<=2;j++){
      const c=[0x57454a,0x745955,0x917365,0x866855][(i*13+j+11)%4]
      box(c,x+j*.312,1.549+i*.243,-3.09,.302,.229,.236)
    }
    box(iron,x,2.047,-2.955,1.16,.923,.23)
    box(wood,x,2.632,-2.868,1.866,.171,.432)
    box(iron,x,1.511,-2.884,1.796,.131,.41)
    const fire=surface(x,2.032,-2.822,1.058,.784,240,160,()=>{})
    const glow=new T.PointLight(0xff6b29,2.5,2.72,1.6);glow.position.set(x,2.033,-2.48);scene.add(glow)
    anim.push(t=>{
      const g=fire.ctx;g.fillStyle='#301621';g.fillRect(0,0,240,160)
      for(let i=0;i<37;i++){
        const x=12+(i*91)%216,a=19+27*(1+sin(i*2.72+t*6.255))+68*Math.max(0,1-Math.abs(x-120)/93)
        g.fillStyle=i<14?'#ca4122':i<26?'#ff852f':'#ffd679';g.beginPath()
        g.moveTo(x-12,150);g.quadraticCurveTo(x-17,139,x+4+sin(t*3.2+i)*11,150-a*(i<14?1:i<26?.7:.39))
        g.quadraticCurveTo(x+10,105,x+12,150);g.fill()
      }
      glow.intensity=2.17+.24*sin(t*12)+.36*cos(t*5);fire.tex.needsUpdate=true
    })
    for(let j=0;j<7;j++)box(iron,x-.451+.15*j,1.747,-2.807,.023,.329,.042)
    box(iron,x,1.885,-2.794,1.028,.034,.058)
    for(const k of [-1,1])shape('cyl',0x4b3930,x+k*.157,1.702,-2.807,.064,.617,.072,0,0,PI*.5+k*.11)
  }
  return anim
}
const red=0xfc434d
