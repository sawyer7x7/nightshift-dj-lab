import {playedRoom,stageTag,extraStages,sideStage,location as gigLocation} from './side-stages.js'
import {dollars,dollarRange,oldReceipt,oldNotice} from './money.js'
import {ticket,writePart} from './city-listening.js'
import {readBonds,chooseLine,hasStep} from './street-friends.js'
import {canVisit} from './visits.js'
import {readNightOut,scheduleNight,rememberNight,frontRow,friendsPresent,readAttendance} from './night-out.js'
import {guestbook,restoreGuestbook,returnNight,chooseStory,chapters,pendingStory} from './guestbook.js'
import {choiceBook} from './floor-choices.js'
import {catalogState,artistShow} from './label.js'
import {mysteryBook} from './listening-call.js'
import {savedCheckpoints} from './crate-grade.js'
import {savedChecks} from './ear-check.js'
import {currentStop,recordShow,restoreSeries,eligibleStops,campaigns,canDesign} from './series.js'
import {readPlans} from './show-plan.js'
import {studyRoom} from './workshops.js'
import {readRoll,atGig} from './album.js'
import {lengthPay,readLog} from './logbook.js'
import {minMusic,targetScore} from './awards.js'
import {savedPairs} from './blend-session.js'
import {progress} from './lessons.js'
import {readFans,rememberFans,signalNames} from './fans.js'
import {newDiary,restoreDiary,fulfil} from './calendar.js'
import {initialInventory,readInventory,recordOwned,cratePrice,revenue,logCredits,pay,ownedOnly,basket,resolveGoal} from './market.js'
import {catalog,acts} from './lineups.js'
import {trials} from './trials.js'
import {regulars} from './regulars.js'
import {rooms,award,clamp,venueGate} from './engine.js'
import {normalizeLook,identity} from './look.js'
import {cues} from './audience.js'

export const venues=[0,5,1,2,3,6,7,4]
export const storeKey='nightshift.life.v2'
export const products=[
  {id:'monitor',name:'Nearfield pair',type:'Studio',price:120,what:'See a live bass, mid and high meter while you play. Adds larger speakers at home and on stage.'},
  {id:'crate',name:'Rare grooves',type:'Records',price:170,what:'Unlock disco, broken beat and late-night hip-hop arrangements for the playable decks. Two more crates at home.'},
  {id:'mini',name:'Pocket two',type:'Deck',price:0,deck:0,what:'Your original two-channel setup. Every gig can be won on this kit.'},
  {id:'link',name:'Link 4',type:'Deck',price:295,deck:1,what:'Four mixer channels, echo throws and a $6 endorsement per booking.'},
  {id:'pro',name:'Vision 4',type:'Deck',price:710,deck:2,what:'Dual displays and larger jog wheels. Includes echo throws, an eight-beat cue preview and $12 per booking.'},
  {id:'gold',name:'Aurora gold',type:'Deck',price:1250,deck:3,what:'Gold finish, extra voice chops, Vision controls and $18 per booking.'},
  {id:'stream',name:'Clip kit',type:'Social',price:210,what:'A camera and ring light in your bedroom. Recap posts earn 50% more followers.'},
  {id:'mirror',name:'Mirror ball',type:'Home',price:90,what:'A spinning disco ball and tiny reflections on the bedroom wall.'},
  {id:'prism',name:'Prism rig',type:'Stage',price:410,what:'Two extra towers of animated lights and a shower of stars when the bass returns.'},
  {id:'merch',name:'Merch table',type:'Business',price:135,what:'Sell tees at your gigs. Earn $24–$72 with bigger crowds and more fans.'},
  {id:'passes',name:'Night bus pass',type:'Business',price:95,what:'Travel rebates bring $18–$39 per booking.'},
  {id:'press',name:'Vinyl press',type:'Business',price:240,what:'Sell a limited edition at each gig for $36.'},
  {id:'broadcast',name:'Pirate radio',type:'Business',price:180,what:'Add a radio and aerial at home. Broadcasts pay $29 per gig.'},
  {id:'screenprint',name:'Print stand',type:'Business',price:320,what:'Hang a rack of screen-printed posters at the gig. Sales bring $35–$95 as your audience grows.'},
  {id:'agency',name:'Booking desk',type:'Business',price:530,what:'A second phone and a wall of show dates at home. Earn $42–$120 in appearance fees.'},
  {id:'flightcase',name:'Touring rig',type:'Business',price:780,what:'Take your own road cases and side lights. Promoters pay $65–$128 for the rig.'},
  {id:'halo',name:'Halo towers',type:'Stage',price:315,what:'Pulsing rings rise over the speaker stacks, tuned to the low end.'},
  {id:'confetti',name:'Star shower',type:'Stage',price:485,what:'A burst of paper stars on the biggest kick returns.'},
  {id:'marbles',name:'Orbit mobile',type:'Home',price:135,what:'Four tiny planets spin around a sun above your desk.'},
  {id:'pads',name:'Comet pads',type:'Studio',price:155,what:'A glowing 4 × 4 sampler and a mini keyboard for your desk.'},
  {id:'rack',name:'Neon rack',type:'Studio',price:270,what:'Add animated level meters and a studio effects rack beside the decks.'}
]
export const contacts={
  ...Object.fromEntries(Object.entries(regulars).map(([id,p])=>[id,{name:p.name,role:p.role,color:'#adf09e'}])),
  zig:{name:'Zig',role:'Best friend',color:'#ef9ad6'},
  ren:{name:'Ren Vale',role:'Rival DJ',color:'#ff8055'},
  ara:{name:'Ara',role:'Visual artist',color:'#8adcf7'},
  vinyl:{name:'Bea',role:'Record buyer',color:'#a592fc'},
  ...Object.fromEntries(rooms.map((room,i)=>['host'+i,{name:room.host,role:room.name,color:['#fcd77c','#ceea72','#f895e2','#50dfdb'][i%4]}]))
}
export const ranks=[['Bedroom DJ',0],['Local opener',62],['Selector',160],['Resident',310],['Touring artist',485],['Headliner',670],['City legend',1050],['Scene icon',1700]]
export function rank(s){return ranks.findLast(([name,n])=>s.rep>=n)[0]}
export const plans=[
  {title:'Keep it simple',cost:0,desc:'Take the standard fee. No extra pressure.'},
  {title:'Print flyers',cost:35,desc:'Spend $35 to attract 24 additional followers.'},
  {title:'Back yourself',cost:0,desc:'Score 85+ for 50% extra base pay (up to $90). Miss and earn half the base fee.'},
  {title:'Film with Zig',cost:0,need:'zig',desc:'Zig films the set for 15 extra followers. Requires 2 hearts with Zig.'},
  {title:'Co-bill',cost:0,need:'ren',desc:'Ren joins the stage. Double organic followers for 75% pay. Requires 2 hearts with Ren.'},
  {title:'DJ battle',cost:0,need:'ren',desc:'Play against Ren’s ghost score. Win $110 or give up a quarter of the fee. Requires 2 hearts with Ren.'}
]
export const helpers={
  zig:{label:'Photographer',note:'Films your set for 20 extra fans if you get rebooked.'},
  ren:{label:'Opening DJ',note:'Warms up the room. A rebooking brings an extra $45.'},
  ara:{label:'VJ',note:'Brings the Prism lights for this gig and attracts 14 fans.'},
  vinyl:{label:'Record scout',note:'Lends three extra playable records. A rebooking adds $25.'},
  mila:{label:'Flyer artist',note:'Your show poster reaches 14 new fans.'},
  nate:{label:'Sound tech',note:'Brings the three-band meter. A rebooking adds $30.'},
  solis:{label:'Local guide',note:'Invites 18 new fans to the show.'},
  ellis:{label:'Host',note:'A rebooking brings 12 fans and $15.'}
}
export function rivalScore(s,id){return 72+(id*3+s.night*5)%11+Math.min(9,2*(s.duels?.wins||0))}
export function available(s,key){
  return Object.hasOwn(helpers,key)&&(s.hearts[key]||0)>=2&&plans[s.plan]?.need!==key
}
export function invite(s,key){
  if(s.support===key){s.support='';return true}
  if(!available(s,key))return false
  s.support=key;return true
}
export function guests(s,i){
  const who=pendingStory(s,i)?chapters[i].person:null
  const names=[who,s.support,s.plan===3?'zig':s.plan===5?'ren':null,...Object.keys(s.promises)]
  return [...new Set(names)].filter(v=>v&&regulars[v]&&!(v==='ren'&&s.plan===4))
}
export function bookingCast(s,id,partner=''){
  return frontRow(s,id,partner,guests(s,id))
}
export const challenges={
  clean:{line:'Score at least 85 for flow',index:1,target:85,cash:45,fans:8},
  play:{line:'Finish one booked gig',target:0,cash:25,fans:8},
  arc:{line:'Score at least 78 for energy arc',index:0,target:78,cash:70,fans:12},
  duel:{line:'Beat Ren’s 85-point set',target:86,cash:115,fans:28},
  groove:{line:'Score at least 80 for groove',index:2,target:80,cash:48,fans:25},
  hype:{line:'Get a rebooking',target:1,win:true,cash:68,fans:24},
  change:{line:'Score at least 70 for changes',index:3,target:70,cash:90,fans:17}
}
// Texts are authored in-game conversations. Replies branch into one-gig
// challenges, friendships and perks. No message ever leaves the save.
export const conversations={
  regular:[
    ['Help me put on the next show.',2,'play','I’m in. Bring me along next time. You’ll find me under Plan gig.'],
    ['Come back for the next set.',1,'groove','I’ll bring my friends if the groove holds up.']
  ],
  invite:[
    ['Come film my first set.',2,'play','I’ll shoot from the side so I can catch the crowd. Finish a gig and the first clip is on me.'],
    ['Let me try this solo.',1,'clean','All yours. Keep the room moving and I’ll send the mix around.']
  ],
  owner:[
    ['I can build it slowly.',2,'arc','Start where the room is. I’ll check how your energy builds.'],
    ['I’ll make the floor move.',1,'groove','Let me hear that rhythm all the way through.']
  ],
  rival:[
    ['Let’s go back-to-back.',2,'clean','Deal. Keep the handoffs smooth and I’ll put you on my co-bill list.'],
    ['I can beat that score.',1,'duel','86 or better. If you clear it, you pick our next closer.']
  ],
  visual:[
    ['Time it to a bass swap.',2,'change','Perfect. Give me a couple of changes to work with.'],
    ['Leave room for the lights.',1,'arc','I’ll save the brightest colors for the end.']
  ],
  buyer:[
    ['Hold the disco cuts.',2,'groove','Swing by after your set. I’ll give you a break on the Rare grooves crate.'],
    ['Find me a deep closer.',1,'arc','Let the quieter parts carry some weight too.']
  ],
  friends:[
    ['Save you a spot by the booth.',2,'hype','I’ll bring two friends. Let’s make them want another night.'],
    ['I need a second pair of ears.',1,'clean','I’ll listen for gaps and rough switches.']
  ],
  resident:[
    ['I want a regular night.',2,'hype','Get one more invite. The pay goes up at three rebookings here.'],
    ['I’m taking this on tour.',1,'change','Take a risk with the next transition, then.']
  ],
  duel2:[
    ['Let’s put both names on the flyer.',2,'hype','No more score talk. We’ll build a night together.'],
    ['Best of three?',1,'duel','All right, the bar is 86 again.']
  ],
  end:[
    ['Bring everyone back for a residency.',2,'hype','The doors are yours. Fill the shelf with all eight trophies.'],
    ['Start a citywide tour.',1,'duel','Try to beat 85 in every room. I’ll keep the scores.']
  ]
}
const cap=(x,max=1e9)=>Number.isFinite(x)?Math.round(clamp(x,0,max)):0
const safeId=(map,key)=>typeof key==='string'&&Object.hasOwn(map,key)
const text=(v,n=350)=>typeof v==='string'?v.trim().slice(0,n):''
const unique=(s,key)=>key+'-'+(++s.serial)
const date=s=>s.night
export function line(s,from,body,reply=''){
  const item={id:unique(s,'m'),from,body,reply,at:date(s),seen:false}
  s.messages.push(item)
  if(s.messages.length>100){
    const index=s.messages.findIndex(m=>!m.reply||m.selected!=null)
    s.messages.splice(Math.max(0,index),1)
  }
  return item
}
const post=(s,from,body,likes)=>{s.feed.unshift({id:unique(s,'p'),from,body,likes,at:date(s),liked:false,reply:''});s.feed.length=Math.min(s.feed.length,48)}
export function newCareer(){
  const s={version:3,street:ticket(),guestbook:guestbook(),choices:choiceBook(),mystery:mysteryBook(),checkpoints:[],listening:[],lighting:readPlans({closet:[]}),study:studyRoom(),roll:[],projectors:{},frames:{},frameEditions:{},stagePrints:[],ears:progress(),journal:[],pairBadges:[],...initialInventory(),diary:newDiary(),crowdBook:{},name:'DJ SOY',look:normalizeLook(),presets:[null,null,null],rep:0,unlocked:1,best:rooms.map(()=>0),shows:rooms.map(()=>0),
    night:1,credits:40,trial:'',lastVisit:0,together:{},support:'',duels:{wins:0,losses:0},fans:12,serial:0,intro:'new',owned:['mini'],active:['mini'],messages:[],feed:[],drafts:[],hearts:{},promises:{},history:[],plan:0,arrangement:0}
  s.bonds={};s.streetStep=''
  s.neighborhood=readNightOut(null,s.night)
  s.series=restoreSeries(s)
  s.label=catalogState(s)
  line(s,'zig','I heard that bass through the wall. Jo needs an opener tonight. Want a camera in the room?','invite')
  line(s,'host0','Zig sent me your mix. My first crowd is still ordering drinks. Where would you start?','owner')
  post(s,'host0','Open decks at Velvet Room. If the floor is moving by last call, the next slot is yours.',19)
  post(s,'zig','Someone on this floor just turned their bedroom into a nightclub. I’m bringing snacks.',7)
  return s
}
export function streetReply(s,who,index,answer){
  const known=canVisit(s,who)
  const result=chooseLine(s,who,index,answer)
  if(result?.contact&&!known)line(s,who,result.contact)
  if(result?.ending)line(s,who,result.ending.reply)
  if(result)scheduleNight(s)
  return result
}
export function finishNightOut(s,offer,outcome){
  const memory=rememberNight(s,offer,outcome)
  if(memory)line(s,memory.entry.key,memory.line).seen=true
  return memory
}
export function collectLoop(s,who,hard=false){
  const prize=writePart(s.street,who,hard)
  if(!prize)return null
  if(!hard){
    line(s,who,prize.take.note)
    s.hearts[who]=Math.min(5,(s.hearts[who]||0)+1)
    scheduleNight(s)
  }
  if(prize.bonus){
    s.credits+=prize.bonus
    logCredits(s,hard?'City tape · foil edition':'City tape · first pressing',prize.bonus)
    post(s,who,hard?'Tiny details. Eight close calls. '+s.name+' earned the foil ticket.':'All eight of us are on the same track. '+s.name+' brought the neighborhood together.',24)
  }
  return prize
}
export const unread=s=>s.messages.filter(m=>!m.seen&&!m.mine).length
export function readContact(s,from){for(const m of s.messages)if(m.from===from)m.seen=true}
export function respond(s,id,index){
  const msg=s.messages.find(m=>m.id===id)
  if(!msg||msg.selected!=null||!safeId(conversations,msg.reply))return false
  const answer=conversations[msg.reply][index]
  if(!answer)return false
  const [body,heart,goal,reply]=answer,from=msg.from
  if(s.promises[from])return false
  msg.selected=index;msg.seen=true
  const mine=line(s,from,body);mine.mine=true;mine.seen=true
  s.hearts[from]=Math.min(5,(s.hearts[from]||0)+heart)
  s.promises[from]=goal
  line(s,from,reply).seen=true
  scheduleNight(s)
  return true
}
export function replyToStory(s,i,k){
  const answer=chooseStory(s,i,k)
  if(!answer)return false
  const item=line(s,answer.from,answer.words)
  item.mine=true;item.seen=true
  readContact(s,answer.from)
  return true
}
export function skipChallenge(s,who){
  if(!s.promises[who])return false
  delete s.promises[who]
  const note=line(s,who,'No pressure. Let’s just enjoy the music tonight.')
  note.seen=true
  return true
}
export function finishBedroom(s,played){
  if(s.intro==='played'||(s.intro==='skipped'&&!played))return 0
  s.intro=played?'played':'skipped'
  if(played){
    s.credits+=50;logCredits(s,'Bedroom mix',50)
    line(s,'zig','That hook is going to stick. I left $50 for your first upgrade. Jo has you on the list at Velvet Room.')
    post(s,'zig','First bedroom tape just dropped. The neighbors are asking for side B.',13)
    return 50
  }
  return 0
}
export function price(s,item){
  if(item.id==='crate')return cratePrice(s)
  if(item.type!=='Deck'||s.owned.includes(item.id))return item.price
  // Apply only the best lower tier. Switching the equipped deck never changes a quote.
  const owned=products.filter(p=>p.type==='Deck'&&p.deck<item.deck&&s.owned.includes(p.id))
  return item.price-Math.round(.4*Math.max(0,...owned.map(p=>p.price)))
}
export const shoppingGoal=(s,code=s.savingFor)=>resolveGoal(s,code,products,price)
export function gear(s,booked=false,pair=null){
  const items=products.filter(p=>s.owned.includes(p.id)&&s.active.includes(p.id))
  const obj={deck:0}
  for(const item of items)if(item.type==='Deck')obj.deck=item.deck;else obj[item.id]=true
  if(booked)for(const [name,perk] of [['ara','prism'],['nate','monitor'],['vinyl','crate']]){
    if(s.support===name&&pair!==name)obj[perk]=true
  }
  return obj
}
export function equipment(s,id,buy=false){
  const item=products.find(p=>p.id===id)
  if(!item)return false
  const cost=price(s,item)
  if(!s.owned.includes(id)){
    if(!buy||s.credits<cost)return false
    if(!pay(s,item.name,cost))return false
    s.owned.push(id)
  }else if(buy)return false
  if(item.type==='Deck')s.active=s.active.filter(k=>!products.some(p=>p.type==='Deck'&&p.id===k))
  if(s.active.includes(id))s.active=s.active.filter(k=>k!==id)
  else s.active.push(id)
  if(!recordOwned(s,s.arrangement))s.arrangement=0
  return true
}
export function canPlan(s,i){
  const p=plans[i]
  return !!p&&p.cost<=s.credits&&(!p.need||((s.hearts[p.need]||0)>=2&&s.support!==p.need))
}
export function fee(s,id){
  return 95+id*30+(s.shows[id]>=3?60:0)
}
// A quote is pure. The gig setup, shop and settlement all use the same rate.
// Optional rewards (contracts, friends, records and challenges) settle later.
export function bookingPay(s,id,minutes,kind,score=rooms[id].pass,plan=s.plan,locked=false){
  if(!canPlan(s,plan))plan=0
  const base=fee(s,id),passed=locked||score>=rooms[id].pass
  const venue=Math.round(base*(passed?1:.65))
  const long=lengthPay(minutes,kind,id)
  const earnings=revenue(gear(s),s.fans,id)
  const host=(s.hearts['host'+id]||0)>=4?25:0
  const opposition=plan===5?rivalScore(s,id):null
  let adjusted=venue
  if(plan===1)adjusted-=plans[1].cost
  if(plan===2)adjusted=score>=85?venue+Math.min(90,Math.round(base*.5)):Math.round(venue*.5)
  if(plan===4)adjusted=Math.round(venue*.75)
  if(plan===5)adjusted=score>opposition?venue+110:Math.round(venue*.75)
  const finish=long?3*minutes+5*id:0
  return {plan,passed,base,venue,long,host,earnings,opposition,delta:adjusted-venue,finish,
    total:adjusted+long+earnings.cash+host+finish}
}
export function payRange(s,id,minutes,kind){
  const pass=bookingPay(s,id,minutes,kind)
  const best=bookingPay(s,id,minutes,kind,100)
  return dollarRange(pass.total,best.total)
}
// Finish the festival debut before suggesting the nearest unfinished residency.
export function nextRoom(s){
  if(s.unlocked===1&&!s.shows[0]&&!s.shows[1])return 0
  if(s.unlocked<rooms.length-1||!s.shows[s.unlocked])return s.unlocked
  return s.shows.reduce((best,n,i)=>n<3&&(best===null||n>s.shows[best])?i:best,null)??s.unlocked
}
export function gateText(s,i=s.unlocked){
  const gate=venueGate(s,i)
  if(!gate||i<s.unlocked)return s.shows[i]>=3?'Resident · +$60 per gig':s.shows[i]+' / 3 rebookings · '+rooms[i].pass+'+ pts'
  const score=gate.rebooked?'Rebooked ✓':(i===1?'Bar or rooftop':rooms[i].name)+' '+gate.pass+'+'
  return score+'  ·  '+(gate.left?s.rep+' / '+gate.need+' REP':gate.need+' REP ✓')
}
export function objective(s){
  const i=s.unlocked,gate=venueGate(s),room=rooms[i]
  if(s.intro==='new')return 'Try the bedroom mix or go straight to your first gig.'
  const stop=currentStop(s)
  if(stop!=null)return s.series.active.name+' · Play '+rooms[stop].name+' next. Review your route in Calendar.'
  if(gate){
    const target=rooms[gate.next].name
    if(!gate.rebooked)return target+' · '+room.pass+'+ at '+(i===1?'the bar or rooftop':room.name)+' · 5 min of music.'
    if(gate.left)return 'Rebooked. Earn '+gate.left+' more REP anywhere to open '+target+'.'
    return 'Finish a booking to open '+target+'.'
  }
  if(!s.shows[i])return 'Earn '+room.pass+' points at '+room.name+' for a rebooking.'
  const remaining=s.shows.filter(x=>x<3).length
  const target=nextRoom(s)
  return remaining?'Residency · '+rooms[target].name+' · '+gateText(s,target)+' · '+remaining+' venues left.':'Eight residencies · '+s.series.tapes.filter(Boolean).length+' / 4 tours on tape. Plan your next run in Calendar.'
}
export function publish(s,id,type,caption='',photo=''){
  const d=s.drafts.find(v=>v.id===id)
  if(!d||!['clip','thanks','gear'].includes(type))return false
  const bonus=type==='clip'?1.45:type==='thanks'?.85:1.14
  const host='host'+d.room
  const fans=Math.max(1,Math.round((6+d.score*.119+d.room*2)*bonus*(gear(s).stream?1.5:1)))
  if(type==='thanks')s.hearts[host]=Math.min(5,(s.hearts[host]||0)+1)
  if(type==='gear'){s.credits+=15;logCredits(s,'Gear post',15)}
  const body=text(caption,180)||draftText(d,type)
  post(s,'me',body,Math.round(fans*1.57+7))
  if(photo&&atGig(s,d).some(f=>f.id===photo))s.feed[0].photo=photo
  Object.assign(s.feed[0],{room:d.room,...stageTag(d.room,d.sideKey)});s.feed[0].at=d.at
  s.feed[0].reply=type==='clip'?'That’s the part I was trying to catch on my phone!':type==='thanks'?'You made this one feel like ours.':'Saving this for my next setup.'
  s.feed[0].by=type==='thanks'?host:'zig'
  s.fans+=fans;s.drafts=s.drafts.filter(v=>v.id!==id)
  return {fans,cash:type==='gear'?15:0}
}
export function draftText(d,type){
  const room=playedRoom(rooms,d).name
  return type==='thanks'?'Thank you, '+rooms[d.room].host+' and everyone on the floor at '+room+'. Same time next week?':
    type==='gear'?'Behind the booth at '+room+'. Tonight’s setup was the '+(products.find(p=>p.deck===d.deck)?.name||'Pocket two')+'.':
    room+' on film. '+(d.cue?cues[d.cue]+' got the biggest reaction of the night.':'Still thinking about that closing track.')
}
function story(s,id,g){
  const from='host'+id,regular=s.shows[id],debut=s.history.filter(x=>x.id===id).length===1
  const response=g.best?g.best.lead+' caught the '+cues[g.best.kind].toLowerCase()+'. ':g.moving>=60?'The floor stayed lively. ':'You had a listening crowd tonight. '
  const verdict=g.passed?(regular===3?'You’ve earned a residency. There’s a $60 premium for future nights here.':
    regular>1?'You’re on my list again.':'I want you back for another night.'):'Call me after another run. Aim for '+rooms[id].pass+' next time.'
  line(s,from,response+verdict,regular===2&&g.passed?'resident':'')
  const has=(who,reply)=>s.messages.some(m=>m.from===who&&m.reply===reply)
  if(g.passed||debut)post(s,from,s.name+' played '+playedRoom(rooms,g).name+' tonight. '+(g.passed?'We’ve got a return date.':'Thanks to the early crew for coming out.'),11+Math.round(g.score*.34+id*5))
  if(s.night===2){
    line(s,'ren','Saw your name on the flyer. I put up 85 last week. Are we sharing the booth or keeping score?','rival')
    post(s,'ren','I’ll take a tight 20-minute opener over a messy four-hour headline set any night.',72)
  }
  if(s.night===3)line(s,'vinyl','There’s a crate of white labels on the counter. What are you digging for?','buyer')
  if(s.night===4)line(s,'ara','Caught last night from the lighting desk. I’m building a new show. What should I watch for?','visual')
  if(s.night%5===0&&!s.messages.some(m=>m.from==='zig'&&m.reply&&m.selected==null))
    line(s,'zig',s.night===5?'Remember when your only audience was the neighbors? Can I come by?':'I’m free for a night. Want me at the front or in the back?','friends')
  if(g.next&&!has('host'+s.unlocked,'owner')){
    const room=rooms[s.unlocked]
    line(s,'host'+s.unlocked,rooms[id].host+' put me in touch. You’re on at '+room.name+'. '+room.brief,'owner')
  }
  if(s.unlocked>=4&&s.hearts.ren&&!has('ren','duel2'))line(s,'ren',s.best.some(n=>n>85)?'Okay, you beat my score. The flyer deserves a rematch.':'We’ve come a long way since that first opener. One more round?','duel2')
  if(id===7&&g.passed&&!has('host7','end'))line(s,'host7','You’ve gone from your bedroom to the main stage. Where do we take this next?','end')
}
// A locked slot pays the played share of the quoted fee. No advance on
// the finish bonus. The score shown to the player is always the final one.
export function playedFee(pay,terms,minutes){
  if(!terms||terms.complete)return pay.total
  const fraction=clamp(terms.music/Math.max(1,minutes*60))
  const fixed=pay.plan===1?plans[1].cost:0
  return Math.max(0,Math.round((pay.total-pay.finish+fixed)*fraction)-fixed)
}
export function collectTips(s,amount){
  if(!(amount>0&&Number.isInteger(amount)))return
  s.credits+=amount
  logCredits(s,'Floor tips',amount)
}
// A completed short showcase can earn money without advancing the club
// ladder, consuming a calendar date or settling a side bet.
export function showcasePay(id,score=targetScore){
  return Math.round((35+3*id)*clamp(score/targetScore,.25,1))
}
export function showcase(s,id,score){
  if(!rooms[id]||id>s.unlocked||!Number.isFinite(score))return 0
  const amount=showcasePay(id,score)
  s.credits+=amount;logCredits(s,'Open decks · '+rooms[id].name,amount)
  return amount
}
export function settle(s,result){
  const {id,eligible,metrics=[],floor={},kind}=result
  if(!eligible||!rooms[id]||id>s.unlocked||!Number.isFinite(result.score)||kind==='demo'||kind==='lesson')return null
  if(kind==='arcade'&&!result.played)return null
  const terms=result.terms
  if(terms&&(!Number.isFinite(terms.music)||terms.music<minMusic-1e-6||!terms.complete&&!terms.locked))return null
  const locked=!!terms?.locked,early=!!terms&&!terms.complete
  const score=cap(result.score,100),room=gigLocation(rooms,id,result.sideKey),prev=s.unlocked
  const rep=locked?Math.max(score,targetScore):score
  const here=friendsPresent(bookingCast(s,id,result.partner).friends,floor.regulars)
  const pay=bookingPay(s,id,result.minutes,kind,score,s.plan,locked)
  const {passed,plan,long,opposition,earnings}=pay
  let cash=playedFee(pay,terms,result.minutes),fans=4+Math.round(score*.13)+id*3+(passed?6:0)
  const perks=[]
  if(early)perks.push('Played '+Math.floor(terms.music/60)+' of '+result.minutes+' min · '+dollars(cash)+' incl. prorated fees')
  else if(pay.finish)perks.push('Finished the slot · +'+dollars(pay.finish))
  if(locked&&score<targetScore)perks.push('Rebooking kept · '+targetScore+' REP locked')
  if(plan===1){fans+=24;perks.push('Flyers · −$35, +24 fans')}
  if(plan===2)perks.push(score>=85?'High stakes · +'+dollars(pay.delta):'High stakes · half fee')
  if(plan===3){fans+=15;perks.push('Zig’s clip · +15 fans')}
  if(plan===4){fans*=2;perks.push('Co-bill · double fans, 75% fee')}
  if(plan===5){
    const won=score>opposition
    s.duels[won?'wins':'losses']++
    if(won)fans+=27
    perks.push('Ren scored '+opposition+(won?' · won $110 and 27 fans':' · 75% fee'))
    line(s,'ren',won?'You got me. '+score+' to '+opposition+'. I’m bringing something faster next time.':'I put up '+opposition+'. Catch me at the next show for a rematch.')
  }
  if(long&&!early)perks.push(result.minutes+' minute booking · +'+dollars(long))
  const partner=Object.hasOwn(acts,result.partner)?result.partner:null
  const date=fulfil(s,id,partner,passed)
  cash+=date.cash;fans+=date.fans;perks.push(...date.perks)
  for(const [who,copy] of date.messages)line(s,who,copy)
  const appearance=artistShow(s,result.single,id,passed)
  if(appearance){
    cash+=appearance.cash;fans+=appearance.fans;perks.push(...appearance.perks)
    for(const m of appearance.messages)line(s,...m).record=appearance.id
    if(appearance.post){post(s,...appearance.post);s.feed[0].record=appearance.id}
  }
  const series=recordShow(s,id,score,partner,passed,result.sideKey)
  if(series){cash+=series.cash;fans+=series.fans;perks.push(...series.perks)}
  if(earnings.cash&&!early){
    perks.push('Business · +'+dollars(earnings.cash)+' · '+earnings.rows.map(x=>x.name+' '+dollars(x.cash)).join(', '))
  }
  if(partner){
    const dj=acts[partner],first=!s.souvenirs.includes(partner)
    if(first)s.souvenirs.push(partner)
    fans+=10
    s.hearts[partner]=Math.min(5,(s.hearts[partner]||0)+1)
    perks.push('Back-to-back with '+dj.name+' · +10 fans'+(first?' · signed sleeve for home':''))
    line(s,partner,first?'I signed the sleeve of '+dj.tracks[2]+' for you. Put it on your record wall. Let’s do this again.':'Good to share the booth again. I’m up for a return whenever you want.')
  }
  if(s.support&&s.support!==partner){
    const key=s.support
    const addFans=({zig:passed?20:0,ara:14,mila:14,solis:18,ellis:passed?12:0})[key]||0
    const income=passed?({ren:45,vinyl:25,nate:30,ellis:15})[key]||0:0
    cash+=income;fans+=addFans
    perks.push(contacts[key].name+' helped out'+(income?', +'+dollars(income):'')+(addFans?', +'+addFans+' fans':''))
    if(passed)s.hearts[key]=Math.min(5,(s.hearts[key]||0)+1)
  }
  const host='host'+id
  if(pay.host&&!early)perks.push('Promoter bonus · +'+dollars(pay.host))
  const visit=returnNight(s,id,{...result,score},passed)
  if(visit){cash+=visit.cash;fans+=visit.fans;perks.push(...visit.perks)}
  s.night++
  for(const [who,key] of Object.entries(s.promises)){
    const c=challenges[key],won=c.win?passed:(c.index==null?score:metrics[c.index]||0)>=c.target
    const person=contacts[who].name
    if(won){
      cash+=c.cash;fans+=c.fans;s.hearts[who]=Math.min(5,(s.hearts[who]||0)+1)
      perks.push(person+' · +'+dollars(c.cash)+', +'+c.fans+' fans')
    }else perks.push(person+' · challenge missed')
    line(s,who,won?(key==='duel'?'You got me. ':key==='arc'?'That buildup was worth the wait. ':'You came through. ')+'Sent your bonus of '+dollars(c.cash)+' and shared your set.':'We missed the target this time. '+c.line+' was a tough ask. Let’s catch the next one.')
  }
  if(s.trial&&result.trial?.key===s.trial&&Object.hasOwn(trials,s.trial)){
    const goal=trials[s.trial]
    if(result.trial.done){
      cash+=goal.fee;fans+=goal.fans
      perks.push(goal.name+' · +'+dollars(goal.fee)+', +'+goal.fans+' fans')
    }else perks.push(goal.name+(result.trial.gap?' · on hold for deck readings':' · try again next time'))
  }
  if(!result.trial?.gap||result.trial.key!==s.trial)s.trial=''
  s.promises={};s.plan=0;s.support=''
  Object.assign(s,award(s,id,score,locked))
  if(passed)s.hearts[host]=Math.min(5,(s.hearts[host]||0)+1)
  s.credits+=cash;s.fans+=fans
  logCredits(s,room.name,cash,s.night-1)
  if(!recordOwned(s,s.arrangement))s.arrangement=0
  if(s.intro==='new')s.intro='skipped'
  const next=s.unlocked>prev
  const g={id,...stageTag(id,result.sideKey),score,rep,minutes:long?result.minutes:0,kind:result.freestyle?'freestyle':kind,passed,next,night:s.night-1,cash,fans,moving:cap(floor.moving,100),perks,
    ...(terms?{flair:cap(terms.points),tips:cap(terms.tips),seconds:cap(terms.music),early}:{}),
    best:floor.best?{kind:floor.best.kind,lead:floor.best.lead,n:floor.best.n,t:floor.best.t}:null,metrics:metrics.slice(0,4)}
  if(passed&&g.sideKey&&!s.stagePrints.includes(g.sideKey)){
    s.stagePrints.push(g.sideKey)
    g.newPrint=true
    perks.push(room.name+' · New wall print')
  }
  s.history.unshift(g);s.history.length=Math.min(60,s.history.length)
  if(here.length)g.friends=here
  s.drafts.unshift({id:unique(s,'d'),room:id,...stageTag(id,g.sideKey),score,cue:g.best?.kind,at:g.night,deck:gear(s).deck})
  s.drafts.length=Math.min(12,s.drafts.length)
  story(s,id,g)
  if(passed&&s.shows[id]===1&&eligibleStops(s).length===3&&canDesign(s))
    line(s,'zig','Three promoters want you back. Want to try a little tour? Pick three stops in Calendar → My tours.')
  if(series){
    const {from,run,complete,won}=series
    const tag=campaigns[run.code].name
    if(complete){
      line(s,from,won?'I’m looking at the finished tape for '+run.name+'. Signed it on the way out. Check My tours for the artwork.':
        'We made it to the last stop of '+run.name+'. The show book is yours. Want another shot at the tape? '+campaigns[run.code].brief)
      if(won){
        s.hearts[from]=Math.min(5,(s.hearts[from]||0)+1)
        post(s,from,'Three rooms, one artist. '+run.artist+' brought '+run.name+' home tonight. Who was at all three?',58+id*8)
      }
    }else{
      const next=rooms[run.stops[run.shows.length]]
      if(run.code===1&&!run.shows.some(v=>v.partner))line(s,from,'We’ve got '+next.name+' coming up. Remember to choose Back-to-back on one of our stops. Let’s trade records.')
      else post(s,from,tag+' · '+run.name+' is headed to '+next.name+'. See you in '+next.city+'.',24+id*3)
    }
  }
  const returning=rememberFans(s,floor.regulars,result.listeners,g.night)
  if(returning.length){
    const {key,kind,night}=returning[0]
    const copy=kind==='record'?'You brought back that track I fell for on night '+night+'. Knew it after a couple bars.':'I know your '+signalNames[kind]+' by now. I heard that one coming and pulled a friend in.'
    post(s,key,copy,12+returning.length)
    if(s.crowdBook[key].recalls===1)line(s,key,copy+' See you on the next floor.')
    g.perks.push('Recognized by '+returning.map(p=>contacts[p.key].name).join(', '))
  }
  const noticed=(floor.regulars||[]).filter(p=>p.favorite&&contacts[p.key]).sort((a,b)=>b.reactions-a.reactions)
  const fresh=noticed.find(p=>regulars[p.key].role==='Regular'&&!s.messages.some(m=>m.from===p.key))
  const storyGuest=noticed.filter(p=>p.film&&Object.hasOwn(cues,p.film.kind)&&Number.isFinite(p.film.t)).sort((a,b)=>b.film.a-a.film.a)[0]
  const fan=fresh||noticed.find(p=>p.reactions>=2)
  if(fan){
    const feeling=({break:'That space you left was my favorite part.',return:'I jumped when the kick came back.',swap:'That bass trade made me move.',vocal:'I still have that hook in my head.',blend:'I could have stayed in that blend all night.'})[fan.favorite]||'The '+cues[fan.favorite].toLowerCase()+' was my moment.'
    if(fresh)line(s,fan.key,'Hey, I was right up front at '+room.name+'. '+feeling+' I also work nights as a '+helpers[fan.key].label.toLowerCase()+'.','regular')
    else if(storyGuest?.key!==fan.key)post(s,fan.key,room.name+' tonight. '+feeling,4+fan.reactions)
  }
  if(storyGuest){
    const {key,film}=storyGuest
    const thought=({vocal:'That hook. Everyone around me knew what was coming.',blend:'I blinked and we were in the second record. When did that even start?',
      mashup:'Did you hear those parts fit together?',peak:'Right here. Even my friend at the back was jumping.',melody:'Woke up with this melody in my head.',
      transition:'This is where the next track won me over.',return:'Had my phone up just in time for the bass.',swap:'This low end. I felt it in my shoes.'})[film.kind]
    post(s,key,thought||'My favorite moment at '+room.name+'.',6+Math.min(65,storyGuest.reactions))
    Object.assign(s.feed[0],{room:id,...stageTag(id,g.sideKey),at:g.night,moment:{kind:film.kind,t:Math.max(0,Math.round(film.t*10)/10)}})
  }
  scheduleNight(s)
  if(visit){
    if(visit.text)line(s,visit.from,visit.text)
    if(visit.pulse)post(s,visit.from,visit.pulse,27+id*8)
    return {...g,visit}
  }
  return g
}
export function snapshot(s,index){
  if(!Number.isInteger(index)||index<0||index>2||s.version>=3&&basket(s,s.look).total)return false
  s.presets[index]={name:identity(s.name),look:normalizeLook(s.look)}
  return true
}
export function restore(s,index){
  const item=s.presets[index]
  if(!item)return false
  s.name=identity(item.name);s.look=s.version>=3?ownedOnly(s,item.look):normalizeLook(item.look);return true
}
export function loadCareer(raw){
  const s=newCareer()
  if(!raw||typeof raw!=='object')return s
  const isLegacy=raw.shows?.length===5
  for(const key of ['shows','best'])s[key]=rooms.map((_,i)=>cap(raw[key]?.[isLegacy?venues[i]:i],key==='best'?100:1e6))
  s.rep=cap(raw.rep);s.unlocked=Math.max(1,cap(isLegacy?venues.indexOf(raw.unlocked):raw.unlocked,7))
  if(![2,3].includes(raw.version)){
    if(s.rep||s.unlocked>1||raw.unlocked===1)s.intro='skipped'
    return s
  }
  s.street=ticket(raw.street)
  s.study=studyRoom(raw.study)
  s.journal=readLog(raw.journal);s.roll=readRoll(raw.roll)
  s.listening=savedChecks(raw.listening)
  s.checkpoints=savedCheckpoints(raw.checkpoints)
  s.choices=choiceBook(raw.choices)
  s.mystery=mysteryBook(raw.mystery)
  s.ears=progress(raw.ears);s.pairBadges=savedPairs(raw.pairBadges)
  s.name=identity(raw.name);s.look=normalizeLook(raw.look)
  s.presets=s.presets.map((_,i)=>{const v=raw.presets?.[i];return v?{name:identity(v.name),look:normalizeLook(v.look)}:null})
  s.night=Math.max(1,cap(raw.night))
  s.bonds=readBonds(raw.bonds,s.night)
  s.neighborhood=readNightOut(raw.neighborhood,s.night,s.unlocked)
  if(hasStep(s,raw.streetStep))s.streetStep=raw.streetStep
  s.lastVisit=cap(raw.lastVisit,s.night)
  for(const key of Object.keys(helpers))if(raw.together?.[key])s.together[key]=cap(raw.together[key],s.night)
  s.intro=['new','played','skipped'].includes(raw.intro)?raw.intro:'new'
  for(const key of ['credits','fans','serial'])s[key]=cap(raw[key])
  if(Array.isArray(raw.owned))s.owned=products.filter(p=>p.id==='mini'||raw.owned.includes(p.id)).map(p=>p.id)
  if(Array.isArray(raw.active)){
    const active=products.filter(p=>s.owned.includes(p.id)&&raw.active.includes(p.id))
    s.active=[active.find(p=>p.type==='Deck')?.id||'mini',...active.filter(p=>p.type!=='Deck').map(p=>p.id)]
  }
  for(const who of Object.keys(contacts)){
    if(raw.hearts?.[who])s.hearts[who]=cap(raw.hearts[who],5)
    if(safeId(challenges,raw.promises?.[who]))s.promises[who]=raw.promises[who]
  }
  // Restore records before resolving message links to the shelf.
  readInventory(s,raw)
  s.savingFor=shoppingGoal(s,raw.savingFor)?.code||''
  s.label=catalogState(s,raw.label)
  const recordTag=m=>s.label?.items.some(r=>r.id===m.record)?{record:m.record}:{}
  if(Array.isArray(raw.messages))s.messages=raw.messages.filter(m=>m&&safeId(contacts,m.from)&&typeof m.id==='string').slice(-100)
    .map(m=>({...recordTag(m),id:text(m.id,32),from:m.from,body:m.mine?text(m.body):oldNotice(text(m.body)),at:cap(m.at),mine:!!m.mine,seen:!!m.seen,selected:[0,1].includes(m.selected)?m.selected:undefined,reply:safeId(conversations,m.reply)?m.reply:''}))
  if(Array.isArray(raw.feed))s.feed=raw.feed.filter(m=>m&&(m.from==='me'||safeId(contacts,m.from))).slice(0,48)
    .map(m=>({...recordTag(m),id:text(m.id,32),from:m.from,body:text(m.body),at:cap(m.at),likes:cap(m.likes),liked:!!m.liked,
      ...(safeId(regulars,m.from)&&Number.isInteger(m.room)&&rooms[m.room]&&safeId(cues,m.moment?.kind)&&Number.isFinite(m.moment.t)?
        {moment:{kind:m.moment.kind,t:Math.max(0,Math.min(86400,m.moment.t))}}:{}),
      reply:safeId(contacts,m.by)?text(m.reply):'',...(safeId(contacts,m.by)?{by:m.by}:{}),...(Number.isInteger(m.room)&&rooms[m.room]?{room:m.room,...stageTag(m.room,m.sideKey)}:{}),...(m.from==='me'&&atGig(s,m).some(f=>f.id===m.photo)?{photo:m.photo}:{})}))
  if(Array.isArray(raw.history))s.history=raw.history.filter(m=>m&&Number.isInteger(m.id)&&rooms[m.id]&&Array.isArray(m.metrics)).slice(0,60)
    .map(m=>({id:m.id,...stageTag(m.id,m.sideKey),night:cap(m.night),score:cap(m.score,100),cash:cap(m.cash),minutes:[10,30,60].includes(m.minutes)?m.minutes:0,fans:cap(m.fans),moving:cap(m.moving,100),
      kind:['live','file','arcade','window','freestyle','decks','club'].includes(m.kind)?m.kind:'arcade',passed:!!m.passed,next:!!m.next,
      rep:cap(m.rep??m.score,100),...(Number.isFinite(m.seconds)?{flair:cap(m.flair),tips:cap(m.tips),seconds:cap(m.seconds),early:!!m.early}:{}),
      ...(m.friends?.length?{friends:readAttendance(m.friends)}:{}),
      metrics:m.metrics.slice(0,4).map(n=>cap(n,100)),perks:Array.isArray(m.perks)?m.perks.slice(0,20).map(p=>oldReceipt(text(p,110))):[],
      best:safeId(cues,m.best?.kind)?{kind:m.best.kind,lead:text(m.best.lead,50),n:cap(m.best.n,300),t:Math.max(0,Number.isFinite(m.best.t)?m.best.t:0)}:null}))
  if(Array.isArray(raw.drafts))s.drafts=raw.drafts.filter(m=>m&&Number.isInteger(m.room)&&rooms[m.room]).slice(0,12)
    .map(m=>({id:text(m.id,32),room:m.room,...stageTag(m.room,m.sideKey),score:cap(m.score,100),cue:safeId(cues,m.cue)?m.cue:undefined,at:cap(m.at),deck:cap(m.deck,3)}))
  s.duels={wins:cap(raw.duels?.wins),losses:cap(raw.duels?.losses)}
  s.plan=Number.isInteger(raw.plan)&&canPlan(s,raw.plan)?raw.plan:0
  if(typeof raw.support==='string'&&available(s,raw.support))s.support=raw.support
  s.trial=safeId(trials,raw.trial)?raw.trial:''
  s.pattern=['guide','club','rush','free'].includes(raw.pattern)?raw.pattern:'guide'
  restoreDiary(s,raw.diary);s.crowdBook=readFans(raw.crowdBook)
  s.guestbook=restoreGuestbook(s,raw.guestbook)
  s.series=restoreSeries(s,raw.series)
  s.lighting=readPlans(s,raw.lighting)
  s.stagePrints=extraStages.filter(p=>s.shows[p.venue]>0&&(
    Array.isArray(raw.stagePrints)&&raw.stagePrints.includes(p.key)||
    s.history.some(g=>g.passed&&g.sideKey===p.key))).map(p=>p.key)
  for(const home of Object.keys(s.homes)){
    const photo=raw.projectors?.[home]
    if(s.roll.some(f=>f.id===photo))s.projectors[home]=photo
    const i=raw.frames?.[home]
    if(Number.isInteger(i)&&rooms[i]&&s.shows[i]){
      s.frames[home]=i
      const key=raw.frameEditions?.[home]
      if(sideStage(i,key)&&s.stagePrints.includes(key))s.frameEditions[home]=key
    }
  }
  s.arrangement=recordOwned(s,raw.arrangement,gear(s,true).crate)&&raw.arrangement<catalog.length?raw.arrangement:0
  scheduleNight(s)
  return s
}
