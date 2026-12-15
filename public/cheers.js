// An original stereo crowd bed, synthesized without samples.
// A few breathy, rising vowels sit over diffuse voices, claps and early
// room reflections. Rendering happens off the transport and audio threads.
const {min,max,PI,cos,sin,exp,sqrt}=Math
export const cheersRate=22050
const TAU=2*PI
export function renderCheers(seed,size,applause=false){
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const bipolar=()=>random()*2-1
  const hz=cheersRate,N=Math.ceil(hz*(2.55+1.26*size))
  const left=new Float32Array(N),right=new Float32Array(N)
  // Two-pole bandpass with the gain bounded across bandwidths.
  function resonance(center,band){
    const d=exp(-PI*band/hz),a=2*d*cos(TAU*center/hz),b=d*d,c=(1-d)*2
    let p=0,q=0
    return x=>{const f=c*x+a*p-b*q;q=p;p=f;return f}
  }
  const voices=Math.round((applause?5:15)+size*(applause?13:38))
  for(let v=0;v<voices;v++){
    const far=v>=(applause?1:2+size*3)
    const offset=Math.round((.007+random()**1.9*(far?.85:.42))*hz)
    const pan=.055+.89*random(),l=sqrt(1-pan),r=sqrt(pan)
    const tone=.92+random()*.24,level=(far?.38:.84)*(.55+.44*random())
    const n=min(N-offset-1,Math.ceil(hz*((far?.46:.35)+random()*(.51+size*.64))))
    const a=resonance(tone*(far?600:486),far?270:152)
    const b=resonance(tone*(far?1370:1020),far?560:283)
    const c=resonance(2650*tone,784)
    const base=(far?158:227)+random()*216,range=base*(.24+random()*.69)
    const wind=.03+.17*random(),speed=(5+random()*2.1)*TAU/hz,jitter=base*.016
    const word=far?.29:.82
    let phase=0,flutter=0
    for(let i=0;i<n;i++){
      const q=i/n
      const env=min(1,q*(far?8:15))*(1-q*q)*(1-.24*q)
      const rise=q<.41?1-(1-q/.41)**2:1-((q-.41)/.59)**1.4
      if((i&15)===0)flutter=.84*flutter+.16*bipolar()
      const freq=base*(1-.31*q)+range*rise+jitter*sin(i*speed)+flutter*17
      phase+=freq/hz
      if(phase>1)phase--
      const flow=sin(phase*TAU)+.37*sin(phase*TAU*2)+.17*sin(phase*TAU*3)
      const airy=bipolar(),voice=word*flow+(far?.98:wind)*airy
      const y=(a(voice)*.42+b(voice)*.69+c(airy)*.29)*env*level
      left[i+offset]+=l*y;right[i+offset]+=r*y
    }
  }
  const count=Math.round((applause?28:8)+size*(applause?98:48))
  for(let v=0;v<count;v++){
    const at=Math.round((.012+random()**1.35*(1.2+size*1.1))*hz)
    const pan=.02+.96*random(),l=sqrt(1-pan),r=sqrt(pan)
    const gain=(applause?1.6:.91)*(.25+random())*(1-at/N)
    const a=resonance(822+random()*536,298),b=resonance(1800+random()*831,866)
    for(let i=0;i<hz*.104&&at+i<N;i++){
      const t=i/hz
      const transient=t<.006?t:t<.012?t-.006:t<.021?t-.012:t-.021
      const env=exp(-t*37)*(.16+.84*exp(-transient*415))
      const x=bipolar()
      const y=env*(a(x)+b(x)*1.44+x*.34)*gain
      left[at+i]+=l*y;right[at+i]+=r*y
    }
  }
  let maxAmp=0
  for(const channel of [left,right]){
    // Short, decorrelated combs give a larger floor a slower decay.
    for(let i=0;i<4;i++){
      const delay=Math.round(hz*(.021+i*.019+random()*.012)*(.7+size*.66))
      const mix=(i%2?1:-1)*(.16+.095*size)
      let low=0
      for(let j=delay;j<N;j++){
        low+=.58*(channel[j-delay]-low)
        channel[j]+=mix*low
      }
    }
    let dc=0
    for(let i=0;i<N;i++){
      dc+=.04*(channel[i]-dc)
      channel[i]=(channel[i]-dc)*min(1,i/80,(N-1-i)/(hz*.24))
      maxAmp=max(maxAmp,Math.abs(channel[i]))
    }
  }
  const scale=1.58/max(.01,maxAmp)
  for(const channel of [left,right])for(let i=0;i<N;i++)channel[i]=Math.tanh(scale*channel[i])
  return [left,right]
}
