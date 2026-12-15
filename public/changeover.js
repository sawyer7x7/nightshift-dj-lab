// A practice count starts on the DJ's B press, independent of the reference
// file position. Never use a button press as a claim about the actual sound.
const barsAllowed=[8,16,32]
const beats=n=>Math.abs(n)+' beat'+(Math.abs(n)===1?'':'s')
export class Changeover{
  constructor(start,bpm,bars){
    this.bars=barsAllowed.includes(bars)?bars:8
    this.goal=this.bars*4;this.middle=this.goal/2
    this.bpm=bpm;this.start=this.now=start;this.position=0;this.silent=0;this.lost=false
    this.trade=null;this.eq=null;this.guestHadBass=-Infinity
  }
  update(t,signal){
    const dt=Math.max(0,t-this.now)
    this.now=t
    this.silent=signal?0:this.silent+dt
    if(this.silent>.57||dt>1.15)this.lost=true
    if(this.lost)return
    this.position=Math.max(0,t-this.start)*this.bpm/60
  }
  watchEQ(guest,other){
    if(this.lost||this.eq!=null)return
    if(guest>.42)this.guestHadBass=this.now
    // A snapshot with one EQ already down cannot tell us when it moved.
    if(guest<.35&&other>.42&&this.now-this.guestHadBass<2.5)this.mark(true)
  }
  mark(measured=false){
    if(this.lost)return
    if(measured)this.eq=this.position
    else this.trade=this.position
  }
  get clock(){
    if(this.lost)return 'Count paused · B to restart'
    const count=Math.floor(this.position)
    const place=count>=this.goal?'Blend complete':'Bar '+(1+Math.floor(count/4))+' / '+this.bars+' · Beat '+(count%4+1)
    return place+'   /   '+Math.round(this.bpm)+' BPM'
  }
  get cue(){
    if(this.lost)return 'Signal or clock interrupted. Press B on your next first beat.'
    const b=this.position,left=Math.ceil(this.middle-b)
    if(b>=this.goal)return 'Listen to your track on its own. Confirm when the guest is fully out.'
    if(b>=this.goal-4)return 'Last bar. Ease the guest out, then confirm.'
    if(b>=this.middle&&b<this.middle+3.4)return 'Trade the lows. Listen for one clear kick.'
    if(b>=this.middle)return 'Give the new lead space. '+beats(Math.ceil(this.goal-b))+' to the planned finish.'
    if(left<=8)return 'Trade lows in '+beats(left)+'. Mark the change with M.'
    return 'Keep the guest bass. Trade in bar '+(this.bars/2+1)+' and mark it with M.'
  }
  feedback(){
    if(this.lost)return 'The rehearsal count was interrupted. '
    const observed=this.eq??this.trade,source=this.eq!=null?'Deck data placed the trade':'You marked the trade'
    const played=Math.round(this.position/4*10)/10
    const length='You counted '+played+' of '+this.bars+' planned bars. '
    if(observed==null)return length+'The count alone can’t verify a bass swap. '
    const shift=Math.round(observed-this.middle)
    return length+source+(shift?' about '+beats(shift)+(shift>0?' after':' before')+' the midpoint. ':' close to the midpoint. ')
  }
}
