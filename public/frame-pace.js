// Display pacing is separate from the audio clock. An open menu can update
// less frequently. A live analysis sample is always processed immediately.
export class FramePace{
  constructor(){this.reset()}
  reset(){
    this.next=0;this.rate=-1;this.last=-10;this.pending=[];this.since=-10;this.elapsed=0
  }
  due(t,rate){
    if(rate>0&&this.rate===rate&&t+.0018<this.next&&t>=this.last)return false
    this.next=rate>0?(this.rate!==rate||t<this.last||t-this.next>=1/rate?t:this.next)+1/rate:t
    this.rate=rate
    return true
  }
  lights(t,draw,events,dt){
    // Remember only a brief interval of cues for the stage. The audience has
    // already heard these once on the original analysis frame.
    if(t-this.since>.15)this.pending.length=0
    if(!draw){
      if(events.length){
        if(!this.pending.length)this.since=t
        this.pending.push(...events)
        if(this.pending.length>24)this.pending.splice(0,this.pending.length-24)
      }
      return events
    }
    this.elapsed=t-this.last>.25||t<this.last?dt:Math.max(dt,t-this.last)
    this.last=t
    if(!this.pending.length)return events
    const combined=this.pending.concat(events)
    this.pending.length=0
    return combined
  }
}
