import {blocks} from './city-map.js'
import {rooms} from './engine.js'
import {regulars} from './regulars.js'
import {neighbors} from './street-stories.js'
import {cueCount} from './street-rhythm.js'

// A gig advances the calendar. Menus, elapsed time, practice and a missed
// invitation never reroll it. No timers run while the player is away.
const keys=Object.keys(neighbors)
const valid=k=>typeof k==='string'&&Object.hasOwn(neighbors,k)
const district=key=>blocks.findIndex(b=>b.people.includes(key))
const number=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
const last=(s,key)=>s.neighborhood?.entries.find(e=>e.key===key)?.night||0
export const streetParties=[
  {name:'Needle Drop',bpm:112,tone:'#ff89c2',second:'#ffda70',flavor:'Disco',prop:'record'},
  {name:'Canal Jam',bpm:128,tone:'#64efff',second:'#ff8d63',flavor:'Garage',prop:'cabinet'},
  {name:'Sunset Steps',bpm:104,tone:'#ffb64c',second:'#85ffe2',flavor:'Island funk',prop:'sun'},
  {name:'Orbit Club',bpm:124,tone:'#cf9fff',second:'#71fff0',flavor:'Cosmic house',prop:'planet'}
]

const prompts={
  zig:['I saved the last two shots on this roll. Want one under the sign?',
    'I keep ending up behind the camera. Want to get in the frame together?',
    'That one’s going up over my desk.','I look like I’m about to drop the camera. Perfect.',
    'I’ve got a flash for the downbeat. Can you clap it back?'],
  vinyl:['The shop’s closed. Want a photo in the window before I kill the lights?',
    'I need a picture for the staff picks shelf. You count as staff by now.',
    'That’s the next staff picks cover.','I’m keeping the outtake, too.',
    'I found a disco break on the last record in the crate. Let’s try it outside.'],
  ren:['Before you ask, no scores tonight. Just a photo by the canal?',
    'I need proof we can stand together without arguing over the next track.',
    'Let’s put that one on a bill someday.','Okay, your pose wins. Don’t tell the others.',
    'We dragged the sound system out by the canal. Want to trade a few bars?'],
  nate:['I finally fixed that blue sign. Come stand under it with me?',
    'Got the whole block glowing again. Quick shot before somebody blows a fuse?',
    'Look at that blue. Worth the climb.','We look like a band. I call drums.',
    'The speakers are back together. Come try a rhythm with me by the water.'],
  mila:['The sky is the same color as my new print. Come be on the cover?',
    'I’m making a little zine about people I like. Can we get one picture?',
    'I’m giving this one a whole page.','That pose is going on a sticker.',
    'We’ve got a sunset, a drum and a few friends. Come join our circle.'],
  ellis:['I swapped a shift. Want a sunset picture while I’m on this side of the door?',
    'You know everyone in my pictures except me. Time we fixed that.',
    'I’m glad I took the night off.','This is going in the staff room.',
    'The line outside started dancing. Help me teach them the next four beats?'],
  ara:['I got the lights to follow us. Come test them before the last train?',
    'I found a spot where the whole station looks purple. Meet me for a picture?',
    'That’s my new lighting reference.','We look like a bootleg sci-fi movie. I love it.',
    'I wired the lights to the drums. Play a few hits and watch the floor.'],
  solis:['I know where to stand to get the whole sky behind us. One picture?',
    'We keep taking this train together. Let’s get a picture at our stop.',
    'That one makes me want to stay.','We missed a train for this. Absolutely worth it.',
    'The late train is ours for a few bars. Can you echo what I play?']
}

const doorways=(key,limit)=>blocks[district(key)].places.filter(p=>p.kind==='gig'&&p.room<=limit)
function plan(s){
  const night=s.night
  if(night%6===5)return null
  const party=night%3===0
  const known=keys.filter(k=>s.bonds?.[k]?.length||s.hearts?.[k]>0||s.together?.[k]>0)
  if(!known.length&&!party){
    if(night===1)return null
    known.push('zig')
  }
  // Every third career night the train reaches a new block. Alternate the
  // two hosts on later visits so both get a turn, even on the same save.
  const where=party?night/3%4:-1
  const walking=night%6===2?known.filter(k=>doorways(k,s.unlocked).length):[]
  const pool=party?blocks[where].people.slice():walking.length?walking:known
  const offset=Math.floor(night/12)%2
  const key=party?pool[offset]:pool.sort((a,b)=>last(s,a)-last(s,b)||
    (s.hearts[b]||0)-(s.hearts[a]||0)||
    ((keys.indexOf(a)+night)%keys.length)-((keys.indexOf(b)+night)%keys.length))[0]
  const slot={night,key,party,area:district(key),tier:Math.min(2,Math.floor(s.unlocked/3)),later:false}
  if(walking.length){
    const doors=doorways(key,s.unlocked)
    const previous=s.neighborhood?.entries.find(e=>e.key===key&&e.walk!=null)
    slot.walk=doors.findLast(p=>p.room!==previous?.walk)?.room??doors[0].room
  }
  return slot
}
function readSlot(raw,night,done=false,unlocked=7){
  if(!raw||!number(raw.night,night)||!raw.night||!valid(raw.key))return null
  const {key,area,party,tier}=raw,n=raw.night
  if(district(key)!==area||party!==(n%3===0)||n%6===5||!number(tier,2))return null
  if(party&&(area!==n/3%4||blocks[area].people[Math.floor(n/12)%2]!==key))return null
  const value={night:n,key,area,party,tier}
  if(raw.walk!=null){
    if(n%6!==2||!doorways(key,unlocked).some(p=>p.room===raw.walk))return null
    value.walk=raw.walk
    if(done)return value
  }
  if(!done)return n===night?{...value,later:raw.later===true}:null
  if(party){
    if(!number(raw.hits,12)||raw.total!==cueCount(area,tier)||raw.hits>raw.total)return null
    return {...value,hits:raw.hits,total:raw.total}
  }
  return number(raw.pose,1)?{...value,pose:raw.pose}:null
}
export function readNightOut(raw,night,unlocked=7){
  const entries=[]
  for(const item of Array.isArray(raw?.entries)?raw.entries.slice(0,24):[]){
    const e=readSlot(item,night,true,unlocked)
    if(e&&(!entries.length||e.night<entries.at(-1).night))entries.push(e)
  }
  return {slot:entries[0]?.night===night?null:readSlot(raw?.slot,night,false,unlocked),entries}
}
export const thisNight=s=>s.neighborhood?.entries[0]?.night===s.night?s.neighborhood.entries[0]:null
export function scheduleNight(s){
  const calendar=s.neighborhood
  if(thisNight(s)){calendar.slot=null;return}
  if(calendar.slot?.night!==s.night)calendar.slot=plan(s)
}
export function tonight(s,includeLater=false,allowReplay=false){
  const outing=thisNight(s)
  if(outing&&!allowReplay)return null
  const slot=outing||(s.neighborhood?.slot?.night===s.night?s.neighborhood.slot:plan(s))
  if(!slot||!includeLater&&slot.later)return null
  const {party,area,key}=slot,show=party?streetParties[area]:null
  const line=slot.walk!=null?'I’m heading to '+rooms[slot.walk].name+'. Walk with me?':prompts[key][party?4:(s.bonds?.[key]?.at(-1)?.reply??(last(s,key)?1:0))]
  return {...slot,name:regulars[key].name,place:blocks[area].name,line,replay:!!outing,
    title:nightLabel(slot),color:neighbors[key].color,show}
}
export function later(s,pick){
  const slot=tonight(s)
  if(!slot||slot.night!==pick?.night||slot.key!==pick.key)return false
  scheduleNight(s);s.neighborhood.slot.later=true
  return true
}
export function rememberNight(s,pick,outcome){
  const slot=tonight(s,true)
  if(!slot||slot.night!==pick?.night||slot.key!==pick.key)return null
  const {night,key,area,party,tier,walk}=slot
  if(walk!=null&&outcome?.door!==walk)return null
  const entry=readSlot({night,key,area,party,tier,walk,pose:outcome?.pose,hits:outcome?.hits,total:outcome?.total},s.night,true,s.unlocked)
  if(!entry)return null
  s.neighborhood.entries.unshift(entry)
  s.neighborhood.entries.length=Math.min(24,s.neighborhood.entries.length)
  s.neighborhood.slot=null
  const hearts=s.hearts[key]||0
  s.hearts[key]=Math.min(5,hearts+1)
  return {entry,earned:s.hearts[key]-hearts,line:outingLine(entry,outcome)}
}

export function outingLine(p,outcome){
  if(p.walk!=null)return 'Here we are. Save me a spot by the booth.'
  if(!p.party)return prompts[p.key][outcome.pose+2]
  if(!outcome.hits)return outcome.taps?'Try counting four before you clap back.':'Glad you stayed for the last bar.'
  if(outcome.extra>1)return 'You caught the groove. Try leaving the dark beats quiet.'
  if(outcome.hits===outcome.total)return 'Every echo landed. That last one got the whole block moving.'
  if(outcome.late>1&&outcome.late>outcome.early)return 'Try clapping a touch earlier. Count along with me.'
  if(outcome.early>1)return 'Let the kick come to you. You were just ahead of it.'
  return 'That corner is going to be our spot from now on.'
}

export const nightLabel=e=>e.walk!=null?'Walk to '+rooms[e.walk].name:e.party?streetParties[e.area].name:'Photo walk'
export const nightDetail=e=>e.walk!=null?'Walked together':e.party?(e.hits?e.hits+' / '+e.total+' echoes':'In the circle'):e.pose?'Free pose':'Side by side'

// Pick friends separately from hired support. A bandmate on the stage never
// appears a second time in the front row. Recent hangouts get first choice.
export function frontRow(s,venue,performer='',guests=[]){
  const ignore=k=>!valid(k)||k===performer||s.plan===4&&k==='ren'
  const list=guests.filter(k=>!ignore(k))
  const met=thisNight(s)?.key
  const interested=keys.filter(k=>!ignore(k)&&(met===k||s.bonds?.[k]?.length||
    (s.hearts?.[k]||0)>0||(s.together?.[k]||0)>0))
  const recent=s.history?.[0]?.friends||[]
  const weight=k=>(met===k?100:0)+(blocks[district(k)].places.some(p=>p.room===venue)?2:0)
    +(s.hearts[k]||0)*.6+(s.bonds?.[k]?.length||0)*.35+(recent.some(p=>p.key===k)?-4:0)
    +((keys.indexOf(k)*13+s.night*7+venue*11)%17)/5
  interested.sort((a,b)=>weight(b)-weight(a))
  const friends=interested.slice(0,s.unlocked>=2&&s.night%2===0?2:1)
  const reserved=[...new Set([...friends,...list])]
  // Rotate the remaining neighborhood regulars and leave room for strangers.
  const extras=['nate','mila','ellis','solis']
  const start=(venue+s.night-1)%4
  const locals=[...extras.slice(start),...extras.slice(0,start)].filter(k=>!ignore(k)&&!reserved.includes(k)&&!interested.includes(k))
  return {friends,reserved,locals:locals.slice(0,Math.max(1,3-reserved.length))}
}

// Commit only a visit seen by the real floor. A wave or a ticket alone
// cannot invent a musical reaction, a paid appearance or a grade.
export function friendsPresent(expected,actual){
  const out=[]
  for(const key of expected){
    const p=actual?.find(v=>v?.key===key)
    if(!p||!valid(key)||out.some(v=>v.key===key))continue
    const item={key}
    if(Object.hasOwn(reactions,p.favorite)&&Number.isFinite(p.t)&&p.t>=0){
      item.kind=p.favorite;item.t=Math.min(86400,Math.round(p.t))
    }
    out.push(item)
    if(out.length===2)break
  }
  return out
}
const reactions={swap:'bass swap',peak:'peak',break:'breakdown',return:'bass return',blend:'blend',
  vocal:'vocal',melody:'melody',transition:'transition',mashup:'mashup',drums:'drum switch'}
export const momentAt=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
export function visitNote(p){
  if(!p.kind)return 'In the front row'
  return 'Loved the '+reactions[p.kind]+' at '+momentAt(p.t)
}
export function readAttendance(data){
  if(!Array.isArray(data))return []
  return friendsPresent(data.slice(0,2).map(p=>p?.key),
    data.slice(0,2).map(p=>({key:p?.key,favorite:p?.kind,t:p?.t})))
}
