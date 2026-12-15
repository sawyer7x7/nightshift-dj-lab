// This is the DJ's musical count, not an assertion about the arrangement.
// The current tempo source supplies a rate while this counts. The player
// chooses which downbeat is one, the length, and when to begin again.
const tempo=v=>Number.isFinite(v)&&v>=40&&v<=260
export const phraseSizes=[8,16,32]
export class Phrases{
  constructor(bars=16){
    this.length=phraseSizes.includes(bars)?bars:16
    this.anchor=null;this.last=null;this.paused='';this.hit=null
  }
  clear(message=''){this.anchor=null;this.paused=message}
  setFirst(t){
    const m=this.last
    if(!m?.live||!tempo(m.bpm)||t-m.t>.5){this.clear('Play music and tap T for tempo.');return false}
    this.anchor={t,at:m.at+(t-m.t)*m.bpm/60,bpm:m.bpm,source:m.source}
    this.paused='';return true
  }
  size(bars){if(phraseSizes.includes(bars))this.length=bars}
  advance(t,bpm,source,signal,events=[]){
    const prev=this.last
    const valid=source!=='Listening'&&tempo(bpm)
    const live=!signal?.lost&&signal?.pulse&&valid
    const elapsed=prev?Math.max(0,t-prev.t):0
    if(live)this.heard=t
    const continuing=this.anchor&&!signal?.lost&&!live&&t-this.heard<1.75
    const speed=valid?bpm:continuing?prev.bpm:0
    if(this.anchor){
      if(signal?.lost||!live&&!continuing||elapsed>.94||t<prev.t)this.clear('Count stopped. Mark a new one.')
      else if(Math.abs(speed-this.anchor.bpm)>Math.max(6,this.anchor.bpm*.07))this.clear('Tempo changed. Mark a new one.')
    }
    const at=(prev?.at||0)+elapsed*(speed+(prev?.bpm||speed))/120
    this.last={t,at,bpm:speed,live,source}
    if(!this.anchor)return
    for(const e of events){
      const move=({swap:'Bass exchange',mashup:'Two-deck stem change',transition:'Deck handoff',return:'Bass return',vocal:'Vocal control'})[e.kind]
      if(!move)continue
      const snap=this.read(t)
      if(snap&&t-this.anchor.t>1)this.hit={t,move,snap}
    }
  }
  read(t){
    if(!this.anchor||!this.last)return null
    const elapsed=Math.max(0,this.last.at-this.anchor.at+Math.max(0,t-this.last.t)*this.last.bpm/60)
    const size=this.length*4,n=Math.floor(elapsed+1e-6),within=n%size
    return {round:Math.floor(n/size)+1,beat:within%4+1,bar:Math.floor(within/4)+1,bars:this.length,
      left:size-within,ratio:(elapsed%size)/size,guess:!this.last.live||this.last.source==='Estimated'||this.last.source==='Tapped'}
  }
  position(t){
    const s=this.read(t)
    return s?'Your count · bar '+s.bar+' of '+s.bars+', beat '+s.beat+'. ':''
  }
  review(){
    if(!this.hit)return null
    const {move,t,snap:v}=this.hit
    return {tag:'Phrase count',t,copy:move+' registered near bar '+v.bar+', beat '+v.beat+' of your '+v.bars+'-bar count. Listen for the start of the incoming idea. Try it four bars earlier or later and compare. The count is an estimate.'}
  }
}
