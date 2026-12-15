import {Analysis} from './engine.js'
import {Density} from './density.js'
import {PulseTrack,recentKick} from './pulse-track.js'
import {TempoMap} from './set-arc.js'
import {maxSeconds} from './scan-audio.js'

// Two second-order crossover filters let us scan a long WAV or MP3 without
// decoding it into one enormous AudioBuffer. Estimates can differ slightly
// from the real-time analyser. No performer score is assigned by this tool.
const filters=(hz,cut,high=false)=>{
  const k=Math.tan(Math.PI*cut/hz),q=k*k,term=1/(1+Math.SQRT2*k+q)
  const a=(high?1:q)*term
  return [a,high?-2*a:2*a,2*(1-q)*term,-(1-Math.SQRT2*k+q)*term]
}
export const perSecond=8
const fields=['power','low','bright','peak','energy','bpm','crest']
export class ScanMeter{
  constructor(rate){
    this.rate=rate
    this.lp=filters(rate,155)
    this.hp=filters(rate,1900,true)
    this.dcTrim=1-Math.exp(-14*2*Math.PI/rate)
    this.dc=0;this.l1=0;this.l2=0;this.h1=0;this.h2=0
    this.samples=0;this.hop=0;this.packet=0;this.count=0
    this.mono=0;this.real=0;this.power=0;this.low=0;this.high=0;this.peak=0
    this.detector=new Analysis();this.density=new Density();this.clock=new PulseTrack();this.changes=new TempoMap()
    this.data=Object.fromEntries(fields.map(k=>[k,new Float32Array((maxSeconds+1)*perSecond)]))
    this.t=0;this.powerSum=0;this.topPeak=0;this.bucketFrames=0
  }
  push(left,right=left){
    const la=this.lp[0],lb=this.lp[1],lc=this.lp[2],ld=this.lp[3]
    const ha=this.hp[0],hb=this.hp[1],hc=this.hp[2],hd=this.hp[3]
    let l1=this.l1,l2=this.l2,h1=this.h1,h2=this.h2,dc=this.dc
    const trim=this.dcTrim,rate=this.rate
    let next=Math.round((this.hop+1)*rate/40),frames=this.samples
    for(let i=0;i<left.length;i++){
      const a=left[i],b=right[i],m=(a+b)*.5
      const stereo=.5*(a*a+b*b)
      this.mono+=m*m;this.real+=stereo
      dc+=(m-dc)*trim
      const x=m-dc
      const bass=la*x+l1,hi=ha*x+h1
      l1=lb*x+lc*bass+l2;l2=la*x+ld*bass
      h1=hb*x+hc*hi+h2;h2=ha*x+hd*hi
      this.power+=stereo;this.low+=bass*bass;this.high+=hi*hi
      this.peak=Math.max(this.peak,Math.abs(a),Math.abs(b))
      frames++;this.packet++
      if(frames===next){
        this.samples=frames;this.frame()
        next=Math.round((this.hop+1)*rate/40)
      }
    }
    this.samples=frames;this.l1=l1;this.l2=l2;this.h1=h1;this.h2=h2;this.dc=dc
  }
  frame(){
    const t=this.samples/this.rate,n=this.packet,dt=n/this.rate
    const rms=Math.sqrt(this.power/n),low=Math.sqrt(this.low/n)*.407,hi=Math.sqrt(this.high/n)*.407
    const mid=Math.sqrt(Math.max(0,(this.power-this.low-this.high)/n))*.407
    const s=this.detector.sample(t,dt,rms,low,hi,mid)
    const tempo=this.clock.add(t,low,mid,hi)
    const fast=recentKick(t,this.detector.beats)
    s.bpm=fast&&(!tempo||Math.abs(fast-tempo)>5&&this.clock.value<.25)?fast:tempo
    s.energy=this.density.adjust(s,dt,mid,hi)
    this.changes.sample(t,s.bpm,'Estimated',s.pulse)
    const d=this.data,j=this.count
    d.power[j]+=this.power;d.low[j]+=this.low;d.bright[j]+=this.high
    d.peak[j]=Math.max(d.peak[j],this.peak)
    d.crest[j]+=Number(this.peak>.988)
    d.energy[j]+=s.energy*n;d.bpm[j]=s.pulse?s.bpm||0:0
    this.bucketFrames+=n
    this.powerSum+=this.power;this.topPeak=Math.max(this.topPeak,this.peak)
    this.t=t;this.hop++
    this.low=this.high=this.peak=this.power=this.packet=0
    if(this.hop%5===0)this.flush()
  }
  flush(){
    if(!this.bucketFrames)return
    const j=this.count++,d=this.data
    d.power[j]/=this.bucketFrames;d.low[j]/=this.bucketFrames
    d.bright[j]/=this.bucketFrames;d.energy[j]/=this.bucketFrames
    this.bucketFrames=0
  }
  finish(){
    if(this.packet)this.frame()
    this.flush()
    if(this.t<5)throw Error('Choose at least five seconds of audio for a useful review.')
    return {
      rate:this.rate,duration:this.t,power:this.powerSum/this.samples,peak:this.topPeak,
      monoRatio:this.real>0?this.mono/this.real:1,moves:this.changes.moves,overview:this.changes.overview(),
      ...Object.fromEntries(fields.map((k,i)=>[['levels','lows','highs','peaks','energy','tempo','nearMax'][i],this.data[k].slice(0,this.count)]))
    }
  }
}
