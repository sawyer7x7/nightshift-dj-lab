import {Changeover} from './changeover.js'
import {acts,starts,handover,loopIn,loopOut,partnerCode,timelineAt} from './lineups.js'

const downbeats=[[16,'melody'],[32,'return'],[48,'blend'],[56,'swap'],[64,'transition'],[80,'drums'],[96,'blend'],[104,'swap'],[112,'transition'],[128,'melody'],[144,'return'],[160,'return'],[176,'drums'],[192,'blend']]
const airCode=d=>partnerCode([d.get_title,d.get_artist].filter(Boolean).join(' '))||partnerCode([d.get_artist,d.get_title].filter(Boolean).join(' '))
const onDeck=d=>d.is_audible&&(!Number.isFinite(d.volume)||d.volume>.015)
const floorStart=starts[2]
export const onLoop=b=>b<loopOut?b:loopIn+(b-loopIn)%(loopOut-loopIn)
export function cueBar(beat){return Math.floor(Math.max(0,beat)/4)+1}
export const hasSignal=s=>!s?.lost&&!!s?.pulse&&s.level>.002

// A guest mix is a separate slot. No scoring clock runs until the guest
// has left the master and a new deck has been heard, or the DJ confirms.
export class Relay{
  constructor({key,short=false,matchSound=true},live=false){
    if(!Object.hasOwn(acts,key))throw Error('Choose a guest DJ.')
    this.key=key;this.act=acts[key];this.bpm=this.act.bpm;this.live=live;this.short=short
    this.matchSound=live&&matchSound;this.matchShort=short;this.finding=false
    this.reset(short)
  }
  reset(short=this.short){
    this.short=short;this.origin=short?floorStart:0;this.beat=this.origin
    this.mode=this.live?'wait':'decks';this.t=0;this.signal=false
    this.sound=false;this.plan=null
    this.guestId=0;this.otherId=0;this.incoming=0;this.overlap=0;this.evidence=0
    this.armed=false;this.done=false;this.lowTrade=null;this.error='';this.ended=false
    this.lock=false;this.seenAt=-Infinity;this.lastBeat=this.origin;this.cues=[];this.grid=false
  }
  get last(){return this.beat>=floorStart&&this.mode!=='wait'}
  get track(){return timelineAt(this.beat)}
  get ready(){return this.mode!=='wait'&&this.beat>=handover}
  get canConfirm(){return this.live&&this.last&&this.signal&&this.incoming>.35&&!this.lock}
  count(bars){
    if(!this.live||!this.last||!this.signal||this.done)return
    this.plan=new Changeover(this.t,this.bpm,bars)
  }
  manual(t,short){
    if(!this.live||this.done)return
    this.reset(short);this.t=t;this.mode='manual';this.start=t;this.bpm=this.act.bpm
  }
  advance(beat){
    const old=this.beat
    this.lastBeat=old;this.beat=Math.max(0,beat)
    // A seek or a manual jump must not fire a backlog of crowd reactions.
    if(beat-old>0&&beat-old<4){
      for(const [at,kind] of downbeats)if(old<at&&beat>=at)this.cues.push({kind,strength:.82})
    }
    this.ended=beat>=loopOut
    if(this.last)this.armed=true
  }
  drain(){return this.cues.splice(0)}
  update({t,now=t,decks=[],off=[],signal,match=null}){
    if(this.done||!this.live)return
    const dt=Math.min(.3,Math.max(0,t-this.t))
    this.t=t;this.signal=!!signal;this.error=''
    this.incoming=signal?this.incoming+dt:0
    const audible=decks.filter(onDeck)
    const guest=audible.find(d=>airCode(d)?.key===this.key)
    const mismatch=audible.find(d=>airCode(d)&&airCode(d).key!==this.key)
    if(mismatch&&!guest)this.error='Hearing '+acts[airCode(mismatch).key].name+'. Load '+this.act.name+'’s mix or switch partners.'
    this.sound=false
    const fromAudio=this.matchSound&&signal&&!mismatch&&match&&Number.isFinite(match.beat)&&
      match.beat>=this.origin&&match.beat<=loopOut&&match.short===this.short
    if(this.mode!=='manual'&&guest&&signal){
      const {short}=airCode(guest)
      if(this.mode==='wait'||this.guestId!==guest.id||short!==this.short){
        // Late deck metadata must not erase a count the DJ started by ear.
        const sameMix=this.mode==='sound'&&this.short===short
        if(!sameMix)this.reset(short)
        this.mode='deck';this.guestId=guest.id
        this.t=t;this.signal=true;this.start=t
      }
      if(guest.get_bpm)this.bpm=guest.get_bpm
      this.seenAt=t
      this.grid=Number.isFinite(guest.get_beatpos)
      const age=Number.isFinite(guest.at)?Math.min(1,Math.max(0,now-guest.at)):0
      const pos=this.grid?this.origin+Math.max(0,guest.get_beatpos+age*this.bpm/60):this.beat+dt*this.bpm/60
      this.sound=!!(!this.grid&&fromAudio&&match.short===short)
      this.advance(this.sound?match.beat:pos)
    }else if(this.mode==='manual'){
      this.advance(this.origin+(t-this.start)*this.bpm/60)
    }else if(fromAudio&&(this.mode==='wait'||this.mode==='sound'||this.mode==='deck')){
      // A correlation is a guide, never evidence that a deck went off air.
      if(this.mode!=='deck')this.mode='sound'
      else this.grid=false
      this.sound=true
      this.bpm=this.act.bpm
      this.advance(match.beat)
    }
    this.plan?.update(t,signal&&!mismatch)
    this.lock=!!guest||!!mismatch
    if(this.mode!=='deck'||!this.last||!signal){this.evidence=0;return}
    const other=audible.find(d=>d.id!==this.guestId&&!airCode(d))
    this.plan?.watchEQ(guest?.eq_low,other?.eq_low)
    if(guest&&other){
      this.overlap+=dt;this.otherId=other.id
      if(guest.eq_low<.35&&other.eq_low>.42&&this.lowTrade==null){
        this.lowTrade=this.beat
      }
    }
    // A dropped connection, stale telemetry and a silent master are never
    // taken as a handoff. Require a fresh, explicit OFF from the guest deck.
    if(!guest&&!mismatch&&other&&off.includes(this.guestId)){
      this.evidence=other.id===this.otherId?this.evidence+dt:0
      this.otherId=other.id
      if(this.evidence>=.65)this.complete('deck')
    }else this.evidence=0
  }
  updateGame({beat,share,lowAt,done}){
    if(this.done||this.live)return
    const delta=Math.max(0,Math.min(.6,beat-(this.absolute??beat)))
    this.absolute=beat
    this.advance(onLoop(beat))
    this.signal=true
    if(share>.035&&share<.98)this.overlap+=delta*60/this.bpm
    if(share>.035&&!this.playing){this.playing=true;this.cues.push({kind:'blend',strength:.87})}
    if(lowAt!=null&&this.lowTrade==null&&beat>=lowAt){
      this.lowTrade=onLoop(lowAt);this.cues.push({kind:'swap',strength:1})
    }
    if(done)this.complete('mix')
  }
  confirm(){if(this.canConfirm)this.complete('manual');return this.done}
  complete(by){
    if(this.done)return
    this.done=true;this.by=by
    this.cues.length=0
  }
  note(){
    const what=this.act.name+' left you '+this.act.tracks[2]+'. '
    const bars=Math.round(this.overlap*this.bpm/60/4*10)/10
    const part=this.by==='manual'?'You confirmed the changeover. ':bars>=.5?'You shared the master for about '+bars+' bars. ':'A quick handoff. '
    const low=this.lowTrade!=null&&!this.plan?'The low end changed hands in bar '+cueBar(this.lowTrade-floorStart)+' of the closer. ':''
    const study=this.plan?.feedback()||''
    const suggestion=study?'Listen for one steady kick through the change next time. ':this.by==='manual'?'Try an 8-bar overlap next time and listen for doubled kicks.':bars<2?'Try an 8-bar blend for a smoother entrance, or keep a sharp cut on the one.':'Listen back for a steady kick and room for the new hook.'
    return {tag:'Back-to-back · warm-up',t:null,copy:what+part+low+study+suggestion.trim()+' Scoring began after the handoff.'}
  }
}
