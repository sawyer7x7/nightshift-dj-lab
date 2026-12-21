import {tracks} from './club-crate.js'
import {DeckFX,fxDefaults} from './club-fx.js'
export {fxNames} from './club-fx.js'
const {abs,min,max,exp,PI,floor,round}=Math
const bound=(n,a,b)=>min(b,max(a,n))
export const unit=n=>bound(n,0,1)
export const loopSizes=[.25,.5,1,2,4,8,16,32]
export const jumpSizes=[-32,-16,-8,-4,4,8,16,32]
export const trackGain=v=>v<=.5?v*2:2**((v-.5)*2)
export const eqRange=v=>v<=.5?4*v*v:2**((v-.5)*2)
export function trackDefaults(id){
  return {id,cut:-1,tempo:0,beat:0,cue:0,playing:false,synced:false,loop:0,loopIn:0,
    mask:15,keys:false,phone:false,vol:id<2?1:0,trim:.5,high:.5,mid:.5,low:.5,filter:.5,
    side:id%2,fx:-1,wet:.45,...fxDefaults,peak:0,air:0,level:0,hot:[],jog:false,waiting:false,queued:false,leader:-1}
}
export class ClubDeck{
  constructor(id,rate){
    this.rate=rate
    this.view=trackDefaults(id)
    this.sound=null
    this.aLow=1-exp(-2*PI*211/rate)
    this.aHigh=1-exp(-2*PI*2770/rate)
    this.smooth=1-exp(-1/(rate*.004))
    this.fx=new DeckFX(rate)
    this.userWet=false
    this.hop=round(rate*.032);this.cross=round(rate*.012);this.fade=1/(rate*.003)
    this.weights=new Float64Array(4);this.recent=new Float32Array(4)
    this.tones=new Float64Array(11)
    this.goals=new Float64Array(11)
    this.reset()
  }
  reset(){
    this.a=this.b=this.c=this.d=this.e=this.f=0
    this.tailL=this.tailR=this.resL=this.resR=this.blend=0
    this.pos=0;this.plate=1;this.jump=0;this.warp=0;this.skew=0;this.blendPos=0
    this.speed=0;this.bend=0;this.sum=0;this.frames=0;this.extract=0
    this.view.air=this.view.level=this.view.peak=this.view.active=0
    this.recent.fill(0)
    this.cancelQueue();this.view.leader=-1;this.fx.reset()
    this.reference=null;this.ratio=0
    this.tones.set([1,1,1,1,1,1,1,1,0,0,.5])
  }
  load(sound,hot){
    // A worklet has its own copy of the built-in crate. Studio prints carry
    // the small timing descriptor they need, never a career or full score.
    const song=sound.descriptor||tracks[sound.id]
    if(!song||sound.parts.length!==4||!sound.parts.every(k=>k.length===sound.frames*2))throw Error('Missing audio lanes')
    if(this.view.playing||this.view.jog)return false
    const v=this.view
    this.sound=sound
    this.search=floor(sound.rate*.009);this.searchStride=max(1,floor(this.search/14))
    this.spb=sound.rate*60/song.bpm
    this.base=sound.rate/this.rate
    this.scale=sound.gain/32767
    this.song=song
    Object.assign(v,{cut:song.id,tempo:song.bpm,beat:0,cue:0,playing:false,synced:false,loop:0,loopIn:0,mask:15,fx:-1,hot:[...(hot||song.cues)],waiting:false})
    this.reset()
    this.setEffect(-1)
    return true
  }
  setEffect(index,shot=false){
    const v=this.view
    v.fx=index
    // A very fast Shift-click can end before the next audio block. Count
    // it on the deck clock, leaving time to capture and repeat a long roll.
    this.shot=shot?(index===6?max(1,2*v.fxBeat):1):0
    // With an untouched knob, fully isolate a roll. Once the DJ takes
    // the wet control, always respect that setting, including a dry bypass.
    if(!this.userWet)v.wet=index===6?1:index===3?.85:index===4?.72:index===1?.61:.45
  }
  seek(beat,keep=false){
    const v=this.view
    if(!this.sound||!Number.isFinite(beat))return
    this.holdEdge()
    this.fx.restart()
    v.beat=bound(beat,0,this.song.beats)
    this.pos=v.beat*this.spb
    this.warp=0;this.skew=0
    if(!keep&&!(beat>=v.loopIn&&beat<v.loopIn+v.loop))v.loop=0
  }
  holdEdge(){
    this.resL=this.tailL;this.resR=this.tailR;this.blend=1
  }
  setLoop(size){
    const v=this.view
    if(!this.sound||!loopSizes.includes(size))return
    if(v.loop===size){v.loop=0;return}
    const previous=v.loop
    v.loop=size
    v.loopIn=previous?v.loopIn:max(0,min(this.song.beats-size,floor((v.beat+1e-9)/min(1,size))*min(1,size)))
    v.loopIn=min(v.loopIn,this.song.beats-size)
    if(v.beat>=v.loopIn+size)this.seek(v.loopIn+(v.beat-v.loopIn)%size,true)
  }
  setTempo(tempo,synced=false){
    if(!this.sound)return
    this.view.tempo=bound(tempo,this.song.bpm*.5,this.song.bpm*1.5)
    this.view.synced=synced
    if(!synced)this.view.leader=-1
  }
  cancelQueue(){
    this.delay=0;this.view.waiting=false
    this.pending=null;this.view.queued=false
  }
  // A hot cue on a running deck keeps the outgoing sound going until
  // the scheduled sample. Only a cold start waits in silence.
  queueHot(beat,frames){
    this.pending={beat,frames}
    this.view.queued=true
  }
  play(on){
    const v=this.view
    if(!this.sound)return
    if(on&&this.pos>=this.sound.frames-1)this.seek(v.cue)
    v.playing=!!on
    this.cancelQueue()
    if(!on){
      this.holdEdge();this.jump=0;this.fx.restart()
      if(v.fx===7||v.fx===6||this.shot)this.setEffect(-1)
      this.plate=1
    }
  }
  // At tempo lock, align adjacent windows on a nearby waveform match. Keep
  // the same splice for all eight channels so soloing parts stays phase safe.
  align(){
    const {parts,frames}=this.sound
    const step=this.base
    const old=this.pos+this.skew
    const end=frames-1-step*this.hop
    if(this.pos<0||this.pos>end||old<0||old>end)return 0
    const radius=round(this.sound.rate*.0075),stride=max(2,round(this.sound.rate/8000))
    const from=max(-radius,-floor(this.pos)),to=min(radius,floor(end-this.pos))
    const start=floor(this.pos),prev=floor(old)
    const source=parts[this.extract]
    let cost=Infinity,best=0
    for(let i=from;i<=to;i+=stride){
      let gap=i*i*.014
      for(let k=0;k<this.search;k+=this.searchStride){
        const diff=source[(start+i+k)*2]-source[(prev+k)*2]
        gap+=diff*diff
      }
      if(gap<cost){cost=gap;best=i}
    }
    return best
  }
  render(main,cue,count,gain,quantize=true){
    const v=this.view
    if(!this.sound||!v.playing&&!v.jog&&!this.fx.tail&&!this.blend){
      v.air=v.level=v.active=0
      return
    }
    const {parts,frames}=this.sound
    const g=this.goals,z=this.tones
    for(let j=0;j<4;j++)g[j]=(v.mask>>j)&1
    g[4]=trackGain(v.trim);g[5]=eqRange(v.low);g[6]=eqRange(v.mid);g[7]=eqRange(v.high)
    g[8]=gain*v.vol;g[9]=v.phone?1:0
    g[10]=v.filter
    const filtered=abs(v.filter-.5)>.003
    const cutoff=v.filter<.5?65*300**(v.filter*2):25*360**(v.filter*2-1)
    const pole=1-exp(-2*PI*cutoff/this.rate)
    const step=this.base*v.tempo/this.song.bpm
    const loopStart=v.loopIn*this.spb,loopEnd=(v.loopIn+v.loop)*this.spb
    const fx=this.fx
    fx.prepare(v,quantize)
    const braking=v.fx===7&&v.wet>0
    const lock=v.keys&&!v.jog&&!braking&&abs(step-this.base)>.00001
    let level=0,air=0,peak=0
    const weights=this.weights
    weights.fill(0)
    for(let i=0;i<count;i++){
      if(this.delay>0){this.delay--;continue}
      if(v.waiting)v.waiting=false
      if(this.pending&&this.pending.frames--<=0){
        const target=this.pending.beat
        this.cancelQueue()
        v.loop=0;this.seek(target)
      }
      for(let k=0;k<11;k++)z[k]+=this.smooth*(g[k]-z[k])
      if(v.loop&&this.pos>=loopEnd){
        this.pos=loopStart+(this.pos-loopEnd)%(loopEnd-loopStart)
        this.holdEdge();this.warp=0;this.skew=0
      }else if(this.pos>=frames-1&&v.playing&&!v.jog){
        this.pos=frames;this.play(false)
      }
      const phase=this.pos/this.spb
      let l=0,r=0
      if(v.playing||v.jog){
        if(lock){
          if(this.warp<=0){
            this.blendPos=this.skew
            this.skew=this.align()
            this.warp=this.hop
          }
        }else this.skew=0
        const x=bound(this.pos+this.skew,0,frames-1.001)
        const f=floor(x),p=f*2,mix=x-f
        const wet=lock?max(0,1-(this.hop-this.warp)/this.cross):0
        const y=wet?bound(this.pos+this.blendPos,0,frames-1.001):0
        const y0=floor(y),q=y0*2,f2=y-y0
        for(let k=0;k<4;k++){
          const part=parts[k]
          let a=part[p]+mix*(part[p+2]-part[p])
          let b=part[p+1]+mix*(part[p+3]-part[p+1])
          if(wet){
            a+=wet*(part[q]+f2*(part[q+2]-part[q])-a)
            b+=wet*(part[q+1]+f2*(part[q+3]-part[q+1])-b)
          }
          l+=a*z[k];r+=b*z[k];weights[k]+=abs(a)
        }
        if(lock){this.skew+=this.base-step;this.blendPos+=this.base-step;this.warp--}
        l*=this.scale;r*=this.scale
        if(v.jog){
          const inc=bound(this.jump*.018,-9,9)
          this.jump-=inc
          this.pos=bound(this.pos+inc,0,frames-1)
          const atten=min(1,abs(inc)*2)
          l*=atten;r*=atten
        }else{
          this.plate=braking?max(0,this.plate-fx.brakeStep):min(1,this.plate+1/(this.rate*.053))
          // Let the stylus slow down, then fade the last fraction before
          // parking. Wet changes the bend, time sets the stopping point.
          const speed=braking?this.plate**(.65+v.wet*.95):this.plate
          this.pos+=step*speed
          if(braking&&this.plate<.09){l*=this.plate/.09;r*=this.plate/.09}
          if(this.plate<1e-10)this.play(false)
        }
      }
      if(this.blend){
        l+=(this.resL-l)*this.blend;r+=(this.resR-r)*this.blend
        this.blend=max(0,this.blend-this.fade)
      }
      this.tailL=l;this.tailR=r
      this.a+=this.aLow*(l-this.a);this.b+=this.aLow*(r-this.b)
      this.c+=this.aHigh*(l-this.c);this.d+=this.aHigh*(r-this.d)
      l=z[4]*(z[5]*this.a+z[6]*(this.c-this.a)+z[7]*(l-this.c))
      r=z[4]*(z[5]*this.b+z[6]*(this.d-this.b)+z[7]*(r-this.d))
      this.e+=pole*(l-this.e);this.f+=pole*(r-this.f)
      if(filtered){
        const amount=min(1,abs(z[10]-.5)*15)
        if(v.filter>.5){l-=this.e*amount;r-=this.f*amount}
        else{l+=(this.e-l)*amount;r+=(this.f-r)*amount}
      }
      const playing=v.playing||v.jog
      fx.insert(l,r,phase,playing)
      l=fx.l;r=fx.r
      level+=l*l+r*r;peak=max(peak,abs(l),abs(r))
      cue[0][i]+=l*z[9];cue[1][i]+=r*z[9]
      l*=z[8];r*=z[8]
      fx.returns(l,r,playing)
      l+=fx.returnL;r+=fx.returnR
      if(this.shot>0&&playing&&(this.shot-=fx.beatStep)<=1e-10){
        this.setEffect(-1)
        fx.prepare(v,quantize)
      }
      air+=l*l+r*r
      main[0][i]+=l;main[1][i]+=r
    }
    v.active=0
    for(let k=0;k<4;k++){
      if(weights[k]>weights[this.extract])this.extract=k
      // A silent vocal rest cannot trigger a stem reward. Track source energy
      // before the mute so a removed part remains observable during a gesture.
      this.recent[k]=weights[k]*this.scale/count>.003?.42:Math.max(0,this.recent[k]-count/this.rate)
      if(this.recent[k]>0)v.active|=1<<k
    }
    v.peak=max(v.peak,peak)
    const a=1-exp(-count/(this.rate*.058))
    const power=air/(count*2)
    const silent=gain*v.vol*v.trim<.0001||v.mask===0||v.low+v.mid+v.high===0
    const release=silent?.017:.156
    v.air+=(power-v.air)*(power>v.air?a:1-exp(-count/(this.rate*release)))
    v.level+=(level/(count*2)-v.level)*a
    v.beat=min(this.pos/this.spb,this.song.beats)
  }
  snapshot(){
    const out={...this.view,hot:[...this.view.hot]}
    this.view.peak*=.73
    return out
  }
}
