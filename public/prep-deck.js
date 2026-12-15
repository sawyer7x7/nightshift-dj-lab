import {localSong} from './compare-player.js'
import {beginAt,cross,bound} from './prep-plan.js'

function analyze(data,rate,signal){
  return new Promise((resolve,reject)=>{
    const job=new Worker(new URL('./prep-worker.js',import.meta.url),{type:'module'})
    const finish=({error,...result})=>{
      signal.removeEventListener('abort',cancel)
      job.terminate()
      if(error)reject(Error(error));else resolve(result)
    }
    const cancel=()=>finish({error:'Track load cancelled.'})
    if(signal.aborted){cancel();return}
    signal.addEventListener('abort',cancel,{once:true})
    job.onmessage=e=>finish(e.data)
    job.onerror=()=>finish({error:'Couldn’t estimate a grid for this track.'})
    job.postMessage({data,rate},[data.buffer])
  })
}

export async function prepareTrack(file,index,bars,signal,known=0){
  if(file.size>160*1024*1024)throw Error('Use one track under 160 MB. For full sets choose Scan a set.')
  const {duration}=await localSong(file)
  if(duration>720||duration<5)throw Error('Choose a single track between 5 seconds and 12 minutes.')
  signal.throwIfAborted()
  const ac=new OfflineAudioContext(2,1,44100)
  let audio
  try{audio=await ac.decodeAudioData(await file.arrayBuffer())}
  catch{throw Error('The browser couldn’t decode this record. Try a stereo WAV or MP3.')}
  signal.throwIfAborted()
  if(audio.numberOfChannels>2||audio.duration>721)throw Error('Use a mono or stereo track up to 12 minutes long.')
  const l=audio.getChannelData(0),r=audio.getChannelData(audio.numberOfChannels-1)
  // Analysis data never leaves this tab. Leave the high-quality stereo data
  // on the main audio thread and transfer one small buffer to the worker.
  const low=new Float32Array(Math.floor(l.length/4))
  let sum=0,stereo=0
  for(let i=0;i<low.length;i++){
    const j=i*4
    const v=(l[j]+r[j]+l[j+1]+r[j+1]+l[j+2]+r[j+2]+l[j+3]+r[j+3])*.125
    low[i]=v;sum+=v*v;stereo+=l[j]*l[j]+r[j]*r[j]
  }
  const single=sum<stereo*.023
  if(single)for(let i=0;i<low.length;i++)low[i]=l[i*4]
  const info=await analyze(low,audio.sampleRate/4,signal)
  const track={...info,native:info.bpm,name:file.name.replace(/[\u0000-\u001f]/g,' ').slice(0,115),known,audio,single}
  if(known){track.bpm=known;track.anchor=0}
  track.cue=beginAt(track,index,bars)
  return track
}

const gain=(side,x)=>Math.max(0,Math.cos((side?1-x:x)*Math.PI*.5))
const shelf=(side,swap)=>side===Number(swap)?0:-27
export class PrepPlayer{
  constructor(update,end){
    this.update=update;this.end=end;this.ticket=0
  }
  get current(){return this.run?this.ac.currentTime-this.run.zero:0}
  get active(){return !!this.run}
  level(f){
    if(this.out)this.out.gain.setTargetAtTime(f,this.ac.currentTime,.012)
  }
  stop(){
    ++this.ticket
    cancelAnimationFrame(this.frame)
    const previous=this.run
    this.run=null
    if(!previous)return
    previous.bus.gain.cancelScheduledValues(this.ac.currentTime)
    previous.bus.gain.setTargetAtTime(0,this.ac.currentTime,.003)
    for(const d of previous.channels){
      d.source.onended=null
      try{d.source.stop(this.ac.currentTime+.019)}catch{}
    }
    setTimeout(()=>previous.bus.disconnect(),60)
  }
  dispose(){
    this.stop()
    if(this.ac){this.ac.close().catch(()=>{});this.ac=this.out=null}
  }
  control(x,swap){
    const run=this.run
    if(!run?.manual)return
    const t=bound(this.current,-run.before,run.end)
    const moves=run.moves
    if(moves.length>=6000)return
    const last=moves.at(-1)
    if(last&&t-last.t<.015&&last.swap===swap)moves.pop()
    moves.push({t,x,swap})
    for(const [i,d] of run.channels.entries()){
      d.fader.gain.setTargetAtTime(gain(i,x),this.ac.currentTime,.009)
      if(run.hasShelf)d.tone.gain.setTargetAtTime(shelf(i,swap),this.ac.currentTime,.009)
    }
    run.x=x;run.swap=swap
  }
  async play(decks,plan,method,level,moves=[]){
    this.stop()
    const id=this.ticket
    if(!this.ac){
      this.ac=new AudioContext()
      this.out=this.ac.createGain()
      this.out.connect(this.ac.destination)
    }
    const ac=this.ac
    await ac.resume()
    if(id!==this.ticket)return
    const solo=method==='a'?0:method==='b'?1:-1
    const manual=method==='manual',replay=method==='replay',focus=method==='turn'
    const p=plan
    const before=solo>=0?0:focus?-Math.max(0,p.switchAt-p.bar*2):p.lead
    const after=solo>=0?Math.min(8,decks[solo].length-decks[solo].cue):focus?Math.min(p.switchAt+2*p.bar,p.seconds+p.after):p.seconds+p.after
    if(after+before<.08)throw Error('Move the cue back to leave room for playback.')
    this.out.gain.value=level
    const when=ac.currentTime+.055,zero=when+before,end=zero+after
    const bus=ac.createGain();bus.connect(this.out)
    bus.gain.setValueAtTime(0,when)
    bus.gain.linearRampToValueAtTime(.56,when+.012)
    bus.gain.setValueAtTime(.56,end-.025)
    bus.gain.linearRampToValueAtTime(0,end)
    const run=this.run={zero,method,before,end:after,manual,hasShelf:solo<0&&p.style==='trade',channels:[],moves:manual?[]:moves,bus,x:0,swap:false}
    for(const [i,d] of decks.entries()){
      if(solo>=0&&i!==solo)continue
      const tone=ac.createBiquadFilter(),fader=ac.createGain(),trim=ac.createGain(),source=ac.createBufferSource()
      tone.type='lowshelf';tone.frequency.value=185;tone.gain.value=0
      source.buffer=d.audio
      const rate=solo>=0||!i?1:p.speed
      source.playbackRate.value=rate
      source.connect(tone);tone.connect(fader);fader.connect(trim);trim.connect(bus)
      trim.gain.value=solo>=0?1:p.level[i]
      run.channels.push({source,fader,tone})
      if(manual||replay){
        fader.gain.value=gain(i,0)
        if(run.hasShelf)tone.gain.value=shelf(i,false)
        if(replay)for(const action of moves){
          fader.gain.setTargetAtTime(gain(i,action.x),zero+action.t,.009)
          if(run.hasShelf)tone.gain.setTargetAtTime(shelf(i,action.swap),zero+action.t,.009)
        }
      }else if(solo<0){
        fader.gain.value=gain(i,cross(p,-before))
        if(p.style==='cut'){
          fader.gain.setValueAtTime(gain(i,0),zero+p.switchAt-.011)
          fader.gain.linearRampToValueAtTime(gain(i,1),zero+p.switchAt+.011)
        }else{
          const start=Math.max(0,-before),stop=Math.min(p.seconds,after)
          const curve=new Float32Array(257)
          for(let j=0;j<=256;j++)curve[j]=gain(i,cross(p,start+(stop-start)*j/256))
          fader.gain.setValueCurveAtTime(curve,zero+start,stop-start)
          if(run.hasShelf){
            tone.gain.value=shelf(i,false)
            tone.gain.setValueAtTime(shelf(i,false),zero+p.switchAt-.025)
            tone.gain.linearRampToValueAtTime(shelf(i,true),zero+p.switchAt+.003)
          }
        }
      }
      const start=i?Math.max(when,zero):when
      const offset=bound(d.cue+(start-zero)*rate,0,d.audio.duration)
      source.start(start,offset)
      source.stop(end)
    }
    const finish=()=>{
      if(this.run!==run||id!==this.ticket)return
      this.stop();this.end(run)
    }
    run.channels.at(-1).source.onended=finish
    let k=0
    const loop=()=>{
      if(this.run!==run||id!==this.ticket)return
      const t=Math.max(-before,this.current)
      if(t>after+.16){finish();return}
      if(replay){
        while(k<moves.length&&moves[k].t<=t){run.x=moves[k].x;run.swap=moves[k].swap;k++}
      }else if(!manual&&solo<0){
        run.x=cross(p,t);run.swap=t>=p.switchAt
      }
      this.update(run,t,solo)
      this.frame=requestAnimationFrame(loop)
    }
    loop()
  }
}
