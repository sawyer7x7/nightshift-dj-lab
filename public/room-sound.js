import {AnswerGate,clapBack} from './answer.js'
import {cheersRate} from './cheers.js'
const {min,max}=Math
const sizeOf=[.02,.46,.56,.5,1,.19,.73,.82]
const clap=new Set(['blend','melody','drums','transition','swap'])
const cheer=new Set(['peak','mashup','vocal','return'])

export class ResponseGate{
  next=0
  step(t,playing,events,stats){
    if(!playing){this.event=null;return}
    for(const e of events){
      if(['break','dip','gap'].includes(e.kind))this.event=null
      if(t<this.next||!(clap.has(e.kind)||cheer.has(e.kind)))continue
      const strength=e.strength??1
      if(strength<.43)continue
      if(!this.event||this.event.strength<strength)this.event={kind:e.kind,at:t,strength}
    }
    const cue=this.event
    if(!cue||t-cue.at<.4)return
    const {total=0,moving=0,responding=0}=stats
    if(t-cue.at>1.65){this.event=null;return}
    if(total<4||moving/total<.14||responding<max(2,total*.049))return
    this.event=null
    const applause=clap.has(cue.kind)
    this.next=t+(applause?4.27:5.3)
    return {applause,power:min(1,.15+.22*moving/total+1.45*responding/total+.11*cue.strength)}
  }
}

// Only created for generated music. 'master' bypasses the analyzers,
// recorder, and the two-deck source. Muting closes the entire ambience bus.
export function crowdSound(ac,master,room,initial){
  const size=sizeOf[room]??.35
  const answers=new AnswerGate(),hands=[]
  const gate=new ResponseGate(),pools=[[],[]],cursor=[0,0]
  const value=ac.createGain()
  value.gain.value=0;value.connect(master)
  let worker,level=0,prepared=false,serial=0
  function adjust(amount){
    level=min(1,max(0,Number(amount)||0))
    value.gain.setTargetAtTime((.123+size*.057)*level**1.12,ac.currentTime,.025)
    if(!level){gate.event=null;return}
    if(prepared||!globalThis.Worker)return
    prepared=true
    try{
      worker=new Worker(new URL('./cheer-worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>{
        const channel=ac.createBuffer(2,data.left.length,cheersRate)
        channel.copyToChannel(data.left,0);channel.copyToChannel(data.right,1)
        pools[+data.clap].push(channel)
      }
      worker.postMessage({size,seed:1382+room*891})
    }catch{prepared=false}
  }
  adjust(initial)
  function sound(buffer,power,after,rate){
    const source=ac.createBufferSource(),gain=ac.createGain()
    source.buffer=buffer;source.playbackRate.value=rate
    gain.gain.value=power
    source.connect(gain).connect(value);source.start(ac.currentTime+after)
    source.onended=()=>{source.disconnect();gain.disconnect()}
  }
  function palms(){
    if(hands.length<3){
      const part=clapBack(654+room*23+hands.length*861,size)
      const buffer=ac.createBuffer(2,part[0].length,cheersRate)
      for(let i=0;i<2;i++)buffer.copyToChannel(part[i],i)
      hands.push(buffer)
      return buffer
    }
    return hands[serial++%hands.length]
  }
  function update(playing,events,stats,beat,bpm){
    if(!level)return
    const hit=playing&&answers.step(stats.call,stats.total,beat,bpm)
    if(hit){
      if(hit.clap)sound(palms(),hit.power,hit.delay,1)
      else if(ac.currentTime>=gate.next&&pools[0].length){
        gate.event=null;gate.next=ac.currentTime+4.1
        sound(pools[0][cursor[0]++%pools[0].length],hit.power*.78,hit.delay,1.04)
      }
    }
    const result=gate.step(ac.currentTime,playing,events,stats)
    if(!result)return
    const key=+result.applause
    const pool=pools[key].length?pools[key]:pools[0]
    if(!pool.length)return
    sound(pool[cursor[key]++%pool.length],result.power,0,.954+(serial++*37%11)*.01)
  }
  function close(){
    if(worker){worker.onmessage=null;worker.terminate()}
    value.disconnect()
  }
  return {adjust,update,close}
}
