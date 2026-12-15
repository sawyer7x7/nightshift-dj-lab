// Estimate how continuously each band is occupied, independent of gain.
// Dense chords, spaced hits and quiet kick-free sections should not all
// settle to the same energy once the fast/slow loudness ratio normalizes.
const unit=x=>Math.min(1,Math.max(0,x))
class Occupancy{
  constructor(){this.mean=0;this.squared=0;this.age=0}
  sample(value,weight){
    this.age+=weight*(1-this.age)
    const k=weight/Math.max(1e-6,this.age)
    this.mean+=k*(value-this.mean)
    this.squared+=k*(value*value-this.squared)
    const ratio=Math.sqrt(Math.max(0,this.squared-this.mean*this.mean))/Math.max(.00018,this.mean)
    return unit((1.12-ratio)/.93)
  }
}
export class Density{
  constructor(){this.music=new Occupancy();this.mid=new Occupancy();this.top=new Occupancy();this.pace=.5;this.level=0}
  adjust(s,dt,mids,highs){
    const weight=1-Math.exp(-Math.max(0,dt)/1.22)
    const body=this.music.sample(s.level,weight)
    const chords=this.mid.sample(mids,weight)
    const air=this.top.sample(highs,weight)
    const energy=Math.max(.0008,this.music.mean)
    const melody=chords*unit(this.mid.mean/(energy*.114))
    const percussion=(.38+.62*air)*unit(this.top.mean/(energy*.037))
    const rate=s.bpm?unit((s.bpm-77)/76):.5
    this.pace+=weight*(rate-this.pace)
    const curved=.44+.245*body+.32*melody+.111*this.pace+.132*percussion
    const drive=unit(((s.rhythm||0)-.10)*2.5)
    const motion=(.71+.29*drive)
    const target=s.pulse?unit(s.energy*curved*motion):0
    this.level+=(target-this.level)*(1-Math.exp(-dt/.115))
    return this.level
  }
}
