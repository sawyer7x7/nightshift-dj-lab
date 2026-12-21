import {midiMessage} from './engine.js'
import {PerformanceKeys} from './flx-performance.js'

// List of MIDI messages for DDJ-FLX10, mixer M1–M6, effect F1, D4,
// D9–D11 and D19. The coarse byte can arrive alone. Low bytes may
// refine only the matching channel and control from this connection.
export class FLXInput {
  constructor(){this.high=new Map();this.down=new Set();this.performance=new PerformanceKeys()}
  read(data){
    if(!data||data.length!==3)return
    const [status,k,v]=data
    if(!Number.isInteger(status)||status<128||status>255||![k,v].every(x=>Number.isInteger(x)&&x>=0&&x<=127))return
    const type=status>>4,ch=(status&15)+1
    if(type===9||type===8){
      const id=ch+'/'+k
      if(type===8||!v){this.down.delete(id);return}
      const first=!this.down.has(id)
      this.down.add(id)
      const motion=first?(midiMessage(data)||this.performance.read(ch,k)):undefined
      const label=motion?.pad?motion.label+' '+motion.pad:motion?.label||(ch===7&&k>=36&&k<=47?['Drums','Vocal','Instrument'][Math.floor((k-36)/4)]+' alternate · D'+(1+k%4):
        ch<=4&&k===67?'Link alternate':'Button')
      return {note:{id,ch,k,label,first},motion}
    }
    if(type!==11)return
    const coarse=k>31?k-32:k
    const key=ch+'/'+coarse
    const control=ch<=4&&(coarse===0||coarse===5)?{deck:ch,label:coarse?'Shift tempo':'Tempo',type:'turn',monitorOnly:true}:
      midiMessage([status,coarse,v])
    if(!control)return
    if(k===coarse){
      const value=v/127
      this.high.set(key,v)
      return {motion:{...control,value,bits:7}}
    }
    if(!this.high.has(key)||k!==coarse+32)return
    return {motion:{...control,value:(128*this.high.get(key)+v)/16383,bits:14}}
  }
}

export const shortcutNames={mark:'Mark the mix',phrase:'Set the one',tap:'Tap tempo'}
export class Shortcuts{
  constructor(){this.keys={};this.cancel()}
  cancel(){this.learning='';this.pending=null}
  begin(action){
    if(!Object.hasOwn(shortcutNames,action))return false
    this.pending=null;this.learning=action;return true
  }
  capture(note){
    if(!this.learning||!note?.first||this.pending)return
    this.pending={...note}
    return true
  }
  assign(){
    if(!this.learning||!this.pending||Object.values(this.keys).some(n=>n.id===this.pending.id))return false
    this.keys[this.learning]=this.pending
    this.cancel();return true
  }
  clear(action){delete this.keys[action]}
  match(note){
    if(this.learning||!note?.first)return
    return Object.keys(this.keys).find(k=>this.keys[k].id===note.id)
  }
}
// Reuse familiar B/M controls during a live guest closer. Never send or
// intercept MIDI, or arm any game action before the selected track is heard.
export function shortcutControl(action,q){
  if(!action||!q?.live||q.waiting||!q.coach||!Object.hasOwn(shortcutNames,action))return null
  if(q.warmup){
    if(!q.relay?.last||!q.relay.signal||q.relay.done)return null
    return ({mark:'guestBass',phrase:'guestBlend',tap:'tap'})[action]
  }
  return ({mark:'markAnchor',phrase:'phraseAnchor',tap:'tap'})[action]
}
