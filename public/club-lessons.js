import {audible} from './club-notes.js'
import {tracks} from './club-crate.js'

// A drill is a second observer. It cannot send a command to a deck, change
// promoter marks, unlock a booking or award credits. All steps use audio time.
export const drills={
  blend:{name:'First handoff',pair:[12,13],tip:'Hear the incoming track privately, share the groove for four bars and trade the bass.'},
  long:{name:'16-bar blend',pair:[11,12],tip:'Hold two melodic house records in time for 16 bars. Leave room for the incoming low end.'},
  ears:{name:'Match by ear',pair:[13,12],tip:'Use pitch and jog without Sync. Hold the kicks together for four bars before the cut.'},
  layer:{name:'Vocal mashup',pair:[16,17],tip:'Mix a vocal chop from the right over the left instrumental. Then switch which track owns the rhythm.'},
  double:{name:'Double time',pair:[0,28],tip:'Move from 86 to 172 BPM. Count two fast kicks to one slow beat and carry a short echo across.'}
}
const after={
  blend:'You held four bars and traded basslines. Try eight bars before the swap next time.',
  long:'You kept both decks together for 16 bars. Try starting the incoming hook as the first melody ends.',
  ears:'You matched the kicks without Sync. Try a new pair and check again after eight bars.',
  layer:'You isolated the vocal and changed the rhythm. Try the same swap during a break in the lead.',
  double:'You matched two fast beats to one slow beat. Try the return cut on a new phrase.'
}
const step=(name,text,keys,ok,seconds=0)=>({name,text,keys,ok,seconds})
const enter=step('Start deck 1','Press A. Let deck 1 lead with the crossfader on A.',['play:0','A'],q=>q.aLive&&!q.bLive,.6)
const exchange=step('Pass the bass','Press W while both are up. Deck 1 lows off, deck 2 lows in.',['swap','low:0','low:1'],q=>q.aLive&&q.bLive&&q.a.low<.15&&q.b.low>.39,.38)
const finish=step('Finish on 2','Move to B. Let deck 2 lead on its own for two seconds.',['B','x'],q=>!q.aLive&&q.bLive&&q.a.cut!==q.b.cut,2)
const layerStart=step('Start with a hook','Fire hot cue 4 on deck 1 and leave the fader at A.',['bank0:0','pad3:0','A'],q=>q.aLive&&!q.bLive&&q.a.beat>=tracks[q.a.cut].cues[3],.35)
const cue=step('Preview deck 2','Leave the fader on A. Press F, D, then I to hear deck 2 in cue.',['sync:1','play:1','phone:1'],q=>q.aLive&&!q.bLive&&q.b.phone&&q.b.level>.00005&&q.b.playing&&q.s.monitor>.1,1)
const trim=step('Clear the low end','Turn deck 2 CUE off. Press X to cut its lows. Keep deck 1 bass up.',['low:1','phone:1'],q=>!q.b.phone&&q.b.playing&&q.aLive&&q.b.low<.15&&q.a.low>.39)
const overlap=(bars,manual)=>step('Hold '+bars+' bars',manual?
  'Move to center. Keep a single kick by ear. Nudge deck 2 with Shift + [ or ].':
  'Move to center. Keep both playing in time. Shift-click Sync to realign.',
  ['x','sync:1'],q=>q.aLive&&q.bLive&&q.together&&(!manual||!q.b.synced),{beats:bars*4})
function path(kind){
  switch(kind){
    case 'blend':return [enter,cue,trim,overlap(4,false),exchange,finish]
    case 'long':return [enter,cue,trim,overlap(16,false),exchange,finish]
    case 'ears':return [enter,
      step('Hear two kicks','Press I, then D. Turn off both Sync buttons. Keep B out of the room.',['phone:1','play:1'],q=>q.aLive&&q.b.playing&&!q.bLive&&q.b.phone&&q.b.level>.00005&&q.s.monitor>.1&&q.s.monitor<.9&&!q.b.synced&&!q.a.synced,.7),
      step('Match the pace','Use the tempo slider on deck 2. Scroll for fine changes. Keep Sync off.',['tempo:1'],q=>q.aLive&&q.b.playing&&!q.b.synced&&q.delta<.35,1),
      step('Align kicks','Use Shift + [ or ] to nudge deck 2. Hold the timing for four beats.',['back:1','ahead:1','jog:1'],q=>q.b.phone&&q.aLive&&q.b.playing&&!q.b.synced&&q.together,{beats:4}),
      trim,overlap(4,true),exchange,finish]
    case 'layer':return [layerStart,
      step('Clear the old voice','Turn Voice off on 1. Shift-click Voice on 2 to solo it.',['stem3:0','stem3:1'],q=>q.aLive&&!(q.a.mask&8)&&q.b.mask===8),
      step('Bring in the vocal','Press F, fire hot cue 4 on 2 and move to center. Wait for a vocal chop.',['sync:1','pad3:1','x'],q=>q.aLive&&q.bLive&&q.b.mask===8&&(q.b.active&8)&&!(q.a.mask&8)&&(q.a.active&4)&&q.together,.18),
      step('Change the groove','Keep the fader centered. Add Drums on 2 and mute Drums on 1.',['stem0:0','stem0:1'],q=>q.aLive&&q.bLive&&!(q.a.mask&1)&&!!(q.b.mask&1)&&!!(q.b.active&1),.4),
      step('Rebuild deck 2','Use Reset below the stems on 2 to restore the full track.',['reset:1'],q=>q.bLive&&q.b.mask===15,.35),finish]
    case 'double':return [enter,
      step('Double the pulse','Leave deck 1 on air. Press F then D and monitor deck 2 with I.',['sync:1','play:1','phone:1'],q=>q.aLive&&q.b.playing&&q.b.phone&&q.s.monitor>.1&&q.b.level>.00005&&Math.abs(2*q.a.tempo-q.b.tempo)<.5&&q.double,1),
      step('Send an echo','Switch CUE off with I. Choose FX then Echo on deck 1.',['phone:1','bank3:0','pad0:0'],q=>q.aLive&&!q.b.phone&&q.a.fx===0&&q.a.wet>.15,.35),
      step('Make the jump','Move to B on the one. Let the faster groove lead alone.',['B','x'],q=>!q.aLive&&q.bLive&&Math.abs(2*q.a.tempo-q.b.tempo)<.5,2)]
    default:return []
  }
}
const nearBeat=n=>Math.abs(n-Math.round(n))<.115
export class BoothLesson{
  constructor(kind){
    this.kind=Object.hasOwn(drills,kind)?kind:''
    this.plan=path(this.kind)
    this.marks=[];this.last=0;this.held=0;this.miss=0;this.assisted=false
  }
  get goal(){return this.plan[this.marks.length]}
  get done(){return !!this.kind&&!this.goal}
  sample(s){
    if(!this.goal||!s.started||s.hold||s.ended||s.t<=this.last)return
    const dt=Math.min(.13,s.t-this.last)
    this.last=s.t
    const [a,b]=s.decks,aLive=audible(a),bLive=audible(b)
    if(this.kind==='ears'&&(a.synced||b.synced))this.assisted=true
    const delta=Math.abs(a.tempo-b.tempo),together=delta<.65&&nearBeat(a.beat-b.beat)
    const bar=this.goal.seconds?.beats
    if(this.goal.ok({a,b,aLive,bLive,s,delta,together,double:nearBeat(2*a.beat-b.beat)})){
      this.held+=bar?dt*a.tempo/60:dt
      this.miss=0
      if(this.held>=(bar||this.goal.seconds)){
        this.marks.push({t:s.t,name:this.goal.name})
        this.miss=this.held=0
      }
    }else{
      // Ignore one short kick rest. A train wreck or a closed fader restarts
      // the continuous section, but the earlier steps are kept.
      this.miss+=dt
      if(this.miss>(bar?.29:.09))this.held=0
    }
  }
  label(){
    const i=this.marks.length,g=this.goal
    if(!g)return this.assisted?'Complete with Sync assistance. Try a manual pass next.':'Drill complete. Keep mixing or end for notes.'
    const duration=g.seconds?.beats
    const progress=duration?'   ·   '+Math.floor(this.held)+' / '+duration+' beats':''
    return (i+1)+' / '+this.plan.length+'   '+g.text+progress
  }
  summary(){
    if(!this.kind)return null
    return {kind:this.kind,name:drills[this.kind].name,done:this.done,progress:this.marks.length,total:this.plan.length,
      steps:this.marks.map(p=>({...p})),advice:this.done?(this.assisted?this.label():after[this.kind]):'Next step  ·  '+this.goal.text}
  }
}
