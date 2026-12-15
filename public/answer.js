// A near pair of cupped palms, a loose spread of distant hands and
// two early reflections. No drum, feedback or voice touches the analyser.
import {cheersRate as rate} from './cheers.js'
const {min,max,ceil,sin,exp,PI,abs,sqrt}=Math
export function clapBack(seed,size){
  const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const N=ceil((.36+size*.19)*rate)
  const channels=[new Float32Array(N),new Float32Array(N)]
  const count=4+Math.round(16*size)
  for(let j=0;j<count;j++){
    const pan=.03+random()*.94,scale=(j>2?.48:1)*(.67+random()*.42)
    const offset=j?Math.round((.004+random()**1.65*(.029+.051*size))*rate):0
    const a=2*PI*(778+random()*596)/rate,b=2*PI*(1450+random()*930)/rate
    let low=0,high=0,previous=0
    for(let i=0;i<rate*.145;i++){
      const t=i/rate,x=random()*2-1
      const delay=t<.011?t%(.004+j*.00004):t-.011
      const env=exp(-t*43)*(.29+.71*exp(-delay*478))
      low=.71*low+.29*x
      high=.39*high+.61*(x-previous)
      previous=x
      const y=scale*env*(low*.6+high*.86+.25*sin(a*i)+.18*sin(b*i))
      channels[0][i+offset]+=y*sqrt(1-pan)
      channels[1][i+offset]+=y*sqrt(pan)
    }
  }
  let peak=.01
  for(const [k,v] of channels.entries()){
    const a=Math.round(rate*(.027+.013*size+.004*k)),b=Math.round(rate*(.049+.033*size-.003*k))
    for(let i=0;i<N;i++){
      if(i>=b)v[i]+=(v[i-a]*.43+v[i-b]*.23)*(.64+.36*size)
      else if(i>=a)v[i]+=v[i-a]*.37
      peak=max(peak,abs(v[i]))
    }
  }
  for(const v of channels)for(let i=0;i<N;i++)v[i]*=.83/peak*min(1,(N-1-i)/1203)
  return channels
}
// Count two and four in the *second* bar. Skip a missed tick instead
// of letting a late animation frame put an extra clap behind the beat.
export class AnswerGate{
  step(c,total,beat,bpm){
    if(c!==this.last){this.last=c;this.index=0}
    if(!c?.started||!c.count||!Number.isFinite(beat)||!(bpm>0))return
    const clap=c.id===0
    if(!clap&&(c.id===1||c.id===3&&!c.hit||c.count<max(3,.17*total)))return
    const targets=clap?[5,7]:[4.82]
    const dt=(bpm>151?120:60)/bpm
    while(this.index<targets.length){
      const after=(c.start+targets[this.index]-beat)*dt
      if(after>.22)return
      this.index++
      if(after<-.071)continue
      return {delay:max(0,after),clap,power:min(1,.29+1.2*c.count/max(1,total))}
    }
  }
}
