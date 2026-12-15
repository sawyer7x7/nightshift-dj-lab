import {groove} from './groove.js'
import {equalPower} from './layers.js'
import {starts} from './lineups.js'

export function printGuest(key,short,file=false,signal){
  return new Promise((resolve,reject)=>{
    const job=new Worker(new URL('./press-worker.js',import.meta.url),{type:'module'})
    const finish=(error,result)=>{
      job.terminate()
      signal?.removeEventListener('abort',stop)
      if(error)reject(Error(error));else resolve(result)
    }
    const stop=()=>finish('Guest mix cancelled.')
    if(signal?.aborted){stop();return}
    signal?.addEventListener('abort',stop,{once:true})
    job.onmessage=({data})=>finish(data.error,data)
    job.onerror=()=>finish('Guest audio could not be prepared. Retry from the local launcher.')
    job.postMessage({key,short,file})
  })
}

// The pressed masters average −13 dBFS RMS, the deck synth −22 dBFS.
const guestTrim=.36
const clamp=x=>Math.min(1,Math.max(0,x))
export class GuestBooth{
  constructor(ac,destination,game,print){
    this.ac=ac;this.game=game;this.step=60/print.bpm
    this.startBeat=print.short?starts[2]:0
    this.buffer=ac.createBuffer(2,print.frames,print.rate)
    this.buffer.copyToChannel(print.left,0);this.buffer.copyToChannel(print.right,1)
    this.loopStart=print.loopStart/print.rate;this.loopEnd=print.loopEnd/print.rate
    this.mix=[0,1].map(i=>{
      const eq=ac.createBiquadFilter(),level=ac.createGain()
      eq.type='lowshelf';eq.frequency.value=169;eq.gain.value=i?-23:0
      level.gain.value=i?0:guestTrim;eq.connect(level).connect(destination)
      return {eq,level}
    })
    this.share=0;this.lowAt=null;this.enter=null;this.endBeat=null
    this.start(this.startBeat)
  }
  get beat(){return Math.max(this.initial,(this.ac.currentTime-this.zero)/this.step)}
  at(beat){return this.zero+beat*this.step}
  get origin(){return this.endBeat==null?Infinity:this.at(this.endBeat)}
  get state(){
    const beat=this.beat
    return {beat,share:this.enter!=null&&beat>=this.enter?this.share:0,displayShare:this.share,lowAt:this.lowAt,done:beat>=this.endBeat&&this.endBeat!=null,
      enter:this.enter,end:this.endBeat,auto:!!this.auto,swapped:this.lowAt!=null&&this.lowAt<=beat}
  }
  start(initial){
    const ac=this.ac,at=ac.currentTime+.065
    if(this.wave){
      this.bus.gain.setTargetAtTime(0,ac.currentTime+.015,.009)
      this.wave.stop(at)
    }
    this.initial=initial;this.zero=at-initial*this.step
    this.wave=ac.createBufferSource();this.wave.buffer=this.buffer
    this.wave.loop=true;this.wave.loopStart=this.loopStart;this.wave.loopEnd=this.loopEnd
    this.bus=ac.createGain();this.wave.connect(this.bus).connect(this.mix[0].eq)
    this.wave.start(at,(initial-this.startBeat)*this.step)
  }
  launch(b){
    if(this.enter!==null)return
    this.enter=b
    const g=this.game
    this.intro=groove(this.ac,this.mix[1].eq,this.at(b),{preview:true,events:[],record:g.record,bpm:g.bpm,shift:g.shift,single:g.single,guestArtist:g.guestArtist})
  }
  trade(b){
    if(this.lowAt!==null)return
    this.lowAt=b
    const t=this.at(b)
    for(const [i,{eq}] of this.mix.entries()){
      eq.gain.setValueAtTime(i?-23:0,t-.022)
      eq.gain.linearRampToValueAtTime(i?0:-23,t+.013)
    }
  }
  finish(b){
    if(this.endBeat!==null)return
    this.endBeat=b
    this.main=groove(this.ac,this.mix[1].eq,this.at(b),this.game)
    this.wave.stop(this.at(b)+.06)
  }
  fade(x,time){
    const [a,b]=equalPower(x)
    this.share=x
    for(const [i,{level}] of this.mix.entries()){
      const gain=i?b:a*guestTrim
      level.gain.setTargetAtTime(gain,time,.013)
    }
  }
  control(type,value){
    const beat=this.beat
    if(beat<starts[2]){
      if(type==='skip')this.start(starts[2])
      return
    }
    if(this.endBeat!==null||type==='skip')return
    const next=Math.ceil((beat+.22)/4)*4
    this.launch(next)
    const entry=Math.max(this.enter,Math.ceil(beat+.2))
    if(type==='blend'){
      this.auto={start:next,from:this.share,beats:32}
      this.trade(next+16);this.finish(next+32)
    }else if(type==='cut'||type==='fade'&&value>=.999){
      this.trade(next);this.finish(next)
      this.auto={start:next-.065,from:this.share,beats:.065}
    }else if(type==='swap'){
      this.trade(entry)
      if(this.share<.47)this.fade(.56,this.at(entry))
    }else if(type==='fade'||type==='start'){
      const x=type==='fade'?clamp(value):Math.max(.28,this.share)
      const t=Math.max(this.ac.currentTime,this.at(this.enter))
      for(const {level} of this.mix)level.gain.cancelScheduledValues(t)
      this.fade(x,t)
    }
    this.tick()
  }
  tick(){
    const {ac,auto}=this,t=ac.currentTime,until=t+.088
    if(this.intro)this.intro(Math.min(this.origin,until))
    if(this.main)this.main(until)
    if(auto&&this.beat>=auto.start-.12){
      const v=clamp((this.beat+.025-auto.start)/auto.beats)
      if(v>0&&this.share<1)this.fade(auto.from+(1-auto.from)*v,Math.max(t,this.at(auto.start)))
      if(until>=this.origin){
        for(const [i,{level}] of this.mix.entries()){
          level.gain.cancelScheduledValues(this.origin-.014)
          level.gain.setTargetAtTime(i,this.origin-.014,.004)
        }
        this.share=1;this.auto=null
      }
    }
  }
}
