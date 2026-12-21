// A repeating kick can dominate the tempo estimate even when the incoming
// percussion moves around it. Track *where* independent attacks fall within
// that pulse. Both halves of a beat count, as do swung and triplet patterns.
// Uncertainty can withhold praise. It never proves the DJ made a mistake.
const unit=x=>Math.max(0,Math.min(1,x))
const band=()=>({last:0,base:0,at:-1,hits:[]})
function onsets(b,t,dt,power,level){
  const a=Math.sqrt(Math.max(0,power)),floor=.00036+level*.014
  const contrast=(a-b.base)/(b.base+floor)
  const peak=(a-b.last)/(b.last+floor)
  b.base+=(a-b.base)*(1-Math.exp(-dt/.066))
  if(t-b.at>.102&&contrast>.264&&peak>.093&&a>floor*1.84){
    b.at=t;b.hits.push({t,w:Math.min(1,contrast*1.35)})
  }
  b.last=a
  while(b.hits.length&&(t-b.hits[0].t>5.28||b.hits.length>52))b.hits.shift()
}
function coherence(b,bpm){
  const v=b.hits,n=v.length
  if(n<5||v[n-1].t-v[0].t<1.62)return null
  const freq=bpm*Math.PI/30
  let sum=0,x=0,y=0,x2=0,y2=0,x3=0,y3=0,x4=0,y4=0
  for(const {t,w} of v){
    const c=Math.cos(t*freq),s=Math.sin(t*freq)
    sum+=w;x+=w*c;y+=w*s
    x2+=w*(c*c-s*s);y2+=w*2*s*c
    x3+=w*c*(4*c*c-3);y3+=w*s*(3-4*s*s)
    x4+=w*(1-8*c*c*s*s);y4+=4*w*s*c*(c*c-s*s)
  }
  const base=Math.hypot(x,y)/sum
  const quality=Math.max(base,Math.hypot(x2,y2)/sum,Math.hypot(x3,y3)/sum,Math.hypot(x4,y4)/sum)
  // A steady extra train sliding past the grid is more informative than
  // a scattered fill. Fit its offset over successive *whole* beat intervals.
  const span=(v[n-1].t-v[0].t)*bpm/60
  let slide=0
  if(n>=6&&span>=5.1&&n-1<=span*1.16){
    let beats=0,worst=0
    for(let j=1;j<n;j++){
      const delta=(v[j].t-v[j-1].t)*bpm/60,b=Math.round(delta)
      beats+=b;worst=Math.max(worst,Math.abs(delta-b),b===0?1:0)
    }
    if(worst<.18&&beats>=5){
      const rate=beats/span
      let sx=0,sy=0
      for(const h of v){sx+=Math.cos(h.t*freq*rate);sy+=Math.sin(h.t*freq*rate)}
      slide=unit((Math.abs(rate-1)-.013)/.021)*unit((Math.hypot(sx,sy)/n-base-.04)/.18)
    }
  }
  // Busy subdivisions and fills at half time have too many onsets to
  // interpret as a single wandering accent. Keep them out of this vote.
  return {base,quality,slide,weight:unit((n-3.5)/3),sparse:unit((1.55-(n-1)/span)/.35)}
}
export class AccentCheck{
  constructor(){this.bands=[band(),band(),band(),band(),band()];this.clear()}
  clear(){
    for(const b of this.bands){b.last=b.base=0;b.at=-1;b.hits.length=0}
    this.next=0;this.value=this.goal=0
  }
  step(t,dt,bpm,level,low,body,lead,edge,air){
    const bands=this.bands
    onsets(bands[0],t,dt,low,level);onsets(bands[1],t,dt,body,level)
    onsets(bands[2],t,dt,lead,level);onsets(bands[3],t,dt,edge,level);onsets(bands[4],t,dt,air,level)
    if(t>=this.next){
      this.next=t+.22
      let anchor=0,doubt=0,other=0,slide=0
      if(bpm)for(let i=0;i<bands.length;i++){
        const hit=coherence(bands[i],bpm)
        if(!hit)continue
        const tight=unit((hit.base-.76)/.17)*hit.weight
        const loose=unit((.61-hit.quality)/.28)*hit.weight*hit.sparse
        anchor=Math.max(anchor,tight);slide=Math.max(slide,hit.slide)
        // Variable vocals and fills alone are poor evidence of a conflict.
        if(i===1||i===2)other=Math.max(other,loose)
        else doubt=Math.max(doubt,loose)
      }
      this.goal=anchor*Math.max(slide,unit(doubt*.86+other*.22))
    }
    this.value+=(this.goal-this.value)*(1-Math.exp(-dt/(this.goal>this.value?.53:1.12)))
    return this.value
  }
}
