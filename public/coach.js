import {LevelTrace} from './level-trace.js'
import {TempoMap} from './set-arc.js'
import {Transfers} from './transfers.js'
import {Phrases} from './phrases.js'
import {gridDifference} from './timing.js'
import {stamp} from './engine.js'

const db=rms=>20*Math.log10(Math.max(.00001,rms))
const roundedMS=v=>v<5?'<10':String(Math.round(v*.1)*10)
const time=s=>Math.round(s)+'s'
const rate=d=>d.diff.toFixed(1)+' BPM '+(d.half?'at 2:1':'apart')
const gap=d=>d?.ms==null?'':('~'+roundedMS(d.ms)+' ms')
const cues={swap:'Low EQ trade with bass present',vocal:'Vocal control on air',melody:'Instrument control on air',drums:'Drum control on air',mashup:'Parts changed on two decks',transition:'Pulse held on the deck change',blend:'Both decks held the groove',break:'Low end pulled back',return:'Bass returned',dip:'Energy fell on the handoff'}
const exercises={
  phase:'Compare the kicks in cue. Correct a steady offset with a jog.',
  drift:'Count eight bars. Do the kicks get farther apart?',
  phrase:'Count the bars into the next hook. Try the first beat of a new phrase.',
  level:'Compare equally loud sections in cue before the switch.',
  bass:'Try trading the two low EQs on the same downbeat.',
  stems:'Clear the old lead before the next hook comes in.',
  release:'Keep an audible pulse under the break, then return on the one.',
  half:'Count two fast beats for each slow beat. Check the phrase starts.'
}
function describeGrid(d){
  if(!d)return 'Waiting for two deck tempos'
  return rate(d)+(d.ms!=null?'  ·  '+gap(d)+(d.ahead?' D'+d.ahead+' grid ahead':' grid offset'):'')
}
function summaryLine(s){
  const plural=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
  const mix=[s.handoffs?plural(s.handoffs,'handoff'):null,s.swaps?plural(s.swaps,'low trade'):null,s.stems?plural(s.stems,'stem move'):null,s.duets?plural(s.duets,'two-deck combo'):null]
  return mix.filter(Boolean).join('  ·  ')
}
export function practiceAdvice(id){return exercises[id]||'Use M to mark moments worth hearing again.'}
// Record short measurements and timestamps only. The player decides whether
// to arm the separate live audio replay buffer. Never assume a gesture from
// a master alone or turn this advice into a scoring bonus.
export class MixCoach{
  constructor(skill='',physical=false){
    this.trace=new LevelTrace()
    this.transfers=physical?new Transfers():null;this.count=new Phrases();this.tempo=new TempoMap();this.skill=skill;this.physical=physical;this.marks=[];this.pulse=0;this.last=0;this.samples=[];this.after=null
    this.deckTime=0;this.dual=0;this.longest=0;this.pair='';this.compared=0;this.offset=0;this.fast=0;this.ready=0
    this.handoffs=0;this.swaps=0;this.stems=0;this.duets=0;this.half=0;this.returns=0;this.current=0
    this.high=0;this.highAt=null;this.lastHigh=-4;this.change=null;this.next=0;this.lastAction='';this.until=0
    this.strongest=0
  }
  bookmark(t){
    if(!Number.isFinite(t)||t<0||this.marks.length>=12||t-(this.marks.at(-1)?.t??-5)<1.5)return null
    const mark={t,tag:'Marker '+(this.marks.length+1),copy:this.count.position(t)+'You marked this moment. Listen to the lead-in and the next few beats. What would you keep or change?'}
    this.marks.push(mark);return mark
  }
  step(t,now,s,decks,events,bpm=s.bpm,source=s.kind){
    this.count.advance(t,bpm,source,s,events)
    const gap=t-this.last,dt=Math.max(0,Math.min(.32,gap));this.last=t
    const signal=s.pulse&&!s.lost
    this.tempo.sample(t,bpm,source,signal)
    this.trace.sample(t,gap,s)
    if(!signal||gap>.85){
      this.samples=[];this.after=null;this.dual=0;this.pair='';this.grid=null;this.current=0;this.until=0
      if(!signal){this.transfers?.reset();return}
    }
    this.pulse+=dt
    if(s.peak>.988&&t-this.lastHigh>.45){
      this.high++;this.highAt??=t;this.lastHigh=t
    }
    const power=(s.level||0)**2
    this.current=this.current?this.current+(power-this.current)*(1-Math.exp(-dt/.44)):power
    if(decks.length)this.deckTime+=dt
    if(decks.length===2){
      const pair=decks.map(d=>d.id).sort().join(' / ')
      if(this.pair!==pair)this.dual=0
      this.pair=pair;this.dual+=dt;this.longest=Math.max(this.longest,this.dual)
      this.grid=gridDifference(decks,now)
      const g=this.grid
      if(g){
        if(g.half)this.half+=dt
        if(g.ms!=null){
          this.compared+=dt
          if(g.beats>.20){
            this.offset+=dt
            if(g.ms>this.strongest){this.strongest=g.ms;this.offsetAt=t}
          }
          if(g.diff>.45)this.fast+=dt
        }
      }
    }else{this.grid=null;this.dual=0;this.pair=''}
    this.transfers?.step(t,s,decks,events,this.grid)
    for(const {kind} of events){
      if(cues[kind]){this.lastAction=cues[kind];this.until=t+4}
      if(kind==='swap')this.swaps++
      if(kind==='mashup')this.duets++
      if(['vocal','melody','drums'].includes(kind))this.stems++
      if(kind==='return')this.returns++
      if(kind==='transition'||kind==='dip'){
        this.handoffs++
        if(this.samples.length>=10&&t-this.samples[0].t>1.65){
          this.after={t,before:this.samples.reduce((acc,v)=>acc+v.pow,0)/this.samples.length,sum:0,n:0}
        }
      }
    }
    if(t<this.next)return
    this.next=t+.11
    this.samples.push({t,pow:power})
    while(this.samples.length&&this.samples[0].t<t-2.25)this.samples.shift()
    const a=this.after
    if(a&&t-a.t>.16){
      a.sum+=power;a.n++
      if(t-a.t>=2.25){
        const delta=10*Math.log10(Math.max(1e-9,a.sum/a.n)/Math.max(1e-9,a.before))
        if(a.n>=9&&(!this.change||Math.abs(delta)>Math.abs(this.change.delta)))this.change={t:a.t,delta}
        this.after=null
      }
    }
  }
  lines(t,s,ds){
    const grid=this.grid,live=s.pulse&&!s.lost,amp=db(Math.sqrt(this.current))
    const signal=!live?'Waiting for music':Math.round(amp)+' dBFS RMS  ·  '+Math.round(s.energy*100)+'% energy'
    const sub=!live?'Check the selected master feed.':ds.length===2?'D'+this.pair.replace(' / ',' + D')+'   '+time(this.dual)+'   /   '+describeGrid(grid):
      ds.length>2?'More than two decks · grid comparison paused':ds.length===1?'D'+ds[0].id+' on air  ·  Open a second deck to compare':this.physical?'Master only  ·  No audible deck data':'Recording  ·  Master audio only'
    let tip=this.until>t?this.lastAction:practiceAdvice(this.skill)
    if(!live)tip='Audio marks will appear in your set review.'
    else if(t-this.lastHigh<3&&this.high>=3)tip='Peaks near full scale. Check your master and input meters.'
    else if(this.dual>2&&grid&&this.until<=t){
      if(grid.half)tip='Possible double time. Compare two fast beats with one slow beat.'
      else if(grid.diff>.45&&grid.diff<3)tip='The grids may drift. Check the kicks now and in eight bars.'
      else if(grid.ms!=null&&grid.beats>.2)tip='Grids separated. Listen for doubled attacks before nudging.'
      else if(grid.diff>3)tip='Big tempo change. Try matching phrase starts or making a clean cut.'
    }
    return {signal,sub,tip}
  }
  summary(){
    if(this.pulse<1)return null
    const source=this.deckTime>=1?'Audio + deck activity':'Master audio only'
    const detail=[]
    if(this.deckTime>=1)detail.push(time(this.deckTime)+' with deck data')
    if(this.longest>=1)detail.push(time(this.longest)+' longest two-deck overlap')
    if(this.compared>=2)detail.push(time(this.compared)+' with both grids')
    if(this.half>=2)detail.push(time(this.half)+' near 2:1 tempo')
    if(this.returns)detail.push(this.returns+' bass return'+(this.returns===1?'':'s'))
    const speed=this.tempo.overview()
    if(speed)detail.push(speed)
    const actions=summaryLine(this)
    if(actions)detail.push(actions)
    return {source,detail:detail.join('  ·  ')||'Levels, energy and pulse. Individual controls couldn’t be verified.'}
  }
  report(notes){
    let suggestion=''
    if(this.high>=3){
      notes.push({tag:'Headroom',t:this.highAt,copy:'Several sampled peaks came within about 0.1 dB of full scale. Check the capture gain and master meters. This alone doesn’t establish clipping.'})
      suggestion='level'
    }
    if(this.change&&Math.abs(this.change.delta)>=3){
      const {delta,t}=this.change
      notes.push({tag:'Level change',t,copy:'The master was about '+Math.abs(delta).toFixed(1)+' dB '+(delta<0?'quieter':'louder')+' over the two seconds after this handoff. Compare the trims and check whether the change fits the phrase.'})
      suggestion||='level'
    }
    if(this.compared>=4&&this.offset>Math.max(2,.32*this.compared)){
      const drift=this.fast>this.compared*.5
      const existing=notes.find(n=>n.tag==='Grid')
      const note={tag:'Grid',t:this.offsetAt,copy:'The two grids were over a fifth of a beat apart for about '+time(this.offset)+' of '+time(this.compared)+' compared. '+(drift?'Check the pitch first.':'Listen for a double hit before nudging.')+' Grid errors or syncopation can also explain the gap.'}
      if(existing)Object.assign(existing,note)
      else if(['phase','drift','half'].includes(this.skill))notes.push(note)
      if(existing||this.skill)suggestion||=drift?'drift':'phase'
    }
    if(this.half>=3)suggestion||='half'
    const phrase=this.count.review()
    if(phrase)notes.push(phrase)
    this.tempo.notes(notes)
    notes.push(...this.marks)
    return this.skill||suggestion
  }
}

export function previousTake(s,room,kind){
  return s.history.find(g=>g.id===room&&g.kind===kind&&g.metrics?.length===4)
}
export function deltaText(prior,score,metrics,names){
  if(!prior)return ''
  const rise=score-prior.score
  const diff=metrics.map((v,i)=>v-prior.metrics[i])
  const best=diff.findIndex(x=>Math.abs(x)===Math.max(...diff.map(Math.abs)))
  const change=best>=0&&diff[best]?'  ·  '+names[best]+' '+(diff[best]>0?'+':'')+diff[best]:''
  return 'Compared with night '+prior.night+' here  /  '+(rise===0?'Same score':(rise>0?'+':'')+rise+' points')+change
}
