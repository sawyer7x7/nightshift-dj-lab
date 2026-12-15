import {sampleLibrary} from './press.js'
const {PI,sin,exp,max,min,tanh,round}=Math
const tau=PI*2
const formants=[[790,1210,2480],[560,1940,2450],[275,2180,2940],[540,880,2390],[300,730,2180]]
const special=new Set(['vowel0','vowel1','vowel2','vowel3','vowel4','snare','flute','prism','reed','acid','sub','round','rubber','hollow','reese'])

// Extra voices for the desktop crate. Formant resonances and note pitches
// are independent, so a chopped vowel retains its shape across the keyboard.
export function clubVoices(rate){
  const original=sampleLibrary(rate),cache=new Map()
  return (name,n,len)=>{
    if(!special.has(name))return original(name,n,len)
    const key=name+n+'/'+len
    if(cache.has(key))return cache.get(key)
    const f=440*2**((n-69)/12),sec=len||.24
    const wave=new Float32Array(Math.ceil(sec*rate))
    const form=name.startsWith('vowel')?formants[+name.slice(-1)]:null
    const resonances=form?.map((center,k)=>{
      const width=[80,129,195][k],freq=round(center/f)*f
      const q=exp(-Math.abs(center-freq)/(width+60))
      return [freq/f,q*[.53,.33,.16][k]]
    })
    let seed=187+n,lp=0
    for(let i=0;i<wave.length;i++){
      const t=i/rate,x=t/sec,p=f*t*tau
      seed=Math.imul(seed,1664525)+1013904223>>>0
      const k=seed/2147483648-1
      let y=0
      if(form){
        const vibrato=.15*sin(31*t)*min(1,6*t)
        const a=p+vibrato-.45*(1-exp(-46*t))
        y=.28*sin(a)+.15*sin(2*a)+.091*sin(3*a)
        for(let j=0;j<3;j++){
          const [multiple,gain]=resonances[j]
          y+=gain*sin(a*multiple+j*.6)
        }
        lp+=.36*(k-lp)
        y=tanh(y*1.47+lp*(.046+.23*exp(-65*t)))*(.69+.31*exp(-7*t))*min(1,t*64)*min(1,(1-x)*3.25)
      }else if(name==='snare'){
        lp+=(.54+.08*n)*(k-lp)
        y=(.83*sin(tau*((177+13*n)*t+.73*(1-exp(-85*t))))+.35*sin(tau*339*t))*exp(-26*t)
          +(k-.55*lp)*1.06*exp(-19*t)
      }else if(name==='flute'){
        lp+=.4*(k-lp)
        const a=p+sin(34*t)*.089
        y=(.84*sin(a)+.23*sin(2*a)+.14*sin(3*a)+lp*.1)*min(1,t*35)*min(1,(1-x)*3.5)*(.68+.32*exp(-6*t))
      }else if(name==='prism'){
        const bell=.5*sin(p+1.67*sin(2*p)*exp(-12*t))+.36*sin(p*1.006)+.25*sin(p*.993)
        y=bell*(.48+.52*exp(-5*t))*min(1,t*110)*min(1,(1-x)*4)
      }else if(name==='reed'){
        y=(.78*sin(p)+.31*sin(3*p)+.15*sin(5*p)+.09*sin(7.01*p))*exp(-1.44*x)*min(1,t*134)
      }else if(name==='acid'){
        const w=1.2*exp(-9*x)+.33
        y=tanh(1.41*sin(p+w*sin(p*2))+.44*sin(p*2))*min(1,t*170)*exp(-2.17*x)
      }else{
        const a=p+.27*(1-exp(-34*t)),b=exp(-17*t)
        if(name==='sub')y=sin(a)+.19*sin(a*2)+.18*b*sin(a*5)
        else if(name==='round')y=sin(a+.56*b*sin(a))+.33*sin(2*a)+.13*sin(3*a)+b*.16*sin(6*a)
        else if(name==='rubber')y=sin(a+.95*b*sin(2*a))+.27*sin(3*a)+b*.33*sin(5*a)
        else if(name==='hollow')y=.9*sin(a)+.37*sin(3*a)+.16*sin(5*a+.85*sin(9*t))+.12*b*sin(7*a)
        else if(name==='reese')y=sin(a)+.47*sin(2.017*a)+.27*sin(1.97*a)+.22*sin(a*3+.98*sin(14*t))+.16*sin(4*a)
        y=tanh(1.52*y)*min(1,150*t)*min(1,(sec-t)*36)*(.74+.26*exp(-6*t))
      }
      wave[i]=y*min(1,(wave.length-1-i)/(rate*.006))
    }
    cache.set(key,wave)
    return wave
  }
}
