import {ClubDeck,loopSizes,jumpSizes,unit} from './club-deck.js'
import {fxClock,fxDivisions,fxDefaults} from './club-fx.js'
import {match} from './club-crate.js'

const {abs,min,max,round,sqrt,cos,sin,PI}=Math
const wrap=v=>v-Math.round(v)
const safety=v=>abs(v)<.84?v:Math.sign(v)*(.84+.155*Math.tanh((abs(v)-.84)/.155))
const positions=['vol','low','mid','high','trim','wet','filter']

export function mixerDefaults(){
  return {x:0,monitor:.55,split:false,master:1,t:0,peak:0,attenuated:false,started:false,hold:false,ended:false,
    ready:true,waiting:-1,quantize:true,headline:-1}
}
function cross(v,x){
  if(v.side===2)return 1
  if(v.side===0)return x>=1?0:cos(x*PI*.5)
  return sin(x*PI*.5)
}

export class ClubMixer{
  constructor(rate,duration){
    this.rate=rate;this.limit=round(rate*duration);this.frame=0
    this.v=mixerDefaults()
    this.rows=Array.from({length:4},(_,i)=>new ClubDeck(i,rate))
    this.cue=[new Float32Array(128),new Float32Array(128)]
    this.hear=0;this.isolate=0;this.main=1;this.headroom=0
  }
  load(id,sound,hot){
    return !!this.rows[id]?.load(sound,hot)
  }
  ref(id){
    const v=this.rows[id].view
    const live=d=>d?.view.playing&&!d.view.waiting&&!d.view.jog
    // Keep the same clock through fader moves and quiet breakdowns.
    const current=this.rows[v.leader]
    if(v.synced&&live(current))return current
    const available=this.rows.filter(d=>d.view.id!==id&&d.sound&&!d.view.waiting)
    const weight=d=>(d.view.synced?0:2)+(d.view.id===(id^1)?1:0)
    const best=available.sort((a,b)=>Number(live(b))-Number(live(a))||b.view.air-a.view.air||weight(b)-weight(a))[0]
    if(best?.view.synced&&best.view.leader!==id&&live(this.rows[best.view.leader]))return this.rows[best.view.leader]
    return best
  }
  unlink(d){
    d.view.synced=false;d.view.leader=-1;d.cancelQueue()
  }
  sync(d,realign=true,lead=this.ref(d.view.id)){
    if(!lead)return false
    const v=d.view,other=lead.view
    if(v.playing&&!other.playing)return false
    if(other.leader===v.id){
      // Trade clocks on a restart without touching the playing deck's audio.
      other.synced=false;other.leader=-1
    }
    // A small pitch ride must never turn a running 1:1 mix into half time.
    // Pick a new ratio on a new pairing or outside the deck's pitch range.
    const linked=v.synced&&v.leader===other.id&&d.reference===lead.song
    let factor=linked?d.ratio:0
    const pitch=other.tempo*factor/d.song.bpm
    if(pitch<.5||pitch>1.5){
      factor=match(lead.song,d.song,other.tempo).factor
      if(linked)realign=true
    }
    d.ratio=factor;d.reference=lead.song
    v.leader=other.id
    d.setTempo(other.tempo*factor,true)
    if(v.playing&&other.playing){
      if(v.waiting)this.schedule(d,v.beat,true)
      else if(realign&&!v.jog){
        const phase=other.beat*v.tempo/other.tempo
        const offset=wrap(phase-v.beat)
        if(abs(offset)>1e-7){
          let target=v.beat+offset
          if(v.loop)target=v.loopIn+((target-v.loopIn)%v.loop+v.loop)%v.loop
          else if(target<0)target++
          else if(target>=d.song.beats)target--
          d.seek(target,true)
        }
      }
      if(d.pending)this.schedule(d,d.pending.beat,false)
    }
    return true
  }
  // Convert the reference phase to this deck's beat grid (including
  // double/half time) then wait on the worklet clock, never a UI timer.
  schedule(d,beat,cold){
    const v=d.view,lead=this.rows[v.leader]?.view
    const clock=lead?.playing&&!lead.waiting?lead.beat*v.tempo/lead.tempo:v.beat
    const phase=clock-Math.floor(clock)
    const target=min(d.song.beats-1,max(0,round(beat)))
    const late=phase*60/v.tempo<.012
    const frames=late?0:round((1-phase)*60*this.rate/v.tempo)
    d.cancelQueue()
    if(!cold&&frames){d.queueHot(target,frames);return}
    if(!cold)v.loop=0
    d.seek(target+(late?phase:0))
    d.delay=frames;v.waiting=frames>0
  }
  launch(d){
    const v=d.view
    // Sync can be pressed on the only playing deck first. Also handle a
    // paused leader coming back in while its old partner is still on air.
    const lead=v.synced?this.ref(v.id):this.rows.find(({view:a})=>
      a.synced&&a.playing&&!a.waiting&&!a.jog&&(a.leader===v.id||a.leader===-1))
    d.play(true)
    if(!lead?.view.playing)return
    this.sync(d,false,lead)
    this.schedule(d,v.beat,true)
    for(const row of this.rows)if(row.view.leader===v.id)this.sync(row,false,lead)
  }
  followers(lead,realign){
    for(const d of this.rows)if(d.view.synced&&d.view.leader===lead.view.id){
      if(lead.view.playing)this.sync(d,realign,lead)
      else if(d.view.waiting||d.pending)d.cancelQueue()
    }
  }
  alignGrid(d,beat){
    const v=d.view,leader=this.rows[v.leader]?.view
    if(!this.v.quantize)return beat
    const snapped=round(beat)
    if(!v.playing||v.waiting||!v.synced||!leader?.playing)return snapped
    const clock=leader.beat*v.tempo/leader.tempo
    return min(snapped,d.song.beats-1)+clock-Math.floor(clock)
  }
  command(key,id,n=0){
    const m=this.v,d=this.rows[id],v=d?.view
    if(m.ended||!Number.isFinite(n))return false
    if(['x','master','monitor'].includes(key)){m[key]=unit(n);return true}
    if(key==='stop'){m.ended=true;m.hold=false;return true}
    if(key==='hold'){m.hold=!m.hold;return true}
    if(key==='split'){m.split=!m.split;return true}
    if(key==='quantize'){m.quantize=!m.quantize;return true}
    if(!v)return false
    if(key==='fxTime'){
      if(!fxDivisions.includes(n))return false
      v[fxClock(v.fx)]=n
      return true
    }
    if(key==='wet')d.userWet=true
    if(positions.includes(key)){v[key]=unit(n);return true}
    if(key==='side'&&[0,1,2].includes(n)){v.side=n;return true}
    if(key==='phone'){v.phone=!v.phone;return true}
    if(key==='keys'){v.keys=!v.keys;d.warp=d.skew=0;return true}
    if(key==='reset'){
      Object.assign(v,{trim:.5,high:.5,mid:.5,low:.5,filter:.5,mask:15,fx:-1,loop:0,wet:.45,...fxDefaults})
      d.userWet=false;d.shot=0;d.fx.reset()
      return true
    }
    if(!d.sound)return false
    const near=beat=>m.quantize?round(beat):beat
    const snap=()=>min(d.song.beats-.25,near(v.beat))
    switch(key){
      case 'play':
        if(v.playing)d.play(false)
        else this.launch(d)
        this.followers(d,true)
        break
      case 'cue':
        d.play(false);d.seek(v.cue);this.followers(d,false);break
      case 'setCue':v.cue=snap();break
      case 'seek':{
        const wait=v.waiting
        d.cancelQueue()
        if(wait)this.schedule(d,n,true)
        else d.seek(this.alignGrid(d,n))
        this.followers(d,true)
        break
      }
      case 'scrub':
        if(!v.jog){v.jog=true;v.loop=0;d.jump=0;d.cancelQueue()}
        d.jump+=n*d.spb
        break
      case 'release':
        if(v.jog){
          d.seek((d.pos+d.jump)/d.spb);v.jog=false;d.jump=0
          if(v.synced&&m.quantize&&v.playing)this.sync(d)
          this.followers(d,true)
        }
        break
      case 'nudge':d.seek(v.beat+n);break
      case 'jump':if(!jumpSizes.includes(n))return false
        d.seek(v.beat+n);break
      case 'sync':
      case 'align':{
        const lead=this.ref(id)
        const wasOn=m.quantize&&v.synced
        m.quantize=true
        if(!lead||v.playing&&!lead.view.playing){
          if(key==='sync'&&wasOn&&!v.waiting)this.unlink(d)
          else{v.synced=true;v.leader=-1}
          break
        }
        const drift=v.playing&&lead.view.playing&&abs(wrap(lead.view.beat*v.tempo/lead.view.tempo-v.beat))>.001
        // A plain tap fixes a slip instead of turning off sync mid-mix.
        if(key==='sync'&&wasOn&&(v.leader===lead.view.id||v.leader===-1)&&!drift&&!v.waiting){
          this.unlink(d);break
        }
        this.sync(d,true,lead)
        for(const row of this.rows)if(row.view.leader===id)this.sync(row,true,lead)
        break
      }
      case 'tempo':
        d.cancelQueue()
        d.setTempo(n)
        this.followers(d,false)
        break
      case 'stem':
        if(![0,1,2,3].includes(n))return false
        v.mask^=1<<n;break
      case 'solo':
        if(![0,1,2,3].includes(n))return false
        v.mask=v.mask===(1<<n)?15:1<<n;break
      case 'loop':
        if(!loopSizes.includes(n))return false
        d.setLoop(n)
        if(v.synced&&m.quantize&&v.playing&&!v.loop)this.sync(d)
        break
      case 'setHot':
      case 'resetHot':
      case 'hot':
        if(!Number.isInteger(n)||n<0||n>7)return false
        if(key==='setHot')v.hot[n]=snap()
        else if(key==='resetHot')v.hot[n]=d.song.cues[n]
        else if(v.playing&&m.quantize&&(v.synced||this.rows.some(row=>row.view.leader===id))){
          if(v.waiting)v.loop=0
          this.schedule(d,v.hot[n],v.waiting)
        }else{
          d.cancelQueue()
          v.loop=0;d.seek(v.hot[n])
          if(!v.playing)this.launch(d)
        }
        break
      case 'fxHit':
        if(!Number.isInteger(n)||n<0||n>6)return false
        d.setEffect(n,true)
        break
      case 'fxRelease':
      case 'fx':
        if(!Number.isInteger(n)||n<0||n>7)return false
        if(v.fx===n)d.setEffect(-1)
        else if(key==='fx')d.setEffect(n)
        break
      default:return false
    }
    return true
  }
  render(main,monitor){
    const length=main[0].length,m=this.v
    main[0].fill(0);main[1].fill(0);monitor[0].fill(0);monitor[1].fill(0)
    if(m.hold||m.ended)return 0
    const block=min(length,this.limit-this.frame)
    if(this.cue[0].length<block)this.cue=[new Float32Array(block),new Float32Array(block)]
    this.cue[0].fill(0);this.cue[1].fill(0)
    let strongest=0,leader=-1,phones=0
    for(const d of this.rows){
      const v=d.view,gain=cross(v,m.x)
      if(v.phone&&d.sound)phones++
      d.render(main,this.cue,block,gain,m.quantize)
      if(v.air>strongest){strongest=v.air;leader=v.id}
    }
    if(strongest>.00004)m.started=true
    if(strongest>.000025&&(!this.rows[m.headline]||this.rows[m.headline].view.air<strongest*.56))m.headline=leader
    const hear=phones?m.monitor:0,norm=phones?1/sqrt(phones):0
    // Split cue is local to one stereo headphone output. The room and the
    // recorded stereo master never pass through this monitor matrix.
    const split=phones&&m.split?1:0
    for(let i=0;i<block;i++){
      this.hear+=.006*(hear-this.hear)
      this.main+=.006*(m.master-this.main)
      this.isolate+=.006*(split-this.isolate)
      if(abs(split-this.isolate)<1e-6)this.isolate=split
      let mono=0
      for(let channel=0;channel<2;channel++){
        const x=main[channel][i]*this.main
        this.headroom=max(this.headroom,abs(x))
        const y=main[channel][i]=safety(x)
        const phonesIn=safety(this.cue[channel][i]*norm)
        monitor[channel][i]=y*(1-this.hear)+phonesIn*this.hear
        mono+=phonesIn
      }
      if(this.isolate){
        const l=mono*min(.5,this.hear)
        const r=(main[0][i]+main[1][i])*min(.5,1-this.hear)
        monitor[0][i]+=(l-monitor[0][i])*this.isolate
        monitor[1][i]+=(r-monitor[1][i])*this.isolate
      }
    }
    if(m.started)this.frame+=block
    m.t=this.frame/this.rate
    if(this.frame>=this.limit)m.ended=true
    return m.started?block:0
  }
  state(){
    const v={...this.v,peak:min(1,this.headroom),attenuated:this.headroom>1,
      decks:this.rows.map(d=>d.snapshot())}
    this.headroom*=.65
    return v
  }
}
