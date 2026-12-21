import {gridDifference} from './timing.js'
import {listeningVersion} from './master-context.js'

export const targetScore=70,minMusic=300
const grains=['cue','jump','loop','roll','fx','pad']
const unit=x=>Math.max(0,Math.min(1,x))
const floorNames={cue:'Cue in time',loop:'Loop in time',jump:'Clean jump',roll:'Roll in time',fx:'FX with flow',pad:'Pad in time'}
const notices={blend:'Smooth blend',transition:'Great transition',texture:'Fresh layers',mashup:'Creative layering',melody:'Nice layer',vocal:'Nice layer',drums:'Rhythm switch'}
const musical=s=>s?.pulse&&!s.lost&&s.listening?.v===listeningVersion
const confirmed=(id,ds)=>id===0?ds.some(d=>d.is_audible===true):ds.some(d=>d.id===id&&d.is_audible===true)
const repeats=[2,4,8,16,32,64]
const freshPosition=(d,now)=>Number.isFinite(d?.get_beatpos)&&Number.isFinite(d.at)&&now-d.at>=-.03&&now-d.at<=.45
const maxRows=120

// This consumer cannot modify the judge, the crowd or a save. Keep bonus
// points and tips out of musical evidence and out of the /100 score.
export class SetAwards{
  constructor(booked,duration){
    this.booked=booked;this.duration=duration;this.paid=booked&&duration>=minMusic
    this.music=this.at=this.points=this.tips=this.score=this.next=this.match=0
    this.earned=[];this.last=new Map();this.observed=new Map();this.chimeAt=-90
    this.streak=0;this.goal=30;this.peak=0;this.quiet=0;this.lock=null;this.toast=null
    this.presses=0;this.onAir=0;this.hasDeck=false
    this.handsOff()
  }
  handsOff(){this.control=null;this.sync=null;this.knob=null;this.observed.clear();this.match=0}
  touch(t,m,decks){
    if(!m||!Number.isFinite(t)||m.monitorOnly)return
    const live=confirmed(m.deck,decks)
    if(m.type==='button'&&(m.action||m.label?.endsWith(' stem'))){
      this.presses++
      if(live)this.onAir++
    }
    if(!live)return
    if(m.action==='sync'){this.sync={t,deck:m.deck};return}
    let action=m.action
    if(m.type==='turn'&&m.label==='Color FX'){
      if(!this.knob||this.knob.id!==m.deck||t-this.knob.t>2.4){
        this.knob={id:m.deck,t,from:m.value};return
      }
      if(Math.abs(m.value-this.knob.from)<.19)return
      action='fx';this.knob=null
    }
    if(!grains.includes(action)||this.control&&t-this.control.t<1.5)return
    const d=decks.find(d=>d.id===m.deck)
    this.control={deck:m.deck,t,action,label:m.label,pad:m.pad,position:d?.get_beatpos,at:d?.at,
      start:d?.get_beatpos,title:d?.get_title,loop:action==='loop'||action==='roll',travel:0,
      prior:this.color,good:0,change:0,shift:0}
  }
  give(t,kind,title,points,proof,priority=1,at=t){
    const previous=this.last.get(kind)??-100
    if(t-previous<(kind==='crowd'?25:kind==='match'?60:24)||t-this.at<2.5)return
    this.at=t;this.last.set(kind,t)
    const spotlight=t-this.chimeAt>=55&&(!this.paid||this.music>=30)
    const tip=this.paid&&spotlight?(priority>1?10:5):0
    const entry={t,kind,title,points,tip,proof,at:at??t}
    this.earned.push(entry);this.points+=points;this.tips+=tip
    if(this.earned.length>maxRows)this.earned.shift()
    if(spotlight){
      this.toast=entry;this.chimeAt=t
    }
  }
  gesture(t,dt,s,decks,now){
    const a=this.control
    if(!a)return
    const m=s.listening,age=t-a.t
    const deck=decks.find(d=>d.id===a.deck)
    // At 120 BPM a 32-beat loop takes 16s to wrap. Continue following a
    // long loop only while the original track and a fresh position persist.
    const late=age>5.5
    const fresh=freshPosition(deck,now)
    if(!fresh||!Number.isFinite(a.at)||deck.at<a.at||deck.at-a.at>.45)a.gap=true
    if(age<0||!confirmed(a.deck,decks)||a.title&&deck?.get_title&&deck.get_title!==a.title||
       late&&(!a.loop||age>99||a.gap||!Number.isFinite(a.start))){
      this.control=null;return
    }
    const pos=deck?.get_beatpos,stamp=deck?.at
    // VirtualDJ reports a song position in beats. Subtract normal playback
    // between *deck samples*. A late packet or a fractional phase reset
    // should never count as jumping to a cue.
    if(fresh&&Number.isFinite(a.position)&&Number.isFinite(a.at)&&
       stamp>a.at&&stamp-a.at<=.45&&deck.get_bpm>=40&&deck.get_bpm<=260){
      const normal=(stamp-a.at)*deck.get_bpm/60
      a.travel+=normal
      const travel=pos-a.position-normal
      const jump=Math.round(travel)
      // Late jumps must return to the original region after approximately
      // one loop. Do not attach a later manual seek to an old button press.
      const wrap=!late||Math.abs(a.travel+jump)<1.25&&Math.abs(pos-a.start)<1.25
      if(Math.abs(travel-jump)<.17&&Math.abs(jump)>=2&&Math.abs(jump)<=512&&(
        a.loop&&jump<0&&repeats.includes(-jump)&&wrap||
        (a.action==='cue'||a.action==='jump')&&age<=1.2))a.shift=jump
      else if(late&&!a.shift&&(a.travel>65.25||Math.abs(travel)>.65)){this.control=null;return}
    }
    a.position=pos;a.at=stamp
    if(a.prior&&m.color){
      const delta=a.prior.reduce((n,x,i)=>n+Math.abs(x-m.color[i]),0)*.5
      a.change=Math.max(a.change,delta)
    }
    if(age<.32)return
    if(a.change>.092&&m.shift>.15&&age<=2.4)a.heard=true
    if(!a.heard&&!a.shift)return
    if(m.flow<=.45||m.jump>=4.5||m.tension>.28){this.control=null;return}
    a.good+=dt
    if(a.good<.78)return
    const move=a.label+(a.pad?' '+a.pad:'')
    const proof=move+' · '+(a.shift?'deck moved '+Math.abs(a.shift)+' beats '+(a.shift<0?'back':'forward'):'the master changed tone')+' and the pulse held.'
    const title=a.shift||a.action==='fx'?floorNames[a.action]:a.pad?floorNames.pad:'Creative timing'
    this.give(t,'pad',title,20,proof,2,a.t)
    this.control=null
  }
  advancing(d,now){
    // A paused or frozen grid can report a perfect phase forever. Only
    // accept grids that move, even when duplicate packets have new times.
    if(!freshPosition(d,now))return false
    const old=this.observed.get(d.id)
    if(!old||old.pos!==d.get_beatpos){
      this.observed.set(d.id,{pos:d.get_beatpos,at:now})
      return true
    }
    return now-old.at<=.75
  }
  step(t,s,decks,events,moving,grade,now=t,performed=true){
    const span=t-this.previous
    this.previous=t
    const dt=Number.isFinite(span)?span:t
    if(!(dt>0))return
    if(dt>.34||!musical(s)){
      this.quiet+=dt
      if(this.quiet<=.24&&s&&!s.lost&&!s.pulse&&s.listening?.v===listeningVersion)return
      this.match=0;this.streak=0;this.pair='';this.color=null;this.handsOff()
      return
    }
    this.quiet=0
    const m=s.listening
    if(!this.hasDeck)this.hasDeck=decks.some(d=>d.is_audible===true)
    const firstHandoff=this.needsHandoff&&performed
    this.needsHandoff=!performed&&!this.lock
    this.music+=dt;this.color=m.color
    const crossed=this.music>=minMusic-1e-6&&this.music-dt<minMusic-1e-6
    if(this.paid&&!this.lock&&(t>=this.next||firstHandoff||crossed)){
      this.next=t+1;this.score=grade()
      if(performed&&this.music>=minMusic-1e-6&&this.score>=targetScore){
        this.lock={t,score:this.score,seconds:this.music}
      }
    }
    const grid=gridDifference(decks,now)
    const pair=decks.map(d=>d.id).sort().join('/')
    if(pair!==this.pair){this.match=0;this.observed.clear();this.pair=pair}
    const tight=grid&&grid.ms!=null&&!grid.half&&decks.every(d=>d.is_audible===true)&&
      decks[0].id!==decks[1].id&&grid.beats<.085&&grid.diff<.35&&m.flow>.42&&!(m.tension>.27)&&
      decks.every(d=>this.advancing(d,now))
    this.match=tight?this.match+dt:0
    if(this.sync&&(t-this.sync.t>18||!confirmed(this.sync.deck,decks)))this.sync=null
    if(this.match>=8&&this.match-dt<8){
      this.give(t,'match',this.sync?'Sync held':'Tight beatmatch',20,'Both reported grids stayed close for eight seconds over a steady master pulse.')
    }
    for(const e of events){
      if(!(e.strength>=.55)||!Object.hasOwn(notices,e.kind)||m.flow<.35||m.tension>.34)continue
      const handoff=e.kind==='transition'||e.kind==='blend',tone=e.kind==='texture'
      this.give(t,tone?'layers':handoff?e.kind:'parts',notices[e.kind],handoff?25:tone?10:20,
        handoff?'The pulse held as the on-air mix changed.':tone?'The mids and highs shifted over a steady pulse.':'On-air stem movement coincided with a change on the master.',handoff?2:1,e.controlTime)
    }
    this.gesture(t,dt,s,decks,now)
    const sustained=m.flow>.32&&s.energy>.2&&moving>=.46
    if(sustained){this.streak+=dt;this.slack=0}
    else if((this.slack=(this.slack||0)+dt)>1.2)this.streak=0
    this.peak=Math.max(this.peak,this.streak)
    if(this.streak>=this.goal&&t-this.at>=2.5){
      const title=this.goal<60?this.goal+'s on the floor':(this.goal/60)+' min groove'
      this.give(t,'crowd',title,15,'At least 46% of the room kept moving with the groove, allowing brief breaks.')
      this.goal=this.goal===30?60:this.goal+60
    }
  }
  progress(){return this.lock?1:unit(Math.min(this.music/minMusic,this.score/targetScore,this.needsHandoff?.94:.999))}
  controllerNote(){
    if(!this.presses)return ''
    if(!this.hasDeck&&this.onAir===0)return 'MIDI arrived without deck readings. For controller flair, connect deck data in Inputs → VirtualDJ. Your music still counts.'
    if(!this.onAir)return 'MIDI arrived, but no matching deck was on air. Cue-only moves stay out of the score.'
    return this.onAir+' of '+this.presses+' performance presses matched an on-air deck. Flair also needs a musical result.'
  }
  terms(){
    return {music:Math.min(this.music,this.duration),locked:!!this.lock,lockedAt:this.lock?.t,
      points:this.points,tips:this.tips,peak:this.peak}
  }
}
