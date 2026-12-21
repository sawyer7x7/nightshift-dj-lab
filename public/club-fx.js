// Deck timing is expressed in beats of the playing deck, including half or
// double-time Sync. Echo, Dub and Gate share a division. Roll has a longer
// default and an independent clock so it won't speed up the delay pads.
export const fxNames=['Echo','Dub','Space','Gate','Pan','Flange','Roll','Brake']
export const fxDivisions=[1/16,1/8,1/4,1/3,3/8,1/2,3/4,1,2,4]
export const fxLabels=['1/16','1/8','1/4','1/3','3/8','1/2','3/4','1','2','4']
export const fxDefaults={fxBeat:.25,fxRoll:.5,fxSpace:2,fxPan:2,fxFlange:4,fxBrake:2}
const independent={2:'fxSpace',4:'fxPan',5:'fxFlange',6:'fxRoll',7:'fxBrake'}
export const fxClock=fx=>independent[fx]||'fxBeat'
export const fxMeaning=['Echo spacing','Dub spacing','Room decay','Gate cycle','Pan cycle','Flange cycle','Roll length','Slip brake time']
const {min,max,abs,sqrt,ceil,round,floor,exp,sin,cos,PI}=Math
const tau=2*PI
// Four mutually coupled reflections with different lengths. One tick writes
// the orthogonal feedback mix back to the four lines. No per-sample allocation.
class Space{
  constructor(rate){
    this.lines=[.0233,.0297,.0353,.0449].map(sec=>new Float32Array(round(sec*rate)))
    this.at=new Uint32Array(4)
    this.low=new Float64Array(4)
    this.taps=new Float64Array(4)
    this.damp=1-exp(-tau*5300/rate)
  }
  clear(){
    for(const line of this.lines)line.fill(0)
    this.low.fill(0)
  }
  process(l,r,amount){
    const t=this.taps
    for(let i=0;i<4;i++){
      const line=this.lines[i],p=this.at[i]
      this.low[i]+=this.damp*(line[p]-this.low[i])
      t[i]=this.low[i]
    }
    const sum=.5*(t[0]+t[1]+t[2]+t[3])
    for(let i=0;i<4;i++){
      const line=this.lines[i],p=this.at[i]
      line[p]=amount*(sum-t[i])+.44*(i===0?l:i===1?r:i===2?.71*(l+r):.71*(l-r))
      this.at[i]=p+1===line.length?0:p+1
    }
    this.l=t[0]+t[2];this.r=t[1]+t[3]
  }
}

export class DeckFX{
  constructor(rate){
    this.rate=rate
    // Four beats at 41 BPM, including the slowest studio record at -50%.
    this.size=ceil(rate*6)+8
    this.tape=new Float32Array(this.size*2)
    this.line=new Float32Array(this.size*2)
    this.space=new Space(rate)
    this.lowPass=1-exp(-tau*2780/rate)
    this.highPass=1-exp(-tau*198/rate)
    this.smooth=1-exp(-1/(rate*.003))
    this.edge=1/(rate*.003)
    this.reset()
  }
  reset(){
    this.mode=this.send=-1
    this.tail=this.delay=this.count=this.at=this.returnMix=0
    this.l=this.r=this.oldL=this.oldR=this.transition=0
    this.returnL=this.returnR=0
    this.mix=0
    this.space.clear()
    this.restart()
  }
  // Invalidate pre-seek samples without clearing a multi-second buffer in
  // the audio callback. An intentional delay tail can continue over a cut.
  restart(){
    this.recorded=this.head=this.frozen=this.left=this.elapsed=0
    this.brakeLag=0
  }
  prepare(v,quantize){
    const mode=v.fx,prev=this.mode
    const unit=v[fxClock(mode)]
    const ticks=this.rate*60/v.tempo
    const length=min(this.size-4,max(2,ticks*unit))
    const changed=mode!==prev
    if(changed){
      if(prev===6)this.restart()
      if(mode===7||prev===7)this.brakeLag=this.elapsed=0
      this.oldL=this.l;this.oldR=this.r;this.transition=prev>=3&&this.mix>.0001?1:0
      this.mode=mode
      this.mix=0
    }
    if(mode===6&&this.unit!==unit){
      if(this.frozen&&unit<=this.saved){
        // A faster roll retriggers the beginning of the original slice.
        this.elapsed%=unit
        this.oldL=this.l;this.oldR=this.r;this.transition=1
      }else if(this.frozen)this.restart()
      else this.left=0
    }
    this.unit=unit
    this.beatStep=1/ticks
    this.snap=quantize
    this.wet=v.wet
    if(mode>=0&&mode<=2){
      if(this.send!==mode){
        this.count=this.at=0
        this.space.clear()
        this.hpL=this.hpR=this.lpL=this.lpR=0
        this.delay=this.previous=length
        this.shift=this.tail=this.returnMix=0
        this.send=mode
      }
      if(abs(this.delay-length)>.0001){
        // Move the repeat with the tempo without sweeping its pitch.
        this.previous=this.delay;this.delay=length;this.shift=1
      }
      this.decay=mode===2?10**(-3*.033*this.rate/max(.12*this.rate,length)):mode===1?.698:.355
      this.trail=round(mode===2?length+.18*this.rate:min(10*this.rate,length*(mode===1?10:7)+.12*this.rate))
    }
  }
  // Pre-fader stereo inserts. The tape includes audio even with the channel
  // closed. It never records delay returns or copies a previous repetition.
  insert(l,r,beat,playing){
    const mode=this.mode,unit=this.unit,size=this.size
    const mix=this.mix+=this.smooth*(this.wet-this.mix)
    let x=l,y=r
    if(mode===3){
      const phase=beat/unit%1
      const f=min(1,max(0,(phase-.46)*12),max(0,(1-phase)*12))
      const g=1-mix*f
      x*=g;y*=g
    }else if(mode===4){
      const pan=sin(tau*beat/unit)*mix
      x*=sqrt(1-pan);y*=sqrt(1+pan)
    }else if(mode===5){
      const offset=this.rate*(.00261+.00222*sin(tau*beat/unit))
      if(this.recorded>ceil(offset)){
        const p=(size+this.head-offset)%size,i=floor(p),a=p-i
        const j=i*2,k=i+1===size?0:j+2,s=this.tape
        const dx=s[j]+a*(s[k]-s[j]),dy=s[j+1]+a*(s[k+1]-s[j+1])
        x+=mix*(dx*.69-x*.22);y+=mix*(dy*.69-y*.22)
      }
    }else if(mode===7&&playing){
      // Slip brake. The normal stereo mix keeps going into the tape. Slow
      // just the read head so the grid, loops and key lock never lose time.
      const remain=max(0,1-this.elapsed/unit)
      const lag=min(this.brakeLag,this.recorded)
      const p=(size+this.head-lag)%size,i=floor(p),f=p-i
      const j=i*2,k=i+1===size?0:j+2,s=this.tape
      const a=lag===0?l:s[j],b=lag===0?r:s[j+1]
      const dx=a+f*((lag<1?l:s[k])-a),dy=b+f*((lag<1?r:s[k+1])-b)
      const fade=min(1,remain/.09)
      x+=mix*(dx*fade-x);y+=mix*(dy*fade-y)
      this.brakeLag+=1-remain*remain
      this.elapsed+=this.beatStep
    }else if(mode===6&&playing){
      if(this.frozen){
        // Slip continues on the transport. Read a fractional tape position
        // so a 1/4 roll at an odd BPM can't drift one sample every cycle.
        const span=this.frozen*unit/this.saved
        const phase=this.elapsed/unit,offset=phase*span
        const p=(this.anchor+offset)%size,i=floor(p),a=p-i
        const j=i*2,k=i+1===size?0:j+2,s=this.tape
        // Both ends may be on a loud part of a waveform. Taper each
        // seam, with a shorter attack to retain the front of a drum.
        const fade=min(1,offset/min(span*.035,this.rate*.00075),
          (span-offset)/min(span*.083,this.rate*.002))
        const edge=fade*fade*(3-2*fade)
        const dx=(s[j]+a*(s[k]-s[j]))*edge
        const dy=(s[j+1]+a*(s[k+1]-s[j+1]))*edge
        x+=mix*(dx-x);y+=mix*(dy-y)
        this.elapsed+=this.beatStep
        if(this.elapsed>=unit-1e-11)this.elapsed=max(0,this.elapsed-unit)
      }else if(!this.left){
        const past=this.snap?beat%unit:0
        const earlier=round(past/this.beatStep)
        // Finish the current grid cell. A press just ahead of the beat
        // catches that next attack instead of the preceding empty pickup.
        const early=this.snap&&unit-past<min(.024,.12*unit)
        const align=earlier<=this.recorded&&!early
        this.left=unit-(align?past:0)+(this.snap&&!align?unit-past:0)
      }
    }
    if(playing&&!this.frozen){
      const at=this.head*2
      this.tape[at]=l;this.tape[at+1]=r
      if(++this.head===size)this.head=0
      this.recorded=min(this.recorded+1,size-1)
      if(mode===6&&(this.left-=this.beatStep)<=1e-10){
        this.frozen=min(this.recorded,round(unit/this.beatStep))
        this.saved=unit
        this.anchor=(this.head+size-this.frozen)%size
        this.elapsed=max(0,-this.left)
        this.left=0
        // The first wrap comes from the uninterrupted input. Ramp out
        // its final sample too, without changing the loop's length.
        if(mix>.0001){
          this.oldL=x;this.oldR=y;this.transition=1
        }
      }
    }
    if(this.transition>0){
      x+=(this.oldL-x)*this.transition;y+=(this.oldR-y)*this.transition
      this.transition=max(0,this.transition-this.edge)
    }
    this.l=x;this.r=y
  }
  // Post-fader sends. An echo can ring over a cut but a hidden deck never
  // enters the delay line. The dub removes low end on each pass.
  returns(l,r,playing){
    const type=this.send
    this.returnL=this.returnR=0
    if(type<0)return
    const engaged=this.mode===type
    const live=engaged&&playing&&this.wet>0
    if(live)this.tail=this.trail
    else if(this.tail>0)this.tail--
    else{this.send=-1;return}
    if(engaged)this.returnMix+=this.smooth*(this.wet-this.returnMix)
    const mix=this.returnMix*min(1,this.tail/(this.rate*.04))
    const sl=live?l:0,sr=live?r:0
    if(type===2){
      this.space.process(sl,sr,this.decay)
      this.returnL=mix*this.space.l;this.returnR=mix*this.space.r
      return
    }
    const size=this.size,w=this.at*2,s=this.line
    let a=0,b=0
    for(let t=this.shift>0?1:0;t>=0;t--){
      const lag=t?this.previous:this.delay
      if(this.count<floor(lag))continue
      const p=(size+this.at-lag)%size,i=floor(p),f=p-i
      const j=i*2,k=i+1===size?0:j+2,weight=t?this.shift:1-this.shift
      const past=this.count>=ceil(lag)
      a+=weight*((past?s[j]:0)*(1-f)+s[k]*f)
      b+=weight*((past?s[j+1]:0)*(1-f)+s[k+1]*f)
    }
    this.shift=max(0,this.shift-this.edge*.42)
    if(type===1){
      this.lpL+=this.lowPass*(a-this.lpL);this.lpR+=this.lowPass*(b-this.lpR)
      this.hpL+=this.highPass*(this.lpL-this.hpL);this.hpR+=this.highPass*(this.lpR-this.hpR)
      a=this.lpL-this.hpL;b=this.lpR-this.hpR
      a/=1+.31*abs(a);b/=1+.31*abs(b)
      // Throw the first repeat to the left, even for a mono input.
      // Cross-feed only the filtered signal. Each pass gets darker and
      // leaves the floor's low end free for the incoming bassline.
      s[w]=.73*sl+.48*sr+b*this.decay
      s[w+1]=.24*sr+a*this.decay
    }else{
      s[w]=sl+a*this.decay;s[w+1]=sr+b*this.decay
    }
    if(++this.at===size)this.at=0
    this.count=min(this.count+1,size)
    this.returnL=mix*a*.87;this.returnR=mix*b*.87
  }
}
