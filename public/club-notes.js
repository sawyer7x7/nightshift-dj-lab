import {tracks,landmark,match} from './club-crate.js'

export const takesFor=minutes=>Math.max(1,Math.ceil(minutes/5))
export const audible=d=>d.cut>=0&&d.playing&&!d.waiting&&d.air>.000055
export function onAir(state){
  return state.decks.filter(audible).sort((a,b)=>Number(b.id===state.headline)-Number(a.id===state.headline)||b.air-a.air)
}

// Distinguish a new lead from a brief scratch or a loop under the same track.
// A trade requires a different recording to stay in front for two seconds.
export class Changes{
  constructor(){
    this.active=null;this.candidate=null;this.pair=null;this.log=[];this.last=0;this.clipping=0
  }
  sample(state){
    if(!state.started||state.hold||state.ended||state.t<=this.last)return
    const t=state.t,dt=Math.min(.2,t-this.last)
    this.last=t
    if(state.attenuated)this.clipping+=dt
    const air=onAir(state)
    if(!air.length){this.candidate=null;return}
    const [lead]=air
    if(this.active&&air.some(d=>d.cut===this.active.cut)){
      this.active.until=t
      const newDeck=air.find(d=>d.cut!==this.active.cut)
      if(newDeck){
        if(!this.pair||this.pair.cut!==newDeck.cut||t-this.pair.last>1.2){
          this.pair={cut:newDeck.cut,at:t,seconds:0,drift:0,grid:0}
        }
        const a=air.find(d=>d.cut===this.active.cut)
        this.pair.last=t;this.pair.seconds+=dt
        const fit=match(tracks[a.cut],tracks[newDeck.cut],a.tempo)
        const off=a.beat*fit.factor-newDeck.beat
        if(Math.abs(fit.bpm-newDeck.tempo)<4){
          this.pair.grid+=dt
          if(Math.abs(off-Math.round(off))>.17)this.pair.drift+=dt
        }
      }
    }
    if(this.active?.cut===lead.cut){this.candidate=null;return}
    if(this.candidate?.cut!==lead.cut||t-this.candidate.last>.6){
      this.candidate={cut:lead.cut,beat:lead.beat,at:t,id:lead.id}
    }
    this.candidate.last=t
    if(t-this.candidate.at<2)return
    const next=this.candidate,prev=this.active
    if(prev){
      const pair=this.pair?.cut===lead.cut&&t-this.pair.last<3?this.pair:null
      const gap=Math.max(0,next.at-prev.until)
      const to=tracks[next.cut]
      const length=pair?.seconds||0
      const timing=landmark(to,next.beat)
      const copy=gap>2.6?'Listen for the '+gap.toFixed(1)+'s opening. Try a beat echo if the silence was unplanned.':
        pair&&pair.drift>1.6?'The two grids pulled apart. Nudge the next deck in cue and listen for one kick.':
        length>=7.5?'The overlap lasted '+length.toFixed(1)+'s. Compare the space around the bass and lead on each side.':
        length>1?'You passed the lead in a short blend. Try leaving both rhythms up for eight more beats.':
        'A direct cut. Check where the first kick of the incoming phrase landed.'
      this.log.push({from:prev.cut,to:lead.cut,t:next.at,ok:gap<=2.6,copy,section:timing.label,overlap:length,beat:next.beat})
    }
    this.active={...next,until:t};this.candidate=null;this.pair=null
  }
  get done(){return this.log.filter(i=>i.ok).length}
}
