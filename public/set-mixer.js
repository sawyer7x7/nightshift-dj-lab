import {makeTrace,takeTrace} from './run-trace.js'
// The audio clock owns both record positions, every gate and the fader.
// The screen receives summaries only. Monitor selection cannot reach the
// master analyser or the stereo recorder. Times are in seconds.
const {min,max,abs,cos,sin,PI,exp,floor,round}=Math
const limit=(x,a=0,b=1)=>min(b,max(a,x))
const curve=x=>x*x*(3-2*x)
const gain=(side,x)=>cos((side?1-x:x)*PI*.5)
const peak=x=>x<-.84?-.84-.155*Math.tanh((-x-.84)/.155):x>.84?.84+.155*Math.tanh((x-.84)/.155):x
const read=(a,i,f)=>a[i]+(a[i+1]-a[i])*f
const unit=b=>b-floor(b)
export function deckPosition(s,dt){
  if(dt<=s.seconds)return s.cue+dt*s.speed
  const t=dt-s.seconds
  if(t>=s.ramp)return s.cue+s.used+s.rampSource+t-s.ramp
  return s.cue+s.used+t*(s.speed+.5*t*(1-s.speed)/s.ramp)
}
function rateAt(s,dt){
  if(dt<s.seconds)return s.speed
  return dt<s.seconds+s.ramp?s.speed+(1-s.speed)*(dt-s.seconds)/s.ramp:1
}
const rowFor=s=>({j:s.j,on:null,trade:null,clean:null,start:null,phase:0,stack:0,thin:0,dual:0,loop:0,manual:0,levelSet:false,lowSet:false,secure:0,carry:null,earlyLow:null,nudges:0,match:0,cue:0})
class Lane{
  constructor(s,method,rate){
    this.s=s;this.side=s.j%2
    this.start=s.j===0||!method?s.at:Infinity
    this.matched=s.j===0||method<2
    this.enabled=false
    this.manualRate=1
    this.pos=s.cue;this.bpm=s.bpm
    this.low=this.lowAim=!s.j?1:0
    this.hook=this.hookAim=1
    this.roll=0
    this.offset=0;this.bendBy=0;this.bendAt=-1;this.bendTime=1
    this.fadeAt=-1;this.previous=-1;this.wasRate=1
    this.hookPower=0;this.evidence=1-exp(-1/(rate*.045))
    this.lb=0;this.rb=0;this.preL=0;this.preR=0
    this.l=0;this.r=0;this.power=0;this.onAir=false;this.signalAt=-1
    this.p=1-exp(-1/(rate*.006))
    this.filter=1-exp(-2*PI*169/rate)
  }
  position(t){
    if(t<this.start)return this.s.cue
    return (this.matched?deckPosition(this.s,t-this.start):this.s.cue+(t-this.start)*this.manualRate)+this.offset
  }
  rate(t){return this.matched?rateAt(this.s,t-this.start):this.manualRate}
  // Bend the running deck across the requested fraction of a beat. A single
  // nudge has no phase discontinuity, even in the middle of a loud bass note.
  actual(t){
    if(!this.bendBy)return this.position(t)
    const v=limit((t-this.bendAt)/this.bendTime)
    return this.position(t)+this.bendBy*(1-curve(v))
  }
  nudge(t,change){
    const was=this.actual(t)
    this.offset+=change;this.bendAt=t
    this.bendBy=was-this.position(t);this.bendTime=max(.14,abs(this.bendBy)*5)
  }
  seek(t){
    this.previous=this.enabled?this.actual(t):-1
    this.wasRate=this.rate(t)
    this.fadeAt=t;this.bendBy=0
  }
  audition(t,data){
    if(t>=this.start){this.preL=this.l;this.preR=this.r;return}
    // This raw four-bar cue never changes the deck filters or main samples,
    // including the short fade if an early start is put back on its cue.
    const s=this.s,loop=min(16*60/(s.bpm||120),s.stop-s.cue)
    const where=unit((t-s.at)*this.rate(t)/loop)*loop
    const phase=(s.cue+where)*data.rate,j=floor(phase),f=phase-j
    if(j<0||j+1>=data.left.length){this.preL=this.preR=0;return}
    const env=limit(min(where,loop-where)/.005)
    this.preL=read(data.left,j,f)*env;this.preR=read(data.right,j,f)*env
  }
  step(t,data,rolling){
    const s=this.s,run=t>=this.start
    const u=run?t-this.start:0
    const head=run?this.actual(t):s.cue
    this.pos=head;this.bpm=s.bpm*this.rate(t)
    this.enabled=!!(data&&run&&t<s.end&&head<s.stop&&head>=0)
    this.low+=(this.lowAim-this.low)*this.p
    this.hook+=(this.hookAim-this.hook)*this.p
    this.roll+=((rolling?1:0)-this.roll)*this.p
    this.l=this.r=0
    const on=this.enabled,morph=t-this.fadeAt<.012
    if(!on&&!morph||!data)return
    const rate=data.rate,position=head
    const index=position*rate,i=floor(index),f=index-i
    const valid=i>=0&&i+1<data.left.length
    let l=valid?read(data.left,i,f):0,r=valid?read(data.right,i,f):0
    if(valid&&on&&data.hook){
      const hl=read(data.hook[0],i,f),hr=read(data.hook[1],i,f)
      this.hookPower+=(.5*(hl*hl+hr*hr)-this.hookPower)*this.evidence
      const keep=this.hook*(1-this.roll)
      l-=hl*(1-keep);r-=hr*(1-keep)
    }
    if(morph){
      const age=t-this.fadeAt,fade=curve(limit(age/.012))
      const old=(this.previous+this.wasRate*age)*rate,k=floor(old)
      l=on?l*fade:0;r=on?r*fade:0
      if(k>=0&&k+1<data.left.length){
        const mute=data.hook?1-this.hook*(1-this.roll):0
        l+=(read(data.left,k,old-k)-(mute?mute*read(data.hook[0],k,old-k):0))*(1-fade)
        r+=(read(data.right,k,old-k)-(mute?mute*read(data.hook[1],k,old-k):0))*(1-fade)
      }
    }
    this.lb+=this.filter*(l-this.lb);this.rb+=this.filter*(r-this.rb)
    const bass=(1-this.low)*.96
    this.l=l-this.lb*bass;this.r=r-this.rb*bass
    const env=!run&&morph?1:limit(min(u/.005,(s.end-t)/.006,(s.stop-position)/.006))
    this.l*=env;this.r*=env
  }
  detect(t,x){
    // A clipped kick can be followed by space on a perfectly open deck.
    // Hold its evidence just under one beat. Closing the fader always wins.
    if(!this.enabled||gain(this.side,x)<=.015){this.signalAt=-1;this.onAir=false;return}
    if(this.power>.000012)this.signalAt=t
    this.onAir=t-this.signalAt<min(.46,52/(this.bpm||120))
  }
  state(t){
    return {j:this.s.j,onAir:this.onAir&&this.enabled,playing:this.enabled,pending:t<this.start,side:this.side,pos:this.pos,tempo:this.bpm,low:!!this.lowAim,hook:!!this.hookAim,matched:this.matched,
      hookLevel:Math.sqrt(this.hookPower),offset:this.offset,start:Number.isFinite(this.start)?this.start:null,speed:this.rate(t),level:Math.sqrt(this.power),left:max(0,this.s.end-t)}
  }
}
export class SetMixer{
  constructor(script,rate){
    this.score=script;this.rate=rate;this.steps=script.steps
    this.lanes=this.steps.map(s=>new Lane(s,script.method,rate))
    this.tapes=new Map();this.out=0;this.frame=0;this.frames=round(script.duration*rate)
    this.rows=this.steps.slice(1).map(rowFor)
    this.traces=this.steps.slice(1).map((s,j)=>makeTrace(this.steps[j],s,script.duration))
    this.x=this.to=0;this.monitor=0;this.preview=0;this.full=1
    this.smooth=1-exp(-1/(rate*.008))
    this.meter=1-exp(-1/(rate*.021))
    this.loopPower=0;this.loopFilter=1-exp(-1/(rate*.075))
    this.ready=false;this.stopped=false;this.waiting=-1;this.hold=false;this.resume=0
    this.clearFX()
  }
  get time(){return this.frame/this.rate}
  get first(){return this.lanes[this.out]}
  get next(){return this.lanes[this.out+1]}
  get row(){return this.rows[this.out]}
  clearFX(){this.roll=false;this.loopAt=Infinity;this.glide=null;this.armed=false;this.autoLow=null;this.monitor=0}
  load(j,data){
    const s=this.steps[j]
    if(!s||!data||!data.rate||!data.left?.length||data.left.length!==data.right?.length||data.left.length/data.rate<s.stop-.06)throw Error('Track length changed. Attach it again or shorten the cue.')
    if(data.hook&&data.hook.some(x=>x.length!==data.left.length))throw Error('Incomplete hook layer.')
    if(j>=this.out)this.tapes.set(j,data)
  }
  command(kind,v){
    const t=this.time,a=this.first,b=this.next,row=this.row
    if(this.stopped)return false
    if(kind==='stop'){this.stopped=true;return true}
    if(kind==='go'){this.ready=true;this.hold=false;return true}
    if(kind==='hold'&&!this.score.paid){this.hold=!this.hold;this.resume=0;return true}
    if(!this.ready||this.waiting>=0||!a)return false
    const stamp=()=>{
      if(!row)return
      row.manual++
      if(kind==='x'||kind==='ride'||kind==='cut')row.levelSet=true
      if(kind==='low'||kind==='trade'||kind==='cut')row.lowSet=true
    }
    if(kind==='x'&&Number.isFinite(v)){this.glide=null;this.to=limit(v);stamp();return true}
    if(kind==='hear'&&[0,1,2].includes(v)){this.monitor=b?v:0;return true}
    if(kind==='low'||kind==='hook'){
      const ch=a.side===v?a:b?.side===v?b:null
      if(!ch)return false
      if(kind==='low')ch.lowAim=1-ch.lowAim
      else{
        if(!this.tapes.get(ch.s.j)?.hook)return false
        ch.hookAim=1-ch.hookAim
      }
      stamp();return true
    }
    if(kind==='rescue'){
      this.clearFX();this.to=a.side;a.lowAim=a.hookAim=1
      const saved=this.rows[this.out-1]
      if(saved&&saved.clean==null){saved.lowSet=false;saved.levelSet=false}
      if(!a.enabled){a.seek(t);a.start=a.s.at;a.offset=0;a.matched=true}
      if(b)b.lowAim=0
      return true
    }
    if(!b)return false
    const s=b.s,enter=s.at
    if(kind==='fire'){
      if(t<enter-16*60/(a.bpm||120)-.022||t>=b.start)return false
      b.start=t;stamp();return true
    }
    if(kind==='sync'){
      if(!s.seconds)return false
      b.seek(t);b.matched=true;b.offset=0
      if(t>=enter)b.start=enter
      else if(t>=b.start)b.start=enter
      row.match++;return true
    }
    if(kind==='pitch'&&Number.isFinite(v)){
      const pos=b.position(t)
      b.matched=false;b.manualRate=limit(v,.82,1.18)
      if(t>=b.start)b.offset=pos-s.cue-(t-b.start)*b.manualRate
      stamp();return true
    }
    if(kind==='nudge'&&Number.isFinite(v)){
      if(t<b.start)return false
      const space=60/(b.s.bpm||120)
      b.nudge(t,limit(v,-.25,.25)*space)
      row.nudges++;return true
    }
    if(kind==='ride'){
      if(!s.seconds)return false
      if(this.glide)this.glide=null
      else this.glide={start:max(t,enter),end:max(t+.24,a.s.end),from:this.x,to:b.side}
      stamp();return true
    }
    if(kind==='roll'){
      if(!this.tapes.get(a.s.j)?.hook||!s.seconds)return false
      if(this.roll){this.roll=false;b.hookAim=1}
      else{this.roll=true;this.loopAt=max(enter,t);b.hookAim=0}
      stamp();return true
    }
    if(kind==='trade'){
      if(!s.seconds)return false
      if(this.autoLow!=null)this.autoLow=null
      else if(t<enter-.03)this.autoLow=s.mid
      else this.swap(t)
      stamp();return true
    }
    if(kind==='cut'){
      if(t<enter-.055){
        this.armed=!this.armed;this.glide=null
        if(this.armed)b.start=enter
        else if(this.score.method&&t<b.start)b.start=Infinity
      }else this.cut(t)
      stamp();return true
    }
    return false
  }
  swap(t){
    const a=this.first,b=this.next
    if(a.lowAim||!b.lowAim){a.lowAim=0;b.lowAim=1;this.row.earlyLow=t}
    else{a.lowAim=1;b.lowAim=0;this.row.trade=null;this.row.earlyLow=null}
    this.autoLow=null
  }
  cut(t){
    const a=this.first,b=this.next
    if(t<b.start)b.start=t
    this.to=b.side;a.lowAim=0;b.lowAim=1
    if(this.roll)b.hookAim=1
    this.clearFX()
  }
  advance(){
    const b=this.next
    this.tapes.delete(this.out);this.loopPower=0
    this.out++
    if(this.roll)b.hookAim=1
    this.clearFX()
  }
  loop(t,a,b){
    const data=this.tapes.get(a.s.j)
    if(!data?.hook||!b||t<this.loopAt||a.roll<.0001)return
    const samples=round(16*60/(a.s.bpm||120)*data.rate)
    const cursor=(t-this.loopAt)*data.rate%samples
    const idx=data.hookAt+floor(cursor),r=cursor-floor(cursor)
    if(idx<0||idx+1>=data.left.length)return
    if(!Number.isFinite(cursor))return
    const env=limit(min(cursor/(data.rate*.007),(samples-cursor)/(data.rate*.012),(a.s.end-t)/.009))
    const power=.84*a.roll*env
    const l=power*read(data.hook[0],idx,r),right=power*read(data.hook[1],idx,r)
    this.dryL+=l;this.dryR+=right
    this.loopPower+=this.loopFilter*.5*(l*l+right*right)
  }
  // Per-frame evaluation ensures cuts and scheduled automations line up with
  // the audio samples even if the game paints once every few hundred ms.
  render(master,monitor){
    const length=master[0].length,dt=1/this.rate
    for(let i=0;i<length;i++){
      master[0][i]=master[1][i]=monitor[0][i]=monitor[1][i]=0
      if(!this.ready||this.stopped||this.hold)continue
      const t=this.time
      if(this.frame>=this.frames){this.stopped=true;continue}
      let a=this.first,b=this.next
      if(b&&t>=a.s.end){
        if(this.armed&&b.s.at<=t+dt)this.cut(t)
        this.advance();a=this.first;b=this.next
      }
      const data=this.tapes.get(a.s.j),incoming=b&&this.tapes.get(b.s.j)
      if(!data||b&&!incoming&&t>=min(b.s.at,b.start)-.24){
        this.waiting=!data?a.s.j:b.s.j;this.resume=0;continue
      }
      this.waiting=-1
      if(this.armed&&t>=b.s.at)this.cut(t)
      if(this.autoLow!=null&&t>=this.autoLow)this.swap(t)
      const g=this.glide
      if(g&&t>=g.start){
        this.to=g.from+(g.to-g.from)*curve(limit((t-g.start)/(g.end-g.start)))
        if(t>=g.end)this.glide=null
      }
      this.x+=(this.to-this.x)*this.smooth
      const preview=!!(this.monitor&&b&&incoming)
      a.step(t,data,this.roll&&t>=this.loopAt)
      if(b)b.step(t,incoming,false)
      const x=gain(a.side,this.x),y=b&&(b.enabled||t-b.fadeAt<.012)?gain(b.side,this.x):0
      const al=a.l*x,ar=a.r*x,bl=b?b.l*y:0,br=b?b.r*y:0
      this.dryL=al+bl;this.dryR=ar+br
      this.loopPower*=1-this.loopFilter
      if(this.roll||a.roll>.0001)this.loop(t,a,b)
      const trim=.87*min(1,this.resume/.006,(this.frames-this.frame)/(.008*this.rate))
      this.resume+=dt
      const ml=master[0][i]=peak(this.dryL*trim),mr=master[1][i]=peak(this.dryR*trim)
      this.preview+=(Number(preview)-this.preview)*this.smooth
      this.full+=(Number(this.monitor!==2)-this.full)*this.smooth
      const f=this.full
      if(incoming&&this.preview>.00001)b.audition(t,incoming)
      const l=b?(b.preL+a.l*f)*(.82-.34*f):0,r=b?(b.preR+a.r*f)*(.82-.34*f):0
      monitor[0][i]=ml*(1-this.preview)+peak(l)*this.preview
      monitor[1][i]=mr*(1-this.preview)+peak(r)*this.preview
      a.power+=(.5*(al*al+ar*ar)-a.power)*this.meter
      if(b)b.power+=(.5*(bl*bl+br*br)-b.power)*this.meter
      if((this.frame&31)===0)this.check(a,b,t,dt*32)
      this.frame++
    }
    if(this.frame>=this.frames)this.stopped=true
  }
  settle(q,deck,t,dt,active,stillMixing){
    const stable=active&&abs(this.x-deck.side)<.091&&deck.low>.89
    if(!stable){
      q.secure=0
      if(stillMixing&&(!deck.lowAim||abs(this.x-deck.side)>.13))q.clean=null
      return
    }
    q.secure+=dt
    if(q.secure>=.35&&q.clean==null)q.clean=t-q.secure+dt
  }
  check(a,b,t,dt){
    a.detect(t,this.x);if(b)b.detect(t,this.x)
    const landed=this.rows[this.out-1]
    if(landed)takeTrace(this.traces[this.out-1],t,this.x,null,a,false,null)
    if(landed&&landed.clean==null)this.settle(landed,a,t,dt,a.onAir,false)
    if(landed&&a.onAir){
      if(landed.on==null)landed.on=t
      if(landed.start==null)landed.start=a.start
    }
    if(!b)return
    const q=this.row
    if(t>=b.start&&q.start==null)q.start=b.start
    if(this.monitor)q.cue+=dt
    const coming=b.onAir,both=a.onAir&&coming
    let phase=null
    if(both&&a.bpm&&b.bpm&&b.s.seconds){
      const expected=deckPosition(b.s,t-b.s.at),oldGrid=deckPosition(a.s,t-a.s.at)
      const delta=((b.pos-expected)*b.s.bpm*b.s.f-(a.pos-oldGrid)*a.s.bpm)/60
      phase=delta-round(delta);q.phase=max(q.phase,abs(phase))
    }
    takeTrace(this.traces[this.out],t,this.x,a,b,this.roll&&t>=this.loopAt&&this.loopPower>.000002,phase)
    if(t<this.loopAt&&t<b.start)return
    this.settle(q,b,t,dt,coming,true)
    if(coming){
      if(q.on==null)q.on=t
      if(b.low>.82&&a.low<.15&&q.trade==null&&both)q.trade=q.earlyLow!=null&&t-q.earlyLow<.028?q.earlyLow:t
      if(this.roll&&t>=this.loopAt&&this.loopPower>.000002){
        if(q.carry==null)q.carry=t
        q.loop+=dt
      }
    }
    if(!both)return
    q.dual+=dt
    if(a.low>.65&&b.low>.65)q.stack+=dt
    if(a.low<.18&&b.low<.18)q.thin+=dt

  }
  state(){
    const t=this.time
    return {t,out:this.out,first:this.first?.state(t),next:this.next?.state(t),x:this.x,to:this.to,monitor:this.monitor,armed:this.armed,queued:this.autoLow!=null,ride:!!this.glide,roll:this.roll,loopLevel:Math.sqrt(this.loopPower),
      waiting:this.waiting,ready:this.ready,hold:this.hold,ended:this.stopped,traces:this.stopped?this.traces:undefined,rows:this.rows.slice(0,this.out+1)}
  }
}
