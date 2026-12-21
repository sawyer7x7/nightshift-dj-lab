import {Density} from './density.js'
import {PulseTrack,recentKick} from './pulse-track.js'
import {MasterContext} from './master-context.js'
import {Analysis} from './engine.js'

// Numeric input boundary shared by Web Audio and offline tests. Time in
// seconds, RMS as linear amplitude, then five integrated band powers.
// No browser, player, device, room or rendering state is required.
export class MasterAnalyzer{
  constructor(){this.clock=new PulseTrack();this.music=new MasterContext();this.reset()}
  reset(){
    this.detector=new Analysis();this.density=new Density()
    this.clock.clear();this.music.clear();this.last=null
  }
  sample(t,dt,rms,low,body,lead,edge,air,script=null){
    if(this.last!==null&&(t-this.last>.3||t<this.last))this.reset()
    this.last=t
    const {clock,music,density,detector}=this
    const mid=body+lead,high=edge+air
    const sensed=detector.sample(t,dt,rms,Math.sqrt(low),Math.sqrt(high),Math.sqrt(mid))
    const result=script||sensed
    if(result===sensed){
      const bpm=clock.add(t,Math.sqrt(low),Math.sqrt(mid),Math.sqrt(high))
      const fast=recentKick(t,detector.beats)
      // A new run of very regular kicks can establish a fresh tempo before
      // the older music has left the eight-second correlation window.
      result.bpm=fast&&(!bpm||Math.abs(fast-bpm)>5&&clock.value<.25)?fast:bpm
      result.kind=result.bpm?'Estimated':'Listening'
      const detail=music.sample(t,dt,result,clock,low,body,lead,edge,air)
      result.listening=detail
      const kicks=result.rhythm
      result.rhythm=Math.max(kicks*.76,detail.pulse)
      // Fill in a missing kick, don't double-count a full drum pattern.
      result.energy=.86*result.energy+.29*detail.upper*(1-.93*kicks)
      result.energy=density.adjust(result,dt,Math.sqrt(mid),Math.sqrt(high))
    }
    const total=Math.sqrt(low)+Math.sqrt(mid)+Math.sqrt(high)
    if(total>.0002){
      result.lowShare=Math.sqrt(low)/total
      result.highShare=Math.sqrt(high)/total
    }
    result.lowPower=low
    result.melody=sensed.melody;result.meter=sensed.level
    result.thump=Math.min(1,Math.sqrt(low)/Math.max(.025,detector.bottom*2.2))
    result.shimmer=Math.min(1,Math.sqrt(high)/Math.max(.004,detector.high*1.7))
    if(script)result.energy=.62*result.energy+.38*sensed.energy
    return result
  }
}
