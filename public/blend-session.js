import {beatsInLoop,pairs} from './pair-music.js'
import {logCredits} from './market.js'

const mod=(v,d)=>v-d*Math.round(v/d)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const path=[
  {name:'Line up the records',hold:4,copy:'Listen to both. Match the tempos and line up the phrase. Keep it steady for four beats.'},
  {name:'Open the blend',hold:8,copy:'Switch to Master. Keep A’s lows and hook. Mix B’s drums and music into the middle for eight beats.'},
  {name:'Pass the bass',hold:4,copy:'Stay near the middle. Trade the lows from A to B on a downbeat. Keep the weight on B for four beats.'},
  {name:'Give the hook space',hold:4,copy:'Mute A’s Hook, then bring in B’s Hook. Keep both backing tracks audible for four beats.'},
  {name:'Land the switch',hold:4,copy:'Finish the fade to B. Leave all four B parts on for four beats.'}
]
export class BlendSession{
  constructor(pair,mode='guide',reverse=false){
    this.pair=pair;this.mode=mode;this.ratio=pair.ratio||1
    this.bpm=pair.bpm;this.target=this.bpm/this.ratio
    this.speed=this.target+(mode==='free'?0:(reverse?-1:1)*(mode==='blind'?.9:1.8))
    this.origin=0;this.offset=(mode==='free'?0:(reverse?-.184:.21))
    this.gates=[[true,true,true,true],[true,false,true,false]]
    this.monitor=mode==='free'?'master':'both'
    this.x=0;this.phase=0;this.hold=0;this.at=0;this.done=false;this.ear=mode==='blind'
    this.used=new Set();this.events=[];this.passing=0;this.fighting=0;this.weak=0;this.underway=0
    this.stable=0;this.shared=0;this.maxRun=0;this.nextTrade=null;this.firstSwap=null
    this.lastSwitch=-99;this.lastCombo=-99;this.hit=[];this.armed=false;this.lowLastHands=[null,null]
  }
  get step(){return 60/this.bpm}
  clock(t){
    const a=t/this.step,b=this.offset+(t-this.origin)*this.speed*this.ratio/60
    const phase=mod(b-a,1),delta=mod(b-a,beatsInLoop)
    const diff=(this.speed-this.target)*this.ratio
    const ms=phase*this.step*1000,locked=Math.abs(diff)<=.201&&Math.abs(delta)<.064
    return {a,b,phase,ms,delta,diff,locked}
  }
  rate(t,value,assist=false){
    this.offset=this.clock(t).b;this.origin=t
    this.speed=clamp(Math.round(value*10)/10,this.target-5,this.target+5)
    if(assist)this.used.add('Tempo match')
  }
  nudge(t,beats){
    this.offset=this.clock(t).b+beats;this.origin=t
  }
  align(t){
    this.nudge(t,-this.clock(t).delta)
    this.used.add('Align phrase')
  }
  reveal(){if(this.ear)this.used.add('Show grids');this.ear=!this.ear}
  fade(t,value){
    const x=clamp(value,0,1),last=this.x
    this.x=x
    if(x>.19&&x<.81)this.armed=true
    if(x>=.94&&last<.94&&this.armed&&t-this.lastSwitch>4){
      this.cue(t,'transition');this.lastSwitch=t;this.armed=false
    }
  }
  cue(t,kind,strength=.95){this.events.push({t,kind,strength})}
  drain(){return this.events.splice(0)}
  toggle(t,side,lane){
    const g=this.gates[side],up=!g[lane]
    g[lane]=up
    const audible=side?this.x>.1:this.x<.9
    if(lane===1){
      this.nextTrade=null;this.lowLastHands[side]=t
      if(!this.gates[0][1]&&this.gates[1][1]&&this.sharedNow)this.swapped(t)
      if(audible&&this.sharedNow&&!up&&!this.gates[1-side][1])this.cue(t,'break',.54)
    }else if(audible){
      if(lane===3&&up&&this.gates[1-side][3]&&this.sharedNow&&t-this.lastCombo>3){
        this.cue(t,'mashup',.88);this.lastCombo=t
      }else if(up)this.cue(t,['drums','','melody','vocal'][lane],.8)
    }
  }
  get sharedNow(){return this.x>.15&&this.x<.85}
  swapped(t){
    this.cue(t,'swap')
    const [a,b]=this.lowLastHands
    if(!this.firstSwap)this.firstSwap={at:t,gap:a==null||b==null?null:b-a,distance:Math.abs(mod(t/this.step,4))*this.step}
  }
  trade(t){
    if(this.nextTrade!==null){this.nextTrade=null;return}
    this.nextTrade=Math.ceil((t/this.step+.06)/4)*4*this.step
    this.used.add('Quantized low swap')
  }
  get atCentre(){return this.x>=.32&&this.x<=.68}
  get onB(){return !this.gates[0][1]&&this.gates[1][1]}
  applies(state){
    const [a,b]=this.gates
    if(!state.locked)return false
    if(this.phase===0)return this.monitor==='both'
    if(this.monitor!=='master')return false
    if(this.phase===4)return this.x>=.96&&b.every(Boolean)&&this.onB&&!a[3]
    if(!this.atCentre||!b[0]||!b[2]||!a[0]||!a[2])return false
    if(this.phase===1)return a[1]&&!b[1]&&a[3]&&!b[3]
    if(this.phase===2)return this.onB
    return this.onB&&!a[3]&&b[3]
  }
  hint(c){
    const [a,b]=this.gates
    if(this.done)return 'Handoff complete. Check the results or keep mixing.'
    if(this.mode==='free')return 'Experiment with the blend. Try trading bass, layering two hooks or isolating the percussion.'
    if(this.phase===0&&this.monitor!=='both')return 'Use Cue both to hear both records before the fade.'
    if(!c.locked){
      if(this.ear)return 'Listen for drift first. Then use the nudges. Show grids if you need a hint.'
      if(Math.abs(c.diff)>.201)return 'B is '+(c.diff>0?'fast. Lower':'slow. Raise')+' the tempo, or use Match BPM.'
      if(Math.abs(c.delta)>.51)return 'B is about '+Math.round(Math.abs(c.delta))+' beat'+(Math.abs(c.delta)>=1.5?'s':'')+' '+(c.delta>0?'ahead. Move back.':'behind. Move forward.')
      return 'B is '+Math.round(Math.abs(c.ms))+' ms '+(c.ms>0?'early. Nudge it back.':'late. Nudge it forward.')
    }
    if(this.phase===0)return 'Both phrases are together. Keep listening.'
    if(this.monitor!=='master')return 'Switch from Cue both to Master to hear what the floor hears.'
    if(this.phase===4){
      if(!this.onB||a[3]||!b.every(Boolean))return 'Leave all the B parts on and turn A’s Lows and Hook off.'
      return this.x>=.96?'Ride out the last beats.':'Slide all the way to B.'
    }
    if(!a[0]||!a[2]||!b[0]||!b[2])return 'Turn Drums and Music on for both records.'
    if(!this.atCentre)return 'Bring the crossfader into the center band.'
    if(this.phase===1&&(!a[1]||b[1]||!a[3]||b[3]))return 'Start with Lows and Hook lit on A only.'
    if(this.phase===2&&!this.onB)return this.nextTrade!=null?'Queued for the next bar.':'Turn A’s Lows off and B’s Lows on, or queue a swap.'
    if(this.phase===3){
      if(!this.onB)return 'Keep Lows on B only.'
      if(a[3]||!b[3])return 'Switch off Hook on A. Switch on Hook on B.'
    }
    return 'Hold it there. Listen to the groove.'
  }
  tick(t){
    const c=this.clock(t),dt=clamp(t-this.at,0,.25)
    this.at=t
    if(this.nextTrade!==null&&this.nextTrade<=t){
      const back=this.onB
      this.gates[0][1]=back;this.gates[1][1]=!back
      this.lowLastHands=[this.nextTrade,this.nextTrade]
      if(this.sharedNow&&!back)this.swapped(this.nextTrade)
      this.nextTrade=null
    }
    if(this.sharedNow){
      this.shared+=dt;this.underway+=dt
      this.maxRun=Math.max(this.maxRun,this.underway)
      if(this.underway>=4&&this.underway-dt<4)this.cue(t,'blend')
      if(c.locked)this.stable+=dt
      const [a,b]=this.gates
      if(a[1]&&b[1])this.passing+=dt
      else if(!a[1]&&!b[1])this.weak+=dt
      if(a[3]&&b[3])this.fighting+=dt
    }else this.underway=0
    if(!this.done&&this.mode!=='free'){
      this.hold=this.applies(c)?this.hold+dt/this.step:0
      if(this.hold>=path[this.phase].hold){
        this.hit.push(t);this.hold=0;this.phase++
        if(this.phase===path.length)this.done=true
      }
    }
    return c
  }
  results(){
    const n=this.shared
    const sec=x=>x.toFixed(1)+'s'
    const swap=this.firstSwap
    const trade=swap?(swap.distance<.045?'On a bar line':Math.round(swap.distance*1000)+' ms from a bar line'):'No A to B trade'
    return [
      ['In time',n?Math.round(100*this.stable/n)+'% of the blend':'No overlap','Both record phrases within 0.064 beat and rates within 0.2 BPM on the fast grid.'],
      ['Longest blend',sec(this.maxRun),'Crossfader between 15% and 85%. Both tracks can be heard there with their stems on.'],
      ['First low trade',trade,swap?.gap==null?'Try turning down A’s lows as B’s arrive on the one.':Math.abs(swap.gap)<.025?'Both low controls switched together.':sec(Math.abs(swap.gap))+(swap.gap<0?' of overlapping lows.':' between low controls.')],
      ['During the blend',sec(this.passing)+' both lows  ·  '+sec(this.weak)+' neither',sec(this.fighting)+' with two hooks open. Listen for the point where an extra layer becomes distracting.']
    ]
  }
}
export const savedPairs=raw=>pairs.filter(p=>Array.isArray(raw)&&raw.includes(p.id)).map(p=>p.id)
export function studioReward(s,session){
  if(session.pair.song||session.mode==='example'||!session.done||s.pairBadges.includes(session.pair.id))return 0
  s.pairBadges.push(session.pair.id);s.credits+=15
  logCredits(s,'First handoff · '+session.pair.name,15)
  return 15
}
