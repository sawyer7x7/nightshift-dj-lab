import {playExample,showExample} from './mix-example.js'
import {beatsInLoop,pairRequest} from './pair-music.js'
import {measure} from './meter.js'
import {equalPower} from './layers.js'

export function preparePair(id,side,signal){
  return new Promise((resolve,reject)=>{
    const work=new Worker(new URL('./pair-worker.js',import.meta.url),{type:'module'})
    const end=(error,data)=>{
      work.terminate()
      signal?.removeEventListener('abort',abort)
      if(error)reject(new Error(error));else resolve(data)
    }
    const abort=()=>end('Cancelled.')
    if(signal?.aborted){abort();return}
    signal?.addEventListener('abort',abort,{once:true})
    work.onmessage=({data})=>end(data.error,data)
    work.onerror=()=>end('The practice tracks could not be prepared.')
    work.postMessage(typeof id==='string'?{id,side}:{...pairRequest(id),side})
  })
}
function bus(ac,destination,value=1){
  const g=ac.createGain();g.gain.value=value
  if(destination)g.connect(destination)
  return g
}
function gate(g,ac,value){g.gain.setTargetAtTime(value,ac.currentTime,.008)}
export class PairPlayer{
  constructor(session,volume){
    this.session=session
    this.ac=new AudioContext()
    this.job=new AbortController()
    this.output=bus(this.ac,this.ac.destination,volume**1.5)
  }
  async play(){
    const {ac,output,session}=this
    const [,{decks}]=await Promise.all([ac.resume(),preparePair(session.pair,null,this.job.signal)])
    if(this.job.signal.aborted)return
    this.masterOutput=bus(ac,output,session.monitor==='master'?1:0)
    this.monitor=bus(ac,output,session.monitor==='both'?.295:0)
    this.master=bus(ac,this.masterOutput,.51)
    this.meter=measure(ac,this.master)
    this.decks=decks.map((deck,i)=>{
      const main=bus(ac,this.master,1-i)
      const lanes=deck.lanes.map(([left,right],k)=>{
        const buffer=ac.createBuffer(2,deck.frames,deck.rate)
        buffer.copyToChannel(left,0);buffer.copyToChannel(right,1)
        return {buffer,stem:bus(ac,main,+session.gates[i][k])}
      })
      return {lanes,main,trace:deck.trace}
    })
    if(session.mode==='example'){playExample(this);return}
    this.start=ac.currentTime+.075
    this.spin(0,this.start);this.spin(1,this.start)
    this.route()
  }
  get t(){return Math.max(this.exampleAnchor||0,this.ac.currentTime-this.start)}
  ratio(i){
    const bpm=i?this.session.speed*this.session.ratio:this.session.bpm
    return bpm*this.decks[i].lanes[0].buffer.duration/(60*beatsInLoop)
  }
  spin(i,when=this.ac.currentTime+.012){
    const {ac}=this,deck=this.decks[i],state=this.session.clock(when-this.start)
    for(const lane of deck.lanes){
      if(lane.generator){
        gate(lane.fade,ac,0);lane.generator.stop(when+.021)
      }
      lane.fade=bus(ac,lane.stem,0);lane.fade.connect(this.monitor)
      lane.fade.gain.setTargetAtTime(1,when,.006)
      const source=lane.generator=ac.createBufferSource()
      source.buffer=lane.buffer;source.loop=true;source.playbackRate.value=this.ratio(i)
      const pos=(i?state.b:state.a)/beatsInLoop
      source.connect(lane.fade);source.start(when,(pos-Math.floor(pos))*source.buffer.duration)
      const fade=lane.fade
      source.onended=()=>{source.disconnect();fade.disconnect()}
    }
  }
  speed(value,help=false){
    this.session.rate(this.t,value,help)
    for(const lane of this.decks[1].lanes)lane.generator.playbackRate.setValueAtTime(this.ratio(1),this.ac.currentTime)
  }
  nudge(amount){
    if(amount==='align')this.session.align(this.t)
    else this.session.nudge(this.t,amount)
    this.spin(1,Math.max(this.start,this.ac.currentTime+.012))
  }
  volume(v){gate(this.output,this.ac,v**1.5)}
  route(){
    const {ac,session}=this
    gate(this.masterOutput,ac,session.monitor==='master'?1:0)
    gate(this.monitor,ac,session.monitor==='both'?.295:0)
    const levels=equalPower(session.x)
    this.decks.forEach((deck,i)=>{
      gate(deck.main,ac,levels[i])
      deck.lanes.forEach(({stem},k)=>{
        stem.gain.cancelScheduledValues(ac.currentTime)
        gate(stem,ac,+session.gates[i][k])
        if(k===1&&session.nextTrade!=null){
          stem.gain.setTargetAtTime(+(session.onB?i===0:i===1),Math.max(ac.currentTime,session.nextTrade+this.start),.004)
        }
      })
    })
  }
  read(dt){
    const t=this.t,session=this.session
    const c=session.mode==='example'?showExample(session,t,session.at):session.tick(t),s=this.meter.read(t,dt)
    s.bpm=session.bpm
    const events=session.drain()
    return {t,c,s,events}
  }
  close(){
    this.job.abort()
    if(this.ac.state!=='closed')this.ac.close().catch(()=>{})
    this.decks=null
  }
}
