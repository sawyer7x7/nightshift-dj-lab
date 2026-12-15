import {fft} from './crate-match.js'

// Match only a known guest WAV. Work on short, transient-weighted excerpts.
// A consistent sequence of peaks is required before a beat leaves the worker.
const rate=2000,{abs,min,max,round,sqrt}=Math
export function signature(left,right,hz){
  const step=hz/rate
  const f=new Float32Array(Math.floor(left.length/step))
  let j=0,next=step,x=0,y=0,z=0,last=0,prior=0,r=0
  const a=1-Math.exp(-2*Math.PI*620/hz)
  for(let i=0;i<left.length&&j<f.length;i++){
    const t=right?(left[i]+right[i])*.5:left[i]
    x+=a*(t-x);y+=a*(x-y);z+=a*(y-z)
    if(i+1>=next){
      const now=z+(last-z)*(i+1-next)
      const dx=now-prior
      r+=.34*(now-r)
      f[j]=j<12?0:now-r+.34*dx
      prior=now
      next=step*(++j+1)
    }
    last=z
  }
  return f
}

export class GuestFinder{
  constructor(template,bpm,offset=0){
    this.bpm=bpm;this.offset=offset;this.frames=template.length;this.template=template
    const n=this.n=2**Math.ceil(Math.log2(template.length+rate*2))
    this.x=new Float32Array(n);this.x.set(template)
    this.y=new Float32Array(n)
    this.energy=new Float64Array(template.length+1)
    for(let i=0;i<template.length;i++)this.energy[i+1]=this.energy[i]+template[i]**2
    fft(this.x,this.y,false)
    this.a=new Float32Array(n);this.b=new Float32Array(n)
    this.hypotheses=[];this.lock=null
  }
  find(f){
    const {x,y,a,b,n,energy,frames}=this,len=f.length
    if(len<rate*.28||len>=rate*2)return []
    let norm=0
    for(let j=0;j<len;j++)norm+=f[j]*f[j]
    if(norm/len<.000000002)return []
    a.fill(0);b.fill(0);a.set(f);fft(a,b,false)
    for(let j=0;j<n;j++){
      const u=a[j],v=b[j]
      a[j]=x[j]*u+y[j]*v
      b[j]=y[j]*u-x[j]*v
    }
    fft(a,b,true)
    const peaks=[]
    let floor=.25
    for(let i=-Math.floor(len*.55);i<=frames-len;i++){
      const k=(i+n)&(n-1),center=abs(a[k])
      if(center<abs(a[k+1])||center<abs(a[k-1]||0))continue
      const ref=energy[i+len]-(energy[i]||0)
      if(ref<1e-7)continue
      const ratio=center/(n*sqrt(norm*ref+1e-16))
      if(ratio<floor)continue
      let j=0
      while(j<peaks.length&&peaks[j].ratio>=ratio)j++
      peaks.splice(j,0,{time:(i+len)/rate,ratio,k})
      if(peaks.length>36){peaks.length=36;floor=peaks[35].ratio}
    }
    for(const p of peaks){
      const {k}=p
      const l=a[k-1]||0,r=a[k+1]||0,c=a[k],slope=.5*(r-l)
      const curve=l+r-2*c
      const bias=max(-.5,min(.5,-slope/curve||0))
      p.ratio=min(1,p.ratio*(1+bias*.5*slope/c))
      p.time+=bias/rate
    }
    return peaks.sort((a,b)=>b.ratio-a.ratio)
  }
  // After locking, test a narrow window instead of searching the whole
  // recording. Lose lock when the actual sound no longer agrees.
  predict(f,time){
    const lock=this.lock
    if(!lock||time-lock.seen>1.63||time<=lock.seen)return null
    let pos=(time-lock.start)*rate
    if(pos>=this.frames)pos-=32*60/this.bpm*rate
    const base=round(pos-f.length)
    let at=0,best=0,xx=0
    for(let i=0;i<f.length;i++)xx+=f[i]*f[i]
    if(xx/f.length<2e-9)return null
    for(let lag=base-7;lag<=base+7;lag++){
      if(lag<0||lag+f.length>this.frames)continue
      let sum=0
      for(let j=0;j<f.length;j++)sum+=this.template[lag+j]*f[j]
      const power=this.energy[lag+f.length]-this.energy[lag]
      const ratio=abs(sum)/sqrt(xx*power+1e-10)
      if(ratio>best){best=ratio;at=lag}
    }
    if(best<.43)return null
    const position=(at+f.length)/rate
    this.lock={seen:time,start:time-position}
    return {at:time,beat:this.offset+position*this.bpm/60,confidence:best}
  }
  follow(f,time,onset=0){
    const prediction=this.predict(f,time)
    if(prediction)return prediction
    const peaks=this.find(f)
    const old=this.hypotheses.filter(v=>time-v.seen<1.37&&time>v.seen)
    const fresh=[]
    for(const p of peaks){
      if(fresh.some(h=>abs(h.position-p.time)<.014))continue
      const start=time-p.time
      const prev=old.find(q=>abs(q.start-start)<.0065&&time-q.seen>.077)
      const count=prev?prev.count+1:1,began=prev?prev.began:time
      const score=(prev?prev.score*.79:0)+p.ratio
      fresh.push({start,seen:time,began,count,score,ratio:p.ratio,position:p.time})
    }
    fresh.sort((a,b)=>b.score-a.score)
    this.hypotheses=fresh.concat(old.filter(q=>!fresh.some(v=>abs(v.start-q.start)<.014))).slice(0,45)
    const best=fresh[0],next=fresh[1]
    const known=this.lock&&time-this.lock.seen<2&&fresh.find(q=>abs(q.start-this.lock.start)<.008)
    const lead=best?1-(next?.score||0)/best.score:0
    const first=fresh.find(h=>Number.isFinite(onset)&&abs(h.start-onset)<.177&&h.count>=3&&time-h.began>.72&&
      h.score>1.86&&h.score>=best.score*.94&&h.ratio>.69&&h.position<15)
    let hit=first||(known&&known.ratio>.35?known:null)
    if(!hit&&best?.count>=3&&time-best.began>.72&&lead>.064&&best.score>1.85&&best.ratio>.48)hit=best
    if(!hit)return null
    this.lock=hit
    return {at:time,beat:this.offset+hit.position*this.bpm/60,confidence:hit.ratio}
  }
}
