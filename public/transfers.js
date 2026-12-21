// Use a stable solo deck on both sides of an exchange. A deck put up
// briefly in a blend and taken back down is not a takeover. Ignore missing
// streams, private cue activity, and ambiguous three-deck changes.
const valid=d=>d&&Number.isInteger(d.id)&&d.id>=1&&d.id<=4&&d.is_audible!==false
const power=(sum,duration)=>duration>=.86?sum/duration:0
const label=d=>({id:d.id,title:typeof d.get_title==='string'?d.get_title.trim().slice(0,90):'',bpm:Number.isFinite(d.get_bpm)?d.get_bpm:0})
const seconds=n=>n<1?n.toFixed(1)+'s':Math.round(n)+'s'
const ms=v=>Math.round(v/5)*5
export class Transfers{
  constructor(){this.items=[];this.last=0;this.num=0;this.reset()}
  reset(){this.solo=null;this.overlap=null;this.settling=null}
  next(d,t){this.solo={source:label(d),start:t,history:[]}}
  before(t){
    let weight=0,sum=0
    for(const a of this.solo.history)if(a.t>=t-2.15){weight+=a.dt;sum+=a.dt*a.pow}
    return power(sum,weight)
  }
  opened(t,deck){
    return {from:this.solo.source,to:label(deck),before:this.before(t),start:t,last:t,
      rate:0,diff:0,grids:0,split:0,offset:0,half:0,swaps:0,trades:[],parts:0,combo:false}
  }
  step(t,signal,decks,events,grid){
    const dt=t-this.last
    this.last=t
    if(dt<0||dt>.83||signal.lost||!signal.pulse||!decks.length||decks.length>2||!decks.every(valid)){
      this.reset();return
    }
    const each=Math.max(0,Math.min(.28,dt)),pow=(signal.level||0)**2
    if(decks.length===2){
      this.settling=null
      if(!this.solo||!decks.some(d=>d.id===this.solo.source.id)||t-this.solo.start<.35){this.reset();return}
      const incoming=decks.find(d=>d.id!==this.solo.source.id)
      if(!incoming||this.overlap&&incoming.id!==this.overlap.to.id){this.reset();return}
      const m=this.overlap??=this.opened(t,incoming)
      if(incoming.get_title&&!m.to.title)m.to=label(incoming)
      m.last=t
      if(grid){
        m.rate+=each;m.diff+=grid.diff*each
        if(grid.half)m.half+=each
        if(grid.ms!=null){
          m.grids+=each;m.offset+=each*grid.ms
          if(grid.beats>.2)m.split+=each
        }
      }
      for(const {kind,controlTime} of events){
        if(kind==='swap'){
          m.swaps++
          if(m.trades.length<8)m.trades.push(Number.isFinite(controlTime)?Math.max(m.start,Math.min(controlTime,t)):t)
        }
        if(['drums','melody','vocal'].includes(kind))m.parts++
        if(kind==='mashup')m.combo=true
      }
      return
    }
    const deck=decks[0]
    if(!this.solo)this.next(deck,t)
    if(deck.id!==this.solo.source.id){
      const m=this.overlap||this.opened(t,deck)
      this.settling=t-this.solo.start>=.35&&m.to.id===deck.id?{m,t,sum:0,seconds:0}:null
      this.next(deck,t)
    }else if(this.overlap){
      // The original deck stayed. No switch and no artificial booking credit.
      this.next(deck,t)
    }
    this.overlap=null
    const row=this.solo,after=this.settling
    if(deck.get_title)row.source=label(deck)
    row.history.push({t,pow,dt:each})
    while(row.history.length>1&&(row.history[0].t<t-2.27||row.history.length>500))row.history.shift()
    if(!after)return
    if(t-after.t>.14){after.seconds+=each;after.sum+=each*pow}
    if(!after.entry&&t-after.t>=.51){
      const {m}=after
      const entry={i:++this.num,t:after.t,from:m.from,to:row.source,start:m.start,
        blend:after.t-m.start,tempo:m.rate>.66?m.diff/m.rate:null,offset:m.grids>=1.47?m.offset/m.grids:null,
        split:m.grids>=2&&m.split>Math.max(1.2,m.grids*.33),half:m.half>.55&&m.half>m.rate*.6,
        parts:m.parts,combo:m.combo,swaps:m.swaps,trades:m.trades,delta:null}
      after.entry=entry;this.items.push(entry)
      if(this.items.length>120)this.items.shift()
    }
    if(t-after.t>=2.08){
      const a=after.m.before,b=power(after.sum,after.seconds)
      if(a&&b&&after.entry)after.entry.delta=10*Math.log10(b/a)
      this.settling=null
    }
  }
}
export function transitionGuide(item){
  const m=item
  if(Math.abs(m.delta)>=3)return {lesson:'level',tip:'Compare the perceived loudness of each solo section. If the change felt accidental, match trims in cue.'}
  if(m.half)return {lesson:'half',tip:'Check whether two fast beats fit one slow beat. Try swapping on the next shared phrase.'}
  if(m.split&&m.tempo>.45)return {lesson:'drift',tip:'The grid difference persisted with a tempo gap. Compare the kicks eight bars apart before adjusting pitch.'}
  if(m.split)return {lesson:'phase',tip:'The reported grids were apart. Listen for two separate attacks before adjusting the jog.'}
  if(m.parts||m.combo)return {lesson:'stems',tip:'Listen for space between the two hooks. Try making room for the incoming lead a bar earlier.'}
  if(m.blend<2)return {lesson:'phrase',tip:'A short switch can work cleanly. Check whether the incoming one carried the count through.'}
  if(m.swaps)return {lesson:'bass',tip:'Check whether the low end stayed clear at the exchange. Try one bar earlier to compare.'}
  return {lesson:'phrase',tip:'Follow the incoming rhythm across the overlap. Would the hook have more space if the first track left one phrase earlier?'}
}
export function transitionTitle(m){
  const name=d=>'D'+d.id+(d.title?' · '+d.title:'')
  return name(m.from)+'  →  '+name(m.to)
}
export function transitionStats(m){
  const parts=[m.blend<.25?'No measured overlap':seconds(m.blend)+' overlap']
  if(m.tempo!=null)parts.push(m.tempo.toFixed(1)+' BPM apart'+(m.half?' at 2:1':''))
  if(m.offset!=null)parts.push((ms(m.offset)===0?'<5':'~'+ms(m.offset))+' ms mean grid offset')
  if(m.swaps)parts.push(m.swaps===1?'Low EQ trade':m.swaps+' low EQ trades')
  if(m.combo)parts.push('Stem combo')
  else if(m.parts)parts.push(m.parts===1?'Stem control':m.parts+' stem moves')
  if(m.delta!=null)parts.push((m.delta>=.05?'+':'')+(Math.abs(m.delta)<.05?'0.0':m.delta.toFixed(1))+' dB after')
  return parts.join('  ·  ')
}
