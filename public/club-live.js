import {BoothLesson} from './club-lessons.js'
import {tracks} from './club-crate.js'
import {ClubMixer} from './club-mixer.js'
import {Changes,onAir,takesFor} from './club-notes.js'
import {waveFile} from './run-wave.js'
import {saveAs} from './set-tools.js'

export function printer(id,wav,signal,progress,preview=false){
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(Error('Cancelled'));return}
    const worker=new Worker('./club-printer.js',{type:'module'})
    const finish=(fn,value)=>{
      clearTimeout(timer);signal.removeEventListener('abort',cancel);worker.terminate()
      fn(value)
    }
    const cancel=()=>finish(reject,Error('Cancelled'))
    const timer=setTimeout(()=>finish(reject,Error('This record took too long. Try another cut.')),90000)
    signal.addEventListener('abort',cancel,{once:true})
    worker.onmessage=({data:d})=>{
      if(d.progress)progress?.(d.progress)
      else if(d.error)finish(reject,Error(d.error))
      else finish(resolve,wav?d:d.sound)
    }
    worker.onerror=()=>finish(reject,Error('The local renderer could not open. Check the game files.'))
    worker.postMessage({id,wav,preview,personal:tracks[id]?.personal})
  })
}
export async function downloadRecord(id,signal,progress){
  const f=await printer(id,true,signal,progress)
  if(!signal.aborted)saveAs(f.file,new Blob([f.data],{type:'audio/wav'}))
}
const hotKey=id=>'nightshift.hot.v1.'+tracks[id].ref
function cuesFor(id){
  try{
    const value=JSON.parse(localStorage.getItem(hotKey(id)))
    if(Array.isArray(value)&&value.length===8&&value.every(n=>Number.isFinite(n)&&n>=0&&n<tracks[id].beats))return value
  }catch{}
  return tracks[id].cues
}
export class ClubSession{
  constructor(options){
    this.desktop=true;this.byEar=false
    this.options=options
    const {paid,minutes,tape}=options
    this.run={name:'Desktop booth',paid,duration:minutes*60,tape}
    this.required=paid?takesFor(minutes):0
    this.changes=new Changes()
    this.lesson=new BoothLesson(options.drill)
    this.state=new ClubMixer(8000,1).state()
    this.status=Array(4).fill(null)
    this.traces=Array(4).fill(null)
    this.cuts=Array(4).fill(null)
    this.sampleRate=0;this.pcm=[];this.job=new AbortController()
    this.lastHot=new Set()
  }
  async wire(ac,master,monitor){
    if(!ac.audioWorklet)throw Error('The desktop decks need AudioWorklet. Try a recent Chrome or Edge.')
    await ac.audioWorklet.addModule('./club-worklet.js')
    const node=this.node=new AudioWorkletNode(ac,'nightshift-club',{
      numberOfInputs:0,numberOfOutputs:2,outputChannelCount:[2,2],processorOptions:this.run
    })
    node.connect(master,0,0);node.connect(monitor,1,0)
    node.onprocessorerror=()=>{this.error='The desktop mixer stopped. Close other audio apps and reopen the booth.'}
    node.port.onmessage=({data:d})=>{
      if(d.error){this.error=d.error;return}
      if(d.samples){
        this.sampleRate=d.rate
        this.pcm.push(new Blob([d.samples]))
      }else if(d.state){
        this.state=d.state
        this.changes.sample(this.state);this.lesson.sample(this.state)
        for(const id of this.lastHot){
          const deck=this.state.decks[id]
          if(deck.cut<0)continue
          const key=hotKey(deck.cut),snapshot=JSON.stringify(deck.hot)
          try{
            if(this.cuts[id]?.saved!==snapshot){localStorage.setItem(key,snapshot);this.cuts[id].saved=snapshot}
          }catch{this.notify?.('Cue edits are available for this set only.');this.lastHot.delete(id)}
        }
        if(this.state.ended)this.onEnd?.()
      }else if(d.loaded!=null){
        const id=d.loaded,progress=this.status[id]
        if(d.ok&&progress){
          this.traces[id]=progress.traces
          this.cuts[id]={song:progress.song,saved:JSON.stringify(progress.hot)}
        }else this.notify?.('Stop deck '+(id+1)+' before replacing it.')
        this.status[id]=null
      }else if(d.rejected)this.notify?.(d.rejected==='sync'?'Load a second track to use Sync.':'Load a record on deck '+(d.id+1)+' first.')
    }
    this.options.pair.forEach((song,id)=>this.load(id,song))
  }
  async load(id,cut){
    const deck=this.state.decks[id],song=tracks[cut]
    if(!this.node||!deck||!song)return false
    if(deck.playing||deck.jog){this.notify?.('Pause deck '+(id+1)+' before loading a different track.');return false}
    if(this.status[id]){this.notify?.('Deck '+(id+1)+' is already loading.');return false}
    const progress=this.status[id]={song,value:0,hot:cuesFor(cut)}
    this.lastHot.delete(id)
    try{
      const sound=await printer(cut,false,this.job.signal,value=>{progress.value=value})
      if(this.job.signal.aborted)return false
      progress.traces=sound.traces;delete sound.traces
      this.node.port.postMessage({key:'load',id,sound,hot:progress.hot},sound.parts.map(p=>p.buffer))
      return true
    }catch(e){
      if(!this.job.signal.aborted){this.notify?.(e.message);this.status[id]=null}
      return false
    }
  }
  send(key,id=0,n=0){
    if(this.status[id]&&['play','hot','cue','setCue','scrub','setHot','resetHot','sync','align'].includes(key)){
      this.notify?.('Waiting for deck '+(id+1)+' to finish loading.');return
    }
    if(key==='setHot'||key==='resetHot')this.lastHot.add(id)
    this.node?.port.postMessage({key,id,n})
    this.touch={key,id,n,at:performance.now()}
  }
  stop(){
    if(this.state.ended||this.error||!this.node)return Promise.resolve()
    return new Promise(resolve=>{
      const timer=setTimeout(()=>{this.error='The audio engine did not confirm the end of this take.';resolve()},900)
      this.onEnd=()=>{clearTimeout(timer);resolve()}
      this.send('stop')
    })
  }
  close(){
    this.job.abort()
    if(this.node){this.node.port.onmessage=null;this.node.disconnect();this.node=null}
    this.status=[];this.traces=[];this.lastHot.clear();this.pcm=[]
  }
  readDecks(now){
    const {x}=this.state
    const stem=value=>({value,at:now})
    return onAir(this.state).map(d=>{
      const cut=tracks[d.cut],flag=index=>(d.mask>>index)&1
      const part=index=>d.active&(1<<index)?stem(flag(index)):undefined
      const parts={stemKick:part(0),stemHats:part(0),stemBass:part(1),stemInstru:part(2),stemVoice:part(3)}
      return {id:d.id+1,is_audible:true,at:now,get_artist:cut.artist,get_title:cut.title,recordId:cut.personal?.id,
        get_bpm:d.tempo,get_beatpos:d.beat,eq_low:d.low,volume:d.vol,crossfader:x,
        get_level:Math.min(1,Math.sqrt(d.air)*3.8),stemReady:true,instrumental:!!cut.instrumental,parts}
    })
  }
  drain(){return []}
  get performed(){return this.changes.done>0}
  end(){
    const file=waveFile(this.pcm,this.sampleRate,'Nightshift - Desktop mix.wav')
    this.pcm=[]
    return {desktop:true,file,lesson:this.lesson.summary(),notes:this.changes.log,done:this.changes.done,attempts:this.changes.log.length,
      required:this.required,run:this.run,options:this.options,clipping:this.changes.clipping,error:this.error}
  }
}
