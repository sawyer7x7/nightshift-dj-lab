import {listeningVersion} from './master-context.js'
import {gridDifference} from './timing.js'
const unit=x=>Math.max(0,Math.min(1,x))
const move=(a,b)=>a&&b?unit((a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)*.5-.03)/.15):0
const fade=(from,to)=>from==null||to==null?0:unit((Math.abs(from-to)-2.2)/4.5)
const summary=(id,m)=>({id,db:m.db,color:m.color})
const fresh=deck=>Number.isInteger(deck.id)&&deck.id>=1&&deck.id<=4&&deck.is_audible!==false

// Music sets the strength. The source adapter can identify a deck exchange,
// but a second on-air flag, aligned grids or busy hands cannot create a lift.
// Beats are elapsed musical time, never a claim about the true downbeat.
export class MixResponse{
  constructor(){this.reset()}
  reset(){
    this.pair=this.solo=this.landing=null
    this.groove=this.phase=this.doubt=this.quiet=0
    this.lastLayer=-30;this.status=''
  }
  step(t,dt,s,decks){
    const m=s?.listening
    if(!s||s.lost||m?.v!==listeningVersion){
      this.reset()
      return null
    }
    // A few silent buffers between drum hits are common on sparse tracks.
    // Freeze the overlap, without adding beats. A missing source resets it.
    if(!s.pulse){
      this.quiet+=Math.max(0,dt)
      if(this.quiet>.24)this.reset()
      return null
    }
    this.quiet=0
    this.status=''
    const elapsed=Math.max(0,Math.min(.3,dt))
    const beats=elapsed*(s.bpm||0)/60
    const tension=m.tension||0
    this.doubt=tension>.42?this.doubt+elapsed:Math.max(0,this.doubt-elapsed*.45)
    this.groove+=(m.flow-this.groove)*(1-Math.exp(-elapsed/1.25))
    this.phase=m.flow>.28?this.phase+beats:Math.max(0,this.phase-elapsed*3)
    const layered=unit(m.motion*.73+m.shift*.27)
    const frame={groove:this.groove,carry:unit(this.phase/12)*this.groove,change:layered,blend:0,
      loose:this.doubt>=2.2&&this.doubt-elapsed<2.2}
    const valid=decks.length&&decks.length<=2&&decks.every(fresh)
    if(!valid||decks.length===2&&decks[0].id===decks[1].id){
      this.solo=this.pair=this.landing=null
    }else if(decks.length===2){
      this.landing=null
      const ids=decks.map(d=>d.id).sort(),key=ids.join('/')
      if(key!==this.pair?.key){
        const base=this.solo&&ids.includes(this.solo.id)&&this.solo.age>=.5?this.solo:null
        this.pair={key,ids,base,start:t,age:0,beats:0,good:0,travel:0,heard:0,subtle:0,noted:false,unclear:0,grid:0,
          tail:0,db:base?.db??m.db,color:base?.color??m.color}
        this.solo=null
      }
      const p=this.pair
      p.age+=elapsed;p.beats+=beats
      // Conflicting reports can withhold a claim about a tight blend. They
      // cannot add to the crowd response or lower the music-only grade.
      const grids=gridDifference(decks)
      const apart=grids&&!grids.half&&(grids.diff>1.2||grids.beats>.2)
      p.grid=apart?p.grid+elapsed:Math.max(0,p.grid-elapsed*.75)
      p.unclear+=tension*elapsed
      p.tail+=(tension-p.tail)*(1-Math.exp(-elapsed/2))
      p.color??=m.color;p.db??=m.db
      const shift=move(p.color,m.color)
      p.travel=Math.max(p.travel,shift)
      const continuity=m.flow*(1-.65*fade(p.db,m.db))
      if(shift>.07&&continuity>.67)p.subtle+=elapsed
      p.good+=continuity*elapsed
      p.heard=continuity>.3&&shift>.16?p.heard+elapsed:Math.max(0,p.heard-elapsed*.55)
      const confidence=unit(p.good/p.age||0)
      frame.blend=unit(p.beats/12)*unit(p.heard/1.2)*confidence*unit(shift*2.7)*m.flow
      if(p.age>1.6)this.status=p.noted&&continuity>.35?'Blend holding':p.beats>=8&&continuity>.4?'Steady overlap':'Two decks on air'
      // A handoff can land quickly. Hold the long-blend accolade for two
      // 16-beat phrases so the quieter record has time to come forward.
      // A coordinated tempo ride is fine. Be more cautious about naming
      // a blend if a new tempo follows evidence of two competing pulses.
      const ambiguous=p.unclear>=.35&&p.base?.rate&&s.bpm&&
        [1,2,.5].every(x=>Math.abs(x*s.bpm/p.base.rate-1)>=.006)
      if(!p.noted&&!ambiguous&&p.beats>=32&&p.age>=10&&confidence>=.45&&p.heard>1.4&&frame.blend>.24&&
         tension<.22&&this.doubt<.6&&p.unclear<p.age*.08&&p.grid<1.25){
        p.noted=true
        frame.turn={kind:'blend',strength:unit(.46+.39*confidence+.15*shift),at:p.start,seconds:p.age,beats:p.beats}
        this.status='Smooth blend'
      }
    }else{
      const id=decks[0].id
      if(this.pair||this.solo?.id!==id){
        const p=this.pair,from=p?p.base:this.solo
        const switched=from&&from.age>=.5&&id!==from.id&&(!p||p.ids.includes(id))
        this.landing=switched?{id,at:t,from,p,seconds:0,good:0,check:1.55}:null
        this.pair=null;this.solo={...summary(id,m),age:0}
      }
      this.solo.age+=elapsed;this.solo.db=m.db;this.solo.color=m.color;this.solo.rate=s.bpm
      const a=this.landing
      if(a){
        a.seconds+=elapsed;a.good+=m.flow*elapsed
        // During a second listen, favor the beat the crowd is moving to now.
        if(a.retry)a.recovery+=(m.flow-a.recovery)*(1-Math.exp(-elapsed/.72))
        if(a.seconds>=a.check){
          const flow=a.retry?a.recovery:a.good/a.seconds,travel=Math.max(move(a.from.color,m.color),a.p?.travel||0)
          const level=fade(a.from.db,m.db)
          const settled=unit(flow*(1-level*.84))
          // Similar records can share a drum kit and most of their spectrum.
          // Only accept a smaller shift after sustained, very stable movement.
          const p=a.p
          const subtle=p&&p.beats>=32&&p.good>.72*p.age&&p.unclear<.025*p.age&&p.grid<.2&&
            p.subtle>=Math.max(2,.08*p.age)&&settled>.65
          const change=travel>.16||p?.noted||subtle
          // A long clean intro can hide a shaky exit in the average. Check
          // the last seconds of overlap before praising the new tempo.
          const uncertainExit=p&&p.unclear>.75&&p.tail>.24&&a.from.rate&&s.bpm&&
            [1,2,.5].every(x=>Math.abs(x*s.bpm/a.from.rate-1)>.01)
          const clean=!uncertainExit&&(!p||p.unclear<p.age*.12&&p.grid<1.25)&&tension<.32&&this.doubt<1
          // A stripped-down entrance may land on its next bar. Give it a
          // second listen only after a clean overlap with no large level dip.
          if(!a.retry&&clean&&change&&p?.beats>=16&&level<.25&&settled<=.4&&p.good>p.age*.3){
            a.retry=true;a.recovery=flow
            a.check+=Math.max(1.5,Math.min(3.5,240/(s.bpm||120)))
            return frame
          }
          const kind=clean&&settled>.4&&change?'transition':level>.54&&m.db<a.from.db?'dip':'handoff'
          this.lastLayer=t
          frame.turn={kind,strength:kind==='transition'?unit(.4+settled*.48+travel*.12):0,
            at:a.at,seconds:a.p?.age||0,beats:a.p?.beats||0,held:!!a.p?.noted}
          this.landing=null
        }
      }
    }
    if(!frame.turn&&!this.pair&&!this.landing&&this.phase>=10&&this.groove>.48&&
       m.shift>.24&&layered>.34&&t-this.lastLayer>12&&tension<.25&&this.doubt<1){
      frame.layer=true;this.lastLayer=t
    }
    return frame
  }
}
