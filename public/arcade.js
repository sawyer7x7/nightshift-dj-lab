import {padOffset} from './tap-trainer.js'
import {timingNote} from './timing.js'
import {deckMix,manualCues} from './layers.js'
import {buildTargets,freeTap,freeReport,intensityAt} from './mixmodes.js'
import {rooms,clamp} from './engine.js'
import {catalog as records} from './lineups.js'
export {records}
export const pads=[
  ['blend','Q','Blend','Bring the second chord line in gradually.'],
  ['swap','W','Bass swap','Trade the low line without dropping the kick.'],
  ['drums','E','Drum fill','Bring in an extra percussion layer.'],
  ['transition','R','Deck cut','Switch grooves on the downbeat.'],
  ['vocal','A','Vocal chop','Slice a pitched vowel hook into the mix.'],
  ['mashup','S','Mashup','Overlay the hook and a second riff.'],
  ['break','D','Break','Leave the melody hanging over a drum break.'],
  ['return','F','Drop','Bring back the kick, bass and lead.']
]
export const padById=Object.fromEntries(pads.map(p=>[p[0],p]))
const patterns=[
  [0,1,4,3,0,2,6,7], [2,0,4,5,1,6,7,3], [0,0,1,3,5,2,6,7], [0,4,6,5,7,2,1,3],
  [2,4,3,0,6,7,5,1], [1,2,3,1,6,7,2,5], [0,4,5,6,0,2,1,7], [0,1,2,3,4,5,6,7]
]
export const lengthOf=(lesson,record=0)=>(lesson?64:128)*60/records[lesson?0:record].bpm
export class Performance {
  constructor(room,{lesson=false,drill=false,routine=null,single=null,record=0,deck=0,visit=0,pattern='guide',guest=null,inputOffset=0}={}){
    this.inputOffset=padOffset(inputOffset)
    this.room=room;this.lesson=lesson;this.drill=drill;this.deck=deck
    this.pattern=lesson?'guide':pattern;this.free=this.pattern==='free'
    this.slots=new Set();this.lastFree=-20;this.arcSum=0;this.arcTime=0;this.freeActions=[]
    this.record=lesson?0:record;this.bpm=records[this.record].bpm
    this.single=lesson?null:single
    if(this.single)this.bpm=single.bpm
    this.duration=this.single?128*60/this.bpm:lengthOf(lesson,this.record)
    if(guest&&!lesson){
      // The playable opener is tempo/key matched. Physical players choose
      // their own pitch, grid, cue and key on the actual controller.
      this.guestArtist=guest.key
      this.bpm=guest.act.bpm;this.shift={ren:3,zig:0,vinyl:-4}[guest.key]
      this.duration=128*60/this.bpm
    }
    const set=lesson?[0,1,6,7]:patterns[room].slice()
    if(!lesson&&visit%3===1)[set[0],set[1]]=[set[1],set[0]]
    if(!lesson&&visit%3===2)[set[0],set[2],set[1]]=[set[2],set[1],set[0]]
    this.targets=set.map((id,i)=>({at:8+i*16,id:lesson&&routine?.[i]||pads[id][0],points:null,error:null}))
    this.targets=buildTargets(this.targets,this.pattern,pads,room,visit)
    this.events=[];this.last=-100;this.previous=0;this.combo=0;this.best=0
    this.message='';this.until=0;this.throws=0;this.lastEcho=-20
  }
  beat(t){return t*this.bpm/60}
  pressedBeat(t){return this.beat(t-this.inputOffset/1000)}
  target(t){
    const b=this.pressedBeat(t)
    return this.targets.find(c=>c.points==null&&b<=c.at+1.15)
  }
  get played(){return this.free?this.slots.size>=4:this.hits>0&&this.targets.filter(c=>c.error!=null).length>=this.targets.length/2}
  get hits(){return this.targets.filter(c=>c.points>0).length}
  update(t){
    const b=this.pressedBeat(t)
    for(const c of this.targets){
      if(c.points==null&&b>c.at+1.15){
        c.points=0;this.combo=0;this.message='Missed '+padById[c.id][2].toLowerCase()+' · listen for the next one';this.until=b+3
      }
    }
  }
  tap(id,t){
    this.update(t)
    const b=this.beat(t)
    if(b<0||t>=this.duration)return false
    if(id==='echo'){
      if(!this.deck||b-this.lastEcho<4)return false
      this.lastEcho=b;this.throws++
      this.events.push({kind:id,at:Math.ceil(b+.12),strength:.74})
      this.message='Echo throw';this.until=b+2
      return true
    }
    if(!Object.hasOwn(padById,id)||b-this.last<.59)return false
    this.last=b
    if(this.free)return freeTap(this,b,id,padById[id][2])
    const target=this.target(t),d=target?this.pressedBeat(t)-target.at:Infinity
    const inZone=d>=-1.18&&d<=1.15
    const hit=inZone&&id===target.id
    // Schedule on the audio clock. Close taps catch the downbeat, late ones
    // get the next beat. An early improvisation changes the music immediately.
    const at=inZone&&b<=target.at-.13?target.at:Math.ceil(b+.13)
    let strength=.71
    if(inZone){
      const perfect=hit&&Math.abs(d+.19)<=.35
      const good=hit&&Math.abs(d+.15)<=.78
      target.error=d;target.pressed=id
      target.points=perfect?100:good?87:hit?68:0
      strength=perfect?1:good?.94:hit?.8:.48
      this.combo=hit?this.combo+1:0;this.best=Math.max(this.best,this.combo)
      this.message=perfect?'In the pocket · ×'+this.combo:good?'On time · ×'+this.combo:hit?(d<0?'A little early':'A little late'):'Different move · keep going'
    }else this.message='Freestyle · '+padById[id][2]+(target?' · watch the count':'')
    this.until=b+3.6;this.events.push({kind:id,at,strength})
    return true
  }
  sample(t){
    const b=this.beat(t),events=[]
    this.update(t)
    const active=this.events.filter(c=>c.at<=b&&c.kind!=='echo')
    for(const e of active)if(!e.shown){if(!e.off)events.push(e);e.shown=true}
    const layers=this.free?deckMix(this,b):null
    if(layers)events.push(...manualCues(this,layers,b))
    const last=active.at(-1),age=b-(last?.at??-100)
    const breaking=layers?layers.breaking:last?.kind==='break'&&age<16
    const target=rooms[this.room].target[Math.min(2,Math.floor(t*3/this.duration))]
    const level=this.free?intensityAt(this,b):target
    if(this.free){
      const dt=clamp(t-this.previous,0,.35)
      this.arcSum+=dt*clamp(1-2.1*Math.max(0,Math.abs(level-target)-.08));this.arcTime+=dt
      this.previous=t
    }
    const energy=breaking?.27:clamp(level+(!this.free&&last?.kind==='return'&&age<12?.18:0)+.034*Math.sin(b*.56),.2,.95)
    const phrase=last?padById[last.kind][2]+(last.off?' off':''):'Opening groove'
    return {layers,game:true,bpm:this.bpm,kind:this.drill?'Cue Lab':this.lesson?'Bedroom mix':'Arcade',energy,events,pulse:true,rhythm:1,bass:breaking?.07:.96,level:.14,cue:phrase}
  }
  report(){
    if(this.free)return freeReport(this,this.single?.title||records[this.record].name)
    let points=0
    for(const c of this.targets)points+=c.points||0
    const precision=Math.round(points/this.targets.length)
    const hits=Math.round(this.hits*100/this.targets.length)
    const flow=Math.round(this.best*100/this.targets.length)
    const score=Math.round(precision*.63+hits*.29+flow*.08)
    const notes=[{tag:'Timing',t:null,copy:this.hits+' of '+this.targets.length+' cues matched. Your longest streak was '+this.best+'.'}]
    const missed=this.targets.find(c=>!c.points),early=this.targets.filter(c=>c.error!=null&&c.error<-.53).length
    const late=this.targets.filter(c=>c.error!=null&&c.error>.32).length
    const press=timingNote(this.targets,this.bpm)
    if(press)notes.push(press)
    if(this.inputOffset)notes.push({tag:'Pad correction',t:null,copy:'Tap timing includes your '+this.inputOffset+' ms correction. Change it in Cue Lab → Beat trainer.'})
    if(missed)notes.push({tag:padById[missed.id][2],t:missed.at*60/this.bpm,copy:missed.pressed?'You played '+padById[missed.pressed][2].toLowerCase()+' here. '+padById[missed.id][3]:'Follow the count and play the highlighted pad as it reaches the marker.'})
    if(!press&&(late||early))notes.push({tag:'Try next',t:null,copy:late>early?'Some moves came in late. Catch the last light just before the downbeat.':'Let the count reach the green zone before you trigger the next move.'})
    if(this.hits===this.targets.length)notes.push({tag:'Full run',t:null,copy:'Every cue landed. Try another arrangement or use your own mix for audio feedback.'})
    return {score,metrics:[precision,flow,hits,Math.round(100*new Set(this.targets.filter(t=>t.points).map(t=>t.id)).size/new Set(this.targets.map(t=>t.id)).size)],notes,tracks:[this.single?.title||records[this.record].name]}
  }
}
