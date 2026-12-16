import {StemWatch} from './stem-watch.js'
import {arcFit,MusicalShape} from './musical-shape.js'
import {gridDifference} from './timing.js'
export const repNeeded=[60,150,235,325,420,520,625]
export const rooms=[
  {name:'Velvet Room',type:'Small bar',city:'Old Town',host:'Jo',brief:'Ease them out of their seats. Keep a pocket without pushing too hard.',target:[.31,.47,.56],pass:62},
  {name:'Skyline FM',type:'Rooftop',city:'Uptown',host:'Lux',brief:'Catch the sunset with a disco groove. Leave a little space before the last hook.',target:[.39,.56,.61],pass:65},
  {name:'Sublevel',type:'Club',city:'Warehouse district',host:'Mika',brief:'Build a long blend, clear the low end and land the next kick.',target:[.45,.61,.72],pass:67},
  {name:'Sunbreak',type:'Beach',city:'West coast',host:'Sol',brief:'Let the hook breathe. Bring the groove back as the sun sets.',target:[.46,.39,.66],pass:69},
  {name:'Greenline',type:'Park',city:'East lawns',host:'Dev',brief:'Bring a mixed crowd together. Change pace without losing momentum.',target:[.36,.58,.63],pass:70},
  {name:'Freight 9',type:'Warehouse',city:'Rail yards',host:'Kit',brief:'Lock in the low end. Use short cuts and rolling drums to carry the room.',target:[.57,.68,.75],pass:72},
  {name:'Lunar Bowl',type:'Amphitheater',city:'Red rock canyon',host:'Nico',brief:'Go wide with the melody. Give the crowd one long breath before the finale.',target:[.54,.43,.76],pass:74},
  {name:'High Voltage',type:'Festival',city:'Main stage',host:'Rae',brief:'Build anticipation, then deliver a big finish. Save the peak.',target:[.55,.68,.82],pass:77}
]
export const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v))
export function stamp(n){return [Math.floor(n/60),Math.floor(n%60)].map(v=>String(v).padStart(2,'0')).join(':')}
export const rehearsal=[
  [4,'melody','Keys over drums'],[8,'blend','Long blend'],[12,'swap','Bass swap'],
  [14,'break','Bass cut'],[18,'return','Bass return'],[21,'drums','Drum fill'],
  [24,'melody','Isolated hook'],[28,'transition','Final handoff']
]
export function demo(t){
  const i=Math.max(0,t)%32,b=i*2
  const energy=i<4?.4:i<8?.5:i<12?.59:i<14?.71:i<18?.26:i<24?.89:i<28?.38:.78
  return {energy:energy+.047*Math.sin(b*.84),bass:i>=14&&i<18?.05:.94,pulse:true,level:.16,
    rhythm:i>=14&&i<18?.28:1,bpm:120,kind:'Soundcheck',script:true,
    melody:.4+.26*Math.sin(b*Math.PI*.5)**2,shimmer:.28+.58*Math.sin(b*Math.PI)**2,thump:Math.exp(-6*(b%1)),
    cue:rehearsal.findLast(([at])=>i>=at)?.[2]||'Opening groove'}
}
export function rehearsalCues(previous,t){
  const events=[]
  if(t-previous>1.5||t<previous)return events
  for(const [at,kind] of rehearsal){
    const when=at+32*Math.floor((t-at)/32)
    if(previous<when&&when<=t)events.push({t:when,kind,strength:1})
  }
  return events
}
export function midiMessage(data){
  const [status,k,v]=data,ch=(status&15)+1,op=status>>4
  if(ch<=4&&op===9&&v>0){
    const label=({13:'Drum stem',14:'Vocal stem',15:'Instrument stem',74:'Mix Point Link'})[k]
    if(label)return {deck:ch,label,value:1,type:'button'}
  }
  if(op!==11)return
  const controls={4:'Trim',7:'High EQ',11:'Mid EQ',15:'Low EQ',19:'Fader'}
  const label=ch<=4?controls[k]:ch===7?(k===31?'Crossfader':k>=23&&k<=26?'Color FX':null):null
  if(label)return {deck:ch<=4?ch:k===31?0:k-22,label,value:v/127,type:'turn'}
}
// Estimate from the timing of multiple onsets. A kick may be sampled up to
// one frame late. Looking only at adjacent intervals can turn a steady
// 124 into 120 on a busy GPU. Prefer single beat spacing, allow missed kicks
// and refine the winning grid with the longer, more precise intervals.
export function estimateTempo(beats){
  const end=beats.length-1
  if(end<4)return 0
  let begin=end
  while(begin>0&&beats[end]-beats[begin-1]<=9.2&&beats[begin]-beats[begin-1]<1.66)begin--
  if(end-begin<4)return 0
  const pairs=[]
  for(let i=end;i>begin;i--){
    const recency=1/(1+.25*(beats[end]-beats[i]))
    for(let j=i-1;j>=begin&&i-j<=8;j--){
      const dt=beats[i]-beats[j]
      if(dt<=0||dt>5.2)break
      pairs.push({dt,w:recency*(j===i-1?2.1:1),adj:j===i-1})
    }
  }
  let best=0,peak=0
  for(let bpm=77;bpm<=190;bpm++){
    let score=0
    for(const {dt,w,adj} of pairs){
      const q=dt*bpm/60,n=Math.round(q),err=Math.abs(q-n)
      if(n<1||err>.27)continue
      score+=w*(1-(err/.27)**2)*(adj&&n>1?.34:1)
    }
    if(score>peak){peak=score;best=bpm}
  }
  let denom=0,numerator=0,agree=0,possible=0
  for(const {dt,w,adj} of pairs){
    const q=dt*best/60,n=Math.round(q),err=Math.abs(q-n)
    if(adj)possible+=w
    if(n<1||err>.216)continue
    if(adj)agree+=w
    const weight=w*(1-(err/.22)**2)
    numerator+=weight*n*dt
    denom+=weight*dt*dt
  }
  return denom&&agree>possible*.61?clamp(60*numerator/denom,77,190):0
}
export class Analysis {
  constructor(){
    this.beats=[];this.last=-10;this.mean=.02;this.fast=0;this.bpm=0;this.loud=.07;this.bottom=.03;this.energy=0;this.high=.01;this.mid=.025;this.edge=.45;this.spectrum=.45;this.streak=0
  }
  sample(t,dt,rms,low,hi,mid=0){
    const follow=(a,b,s)=>a+(b-a)*(1-Math.exp(-dt/s))
    const onset=(low>this.mean*1.24+.005&&low>this.fast*1.09+.001&&low>.012)
    if(onset&&t-this.last>.258){
      this.beats.push(t);this.last=t
      this.beats=this.beats.filter(n=>t-n<10).slice(-32)
      if(this.beats.length>=5){
        // In an open-format cut, four regular new intervals can be a better
        // guide than the outgoing track. Keep the history when kicks are
        // syncopated, skipped, or too close to distinguish by timing.
        if(this.bpm&&this.beats.length>=7){
          const last=this.beats.slice(-5),step=(t-last[0])/4,tempo=60/step
          if(tempo>=77&&tempo<=190&&Math.abs(tempo-this.bpm)>Math.max(5,this.bpm*.046)&&
              last.every((at,i)=>Math.abs(at-last[0]-step*i)<Math.min(step*.119,.046))){
            this.beats=last
          }
        }
        const best=estimateTempo(this.beats)
        if(best)this.bpm=Math.abs(best-this.bpm)<6?this.bpm*.67+best*.33:best
        else if(this.beats.length>=8)this.bpm=0
      }
    }
    if(t-this.last>5)this.bpm=0
    this.fast=follow(this.fast,low,.074);this.mean=follow(this.mean,low,.57)
    if(rms>.002){
      this.loud=follow(this.loud,rms,6);this.bottom=follow(this.bottom,low,7);this.high=follow(this.high,hi,7);this.mid=follow(this.mid,mid,7)
    }
    const active=rms>.0016
    const brightness=hi/(.001+hi+mid*.55)
    if(active){
      this.edge=follow(this.edge,brightness,.37)
      this.spectrum=follow(this.spectrum,brightness,4)
    }
    // This can hear sustained changes in balance, never identify a specific stem.
    this.streak=active&&Math.abs(this.edge-this.spectrum)>.16?this.streak+dt:0
    const textureChanged=t>5&&this.streak>.42&&this.streak-dt<=.42
    const melody=clamp(mid/Math.max(.003,this.mid*1.6))
    const bass=this.fast/Math.max(.005,this.bottom)
    const attack=clamp((this.beats.filter(v=>t-v<3).length)/6)
    const target=active?(.20*clamp(rms/this.loud,0,1.6)+.21*clamp(bass,0,1.55)+.16*clamp(hi/this.high,0,1.6))*(.52+.48*attack)+.21*attack:0
    this.energy=follow(this.energy,target,.68)
    return {energy:clamp(this.energy),bass,level:rms,melody,textureChanged,pulse:active,rhythm:attack,bpm:this.bpm,kind:this.bpm?'Estimated':'Listening',onset:t===this.last}
  }
}
export class SetLog {
  constructor(room,duration,mode){
    this.shape=new MusicalShape()
    this.partWatch=new StemWatch()
    this.observed=new Map()
    this.events=[];this.hist={};this.tones=new Map();this.swap=null;this.stems=[];this.lastSample=0
    this.phases=Array.from({length:3},()=>({sum:0,time:0}))
    this.handoffs=0;this.prev=[];this.audibleAt=0;this.reaction='';this.until=0
    this.average=0;this.startedBass=false;this.early=0;this.late=0;this.missing=0
    this.lastReturn=null;this.series=null;this.pattern=null;this.longestBreak=0;this.releases=0
    this.firstDeck=new Map();this.longest=0;this.longStart=0
    this.room=room;this.duration=duration;this.mode=mode;this.notes=[];this.time=0;this.gap=0;this.gaps=0;this.penalty=0;this.moves=0;this.matched=0;this.peak=0;this.bestAt=0;this.dip=0;this.cool=0;this.lift=0;this.targetError=0;this.lastStem=-20;this.overlap=0;this.lastOverlap=-20;this.steady=0;this.tracks=new Set();this.drift=0;this.blends=0
  }
  cue(t,kind,strength=1,delay=1.8,controlTime=null){
    if(t-(this.hist[kind]??-100)<delay)return
    this.hist[kind]=t
    this.events.push({t,kind,strength:clamp(strength),...(controlTime!=null?{controlTime}:{})})
    if(this.events.length>16)this.events.shift()
  }
  drain(){return this.events.splice(0)}
  respond(t,message,amount=0){
    this.reaction=message;this.until=t+4
    this.lift=Math.max(amount,this.lift)
  }
  note(t,tag,copy){
    const existing=this.notes.filter(n=>n.tag===tag)
    if(existing.some(n=>n.copy===copy)||existing.length>=3||existing.length&&t-existing.at(-1).t<=9)return
    this.notes.push({t,tag,copy})
  }
  recordRelease(t,lowSeconds){
    this.releases++
    this.longestBreak=Math.max(this.longestBreak,lowSeconds)
    const prev=this.lastReturn
    if(prev!==null){
      const gap=t-prev
      const seq=this.series
      if(seq&&Math.abs(gap-seq.interval)<=Math.max(.55,seq.interval*.04)){
        seq.count++
        seq.end=t;seq.interval=(t-seq.start)/(seq.count-1)
      }else this.series={count:2,start:prev,end:t,interval:gap}
      if(this.series.count>=4&&this.series.count>(this.pattern?.count??0))this.pattern={...this.series}
    }
    this.lastReturn=t
  }
  control(t,m,live){
    if(!live||!m?.deck)return
    const stem={'Vocal stem':'vocal','Instrument stem':'melody','Drum stem':'drums'}[m.label]
    if(m.type==='button'&&stem){
      this.stems.push({t,deck:m.deck,kind:stem,label:m.label,via:'midi'})
      if(this.stems.length>8)this.stems.shift()
    }
    if(m.label!=='Low EQ'||!Number.isFinite(m.value))return
    // Compare crossings, including slow motion or a cut AFTER the other deck opens.
    const prior=this.tones.get(m.deck)
    const high=m.value>=.44?true:m.value<.305?false:prior?.high
    if(high===undefined||prior?.high===high)return
    this.tones.set(m.deck,{high,at:prior?t:-100})
    if(!prior)return
    for(const [id,b] of this.tones){
      if(id!==m.deck&&b.high!==high&&t-b.at<4.5){
        this.swap={at:t,low:high?id:m.deck,high:high?m.deck:id,present:0}
        b.at=-100;this.tones.get(m.deck).at=-100
        break
      }
    }
  }
  update(t,dt,s,decks=[]){
    this.lift=Math.max(0,this.lift-dt*.39)
    if(!s?.pulse||s.lost){this.partWatch.clear();this.observed.clear()}
    else this.stems.push(...this.partWatch.sample(t,decks))
    if(!s||s.lost){
      this.shape.gap()
      this.lastReturn=null;this.series=null
      this.events=[];this.swap=null;this.tones.clear();this.stems=[];this.lastChange=null;this.firstDeck.clear();this.lift=0
      if(this.time>0)this.missing+=dt
      this.gap=0;this.overlap=0;this.matched=0;this.dip=0;this.drift=0;this.waiting=0;this.prev=[];this.startedBass=false;return
    }
    if(!s.pulse){
      this.swap=null;this.tones.clear();this.stems=[];this.lastChange=null;this.firstDeck.clear()
      if(this.time===0)return
    }
    if(s.script)for(const c of rehearsalCues(this.lastSample,t))this.cue(c.t,c.kind)
    this.lastSample=t
    for(const c of s.events||[])if(s.pulse)this.cue(t,c.kind,c.strength)
    if(s.pulse&&s.textureChanged&&!s.script&&!s.game)this.cue(t,'texture',.7,10)
    if(s.pulse&&!s.script&&!s.game&&this.time>6&&this.cool<=0&&s.energy>this.average+.18&&s.energy>.71)this.cue(t,'peak',.8,14)
    if(s.pulse)this.shape.sample(t,dt,s)
    else if(this.gap>1.5)this.shape.gap()
    this.time+=dt;this.cool-=dt
    const phase=Math.min(2,Math.floor(3*t/this.duration))
    const target=rooms[this.room].target[phase]
    this.phases[phase].time+=dt;this.phases[phase].sum+=s.energy*dt
    this.targetError+=dt*Math.max(0,Math.abs(s.energy-target)-.1)
    this.average+=(s.energy-this.average)*(1-Math.exp(-dt/2.4))
    if(this.average>this.peak){this.peak=this.average;this.bestAt=t}
    if(phase===0&&s.energy>target+.24)this.early+=dt
    if(phase===2&&s.energy<target-.2)this.late+=dt
    if(!s.pulse){
      this.gap+=dt
      if(this.gap>2.6&&this.gap-dt<=2.6){
        this.gaps++;this.cue(t,'gap')
        this.respond(t,'The back of the room is starting to drift.')
        this.note(t-this.gap,'Check','The input went very quiet for over 2.6 seconds. Was this pause intentional? Try an echo tail if you wanted continuity.')
      }
      if(this.gap>2.6)this.penalty+=dt
    }else{
      this.gap=0
      if(s.energy>.24&&(s.rhythm===undefined||s.rhythm>.12||s.bpm>0))this.steady+=dt
      if(s.bass>.82)this.startedBass=true
    }
    const active=decks.map(d=>d.id).sort()
    for(const key of this.tones.keys())if(!active.includes(key))this.tones.delete(key)
    if(this.stems.length&&s.pulse){
      for(const change of this.stems){
        if(t-change.t>.85||!active.includes(change.deck))continue
        const key=change.deck+'-'+change.kind
        const seen=this.observed.get(key)
        if(seen&&seen.via!==change.via&&t-seen.t<.75)continue
        this.observed.set(key,change)
        const last=this.lastChange
        const pair=last&&t-last.t<6&&active.includes(last.deck)&&last.deck!==change.deck&&change.kind!==last.kind
        if(t-this.lastStem>7){
          this.lastStem=t
          const amount=change.via==='osc'?' moved from '+Math.round(change.from*100)+'% to '+Math.round(change.to*100)+'%':' was pressed'
          this.note(t,'Stems',change.label+' control on deck '+change.deck+amount+'. Check how much space the next hook had here.')
        }
        if(pair)this.note(t,'Possible mashup',last.label+' control on deck '+last.deck+' followed by '+change.label.toLowerCase()+' on deck '+change.deck+'. Both decks were on air. Listen back for competing parts.')
        this.cue(t,pair?'mashup':change.kind,pair?1:.95,pair?4.2:2.2)
        this.lastChange=change
      }
      this.stems=[]
    }
    if(this.lastChange&&!active.includes(this.lastChange.deck))this.lastChange=null
    if(active.length&&s.pulse){
      if(this.prev.length&&t-this.audibleAt<1.2&&active.length===1&&
        (this.prev.length>1||active[0]!==this.prev[0])&&t-this.lastOverlap>5){
        const handoff=this.prev.length===1||active[0]!==this.original
        if(handoff){
          this.handoffs++
          if(s.energy>.35&&s.energy>=this.average-.15){
            this.cue(t,'transition');this.respond(t,'The pulse held through the deck change.',.36)
            this.note(t,'Handoff','The deck changed and the room kept its pulse. Compare the timing of your next cut to this one.')
          }else if(s.energy<this.average-.2){this.cue(t,'dip');this.note(t,'Handoff','Energy fell as the deck changed. Check whether the breakdown landed where you meant it to.')}
          this.lastOverlap=t
        }
      }
      if(active.length===1)this.original=active[0]
      this.prev=active;this.audibleAt=t
    }
    const previousDip=this.dip
    this.dip=s.bass<.34&&s.pulse?this.dip+dt:(s.bass<.79&&s.pulse?this.dip:0)
    if(this.dip>1.25&&this.time>5&&this.startedBass){
      if(!this.waiting&&!s.script)this.cue(t,'break')
      this.waiting=t;this.heldDip=this.dip
    }
    if(this.waiting&&t-this.waiting>2.6)this.waiting=0
    if(s.bass>.8&&this.waiting&&this.cool<=0&&s.energy>.31){
      this.moves++;this.cool=7;this.waiting=0;this.lift=.82
      if(!s.script)this.cue(t,'return')
      this.respond(t,'The bass is back after a break.',.82)
      this.recordRelease(t,Math.max(previousDip,this.heldDip||0))
      this.note(t,'Return','The bass came back after a break. Try the same release with one extra phrase of tension and compare.')
    }
    for(const d of decks){
      if(d.get_title)this.tracks.add([d.get_artist,d.get_title].filter(Boolean).join(' — '))
      // A low-EQ gesture can arrive through VirtualDJ even when USB MIDI is busy.
      if(s.pulse&&typeof d.eq_low==='number'&&this.firstDeck.get(d.id)!==d.eq_low){
        this.control(t,{label:'Low EQ',type:'turn',value:d.eq_low,deck:d.id},true)
        this.firstDeck.set(d.id,d.eq_low)
      }
    }
    for(const k of this.firstDeck.keys())if(!active.includes(k))this.firstDeck.delete(k)
    if(decks.length>=2&&s.pulse){
      this.overlap+=dt
      if(s.energy>.31)this.matched+=dt
      if(this.overlap>7.5&&this.overlap-dt<=7.5&&this.matched>6){
        this.blends++;this.cue(t,'blend')
        this.respond(t,'The groove is holding across both decks.',.23)
        this.note(t-7.5,'Blend','Two decks were on air for nearly eight seconds with sustained energy. Listen back for space between the lead parts.')
      }
      if(this.overlap>this.longest){this.longest=this.overlap;this.longStart=t-this.overlap}
      const grid=this.mode==='blend'?gridDifference(decks):null
      if(grid&&!grid.half&&grid.diff<3&&grid.beats>.24){
        this.drift+=dt
        if(this.drift>3&&this.drift-dt<=3)this.note(t-3,'Grid','The two grids were separated for three seconds. Check by ear before adjusting the blend. Syncopation and inaccurate grids can explain it.')
      }else this.drift=0
      if(this.swap){
        const a=this.swap
        if(t-a.at>3.5||!this.tones.get(a.high)?.high||this.tones.get(a.low)?.high!==false)this.swap=null
        else{
          a.present=s.bass>.52?a.present+dt:Math.max(0,a.present-dt)
          if(a.present>=.35&&t-a.at>=.42){
            this.cue(t,'swap',1,3,a.at)
            this.note(a.at,'Swap','The low EQs traded places and the bass was present afterward. Compare this handoff to your longest blend.')
            this.swap=null
          }
        }
      }
    }else{this.swap=null;this.overlap=0;this.matched=0;this.drift=0}
  }
  report(){
    const den=Math.max(1,this.time),arc=arcFit(rooms[this.room].target,this.phases,clamp(1-2.48*this.targetError/den))
    const flow=clamp(1-3.2*this.penalty/den-.06*this.gaps)
    const groove=clamp(this.steady/den)
    const dynamics=this.shape.grade()
    const score=Math.round(40*arc+20*flow+20*groove+20*dynamics)
    const notes=this.notes.map(n=>({...n}))
    const release=notes.find(n=>n.tag==='Return')
    if(release&&this.releases>1){
      release.copy='I heard '+this.releases+' bass returns. The longest dip lasted about '+Math.round(this.longestBreak)+' seconds. Compare the first return with the one that drew the biggest response.'
    }
    if(this.pattern){
      const {start,end,count,interval}=this.pattern
      notes.push({t:end,tag:'Pacing',copy:'From '+stamp(start)+' I heard '+count+' bass returns about '+Math.round(interval)+' seconds apart. Try holding the groove through one of those breaks and listen to the next payoff.'})
    }
    if(this.longest>16)notes.push({t:Math.max(0,this.longStart),tag:'Longest blend',copy:'Two or more decks stayed on air for '+Math.round(this.longest)+' seconds. Check the midpoint for space between vocals, bass lines and percussion.'})
    if(this.early>this.duration*.09)notes.push({t:null,tag:'Booking',copy:'You hit peak energy early for this room. Save one of the big hooks for the second half.'})
    if(this.late>this.duration*.08)notes.push({t:null,tag:'Finish',copy:'The final stretch fell below the booking brief. Try a more rhythmic closer next time.'})
    if(this.time>45&&dynamics<.25)notes.push({t:null,tag:'Contrast',copy:'The energy, tone and pace stayed similar across several phrases. Keep the pulse and try clearing a hook before bringing in the next one.'})
    if(this.missing>1)notes.push({t:null,tag:'Signal',copy:'The input was unavailable for '+Math.round(this.missing)+' seconds. I left that time out of the score.'})
    if(this.peak>.2)notes.push({t:this.bestAt,tag:'Peak',copy:'This was the strongest sustained energy reading. Listen to the approach and decide whether the payoff came where you wanted it.'})
    if(!this.time)notes.push({t:0,tag:'Input',copy:'No usable audio reached the room. Check the selected music input before the next set.'})
    if(this.time>0&&!this.moves&&!this.blends&&!this.handoffs)notes.push({t:null,tag:'Try next',copy:'Try easing the bass back for four beats, then bring it in on the next phrase. I couldn’t confirm a clear handoff in this take.'})
    return {shape:this.shape.describe(),score:this.time?score:0,notes:notes.sort((a,b)=>(a.t??Infinity)-(b.t??Infinity)),metrics:[arc,flow,groove,dynamics].map(v=>this.time?Math.round(v*100):0),tracks:[...this.tracks]}
  }
}
export function venueGate(s,i=s.unlocked){
  if(!rooms[i+1]||!rooms[i])return null
  const need=repNeeded[i],left=Math.max(0,need-s.rep),rebooked=s.shows[i]>0
  return {room:i,next:i+1,pass:rooms[i].pass,need,left,rebooked,ready:rebooked&&!left}
}
export function award(old,id,score){
  const total=old.rep+score,shows=old.shows.slice(),best=old.best.slice()
  const booked=score>=rooms[id].pass
  if(booked)shows[id]++
  best[id]=Math.max(best[id],score)
  let unlocked=old.unlocked
  if(venueGate({shows,rep:total,unlocked})?.ready)unlocked++
  return {rep:total,shows,best,unlocked}
}
