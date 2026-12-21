import {drumSample} from './drum-bank.js'
import {playTake} from './session-player.js'

const {min,max,cos,sin,exp,tanh,PI,ceil}=Math,tau=PI*2
// Each partial of a struck or plucked string has a different decay. The
// short non-harmonic overtones are most audible on the front of a note.
// [attack seconds, pick noise, [frequency ratio, level, decay per second]…]
const modes={
  felt:[.008,.072,[1,.64,1.65],[1.0016,.21,2],[2.0004,.36,2.4],[3.001,.165,3],[4.003,.13,5],[6.01,.08,11],[8.02,.036,21]],
  nylon:[.003,.063,[1,.71,2.41],[2,.31,3.4],[3,.24,4.8],[4.001,.065,4],[5.005,-.21,6],[6.01,-.105,9],[9.02,.086,22]],
  harp:[.0014,.054,[1,.84,1.75],[1.997,.22,2.78],[3,.15,4.6],[4.002,.164,6.2],[5.009,.088,11],[7.02,.17,16]],
  marimba:[.0024,.113,[1,.94,5.7],[3.98,.394,16],[9.68,.27,40],[14.31,.077,45]],
  kalimba:[.002,.086,[1,.81,3.25],[1.01,.12,3.15],[2.02,.17,6.3],[5.19,.38,19],[6.1,.173,22],[11.45,.104,47]],
  vibes:[.005,.045,[1,.87,1.09],[4.014,.176,5.71],[9.72,.122,15],[14.04,.07,27]],
  pan:[.002,.083,[1,.69,3.6],[1.014,.26,4.7],[2,.42,4.3],[2.978,.217,6],[4.49,.21,13],[5.44,.117,16]],
  upright:[.006,.051,[1,.87,2.1],[2,.51,4.25],[3,.33,6],[4,.14,11],[5.01,.11,13],[7.02,.114,31],[11.09,.14,45]],
  picked:[.002,.075,[1,.82,1.62],[2,.42,2.85],[3,.227,5],[4,.16,4.59],[6.002,.23,12.17],[7.008,.157,13],[13.04,.079,22]]
}
const patches=new Set(['clav','wah','tape','choir','tenor','pipe','dub','pulse','saw','halo','tines','flugel',
  'growl','fmBass','square','bend','whisper'])
export function sessionSample(rate,name,n,len){
  const model=modes[name]
  if(!model&&!patches.has(name))return playTake(rate,name,n,len)||drumSample(rate,name,n)
  const seconds=len||.64,frames=ceil(rate*seconds),wave=new Float32Array(frames)
  const f=440*2**((n-69)/12),step=tau*f/rate
  let seed=(n+7)*65537,lp=0,prev=0
  const noise=()=>{
    seed=Math.imul(1664525,seed)+1013904223>>>0
    const value=seed/2147483648-1
    lp+=.53*(value-lp)
    return lp
  }
  if(model){
    const [attack,pick,...partials]=model
    const bass=name==='upright'||name==='picked',vibes=name==='vibes'
    // Iterate a damped oscillator per mode. Skip modes above Nyquist.
    for(const [ratio,level,decay] of partials){
      if(ratio*f>=.47*rate)continue
      const d=exp(-decay/rate),a=2*d*cos(step*ratio),b=d*d
      let phase=0,last=-level*sin(step*ratio)/d
      for(let i=0;i<frames;i++){
        wave[i]+=phase
        const next=a*phase-b*last
        last=phase;phase=next
      }
    }
    for(let i=0;i<frames;i++){
      const t=i/rate,s=wave[i]+pick*noise()*exp(-t*82)
      const body=bass?tanh(s*1.58):vibes?s*(.89+.11*cos(33*t)):s
      wave[i]=body*min(1,t/attack,(frames-1-i)/(rate*(bass?.037:.077)))
    }
    return wave
  }
  for(let i=0;i<frames;i++){
    const t=i/rate,x=t/seconds,p=step*i
    let y=0,attack=.006,release=.06
    if(name==='clav'||name==='wah'){
      const muted=name==='clav'
      const a=p+.16*(1-exp(-60*t)),s=muted?exp(-22*t):sin(PI*min(1,t*6.5))
      const body=sin(a)+.49*sin(2*a)+.274*sin(3*a)+s*(.74*sin(4*a)+.38*sin(6*a))
      y=tanh(body*1.4+noise()*.21*exp(-80*t))*exp(-(muted?7.01:4.5)*t)
      attack=.002;release=.024
    }else if(name==='tenor'||name==='pipe'){
      const reed=name==='tenor'
      const q=p+.17*sin(32*t)*min(1,t*6)-.56*(1-exp(-29*t))
      const breath=noise()*(.086+.108*exp(-t*16))
      const edge=reed?.42*sin(2*q)+.28*sin(3*q)+.182*sin(4*q)+.11*sin(6*q):.294*sin(3*q)+.081*sin(5*q)
      y=tanh(.82*sin(q)+edge*(1.4-.68*x)+breath)*(.9+.115*cos(9*t))
      attack=reed?.046:.026;release=.118
    }else if(name==='tines'){
      // Bell attack, then the warm pickup tone. Slow tremolo is shared by
      // the whole voicing and a tiny second detuned tine gives it motion.
      const bite=exp(-10*t),q=p+(.16+.72*bite)*sin(2.003*p)
      const bell=.136*sin(6.98*p)*exp(-16*t)+.096*sin(3.002*p)*bite
      y=tanh(.91*sin(q)+.16*sin(2*q)+.21*sin(1.003*p)+bell)
        *(.88+.12*cos(23.5*t))*exp(-1.05*t)
      attack=.005;release=.103
    }else if(name==='flugel'){
      const q=p+.53*exp(-24*t)+.137*sin(t*31)*min(1,t*3)
      const lift=min(1,t*24)*exp(-3.6*t)
      const brass=sin(q)+.33*sin(2*q)+.18*sin(3*q)+lift*(.21*sin(4*q)+.12*sin(5*q))
      y=tanh(brass*.88+noise()*(.026+.13*exp(-45*t)))*(.79+.21*exp(-4*x))
      attack=.037;release=.112
    }else if(name==='choir'||name==='whisper'){
      const q=p+.157*sin(32*t)+.68*exp(-11*t)
      const tone=.43*sin(q)+.33*sin(q*.992)+.25*sin(q*1.006)+.24*sin(q*2.005)
      const ch=noise()
      const air=ch-prev;prev=ch
      const formant=.17*sin(3*q)+.12*sin(4*q)+.067*sin(7*q)
      if(name==='whisper'){
        y=(tone*.48+formant+air*(1.23+.26*sin(4*q)))*exp(-3.16*x)
        attack=.018
      }else{
        y=.86*tone+formant*(.71+.55*sin(5.17*t))+.049*air
        attack=.155;release=.29
      }
    }else if(name==='tape'||name==='halo'){
      const flutter=.17*sin(6*t)+.031*sin(43*t),a=p+flutter
      const bed=.52*sin(a)+.28*sin(.994*p)+.27*sin(1.0039*p-flutter)+.19*sin(1.998*a)
      if(name==='tape')y=.79*bed+.193*sin(3*a)+.086*sin(4.008*a)+.01*noise()
      else y=bed*.64+.29*sin(2*a+sin(1.002*p)*1.18)+.11*sin(3.012*p)*(.5+.46*cos(t*7))
      attack=name==='halo'?.116:.065;release=.236
    }else if(name==='dub'||name==='saw'){
      // The brighter partials close down before the note's fundamental.
      const rave=name==='saw',d=exp(-t*(rave?6:11)),q=p+.113*sin(t*14)
      const saw=a=>sin(a)+.54*sin(2*a)+d*(.39*sin(3*a)+.315*sin(4*a)+.21*sin(5*a)+.13*sin(7*a))
      y=tanh(.81*saw(q)+.37*saw(p*(rave?1.012:1.004))+.28*saw(p*.991))
      y*=exp(-x*(rave?1.26:2.21));release=.043
    }else if(name==='pulse'){
      const a=p+.26*sin(8.5*t),width=.53+.39*sin(23*t)
      y=(.84*sin(a)+.46*sin(2*a)*width+.29*sin(3*a)+.18*sin(5*a)*(1-width))*exp(-3.91*x)
      attack=.002;release=.023
    }else{
      const z=p+.31*(1-exp(-36*t)),a=exp(-18*t)
      if(name==='growl'){
        const wobble=1+.82*cos(t*14)
        y=.81*sin(z)+.46*sin(z*1.995+wobble*sin(z*3))+.188*sin(z*3.013)+.151*sin(z*4)
      }else if(name==='fmBass'){
        y=.61*sin(z)+.81*sin(z+(1.6*a+.28)*sin(2*z))+.35*sin(2*z)
      }else if(name==='bend'){
        const q=z+3.4*(1-exp(-t*25))
        y=sin(q)+.27*sin(2*q)+.248*sin(3*q)*a
      }else if(name==='square')y=sin(z)+.38*sin(z*3)+.22*sin(z*5)+.148*sin(z*7)+.13*a*sin(z*9)
      y=tanh(y*1.71)*(.76+.24*exp(-6*t));release=.037
    }
    wave[i]=y*min(1,t/min(attack,seconds*.28),(frames-1-i)/(rate*min(release,seconds*.35)))
  }
  return wave
}
