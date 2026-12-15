import {scoreLines,mixAt,compareBars} from './choice-music.js'
import {boothFeed} from './console.js'
import {measure} from './meter.js'
import {byPair} from './pair-music.js'

function bus(ac,target,value=1){
  const g=ac.createGain()
  g.gain.value=value;g.connect(target)
  return g
}
function level(g,value,t=g.context.currentTime){
  g.gain.cancelScheduledValues(t)
  g.gain.setTargetAtTime(value,t,.006)
}

export class ChoicePlayer{
  constructor(request,gain){
    this.r=request;this.ac=new AudioContext();this.bpm=byPair[request.pair].bpm
    const ac=this.ac
    this.out=bus(ac,ac.destination,gain**1.5)
    this.monitor=bus(ac,this.out);this.floor=bus(ac,this.monitor,.62)
    // Private auditions never feed the meter that moves the dancers.
    this.meter=measure(ac,this.floor)
    this.mode='loading';this.closed=false;this.paused=false
  }
  async load(){
    const ac=this.ac
    const task=new Promise((resolve,reject)=>{
      const w=this.worker=new Worker(new URL('./choice-worker.js',import.meta.url),{type:'module'})
      this.cancel=()=>reject(new Error('Closed'))
      w.onmessage=({data})=>data.error?reject(new Error(data.error)):resolve(data)
      w.onerror=()=>reject(new Error('The tracks could not be prepared.'))
      w.postMessage(this.r.key)
    })
    const [wave]=await Promise.all([task,ac.resume()])
    this.worker.terminate();this.worker=null;this.cancel=null
    if(this.closed)return
    this.wave=wave
    this.buffers=wave.versions.map(([l,r])=>{
      const buf=ac.createBuffer(2,wave.frames,wave.rate)
      buf.copyToChannel(l,0);buf.copyToChannel(r,1)
      return buf
    })
    this.room()
  }
  get step(){return 60/this.bpm}
  play(which,i,offset=0,time=this.ac.currentTime+.029){
    const ac=this.ac
    this.hush(which,time-.023)
    const src=ac.createBufferSource()
    src.buffer=this.buffers[i];src.loop=i===3
    src.playbackRate.value=src.buffer.duration/(32*this.step)
    const fade=bus(ac,which==='cue'?this.out:this.floor,0)
    src.connect(fade)
    level(fade,which==='cue'?.62:1,time)
    src.onended=()=>{src.disconnect();fade.disconnect()}
    src.start(time,offset*src.buffer.duration/32)
    this[which]={src,fade,i,start:time-offset*this.step}
    return time
  }
  hush(which,at=this.ac.currentTime){
    const voice=this[which]
    if(!voice)return
    level(voice.fade,0,at);voice.src.stop(at+.029)
    this[which]=null
  }
  room(){
    this.hush('clip');this.hush('cue');level(this.monitor,1)
    this.mode='room';this.start=this.play('deck',3)
    this.epoch=this.start;this.paths=scoreLines(this.r);this.events=[]
    this.meter.reset()
  }
  preview(i,offset=0){
    if(this.mode!=='room')return
    level(this.monitor,0)
    this.play('cue',i,offset)
  }
  release(){
    this.hush('cue');level(this.monitor,1)
  }
  commit(i){
    this.release()
    const bar=4*this.step,now=this.ac.currentTime
    const when=this.epoch+Math.ceil((now+.12-this.epoch)/bar)*bar
    this.start=this.play('deck',i,0,when)
    this.newRun=true
    const mix=this.r.takes[i]
    this.paths=scoreLines(this.r,mix)
    this.events=mix.cues.map(([b,kind])=>({b,kind,t:b*this.step,strength:.98}))
    this.mode='live'
  }
  volume(value){level(this.out,value**1.5)}
  get cursor(){
    const voice=this.cue||this.deck
    return voice?Math.min(32,Math.max(0,(this.ac.currentTime-voice.start)/this.step)):0
  }
  frame(dt){
    const t=this.ac.currentTime-(this.start||0),beat=Math.max(0,t/this.step)
    const elapsed=Math.max(0,this.ac.currentTime-(this.epoch??this.ac.currentTime))
    const on=this.mode==='room'||this.mode==='live'
    if(this.cue&&this.cursor>=32)this.release()
    const muted=!on||this.paused
    const s=muted?{energy:0,pulse:false,lost:true}:this.meter.read(elapsed,dt)
    s.bpm=this.bpm
    const events=[]
    if(on){
      const v=mixAt(this.paths,beat),x=v[4]+v[5]+v[6]+v[7],a=v[0]+v[1]+v[2]+v[3]
      s.board=boothFeed(x/Math.max(.01,x+a),v[1]>.5,v[5]>.5)
      if(!muted)while(this.events.length&&this.events[0].b<=beat)events.push(this.events.shift())
    }
    const start=this.newRun&&t>=0
    if(start)this.newRun=false
    return {s,events,c:{a:elapsed/this.step},bpm:this.bpm,paused:muted,start,beat,t,done:this.mode==='live'&&beat>=32}
  }
  pause(value){
    if(this.closed||this.mode==='loading'||this.paused===value)return
    this.paused=value
    if(value)this.ac.suspend().catch(()=>{})
    else this.ac.resume().catch(()=>{})
  }
  listenBack(i,j,bar){
    this.hush('clip')
    const ac=this.ac,[l,r]=compareBars(this.wave,i,j,bar)
    const src=ac.createBufferSource(),fade=bus(ac,this.out,.62)
    src.buffer=ac.createBuffer(2,l.length,this.wave.rate)
    src.buffer.copyToChannel(l,0);src.buffer.copyToChannel(r,1)
    src.connect(fade)
    const start=ac.currentTime+.028
    this.clip={src,fade,start,bar}
    src.onended=()=>{src.disconnect();fade.disconnect();if(this.clip?.src===src)this.clip=null}
    src.start(start)
  }
  close(){
    if(this.closed)return
    this.closed=true
    this.worker?.terminate();this.cancel?.()
    this.hush('cue');this.hush('deck');this.hush('clip')
    this.buffers=null;this.wave=null
    this.ac.close().catch(()=>{})
  }
}
