import {dollars} from './money.js'
import {rooms} from './engine.js'
import {acts} from './lineups.js'
const tracks=['local','relay','spot']
const days=['Thu','Fri','Sat','Sun','Mon','Tue','Wed']
const faces=['zig','ren','vinyl']
const branches={
  local:[
    ['Last call','The floor stays open a little later. Give the regulars one last tune.'],
    ['Residents only','Someone left the warm-up slot open for you. Play the room that first took a chance on you.'],
    ['Hometown weekend','They’re printing your name on the door. Win the crowd back from the bar.']
  ],
  relay:[
    ['Double bill','Share the booth. Mix out of the guest’s final record and finish your own slot.'],
    ['Side by side','The regulars remember the first one. Your partner wants to close the room with you.'],
    ['Two names in lights','The guests have been asking for a live collab. Take the handoff and bring it home.']
  ],
  spot:[
    ['Hidden frequency','An independent radio crew is recording a night out. Get rebooked to make the cut.'],
    ['Dance floor takeover','The street team has a guest list ready. Earn a rebooking and they’ll put you on the poster.'],
    ['Aftermovie','The camera is rolling. Earn another booking to feature in the festival reel.']
  ]
}
export const dateFor=n=>'Week '+(Math.floor((n-1)/7)+1)+'  ·  '+days[(n-1)%7]+'  ·  Night '+n
export const newDiary=()=>({held:'',counts:[0,0,0],returning:null,run:0,completed:0})
export function restoreDiary(s,value){
  const n=x=>Number.isInteger(x)?Math.min(999999,Math.max(0,x)):0
  const d=s.diary=newDiary()
  if(!value||typeof value!=='object')return
  d.counts=d.counts.map((_,i)=>n(value.counts?.[i]));d.completed=n(value.completed);d.run=Math.min(n(value.run),d.completed)
  if(value.returning&&Number.isInteger(value.returning.room)&&rooms[value.returning.room]&&value.returning.room<=s.unlocked&&value.returning.night===s.night)
    d.returning={room:value.returning.room,night:s.night}
  if(offers(s).some(o=>o.id===value.held))d.held=value.held
}
export function offers(s,night=s.night){
  const high=s.unlocked,diary=s.diary
  const revisit=diary.returning?.night===night?diary.returning.room:null
  const localRoom=revisit??(high?(night*5+1)%high:0)
  const friend=faces[(night-1+Math.floor((night-1)/6))%3]
  return tracks.map((path,i)=>{
    const count=diary.counts[i],chapter=Math.min(2,count),encore=i===0&&revisit!=null
    const [title,copy]=branches[path][chapter]
    const room=i===0?localRoom:i===1?Math.max(0,high-(night%2?0:1)):high
    const partner=i===1?friend:''
    const familiar=partner&&(s.hearts[partner]||0)>=3
    const fee=[32+chapter*8+(encore?16:0),20+chapter*5,15+chapter*5][i]
    const fans=[6,(familiar?30:20)+chapter*5,36+chapter*9][i]
    const who=partner||'host'+room
    return {id:night+'-'+path,night,path,room,partner,from:who,index:i,encore,fee,fans,count,
      name:encore?'Rain check':partner?title+' · '+acts[partner].name:title,
      description:encore?'You couldn’t make the last date. The promoter kept a place for you and added $16.':copy,
      time:['21:00','22:30','00:00'][i],condition:i===2?'Rebook to earn extras':i===1?'Finish a guest set':'Complete your booking'}
  })
}
export const reserved=s=>offers(s).find(x=>x.id===s.diary.held)
export function book(s,id){
  if(id!==''&&!offers(s).some(x=>x.id===id))return false
  s.diary.held=id;return true
}
export function matchesGig(offer,id,partner){
  return !!offer&&offer.room===id&&(!offer.partner||offer.partner===partner)
}
// Story decisions settle on the next qualifying night, never on a preview,
// a rehearsal, a missed practice target or an interrupted performance.
export function fulfil(s,id,partner,passed){
  const d=s.diary,offer=reserved(s),out={cash:0,fans:0,perks:[],messages:[]}
  d.held='';d.returning=null
  if(!offer)return out
  if(!matchesGig(offer,id,partner)){
    d.returning={room:offer.room,night:s.night+1};d.run=0
    out.perks.push('Calendar · released '+offer.name+' · rain check next night')
    out.messages.push([offer.from,'I caught the change of plans. I saved you a slot at '+rooms[offer.room].name+' on the next calendar.'])
    return out
  }
  const {from,index,count}=offer
  const missed=index===2&&!passed
  if(missed){
    out.perks.push('Calendar · missed the spotlight bonus')
    out.messages.push([from,'Let’s hold the announcement. Try the spotlight again when you’re ready.'])
    d.run=0;return out
  }
  d.run++;d.counts[index]++;d.completed++
  const extra=d.run%3===0?35:0
  out.cash=offer.fee+extra;out.fans=offer.fans
  out.perks.push('Calendar · '+offer.name+' · +'+dollars(offer.fee)+', +'+offer.fans+' fans')
  if(extra)out.perks.push('Three kept dates · +$35')
  if(count===0||count===1||count===4){
    const next=count===0?['The regulars left a note for you. Come back for the resident slot.','That worked. The next double bill gets a little more promotion.','The radio team is in. Next time, let’s line up a dance floor takeover.']:
      count===1?['You’ve got the hometown weekend slot now.','Two names, one crowd. We’re ready to go bigger.','The editors saved you a spot in the next aftermovie.']:
        ['You’ve kept five local dates. This room feels like yours.','Five shared nights already. The booth’s always open to you.','Five times in the spotlight. There’s a line around the block.']
    out.messages.push([from,next[index]])
  }
  const other=offers(s).find(x=>x.room!==id&&x.index!==index&&x.path!=='relay')
  if(other){
    d.returning={room:other.room,night:s.night+1}
    out.messages.push([other.from,'Your other gig sounded good. How about '+rooms[other.room].name+' next night? I’ve added $16 to a rain check.'])
  }
  return out
}
