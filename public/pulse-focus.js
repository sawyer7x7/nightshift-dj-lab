// Look for two *nearby* repeating rates in the same master, without needing
// a BPM report from either deck. Project positive attacks in all three bands
// separately, so an offbeat hat cannot cancel out a kick. The clock calls this
// four times per second at most. This measures ambiguity, not phase error.
const unit=x=>Math.max(0,Math.min(1,x))
function power(a,hz,bpm,start=0,end=a.length){
  const angle=bpm*Math.PI/30/hz,s=Math.sin(angle),d=Math.cos(angle)
  let x=1,y=0,lx=0,ly=0,mx=0,my=0,hx=0,hy=0
  for(let p=start;p<end;p+=3){
    lx+=a[p]*x;ly+=a[p]*y;mx+=a[p+1]*x;my+=a[p+1]*y;hx+=a[p+2]*x;hy+=a[p+2]*y
    const next=x*d-y*s;y=y*d+x*s;x=next
  }
  return lx*lx+ly*ly+mx*mx+my*my+hx*hx+hy*hy
}
export class PulseFocus{
  constructor(hz,length){
    this.hz=hz;this.length=length
    this.attack=new Float32Array(length*3)
    this.history=new Float32Array(length*6)
    this.tapered=new Float32Array(length*6)
    this.levels=new Float32Array(256)
    this.clear()
  }
  clear(){this.value=0;this.next=0;this.at=null;this.head=this.count=0}
  push(signal,pos){
    const a=this.history
    for(let k=0;k<3;k++)a[this.head++]=Math.max(0,signal[pos+k])
    if(this.head===a.length)this.head=0
    this.count=Math.min(a.length,this.count+3)
  }
  persistence(i,rate,weight,margin){
    // Does the same periodic component continue across the middle of the
    // window? Compare its coherent power to the sum of two independent
    // half windows. A peak confined to one side can be a sweep or a cut.
    const a=this.tapered,mid=a.length/2
    const halves=power(a,this.hz,rate,0,mid)+power(a,this.hz,rate,mid)
    return halves?unit((this.levels[i]/(halves*weight)-1-margin)/.36):0
  }
  nearby(bpm,multiple,weight){
    // Two close clocks can fit inside a single peak on a short window.
    // Resolve them on the eighth- and sixteenth-note grids separately.
    const grid=.375,levels=this.levels,from=Math.floor(bpm*.944/grid)
    const n=Math.ceil(bpm*1.056/grid)-from
    for(let i=0;i<=n;i++){
      levels[i]=power(this.tapered,this.hz,(from+i)*grid*multiple)*weight
    }
    let peak=-1
    for(let i=1;i<n;i++){
      if(levels[i]>levels[i-1]&&levels[i]>levels[i+1]&&(peak<0||levels[i]>levels[peak]))peak=i
    }
    if(peak<0)return 0
    const main=levels[peak],span=this.history.length/(3*this.hz)
    let best=0
    for(let i=1;i<n;i++){
      const level=levels[i],distance=grid*Math.abs(i-peak)
      if(level<=levels[i-1]||level<=levels[i+1]||distance*span*multiple/60<1.4||
         distance>bpm*.05||distance<bpm*.01||level<main*.16)continue
      // A smooth tempo ride can widen a peak. Require a deep valley between
      // two independently strong peaks before treating it as a split pulse.
      let valley=level
      for(let j=Math.min(i,peak)+1;j<Math.max(i,peak);j++)valley=Math.min(valley,levels[j])
      const balance=unit((level/main-.16)/.19),gap=unit((.45-valley/level)/.23)
      // Subdivision energy falls off as hits get shorter and more sparse.
      const floor=multiple===2?.024:.008
      const score=unit(Math.sqrt(level*main)/floor-1)*balance*gap
      if(score>best){
        // Close pulses interfere inside each half-window. Demand stronger
        // agreement when enough cycles separate the peaks to resolve both.
        const margin=.12+.32*unit((distance*span*multiple/60-2)/1.5)
        const both=Math.min(this.persistence(peak,(from+peak)*grid*multiple,weight,margin),
          this.persistence(i,(from+i)*grid*multiple,weight,margin))
        best=Math.max(best,score*both)
      }
    }
    return best
  }
  longWindow(bpm){
    const a=this.history,b=this.tapered,n=a.length/3
    if(this.count<a.length)return 0
    let energy=0
    for(let i=0,j=this.head;i<a.length;i+=3){
      const gain=Math.min(1,6*Math.min(i,a.length-i)/a.length)
      for(let k=0;k<3;k++){
        const u=b[i+k]=gain*a[j++]
        energy+=u*u
      }
      if(j===a.length)j=0
    }
    if(energy<3)return 0
    const weight=2/(n*energy)
    return Math.max(this.nearby(bpm,2,weight),this.nearby(bpm,4,weight))
  }
  sample(t,bpm,signal,head){
    if(t<this.next)return this.value
    const elapsed=this.at==null?0:Math.min(.6,t-this.at)
    this.next=t+.36;this.at=t
    const a=this.attack,levels=this.levels
    let energy=0
    for(let i=0,j=head*3;i<a.length;i++){
      const u=a[i]=Math.max(0,signal[j])
      energy+=u*u
      if(++j===a.length)j=0
    }
    let split=0
    if(bpm>=76&&bpm<=191&&energy>1.5){
      const from=Math.round(bpm*.90),to=Math.floor(bpm*1.1)
      const weight=2/(this.length*energy)
      let first=from
      for(let k=from;k<=to;k++){
        // Subdivisions help distinguish nearby rates in an eight-second window.
        levels[k]=weight*(power(a,this.hz,k)+power(a,this.hz,2*k)+power(a,this.hz,4*k))
        if(levels[k]>levels[first])first=k
      }
      let second=0
      for(let k=from+1;k<to;k++){
        const distance=Math.abs(first-k)
        if(distance<4||distance>bpm*.115||levels[k]<=levels[k-1]||levels[k]<=levels[k+1])continue
        second=Math.max(second,levels[k])
      }
      if(second>.038)split=unit((second-.038)/.041)*unit((second/levels[first]-.185)/.24)
      if(split<1)split=Math.max(split,this.longWindow(bpm))
    }
    // Ignore a short fill or a brisk cut. Give the new rhythm time to settle.
    this.value+=(split-this.value)*(1-Math.exp(-elapsed/(split>this.value?.79:1.68)))
    return this.value
  }
}
