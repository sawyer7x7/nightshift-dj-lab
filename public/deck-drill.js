import {gridDifference} from './timing.js'
import {StemWatch} from './stem-watch.js'
const finite=Number.isFinite

// Rehearse one changeover without opening an audio device or making a booking.
// Require fresh, *different* deck reports for progress. Repeating a frozen
// UI frame cannot pass a check. An absent reading is never treated as OFF.
export class DeckDrill{
  constructor(){
    this.step=0;this.first=0;this.second=0
    this.hold=null;this.last=0
    this.duration=0;this.trade=false;this.skipped=false
    this.traces=new Map();this.stems=new StemWatch()
    this.controls=new Set();this.midi=new Set()
  }
  watch(id){
    let row=this.traces.get(id)
    if(!row){
      row={title:false,bpm:false,grid:false,fader:false,low:false,parts:false}
      this.traces.set(id,row)
    }
    return row
  }
  steady(test,t,period,stamp){
    if(!test){this.hold=null;return false}
    const h=this.hold
    if(!h||h.test!==test||stamp<h.stamp||t-h.t>.55){
      this.hold={test,t,stamp,start:t,reads:1}
      return false
    }
    if(stamp>h.stamp)h.reads++
    h.stamp=stamp;h.t=t
    return h.reads>=3&&t-h.start>=period
  }
  input(m){
    if(this.step===4||!m?.deck||m.monitorOnly)return
    if(['Low EQ','Volume','Channel fader','Fader','Vocal','Drum','Melody','Instrument'].some(k=>m.label?.includes(k)))this.midi.add('D'+m.deck+' '+m.label)
  }
  skip(){
    if(this.step!==2)return
    this.skipped=true;this.step=3;this.hold=null
  }
  advance(t,decks,off,when,lows=when){
    if(this.step===4)return
    const dt=t-this.last;this.last=t
    const ds=decks.filter(d=>finite(when[d.id])&&t-when[d.id]<=.52&&when[d.id]<=t+.01)
    const one=ds.find(d=>d.id===this.first)
    const other=ds.find(d=>d.id!==this.first)
    const two=ds.find(d=>d.id===this.second)
    const alone=ds.length===1&&decks.length===1
    const pair=ds.length===2&&decks.length===2
    const silent=id=>off.includes(id)&&t-when[id]<.52
    const both=!!(one&&two&&pair)
    this.current=ds
    this.grid=pair?gridDifference(ds,t):null
    for(const d of ds){
      const row=this.watch(d.id)
      row.title||=!!d.get_title
      row.bpm||=finite(d.get_bpm)
      row.grid||=finite(d.get_beatpos)&&finite(d.at)&&t-d.at<=.52
      row.fader||=finite(d.volume)
      row.low||=finite(d.eq_low)
      row.parts||=d.stemReady&&Object.keys(d.parts||{}).length>0||false
    }
    for(const move of this.stems.sample(t,ds))this.controls.add('D'+move.deck+' '+move.label)
    if(this.step===0){
      if(this.steady(alone&&'solo '+ds[0].id,t,.85,alone?when[ds[0].id]:t)){
        this.first=ds[0].id;this.step=1;this.hold=null
      }
      return
    }
    if(this.step===1){
      if(this.steady(pair&&one&&'pair '+other.id,t,.62,pair&&one?Math.min(when[other.id],when[one.id]):t)){
        this.second=other.id;this.step=2
        this.startPair=this.hold.start;this.duration=t-this.startPair
        this.hold=null
      }else return
    }else if(both&&this.lastPair&&dt>0&&dt<.55)this.duration+=dt
    this.lastPair=both
    if(this.step===2){
      if(!both||dt>.55){
        this.before=false;this.hold=null
        return
      }
      const k=one.eq_low,n=two.eq_low
      const at=Math.min(lows[this.first],lows[this.second])
      const valid=finite(k)&&finite(n)&&finite(at)&&t-at<.52
      if(!this.before){
        if(this.steady(valid&&k>=.42&&n<=.33&&'first low',t,.23,at)){
          this.before=true;this.hold=null
        }
      }else if(this.steady(valid&&k<=.33&&n>=.42&&'second low',t,.25,at)){
        this.trade=true;this.step=3;this.hold=null
      }
      return
    }
    if(this.step===3){
      if(this.steady(alone&&two&&silent(this.first)&&'finish',t,.69,Math.min(when[this.first],when[this.second]))){
        this.step=4;this.hold=null
      }
    }
  }
  instruction(){
    const a='D'+this.first,b='D'+this.second
    if(!this.step)return ['Start one record','Play just one deck through the master. Use a comfortable practice level. Keep the second deck off air.']
    if(this.step===1)return ['Bring in a second track','Keep '+a+' playing. Set the incoming lows below a third, cue the next phrase, then bring the second channel up.']
    if(this.step===2)return this.before?
      ['Trade the low end','Keep both decks on air. On the one, lower '+a+' below a third and return '+b+' to center. Hold for a beat.']:
      ['Set up the bass swap','Keep '+a+' and '+b+' on air. Center the low knob on '+a+' and cut the lows below a third on '+b+'. If your EQ mode controls stems, skip this check.']
    if(this.step===3)return ['Finish the handoff','Keep '+b+' on air. Fade '+a+' out. Wait for '+a+' to report off air.']
    return ['Handoff received',a+' → '+b+'  ·  '+this.duration.toFixed(1)+' s together  ·  '+(this.trade?'Low trade observed':'Low trade skipped')]
  }
  findings(){
    const ids=[this.first,this.second].filter(Boolean)
    const seen=ids.map(id=>this.watch(id))
    const result=Object.entries({title:'Track titles',bpm:'BPM',grid:'Grid positions',fader:'Channel faders',low:'Low controls',parts:'Stem values'})
      .map(([id,title])=>[title,ids.filter((d,i)=>seen[i][id]).map(d=>'D'+d).join(' + ')||'No reading'])
    result.push(['Stem changes',[...this.controls].join(', ')||'None observed'],['FLX10 activity',[...this.midi].slice(0,5).join(', ')||'None observed'])
    return result
  }
}
