import {BandFeel} from './pocket.js'
import {DanceCircle} from './circle.js'
import {accent} from './footwork.js'
import {floorProps} from './crowd-props.js'
import {Floor} from './floor.js'
// Every guest samples a personal musical preference and a second, weaker one.
// Wardrobe and body shape use a separate random stream in dancers.js.
export function random(seed){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
const unit=x=>Math.max(0,Math.min(1,x))
const lerp=(a,b,t)=>a+(b-a)*t
const follow=(a,b,s,dt)=>lerp(a,b,1-Math.exp(-s*dt))
export const tastes=[
  {name:'Slow groovers',tempo:99,level:.32,dance:['sway','rock','roll','shoulders','wave','salsa','glide','liquid','strut','boxRock','fans'],favorites:['break','melody','blend'],gesture:'float'},
  {name:'House dancers',tempo:123,level:.56,dance:['twoStep','skate','roll','heelToe','crossStep','vStep','pivot','salsa','charleston','glide','backStep','boxRock','lace','triple','swivel'],favorites:['blend','transition','swap'],gesture:'trace'},
  {name:'Bass heads',tempo:131,level:.72,dance:['bounce','stomp','rock','kickStep','runner','funk','bassDip','upRock','heelDig','offbeat','hitStop'],favorites:['swap','return','drums'],gesture:'punch'},
  {name:'Cut fans',tempo:112,level:.66,dance:['rock','shuffle','twoStep','crossStep','funk','disco','tut','strut','upRock','hitStop','swivel','heelDig'],favorites:['transition','mashup','drums'],gesture:'point'},
  {name:'Percussion fans',tempo:144,level:.69,dance:['shuffle','skate','stomp','kickStep','heelToe','runner','pivot','pony','charleston','backStep','upRock','offbeat','triple','lace'],favorites:['drums','swap','transition'],gesture:'clap'},
  {name:'Peak chasers',tempo:136,level:.87,dance:['jack','bounce','stomp','kickStep','runner','disco','pony','bassDip','upRock','offbeat','lace','hitStop'],favorites:['return','peak','swap'],gesture:'jump'},
  {name:'Hook singers',tempo:109,level:.51,dance:['roll','sway','twoStep','shoulders','disco','wave','vogue','glide','liquid','strut','fans','swivel','boxRock'],favorites:['vocal','melody','mashup'],gesture:'sing'},
  {name:'Remix fans',tempo:126,level:.62,dance:['jack','rock','skate','crossStep','vogue','funk','vStep','tut','liquid','backStep','triple','fans','hitStop'],favorites:['mashup','vocal','melody'],gesture:'wave'}
]
export const cues={
  blend:'Long blend',transition:'Deck handoff',swap:'Bass swap',vocal:'Vocal stem',melody:'Instrument stem',
  drums:'Drum stem',mashup:'Layered stems',break:'Breakdown',return:'Bass return',peak:'Energy lift',
  dip:'Energy dip',gap:'Quiet floor',texture:'New texture'
}
const emphasis=[
  [0,0,1,3,6], [1,1,2,5,7], [0,1,6,7], [0,3,4,6], [2,5,5,7], [0,1,4,6], [2,2,3,4,5], [1,5,6,7]
]
const choose=(r,a)=>a[Math.floor(r()*a.length)]
const gestures={break:['float','trace','heart'],return:['jump','wave','punch'],blend:['trace','float','snap'],swap:['punch','point','wind','pull'],
  drums:['clap','punch','wind','wheel'],melody:['float','trace','heart'],vocal:['sing','wave','heart'],mashup:['point','sing','wave','wheel'],
  transition:['point','clap','salute'],peak:['wave','jump'],texture:['trace','snap']}
const affinity=(taste,cue)=>{
  if(cue==='texture')return taste.favorites.includes('melody')?.87:taste.favorites.includes('drums')?.58:.19
  if(cue==='blend'&&taste.favorites.includes('mashup'))return .66
  const f=taste.favorites.indexOf(cue)
  return f<0?.12:[1,.84,.7][f]
}
export function preference(p,kind){
  return Math.max(affinity(p.taste,kind),affinity(p.secondary,kind)*p.openness)
}
function personality(r,j,room,index,tasteId){
  const pool=emphasis[room]||emphasis[1]
  const id=tasteId??(r()<.29?choose(r,pool):(index+room*3)%8)
  const other=(id+1+Math.floor(r()*7))%8,taste=tastes[id]
  const style=choose(r,taste.dance)
  return {id,taste,secondaryId:other,secondary:tastes[other],openness:.34+r()*.4,ideal:taste.level+(r()-.5)*.16,
    preferred:taste.tempo+(r()-.5)*23,threshold:.14+r()*.46,enthusiasm:.68+r()*.54,
    timing:r()*.134-.044,lag:.09+r()*.5+j*.044,attraction:r(),hand:r()<.5?1:-1,
    social:r(),half:r()<(id===0?.65:.13),rate:.85+r()*.36,flair:.64+r()*.63,stride:.6+r()*.53,
    sway:.64+r()*.6,elastic:.63+r()*.59,phase:r()*Math.PI*2,side:r()<.5?1:-1,
    style,old:style,weight:1,changeAt:4+4*Math.floor(r()*5),beatPeriod:8*(1+Math.floor(r()*3)),
    excitement:.13,a:0,tracking:0,stamina:.7+r()*.3,charge:0,attention:0,
    gesture:'',reaction:0,started:-50,until:-1,restUntil:-1,turn:0,smile:0,pending:null,
    friend:-1,friendSide:0,wait:0,remember:{},poseSeed:r()}
}
// Position in the room affects delay and company, never a guest's dance vocabulary.
export class Audience{
  constructor(layout,room,seed=909){
    this.seed=seed;this.room=room;this.layout=layout;this.reset()
  }
  reset(){
    const r=this.r=random(this.seed+this.room*811)
    this.people=this.layout.map(({row,tasteId},i)=>personality(r,row,this.room,i,tasteId))
    for(const [i,p] of this.people.entries()){
      const a=this.layout[i],n=this.layout[i+1]
      if(n&&a.row===n.row&&n.x-a.x<1.65&&p.friend<0&&r()<.74){
        p.friend=i+1;p.friendSide=1
        this.people[i+1].friend=i;this.people[i+1].friendSide=-1
      }
    }
    this.feel=new BandFeel()
    this.circle=new DanceCircle(this.layout)
    this.floor=new Floor(this.layout,this.people,this.room)
    this.known=new Map(this.layout.map((place,i)=>[place.key,this.people[i]]).filter(([id])=>id))
    this.t=0;this.since=0;this.energy=0;this.hi=.3;this.low=.5;this.silence=0;this.total=0;this.cover=0
    this.sizes=new Uint16Array(tastes.length)
    for(const p of this.people)this.sizes[p.id]++
    this.stats={byTaste:new Uint16Array(tastes.length),moving:0,lit:0,hands:0,total:this.people.length,line:'',event:'',lead:''}
    this.highlights=[];this.readings=[];this.recent=null;this.lastCue=-20;this.lastChange=-20
  }
  beginSlot(){
    // Preserve the live poses and energy. Leave the opener's reactions,
    // arrivals, delayed gestures and reports with the opener.
    this.total=0;this.cover=0;this.highlights=[];this.readings=[];this.recent=null
    this.lastCue=-20;this.lastChange=-20;this.stats.line='';this.stats.event=''
    this.circle.reset()
    this.floor.draws={};this.floor.arrivals=this.floor.returns=this.floor.pairs=0
    for(const w of this.floor.routes)w.reason=null
    for(const p of this.people){
      p.reactions=0;p.strongest=null;p.pending=null;p.lastHit=null;p.echo=null;p.join=null;p.saluted=false;p.recognized=null;p.prop=null;p.film=null;p.nextProp=0;p.seenProp=null
    }
  }
  queue(kind,strength=1,t=this.t){
    if(!cues[kind]||!this.people.length)return
    const r=this.r,now=this.t,hit=unit(strength),groups=new Uint16Array(tastes.length)
    if(kind==='dip'||kind==='gap'){
      for(const p of this.people){
        p.excitement*=p.id===0?.91:.68;p.attention+=.21;p.until=Math.min(now+.35,p.until);p.pending=null
      }
      this.stats.line=kind==='gap'?'Some dancers pause to listen.':'A few dancers ease back into a sway.'
      this.stats.event=cues[kind];this.lastCue=now;this.recent=null
      return
    }
    const event={kind,t,n:0,counts:groups,at:now}
    for(const p of this.people){
      const pref=preference(p,kind)
      const last=p.remember[kind]??-60,novelty=.14+.86*unit((now-last)/9)
      const strength=unit((pref*.98+.16*p.attraction)*hit*(.83+.32*p.enthusiasm)*novelty)
      p.remember[kind]=now
      // Most people keep dancing through a blend. Reserve overt gestures
      // for a smaller group, especially when only the texture changed.
      const odds=kind==='texture'?.42:kind==='blend'?.59:kind==='transition'?.84:1.075
      if(strength<.32||r()>Math.pow(strength,1.55)*odds)continue
      let move=(r()<.63||kind==='break')?choose(r,gestures[kind]):p.taste.gesture
      if(move==='jump'&&(this.room===0||this.energy<.32||p.stamina<.22))move='wave'
      if(move==='heart'&&p.a<.18)move='snap'
      const a=unit(strength+.1)
      if(!p.pending||a>=p.pending.a*.83){
        p.pending={at:now+p.lag+r()*.21,a,move,span:(1.18+r()*2.3)*((kind==='blend'||kind==='break')?1.46:1),event}
      }
    }
    this.readings.push(event);this.recent=event
  }
  update(beat,energy,dt,bpm,audio,events=[]){
    const r=this.r,people=this.people,now=this.t+=dt
    const playing=!!audio?.pulse&&!audio.lost,energyNow=playing?energy:0
    this.silence=playing?0:this.silence+dt
    this.energy=follow(this.energy,energyNow,1.65,dt)
    this.low=follow(this.low,playing?unit((audio.bass??.6)*.77):0,3,dt)
    this.hi=follow(this.hi,playing?unit(audio.shimmer??.4):0,2.7,dt)
    for(const e of events)if((playing||e.kind==='gap')&&!(e.strength<.26))this.queue(e.kind,e.strength,e.t)
    if(!playing&&this.silence>.42){
      for(const p of people){p.pending=null;p.until=Math.min(now+.26,p.until)}
      this.recent=null
    }
    for(const notice of audio?.recognition||[]){
      const p=this.known.get(notice.key)
      if(!p||!playing)continue
      p.recognized=notice;p.recognizedAt=now
      this.stats.recognition={...notice,until:now+4.7}
    }
    if(this.stats.recognition?.until<now)delete this.stats.recognition
    this.feel.sample(audio,dt)
    this.floor.step(now,people,playing,this.energy,this.stats)
    let moving=0,lit=0,hands=0,responding=0
    const byTaste=this.stats.byTaste
    byTaste.fill(0)
    const score=new Float32Array(tastes.length),counts=new Uint16Array(tastes.length)
    for(let i=0;i<people.length;i++){
      const p=people[i],partner=people[p.friend]
      const away=p.route?.away
      const friend=away||partner?.route?.away?null:partner
      if(!playing||!friend){p.echo=null;p.wait=0;p.join=null;p.attention=0}
      p.dt=dt
      const half=bpm>151?bpm*.5:bpm
      const tempo=1-unit(Math.min(Math.abs(half-p.preferred),Math.abs(bpm-p.preferred))/60)
      const fit=1-unit(Math.abs(this.energy-p.ideal)*1.83)
      const color=p.id===2?this.low:p.id===4?this.hi:p.id===0?1-this.hi*.75:
        p.id===5?this.energy:p.id===6?(audio?.melody??.5):p.id===1?unit(audio?.rhythm??.8):.56
      const company=friend?p.social*(friend.excitement-.36):0
      const mismatched=Math.abs(this.energy-p.ideal)>.29&&p.reaction<.06&&now-p.started>5
      p.disconnect=follow(p.disconnect||0,mismatched&&playing?1:0,mismatched?.082:.7,dt)
      const sense=playing&&audio?.response
      // Some dancers settle deeper into a continuous rhythm. Others wait
      // for a changing lead, percussion or cut. Let the movement linger
      // between gestures without continually sending 'hands up' events.
      const feel=!sense?0:
        p.id===1?.13*sense.carry+.16*sense.blend:
        p.id===0?.09*sense.carry+.13*sense.blend:
        p.id===4?.12*audio.listening.upper+.06*sense.carry:
        p.id===6||p.id===7?.12*sense.change+.12*sense.blend:
        p.id===3?.08*sense.change:.035*sense.carry
      const ambiguity=sense?(audio.listening.tension||0)*(p.id===1||p.id===4?.24:p.id===3?.06:.14):0
      const like=.43*fit+.14*tempo+.29*color+.14*this.energy+feel-ambiguity
      const desire=unit((like*p.enthusiasm-p.threshold*.54+.13*company+.16*p.charge-.155*p.disconnect*(1-p.openness*.56))*1.34)
      const awake=playing?unit(energyNow*6+.035):0
      p.excitement=follow(p.excitement,awake*desire,p.rate*(desire>p.excitement?1.65:.82),dt)
      if(now>p.restUntil){
        p.stamina=unit(p.stamina+dt*(away?.076:.023-.068*p.a*p.a))
        if(p.stamina<.09)p.restUntil=now+3.8+r()*6.4
      }else p.stamina=unit(p.stamina+dt*.132)
      if(p.pending&&now>=p.pending.at){
        const {a,move,span,event}=p.pending
        p.pending=null
        if(now>p.until-.25||a>p.charge*.91){
          p.started=now;p.until=now+span;p.gesture=move;p.charge=a;p.cue=event.kind
          p.attention+=.24;p.restUntil=-1
          p.lastHit={kind:event.kind,t:event.t,at:now,a};p.reactions=(p.reactions||0)+1
          if(!p.strongest||p.strongest.a<a)p.strongest=p.lastHit
          event.counts[p.id]++;event.n++
          if(friend&&p.social>.32&&friend.social>.26&&r()<.68){
            friend.wait=now+.35+r()*.48
            if(!p.echo&&!friend.echo&&now>(p.nextDuo||0)&&now>(friend.nextDuo||0)){
              friend.join={from:i,beat:Math.floor(beat)+2}
              p.attention=.94
            }
          }
        }
      }
      // A wave of recognition belongs to this individual. It cannot create
      // a logged mix move, a strongest-hit statistic or another score.
      if(p.recognized&&!p.saluted&&playing&&now>p.recognizedAt+.2+p.lag&&!p.pending){
        p.saluted=true;p.started=now;p.until=now+2.86;p.charge=.94;p.restUntil=-1
        p.gesture=p.recognized.kind==='record'?(p.id%2?'sing':'heart'):p.taste.gesture
        p.smile=1;p.attention=1.24
      }
      if(p.wait&&p.wait<now){
        p.wait=0
        if(playing){p.attention=1;p.excitement=unit(p.excitement+.12*p.social)}
      }
      if(p.join&&beat>=p.join.beat){
        if(friend&&friend.a>.21&&p.a>.17&&!friend.echo&&!p.echo){
          // A response from a friend can lead to four counts of shared
          // footwork. It never counts as another reaction to the DJ.
          p.old=p.style;p.style=friend.style;p.weight=0
          const start=p.join.beat,air=[p,friend].some(d=>d.gesture==='jump'&&d.reaction>.2)
          p.echo={start,air,to:start+4,leader:false};friend.echo={start,air,to:start+4,leader:true}
          friend.join=null
          p.nextDuo=friend.nextDuo=now+8
          p.changeAt=Math.max(p.changeAt,beat+4);friend.changeAt=Math.max(friend.changeAt,beat+4)
          p.attention=friend.attention=1.14
          this.floor.pairs++
        }
        p.join=null
      }
      if(p.echo&&beat>=p.echo.to)p.echo=null
      const envelope=unit((now-p.started)/.34)*unit((p.until-now)/.56)
      p.reaction=follow(p.reaction,envelope*p.charge,11,dt)
      if(now>p.until)p.charge=follow(p.charge,0,2,dt)
      const turn=friend&&p.attention>.46?p.friendSide:0
      p.turn=follow(p.turn,turn,3.55,dt);p.attention=Math.max(0,p.attention-dt*.41)
      const personal=unit((p.excitement-.06)*(.68+.51*this.energy)+.31*p.reaction)
      const aim=personal*(away?p.route.mode==='edge'?.18:.05:now<p.restUntil?.26:1)*([.84,1,.98,.94,1.06,.91,1.05,1][this.room]||1)
      p.a=follow(p.a,unit(aim),p.rate*(aim>p.a?3.8:1.73),dt)
      p.tracking=follow(p.tracking,awake*(.2+.8*unit(p.a*1.9)),3,dt)
      this.feel.listen(p,dt)
      const ease=(.28+.46*p.poseSeed)*unit(1.4*p.excitement-.36)
      p.smile=follow(p.smile,unit(ease+.58*p.reaction+.36*Math.abs(p.turn)),3,dt)
      if(beat>=p.changeAt){
        p.changeAt=(Math.floor(beat/4)*4)+p.beatPeriod
        if(r()<.53&&friend)p.attention=.39+p.social*.56
        // Small independent flourishes between musical events. These never
        // count toward the measured response to a specific mix change.
        if(!p.pending&&now>p.until+1.4&&p.a>.43&&r()<.27+.4*p.social){
          p.cue=null;p.started=now;p.until=now+1.55+r()*1.95;p.charge=.42+.35*p.a
          p.gesture=r()<.65?p.taste.gesture:choose(r,['point','trace','clap','snap','wind'])
        }
        p.old=p.style
        p.style=this.energy<.33?choose(r,['sway','roll','rock','shoulders','heelToe','wave','glide','liquid','strut','fans','boxRock']):choose(r,r()<.22?p.secondary.dance:p.taste.dance)
        if(this.energy>.29)p.style=accent(p,now)||p.style
        p.weight=0
      }
      p.weight=unit(p.weight+dt*1.27)
      if(p.a>.29&&!away){moving++;byTaste[p.id]++}
      if(p.a>.67&&!away)lit++
      if(p.reaction>.34){hands++;if(p.cue)responding++}
      score[p.id]+=p.a;counts[p.id]++
    }
    let id=0
    for(let j=1;j<score.length;j++)if(score[j]/(counts[j]||1)>score[id]/(counts[id]||1))id=j
    const stats=this.stats
    floorProps(people,this.layout,this.room,now,playing,stats)
    stats.circle=this.circle.update(people,beat,now,playing,this.energy)
    stats.moving=moving;stats.lit=lit;stats.hands=hands;stats.responding=responding;stats.lead=tastes[id].name
    if(playing){this.total+=dt;this.cover+=dt*moving/Math.max(1,people.length)}
    const e=this.recent
    if(e&&e.n&&now-e.at>.56){
      const lead=tastes[e.counts.indexOf(Math.max(...e.counts))].name
      stats.event=cues[e.kind];stats.line=lead+' led the reaction · '+e.n+' responded'
      this.lastCue=e.at
      if(now-e.at>3)this.recent=null
    }
    // A second cue can arrive before the back row has reacted to the first.
    while(this.readings.length&&now-this.readings[0].at>=1.5){
      const q=this.readings.shift()
      if(!q.n)continue
      const lead=tastes[q.counts.indexOf(Math.max(...q.counts))].name
      this.highlights.push({t:q.t,n:q.n,lead,kind:q.kind,groups:Array.from(q.counts)})
      if(this.highlights.length>40)this.highlights.splice(this.highlights.findIndex(x=>x.n===Math.min(...this.highlights.map(h=>h.n))),1)
    }
    if(now-this.lastCue>3.8){stats.line='';stats.event=''}
    return stats
  }
  report(){
    const highlights=this.highlights.slice()
    for(const q of this.readings){
      if(!q.n)continue
      const lead=tastes[q.counts.indexOf(Math.max(...q.counts))].name
      highlights.push({t:q.t,n:q.n,lead,kind:q.kind,groups:Array.from(q.counts)})
    }
    const best=[...highlights].sort((a,b)=>b.n-a.n)[0]
    const regulars=[]
    for(const [index,place] of this.layout.entries())if(place.key){
      const p=this.people[index]
      regulars.push({key:place.key,name:place.name,reactions:p.reactions||0,favorite:p.strongest?.kind,t:p.strongest?.t,recognized:p.recognized,film:p.film})
    }
    return {sizes:Array.from(this.sizes),traffic:this.floor.report(),regulars,highlights,moving:this.total?Math.round(100*this.cover/this.total):0,guests:this.people.length,best}
  }
}
