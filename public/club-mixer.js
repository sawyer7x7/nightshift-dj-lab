import {ClubDeck,loopSizes,jumpSizes,unit} from './club-deck.js'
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
    const available=this.rows.filter(d=>d.view.id!==id&&d.sound)
    return available.sort((a,b)=>Number(b.view.playing)-Number(a.view.playing)||b.view.air-a.view.air||a.view.id-b.view.id)[0]
  }
  sync(d,realign=true){
    const v=d.view,lead=this.ref(v.id)
    if(!lead)return false
    const other=lead.view
    const change=match(lead.song,d.song,other.tempo)
    const factor=change.factor
    d.setTempo(change.bpm,true)
    if(realign&&v.playing&&other.playing){
      const shift=wrap(other.beat*factor-v.beat)
      d.seek(v.beat+shift<0?v.beat+shift+1:v.beat+shift)
    }
    return true
  }
  launch(d){
    const v=d.view,ref=v.synced&&this.ref(v.id)
    d.play(true)
    if(!v.synced||!ref?.view.playing)return
    this.sync(d,false)
    const scale=v.tempo/ref.view.tempo
    const offset=ref.view.beat*scale-v.beat
    if(abs(wrap(offset))<.06)d.seek(v.beat+wrap(offset))
    else{
      d.delay=round((Math.ceil(offset)-offset)*60*this.rate/v.tempo)
      v.waiting=true
    }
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
    if(positions.includes(key)){v[key]=unit(n);return true}
    if(key==='side'&&[0,1,2].includes(n)){v.side=n;return true}
    if(key==='phone'){v.phone=!v.phone;return true}
    if(key==='keys'){v.keys=!v.keys;d.warp=d.skew=0;return true}
    if(key==='reset'){
      Object.assign(v,{trim:.5,high:.5,mid:.5,low:.5,filter:.5,mask:15,fx:-1,loop:0,wet:.45})
      return true
    }
    if(!d.sound)return false
    const near=beat=>m.quantize?round(beat):beat
    const snap=()=>min(d.song.beats-.25,near(v.beat))
    switch(key){
      case 'play':
        if(v.playing)d.play(false)
        else this.launch(d)
        break
      case 'cue':
        d.play(false);d.seek(v.cue);break
      case 'setCue':v.cue=snap();break
      case 'seek':d.seek(near(n));break
      case 'scrub':
        if(!v.jog){v.jog=true;v.loop=0;d.jump=0;d.delay=0;v.waiting=false}
        d.jump+=n*d.spb
        break
      case 'release':
        if(v.jog){d.seek((d.pos+d.jump)/d.spb);v.jog=false;d.jump=0}
        break
      case 'nudge':d.seek(v.beat+n);break
      case 'jump':if(!jumpSizes.includes(n))return false
        d.seek(v.beat+n);break
      case 'sync':
        if(v.synced)v.synced=false
        else return this.sync(d)
        break
      case 'align':return this.sync(d)
      case 'tempo':
        d.setTempo(n)
        for(const follow of this.rows)if(follow!==d&&follow.view.synced&&this.ref(follow.view.id)===d)this.sync(follow,false)
        break
      case 'stem':
        if(![0,1,2,3].includes(n))return false
        v.mask^=1<<n;break
      case 'solo':
        if(![0,1,2,3].includes(n))return false
        v.mask=v.mask===(1<<n)?15:1<<n;break
      case 'loop':
        if(!loopSizes.includes(n))return false
        d.setLoop(n);break
      case 'setHot':
      case 'resetHot':
      case 'hot':
        if(!Number.isInteger(n)||n<0||n>7)return false
        if(key==='setHot')v.hot[n]=snap()
        else if(key==='resetHot')v.hot[n]=d.song.cues[n]
        else{
          v.loop=0;d.seek(v.hot[n])
          if(!v.playing)this.launch(d)
        }
        break
      case 'fx':
        if(!Number.isInteger(n)||n<0||n>7)return false
        v.fx=v.fx===n?-1:n
        if(v.fx===5||v.fx===6)d.tail=0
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
      d.render(main,this.cue,block,gain)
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
