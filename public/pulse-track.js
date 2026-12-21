import {PulseFocus} from './pulse-focus.js'
// Repeated patterns across independent frequency ranges help when an
// offbeat bass line, fill, or breakbeat masks the four-on-the-floor kick.
// Project the uneven analyser callbacks onto a short uniform time grid.
const hz=80,step=1/hz
const first=77,last=190,span=8
const longest=Math.ceil(4*60*hz/first)+1
const length=Math.round(hz*span)
function at(v,t){
  const i=t|0,a=t-i
  return v[i]+a*(v[i+1]-v[i])
}

export class PulseTrack {
  constructor(){
    this.sample=new Float32Array(length*3)
    this.norm=new Float32Array(longest+1)
    this.scores=new Float32Array(last+1)
    this.focus=new PulseFocus(hz,length)
    this.clear()
  }
  clear(){
    this.head=0;this.count=0;this.prev=null;this.bpm=0;this.value=0
    this.upper=this.split=0;this.focus.clear()
    this.base=[0,0,0];this.next=0;this.seek=0;this.lastGood=-9;this.candidate=0;this.repeats=0
  }
  add(t,low,mid,high){
    if(this.prev&&(t-this.prev.t>.25||t<this.prev.t))this.clear()
    const d=[Math.log(.004+low),Math.log(.002+mid),Math.log(.001+high)]
    if(!this.prev){
      this.prev={t,d}
      this.base=[...d];this.next=t+step;this.seek=t+2.22
      return 0
    }
    const p=this.prev,a=this.sample
    while(this.next<=t){
      const f=Math.min(1,(this.next-p.t)/Math.max(.000001,t-p.t))
      for(let k=0;k<3;k++){
        const y=p.d[k]+f*(d[k]-p.d[k]),x=y-this.base[k]
        this.base[k]+=.078*x
        a[this.head*3+k]=Math.max(-1.2,Math.min(1.2,x))
      }
      this.focus.push(a,this.head*3)
      this.head=(this.head+1)%length
      this.count=Math.min(length,this.count+1)
      this.next+=step
    }
    this.prev={t,d}
    if(t>=this.seek){
      this.seek=t+.22;this.estimate()
      if(this.count===length)this.split=this.focus.sample(t,this.bpm,a,this.head)
    }
    return this.bpm
  }
  similarity(k,delay){
    const lag=Math.round(delay),a=this.sample
    let xy=0,xx=0,yy=0
    for(let j=0;j<this.count-lag;j++){
      const pos=(this.head-j-1+length)%length
      const x=a[pos*3+k],y=a[((pos-lag+length)%length)*3+k]
      xy+=x*y;xx+=x*x;yy+=y*y
    }
    return xy/Math.sqrt((xx+1)*(yy+1))
  }
  attacks(){
    // The fade-in of an otherwise sustained note has high correlation at
    // every short delay. Require separate rises before calling that a beat.
    const a=this.sample,max=Math.min(this.count-7,4*hz)
    let total=0
    for(let i=0;i<max;i++){
      const pos=(this.head-i-1+length)%length,j=pos*3,past=((pos+length-7)%length)*3
      for(let k=0;k<3;k++){
        if(a[j+k]>.083&&a[j+k]-a[past+k]>.118){total++;i+=17;break}
      }
      if(total>=3)break
    }
    return total
  }
  estimate(){
    this.upper=0
    if(this.attacks()<(this.bpm?2:3)){
      this.value=this.candidate=this.repeats=0
      if(this.prev.t-this.lastGood>1.45)this.bpm=0
      return
    }
    // Normalized dot products of high-pass filtered log-band activity.
    const n=this.count,a=this.sample,r=this.norm
    for(let lag=24;lag<=longest;lag++){
      let i=this.head,j=(this.head-lag+length)%length,xy=0,xx=0,yy=0
      const total=n-lag
      if(total<hz){r[lag]=0;continue}
      for(let h=0;h<total;h++){
        if(--i<0)i=length-1
        if(--j<0)j=length-1
        const u=i*3,v=j*3
        const x=a[u],y=a[v],m=a[u+1],s=a[v+1],k=a[u+2],b=a[v+2]
        xy+=x*y+m*s+k*b;xx+=x*x+m*m+k*k;yy+=y*y+s*s+b*b
      }
      r[lag]=xy/Math.sqrt((xx+total*.003)*(yy+total*.003))*Math.min(1,total/(2.2*hz))
    }
    let best=0,peak=0
    for(let bpm=first;bpm<=last;bpm++){
      const p=60*hz/bpm
      const score=.36*at(r,p)+.32*at(r,p*2)+.32*at(r,p*4)
      this.scores[bpm]=score
      if(score>peak){best=bpm;peak=score}
    }
    this.value=peak
    const t=this.prev.t
    // Less evidence is needed to hold a tempo than to name a new one.
    // This carries a quiet breakdown only while its pattern still repeats.
    const coherent=this.bpm&&Math.abs(best-this.bpm)<2
    if(peak<(coherent?.138:.205)){
      if(t-this.lastGood>1.45)this.bpm=0
      this.candidate=this.repeats=0
      return
    }
    // A strong backbeat on alternating beats can look like half time.
    // Prefer the faster pulse only with a repeating bright accent and
    // matching low-frequency activity between those accents.
    let fast=false
    if(best*2<=last&&this.scores[best*2]>.235){
      const p=60*hz/best
      const kick=this.similarity(0,p/2),bright=this.similarity(2,p/2)
      const steady=kick>.52&&(bright>.48||this.similarity(1,p/2)>.5)
      fast=steady||this.similarity(2,p)>.5&&bright<.02&&kick>.045
    }
    const left=this.scores[best-1],right=this.scores[best+1]
    const curve=2*peak-left-right
    const fraction=best!==first&&best!==last&&curve>.00001?.5*(right-left)/curve:0
    const match=(best+fraction)*(fast?2:1)
    // Repeating mids or percussion can carry a phrase while the kick is out.
    // Inspect those two bands at the same pulse and its backbeat. Run this
    // only at estimate time, never on every draw of a dancer.
    const period=60*hz/match
    for(const band of [1,2]){
      this.upper=Math.max(this.upper,this.similarity(band,period),.92*this.similarity(band,period*2))
    }
    if(Math.abs(this.candidate-match)>2.5)this.repeats=0
    this.candidate=match;this.repeats++
    if(this.bpm&&Math.abs(match-this.bpm)<3){
      this.bpm+=.31*(match-this.bpm)
      this.lastGood=t
    }else if(this.repeats>=(this.bpm?3:2)){
      this.bpm=match;this.lastGood=t
    }
  }
}
export function recentKick(t,beats){
  const end=beats.length-1
  if(end<5||t-beats[end]>.82)return 0
  const interval=(beats[end]-beats[end-5])/5
  if(interval<60/190||interval>60/77)return 0
  for(let i=1;i<5;i++){
    if(Math.abs(beats[end-i]-(beats[end]-interval*i))>Math.min(.034,.081*interval))return 0
  }
  return 60/interval
}
