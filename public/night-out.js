import {playedRoom} from './side-stages.js'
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
  zig:['The light’s good here. Want a photo together?',
    'Want a shot of the two of us?',
    'That one’s going up over my desk.','I like that pose.',
    'We’re clapping along to a disco track. Want to join?'],
  vinyl:['Want a photo outside the shop?',
    'I’ve got a minute before my shift. Quick photo?',
    'I like that one.','Send me a copy of that one.',
    'Found a great disco break. Want to clap along?'],
  ren:['Quick photo by the canal?',
    'Want a picture of us for a flyer?',
    'That’d look good on a flyer.','Okay, your pose wins.',
    'We’ve got music down by the canal. Want to join in?'],
  nate:['The lights look good tonight. Want a picture?',
    'Got time for a photo by the canal?',
    'That came out nice.','We look like a band. I call drums.',
    'I’ve got the speakers set up. Want to try a beat?'],
  mila:['Love the colors out here. Want a photo together?',
    'I could use a photo to sketch from. You in?',
    'I might draw this one.','That pose would make a good sticker.',
    'A few of us are dancing by the beach. Come join us?'],
  ellis:['I’m on a break. Want to get a picture?',
    'Got a second for a photo together?',
    'Glad we got one together.','That’s going in the staff room.',
    'People are dancing outside. You in?'],
  ara:['Want a picture under the station lights?',
    'I like how the light looks here. Quick photo?',
    'I like how those colors turned out.','We look like we’re in a sci-fi movie.',
    'The lights follow the beat. Want to try clapping along?'],
  solis:['Want a photo before the next train?',
    'Got time for a picture at the station?',
    'You can see the whole sky back there.','That was worth the stop.',
    'Got a minute before the train? Try clapping this back.']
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
  if(outcome.hits===outcome.total)return 'Every echo was right on time. Nice!'
  if(outcome.late>1&&outcome.late>outcome.early)return 'Try clapping a touch earlier. Count along with me.'
  if(outcome.early>1)return 'Let the kick come to you. You were just ahead of it.'
  return 'That was fun. Thanks for joining in.'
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
const reactions={swap:'bass swap',peak:'peak',break:'breakdown',return:'bass return',blend:'blend',texture:'new layer',
  vocal:'vocal',melody:'melody',transition:'transition',mashup:'mashup',drums:'drum switch'}
export const momentAt=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
export function visitNote(p){
  if(!p.kind)return 'In the front row'
  return 'Loved the '+reactions[p.kind]+' at '+momentAt(p.t)
}
// Timestamps belong in the phone log. On the street, only mention a
// moment this friend actually reacted to at the most recent booking.
const highlights={
  swap:'I loved that bass swap.',
  return:'I jumped when the kick came back in.',
  break:'I liked that quiet bit in the breakdown.',
  peak:'You had me dancing with both hands up.',
  blend:'That blend was so smooth I missed the switch.',
  texture:'I liked how the sound changed but the beat kept going.',
  transition:'I liked how you brought the next track in.',
  melody:'I’m still humming that melody.',
  vocal:'I’m still singing that hook.',
  drums:'I loved when you switched up the drums.',
  mashup:'Those two tracks sounded so good together.'
}
export const gigReaction=kind=>Object.hasOwn(highlights,kind)?highlights[kind]:''
export function gigChat(s,key){
  const gig=s.history?.[0],room=playedRoom(rooms,gig)
  const guest=gig?.friends?.find(f=>f.key===key)
  if(!room||!guest||!Object.hasOwn(highlights,guest.kind)||gig.night!==s.night-1)return null
  return {line:'I caught your set at '+room.name+'.',ask:'What did you think?',aside:highlights[guest.kind]}
}
export function readAttendance(data){
  if(!Array.isArray(data))return []
  return friendsPresent(data.slice(0,2).map(p=>p?.key),
    data.slice(0,2).map(p=>({key:p?.key,favorite:p?.kind,t:p?.t})))
}
