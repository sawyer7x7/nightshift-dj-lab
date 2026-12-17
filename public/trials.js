import {dollars} from './money.js'
import {cues} from './audience.js'
// These side objectives use the same validated events as the dance floor.
// The promoter always grades the performance independently.
export const trials={
  release:{name:'Tension and release',path:[['break'],['return']],fee:35,fans:12,tip:'Leave at least four beats between the break and the bass return.'},
  bass:{name:'Pass the low end',path:[['blend'],['swap']],fee:45,fans:14,requires:'deck',tip:'Start a blend, then hand over the bass while both decks are up.'},
  handoff:{name:'Smooth handoff',path:[['blend'],['transition']],fee:40,fans:12,requires:'deck',tip:'Hold a long blend, then leave one new deck playing.'},
  layered:{name:'Build a mashup',path:[['vocal','melody','drums'],['mashup']],fee:50,fans:18,requires:'stems',tip:'Start with one stem, then layer different stems from two decks.'},
  lift:{name:'Win the room',path:[],fee:30,fans:16,tip:'Keep at least half of the simulated floor moving for 16 consecutive beats.'}
}
export function supportsTrial(key,src){
  if(typeof key!=='string'||!Object.hasOwn(trials,key))return false
  return src==='club'||src==='arcade'||src==='window'||src==='live'||src==='file'&&!trials[key].requires
}
export function trialTip(key,src){
  const v=trials[key]
  const extra=src==='club'?' Use the controls on the desktop mixer.':src==='arcade'?key==='bass'?' Q then W.':key==='handoff'?' Q then R.':key==='layered'?' A or E then S.':key==='release'?' D then F.':'':
    v.requires==='stems'?' Requires on-air decks and stem positions or FLX10 presses.':v.requires?' Requires on-air deck data. Hold both decks for at least eight seconds.':''
  return v.tip+extra+'   +'+dollars(v.fee)+' / +'+v.fans+' fans'
}
export class Technique {
  constructor(key,src){
    this.key=supportsTrial(key,src)?key:''
    this.gig=src==='arcade'
    this.listening=!!trials[this.key]?.requires&&!this.gig
    this.sawReading=false;this.pair=false;this.lows=false;this.parts=false
    this.index=0;this.start=0;this.elapsed=0;this.done=false
  }
  // Distinguish a missed move from missing evidence. Only a master's
  // audible decks qualify. Controller connection alone does not count.
  observe(decks,log){
    if(this.done||!this.listening)return
    this.sawReading=true
    if(decks.length<2)return
    this.pair=true
    if(this.key==='bass'&&!this.lows)this.lows=decks.filter(d=>Number.isFinite(d.eq_low)||log.tones?.has(d.id)).length>=2
    if(this.key==='layered'&&!this.parts){
      this.parts=decks.filter(d=>d.stemReady&&d.parts&&Object.keys(d.parts).length||
        ['vocal','melody','drums'].some(n=>log.observed?.has(d.id+'-'+n))).length>=2
    }
  }
  get gap(){
    if(this.done||!this.listening||!this.sawReading)return ''
    if(!this.pair)return 'No two decks were seen on air together. Check both channels in Inputs during a blend.'
    if(this.key==='bass'&&!this.lows)return 'Both low EQs need a reading. Check deck data or turn each low EQ while both channels are on air.'
    if(this.key==='layered'&&!this.parts)return 'Stem controls were unconfirmed. Check stem positions or FLX10 presses on both audible decks.'
    return ''
  }
  update(t,dt,tempo,events,share,playing){
    if(this.done||!this.key)return
    if(!playing){this.elapsed=0;if(this.gig||events.some(e=>e.kind==='gap'||e.kind==='lost'))this.index=0;return}
    if(this.key==='lift'){
      this.elapsed=share>=.5?this.elapsed+Math.min(.25,dt)*tempo/60:0
      this.done=this.elapsed>=16
    }else{
      const path=trials[this.key].path
      for(const {kind,strength} of events){
        if((this.gig&&strength<.65)||kind==='gap')continue
        if(path[0].includes(kind)){this.start=t-(!this.gig&&kind==='break'?1.25:0);this.index=1;continue}
        if(!this.index||!path[this.index].includes(kind))continue
        if(this.key==='release'&&(t-this.start)*tempo/60<3.72){this.index=0;continue}
        if(this.index===1){this.done=true;break}
      }
    }
    if(this.done)this.when=t
  }
  get label(){
    if(!this.key)return ''
    const task=trials[this.key]
    if(this.done)return '✓ '+task.name+' complete'
    return this.key==='lift'?task.name+' · '+Math.floor(this.elapsed)+' / 16 beats':
      task.name+' · '+(this.index?'Next · ':'Start · ')+task.path[this.index].map(k=>cues[k].toLowerCase()).join(' or ')
  }
}
