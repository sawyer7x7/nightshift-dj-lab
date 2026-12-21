import {transferBuffers,waveFile} from './run-wave.js'
import {safeName} from './set-tools.js'
import {notesForRow,cleanHandoff,canFinish} from './run-plan.js'
import {SetFollow} from './set-follow.js'
const rate=32000
async function loadSide(step,signal){
  signal.throwIfAborted()
  const {file,...meta}=step.cut
  let sound
  if(file){
    const ac=new OfflineAudioContext(2,1,rate)
    let audio
    try{audio=await ac.decodeAudioData(await file.arrayBuffer())}
    catch{throw Error('Could not decode '+meta.title+'. Try a stereo WAV or MP3.')}
    signal.throwIfAborted()
    if(audio.numberOfChannels>2||audio.duration>721||audio.duration+.06<step.stop)throw Error('Check the length and channel count of '+meta.title+'.')
    const left=audio.getChannelData(0)
    const right=audio.numberOfChannels===1?left:audio.getChannelData(1)
    sound={left,right,rate:audio.sampleRate}
  }
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./run-worker.js',import.meta.url),{type:'module'})
    const stop=()=>done({error:'Loading cancelled.'})
    const done=result=>{
      worker.terminate();signal.removeEventListener('abort',stop)
      if(result.error)reject(Error(result.error));else resolve(result)
    }
    signal.addEventListener('abort',stop,{once:true})
    worker.onmessage=e=>done(e.data)
    worker.onerror=()=>done({error:'Could not prepare '+meta.title+'.'})
    try{worker.postMessage({meta,sound,rate},sound?transferBuffers(sound):[])}
    catch{done({error:'Could not load '+meta.title+'.'})}
  })
}
export async function setupRecords(run,signal,progress){
  const music=[]
  for(let j=0;j<Math.min(2,run.steps.length);j++){
    const step=run.steps[j]
    progress((j?'B':'A')+' · '+step.cut.title)
    music.push(await loadSide(step,signal))
  }
  return new RunSound(run,music)
}
export class RunSound{
  constructor(run,music){
    this.run=run;this.prepared=music;this.sent=0
    this.state={t:0,out:0,rows:[],waiting:-1}
    this.sheets=[];this.pcm=[];this.sampleRate=0;this.job=new AbortController()
    this.events=[];this.hooks=new Map();this.carried=new Set()
    // Explicit index marks allow the same record to appear twice. The
    // automatic title matcher is reserved for external decks.
    this.follow=new SetFollow({tracks:run.steps.map(s=>s.cut),room:run.room,minutes:run.minutes})
    this.follow.steps=run.steps.map(s=>({i:s.j,cut:s.cut,at:Math.max(0,s.at),until:s.end,focus:Math.max(0,s.mid),move:s.j?s:null}))
    this.follow.length=run.duration;this.follow.auto=false;this.follow.internal=true;this.follow.name=run.name
    this.heard=new Set()
  }
  post(j,part){
    this.sheets[j]=part.shape
    const sound=part.sound
    this.node.port.postMessage({kind:'load',j,sound},transferBuffers(sound))
    this.sent++
  }
  async more(){
    if(this.busy||this.error||!this.node||this.sent>=this.run.steps.length||this.sent>this.state.out+2)return
    this.busy=true
    const step=this.run.steps[this.sent]
    try{
      const part=await loadSide(step,this.job.signal)
      if(!this.job.signal.aborted)this.post(step.j,part)
    }catch(e){if(!this.job.signal.aborted)this.error=e.message}
    finally{this.busy=false}
  }
  async wire(ac,master,monitor){
    if(!ac.audioWorklet)throw Error('The two-deck player needs AudioWorklet. Try current Chrome or Edge.')
    await ac.audioWorklet.addModule('./set-play-worklet.js')
    const node=this.node=new AudioWorkletNode(ac,'set-play-engine',{numberOfInputs:0,numberOfOutputs:2,outputChannelCount:[2,2],processorOptions:this.run.script})
    node.connect(master,0,0);node.connect(monitor,1,0)
    node.onprocessorerror=()=>{this.error='The audio mixer stopped. Try the selected transition on its own.';this.fail?.(Error(this.error))}
    await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Audio engine timed out.')),15000)
      this.fail=e=>{clearTimeout(timeout);reject(e)}
      node.port.onmessage=({data:d})=>{
        if(d.error){this.error=d.error;this.fail?.(Error(d.error));return}
        if(d.samples){
          this.sampleRate=d.rate;this.pcm.push(d.samples)
        }else if(d.state){
          this.state=d.state
          if(!d.state.ended)this.more()
          else this.onEnd?.()
        }else if(d.loaded===1){
          clearTimeout(timeout);this.fail=null;this.send('go');resolve()
        }else if(d.command&&d.ok===false)this.reject?.(d.command)
      }
      this.prepared.forEach((item,j)=>this.post(j,item));this.prepared=[]
    })
  }
  send(kind,value){
    this.node?.port.postMessage({kind,value})
  }
  stop(){
    if(this.state.ended||this.error||!this.node)return Promise.resolve()
    return new Promise(resolve=>{
      const timer=setTimeout(resolve,450)
      this.onEnd=()=>{clearTimeout(timer);resolve()}
      this.send('stop')
    })
  }
  close(){
    this.job.abort()
    if(this.node){this.node.port.onmessage=null;this.node.disconnect();this.node=null}
    this.prepared=[];this.sheets=[]
  }
  readDecks(now){
    const {t,first,next,x}=this.state
    const ds=[]
    for(const p of [first,next]){
      if(!p?.playing||!p.onAir)continue
      const step=this.run.steps[p.j],c=step.cut
      const deck={id:p.side+1,is_audible:true,at:now,get_artist:c.artist,get_title:c.title,
        get_bpm:p.tempo,get_beatpos:step.bpm?(p.pos-step.cue)*step.bpm/60:undefined,eq_low:p.low?.5:0,
        volume:1,crossfader:x,get_level:Math.min(1,p.level)}
      if(step.original){
        deck.hook=p.hook
        const old=this.hooks.get(p.j)
        if(p.hook!==old?.hook&&old&&t-old.t<.42&&Math.max(old.level,p.hookLevel)>.0025)this.events.push({kind:'melody',strength:.85})
        this.hooks.set(p.j,{hook:p.hook,t,level:p.hookLevel})
      }
      ds.push(deck)
      if(!this.heard.has(p.j)){
        this.heard.add(p.j);this.follow.mark(p.j,t,'booth')
      }
    }
    const j=this.state.out,row=this.state.rows[j]
    if(row?.loop>.18&&!this.carried.has(j)&&next&&ds.some(d=>d.id===next.side+1)&&this.state.loopLevel>.002){
      this.carried.add(j)
      this.events.push({kind:'mashup',strength:1})
    }
    return ds
  }
  drain(){return this.events.splice(0)}
  get performed(){return this.state.rows.some(cleanHandoff)}
  end(){
    const {t,rows}=this.state
    const file=waveFile(this.pcm,this.sampleRate,safeName(this.run.name)+' - My mix.wav')
    this.pcm=[]
    const used=rows.filter(r=>r.j<this.run.steps.length&&this.run.steps[r.j].at<t+.01)
    const notes=used.map(r=>({...notesForRow(r,this.run.steps),trace:this.state.traces?.[r.j-1]}))
    const scored=this.run.steps.slice(1).filter(s=>canFinish(s,this.run.duration))
    const done=used.filter(cleanHandoff).length
    return {file,notes,done,attempts:used.length,required:Math.max(1,Math.ceil(scored.length*.5)),run:this.run,error:this.error}
  }
}
