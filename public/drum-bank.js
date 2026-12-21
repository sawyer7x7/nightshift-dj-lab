// Each kit keeps its own transients. An identical hit sounds the same when
// cued, soloed, printed or rendered without the preceding bars.
const {sin,exp,PI,min,tanh}=Math,tau=PI*2
const kicks=[
  // body Hz, bend Hz, bend speed, decay, drive, beater, second harmonic
  [54,67,83,12,1.13,.057,.24],  // felt
  [61,81,55,14,1.26,.15,.38],   // live
  [46,72,67,6,1.53,.052,.115],  // deep
  [52,158,52,9.4,2.08,.155,.21],// club
  [58,132,70,15,2.01,.26,.33],  // break
  [49,106,58,8.4,1.52,.089,.18],// dub
  [55,98,58,11,1.68,.217,.15],  // garage
  [48,193,64,9,2.41,.23,.31]    // hard
]
export const drums={felt:3,live:4,deep:5,club:6,break:7,dub:8,garage:9,hard:10}
export const backbeats=['snap','brush','stick','gated','skin','whip']
const lengths={snap:.161,brush:.319,stick:.125,gated:.221,skin:.299,whip:.194,
  block:.136,claves:.18,conga:.31,bongo:.211,cowbell:.32,drop:.235,
  tambourine:.206,ride:.71,grain:.133,chick:.068,splash:.89,air:.72}
const bodies={
  // Lossy modes for hollow wood, stretched skins and two metal resonators.
  block:[702,2.08,41,.026,.15],claves:[1164,1.59,32,.011,.22],
  conga:[184,1.53,12,.24,.12],bongo:[359,1.52,19,.32,.19],
  cowbell:[535,1.475,13,.004,.15],drop:[148,2.02,22,3.2,.07]
}
export function drumSample(rate,name,index){
  const k=name==='kick'?kicks[index-3]:null
  const seconds=k?.56:lengths[name]
  if(!seconds)return null
  const wave=new Float32Array(Math.ceil(rate*seconds)),m=bodies[name]
  const pitch=2**(index%12/12),size=wave.length
  let seed=1919+index*81+name.length*37
  let lp=0,hp=0,bp=0
  const low=1-exp(-tau*1050/rate),mid=1-exp(-tau*(name==='brush'?3070:6140)/rate)
  const top=1-exp(-tau*3550/rate)
  const metal=[.81,1,1.32,1.571,1.954,2.174].map(f=>f*(name==='ride'?3212:name==='tambourine'?4334:4899)*(1+.014*(index%5))).filter(f=>f<rate*.46)
  for(let i=0;i<size;i++){
    const t=i/rate,x=i/size
    seed=Math.imul(1664525,seed)+1013904223>>>0
    const n=seed/2147483648-1
    lp+=low*(n-lp);hp+=mid*(n-hp);bp+=top*(n-bp)
    const fizz=n-bp,grain=hp-lp
    let s=0
    if(k){
      const [body,bend,speed,decay,drive,click,dirt]=k
      const q=tau*(body*t+bend*(1-exp(-speed*t))/speed+.31*(1-exp(-340*t)))
      s=tanh(drive*sin(q)+dirt*sin(2*q)*exp(-20*t))*exp(-decay*t)+click*grain*exp(-245*t)
    }else if(m){
      const [body,ratio,d,slide,skin]=m
      const p=tau*body*pitch*(t+slide*(1-exp(-66*t))/66)
      s=(.75*sin(p)+.39*sin(p*ratio)*exp(-13*t)+skin*n*exp(-75*t))*exp(-d*t)
    }else if(name==='snap'){
      const p=tau*(823+index*100)
      s=.97*grain*exp(-76*t)+.49*sin(p*t)*exp(-58*t)+
        (t<.006?0:(.88*grain+.33*sin((t-.006)*p*.48))*exp(-37*(t-.006)))
    }else if(name==='stick'){
      s=(.69*sin(3021*t)+.36*sin(4751*t)+1.06*grain)*exp(-52*t)
    }else if(name==='brush'){
      const r=exp(-66*t)
      s=(.85*lp+.95*grain)*(r+.67*Math.sin(PI*x)**.55)*(1-x)+.55*sin(1236*t)*r
    }else if(name==='skin'||name==='gated'||name==='whip'){
      const short=name==='whip',gate=name==='gated',h=(short?243:gate?176:193)+index*13
      const p=tau*(h*t+.396*(1-exp(-94*t)))
      const resonance=(.81*sin(p)+.32*sin(1.46*p))*exp(-(short?39:24)*t)
      const sand=(.95*grain+.65*fizz+.26*lp)*(short?1.36:1)
      const tail=gate?(1-.76*x)*min(1,(1-x)*6):exp(-(short?22:15)*t)
      s=resonance+sand*tail
      if(short&&t>.013)s+=.54*grain*exp(-46*(t-.013))
    }else if(name==='air'){
      s=(.84*grain+lp+.31*fizz)*sin(PI*x)**1.7
    }else{
      let ring=0
      if(name!=='grain')for(const f of metal)ring+=sin(t*tau*f)
      const tone=ring*.125
      if(name==='grain')s=(fizz+.35*grain)*(min(1,98*t)*exp(-31*t)+.38*exp(-99*t))
      if(name==='chick')s=(1.15*fizz+.75*tone)*exp(-73*t)
      if(name==='tambourine'){
        const double=t<.024?0:exp(-34*(t-.024))
        s=(fizz+tone*.94+.39*grain)*(exp(-61*t)+.8*double)
      }
      if(name==='ride')s=.46*sin(2*PI*1921*t)*exp(-45*t)+tone*exp(-5*t)+.79*fizz*exp(-12*t)
      if(name==='splash')s=(tone*.79+fizz+.35*grain)*exp(-4.3*t)
    }
    wave[i]=s*min(1,(size-1-i)/(rate*.012),i/(rate*.00027))
  }
  return wave
}
