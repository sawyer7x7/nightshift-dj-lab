// The clock must not run during setup. A single click, controller packet
// or silent open device is insufficient. Once started, gaps count normally.
export class SoundStart {
  constructor(){this.heard=0;this.running=false;this.manual=false}
  start(){this.manual=true}
  read(s,dt){
    if(this.running)return true
    const step=Math.max(0,Math.min(.12,dt))
    if(s?.lost)this.heard=0
    else if(s?.pulse&&s.level>.0025)this.heard+=step
    else this.heard=Math.max(0,this.heard-step*1.6)
    this.running=!s?.lost&&(this.manual||this.heard>=.48)
    return this.running
  }
  hint(seconds,src,signal){
    if(signal?.lost)return 'Input lost. Cancel and reconnect your music source in Inputs.'
    if(this.heard>0)return 'Checking the music level…'
    if(seconds<7)return 'Play the master when you’re ready. The clock starts on sustained sound.'
    if(src==='window')return 'Still quiet. If you’re playing through ASIO, try a clean master feed under Live input.'
    return 'Still quiet. Check your master feed and channel routing in Inputs.'
  }
}
