export const homeShots=['Room','Booth','Bed','Records']
export const angles=['Stage','Booth','Floor','Crane','Front row','Artist','Fan cam','Back floor','Deck cam']
// Cuts land on musical boundaries. Strong events pre-empt the next scheduled
// cut, but repeated signals or a fast mashup can't create a run of jump cuts.
export class Director{
  constructor(){this.auto=false;this.reset()}
  reset(){
    this.last=-1;this.next=0;this.pending=null;this.reel=0;this.shot=0;this.since=0
  }
  cue(b,e,events=[],playing=true,circle=null){
    if(!this.auto||!Number.isFinite(b)||!playing)return null
    if(b<this.last-2)this.reset()
    if(this.last<0){
      this.last=b;this.since=b;this.next=(Math.floor(b/8)+2)*8
      return 0
    }
    const frame=Math.max(b,this.last)
    const hit=events.find(v=>['peak','return','swap','mashup','vocal','blend','transition','break','drums','melody'].includes(v.kind))
    if(hit&&frame-this.since>=6&&!this.pending){
      this.pending={kind:hit.kind,at:Math.max(Math.ceil((frame-.11)/4)*4,Math.ceil((this.since+8)/4)*4)}
    }
    this.last=frame
    const ready=this.pending&&frame>=this.pending.at
    if(!ready&&frame<this.next||frame-this.since<7.75)return null
    if(circle&&circle.age<10){
      this.shot=4;this.pending=null;this.since=frame;this.next=Math.floor(frame/4)*4+12
      return 4
    }
    const kind=ready?this.pending.kind:''
    const planned=e<.34?[5,4,1,0,2,3]:e>.73?[3,4,2,0,1,7,5]:[1,4,5,2,3,7,0]
    const shot=({peak:3,return:0,swap:4,mashup:8,vocal:4,blend:2,transition:4,break:5,drums:7,melody:2})[kind]
    let pick=shot??planned[this.reel++%planned.length]
    if(this.shot===pick)pick=planned[this.reel++%planned.length]
    if(this.shot===pick)pick=pick===0?5:0
    this.pending=null;this.since=frame;this.shot=pick
    const hold=e<.29?24:e>.73||pick===4?8:16
    this.next=Math.floor(frame/4)*4+hold
    return pick
  }
}
