const unit=v=>Math.max(0,Math.min(1,v))
const soft=(v,start,full)=>unit((Math.abs(v)-start)/(full-start))

// Keep checking every moment against its brief. Also ask whether the three
// parts move in the intended direction. Ignore small movements and missing
// sections, including a recording stopped before the advertised closer.
export function arcFit(target,phases,local){
  const means=phases.map(p=>p.time>=3?p.sum/p.time:null)
  if(means.some(v=>v==null))return local
  let gap=0
  for(const [a,b] of [[0,1],[1,2],[0,2]]){
    const actual=means[b]-means[a],planned=target[b]-target[a]
    gap+=Math.max(0,Math.abs(actual-planned)-.05)
  }
  return .55*local+.45*unit(1-4.25*gap/3)
}

function contrast(a,b){
  const volume=soft(a.energy-b.energy,.052,.207)
  const tone=a.color&&b.color?Math.max(soft(a.bass-b.bass,.045,.19),soft(a.air-b.air,.035,.14)):0
  // Count a stable tempo shift, but avoid double-time ambiguity.
  let speed=0
  if(a.tempo&&b.tempo){
    const r=Math.max(a.tempo,b.tempo)/Math.min(a.tempo,b.tempo)
    speed=soft(Math.min(r-1,Math.abs(2-r)*.5),.023,.104)
  }
  const values=[volume,tone,speed]
  const strength=unit(Math.max(...values)+.17*(volume+tone+speed-Math.max(...values)))
  return {strength,kind:['energy','tone','tempo'][values.indexOf(Math.max(...values))]}
}

// Measure contrast between musical passages. OSC, MIDI, artist, gear and the
// game crowd do not enter this calculation. Timestamps skip signal loss.
// A new comparison is made every four seconds and grouped into 96s windows.
// A gesture counter would reward busy hands even on a completely flat signal.
export class MusicalShape {
  constructor(){
    this.heard=0;this.windows=[];this.previous=[];this.top=null
    this.clear()
  }
  clear(){
    this.n=this.energy=this.color=this.air=this.bass=this.rate=this.squared=this.tracked=0
  }
  gap(){
    this.clear();this.previous=[]
  }
  sample(t,dt,s){
    if(!(dt>0))return
    this.n+=dt;this.energy+=dt*s.energy;this.heard+=dt
    if(s.pulse&&s.bpm>=60&&s.bpm<=220){
      this.rate+=s.bpm*dt;this.squared+=s.bpm*s.bpm*dt;this.tracked+=dt
    }
    if(s.pulse&&Number.isFinite(s.lowShare)&&Number.isFinite(s.highShare)){
      this.color+=dt
      this.bass+=dt*s.lowShare;this.air+=dt*s.highShare
    }
    if(this.n<3.99999)return
    // A window straddling two tempi should not invent an intermediate BPM.
    const mean=this.rate/(this.tracked||1),variance=this.squared/(this.tracked||1)-mean*mean
    const tempo=this.tracked/this.n>=.75&&variance<(mean*.025)**2?mean:0
    const point={t,energy:this.energy/this.n,color:this.color/this.n>.65,bass:this.bass/(this.color||1),
      air:this.air/(this.color||1),tempo}
    const i=Math.min(899,Math.floor((this.heard-this.n*.5)/96))
    const window=this.windows[i]??={time:0,best:0}
    window.time+=this.n
    // Include slow blends as well as cuts. One strong change can carry a
    // passage. Rapid control movements cannot accumulate unlimited credit.
    for(const lag of [1,3,8,16]){
      const prior=this.previous.at(-lag)
      if(!prior)continue
      const {strength,kind}=contrast(point,prior)
      window.best=Math.max(window.best,strength)
      if(!this.top||strength>this.top.strength)this.top={at:t-2,from:prior.t-2,kind,strength}
    }
    this.previous.push(point)
    if(this.previous.length>16)this.previous.shift()
    this.clear()
  }
  grade(){
    let weight=0,sum=0
    for(const w of this.windows){
      if(!w)continue
      sum+=w.best*w.time;weight+=w.time
    }
    return weight?unit(sum/weight):0
  }
  describe(){
    const parts=this.windows.filter(v=>v?.time>=4)
    if(!parts.length||this.heard<9)return ''
    const count=parts.filter(w=>w.best>=.5).length
    const lead=this.top?.strength>=.5?{energy:'energy',tempo:'estimated pace',tone:'the balance of bass and highs'}[this.top.kind]:''
    return 'Sustained changes in '+count+' of '+parts.length+' listening sections.'+
      (lead?' The strongest contrast came from '+lead+'.':' Listen for a new layer or a different groove to introduce.')
  }
}
