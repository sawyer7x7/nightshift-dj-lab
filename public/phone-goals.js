import {dollars} from './money.js'
import {rooms,venueGate} from './engine.js'
import {reserved} from './calendar.js'
import {currentStop} from './series.js'
import {nextRoom,rank} from './career.js'
import {venueArt} from './venue-art.js'
import {el,group,button,icon} from './ui.js'

// One destination and one action. The picture can show the next unlock,
// while the button always takes you to a room you can actually play.
export function nextGoal(s){
  const held=reserved(s),stop=currentStop(s),room=nextRoom(s),name=rooms[room].name
  if(s.intro==='new')return {kind:'map',art:room,title:name,label:'First gig',
    line:'Play 5 min at the bar or rooftop. Score '+rooms[room].pass+'+ to rebook.',action:'Explore career map'}
  if(held)return {kind:'booking',room:held.room,art:held.room,title:held.name,label:'Tonight · '+held.time,
    line:held.condition,bonus:'+'+dollars(held.fee)+'  ·  +'+held.fans+' fans',action:'Set up '+rooms[held.room].name}
  if(stop!=null){
    const run=s.series.active
    return {kind:'tour',room:stop,art:stop,title:rooms[stop].name,label:'Tour stop '+(run.shows.length+1)+' / '+run.stops.length,
      line:run.name,action:'Set up '+rooms[stop].name}
  }
  const gate=venueGate(s)
  if(gate)return {kind:'unlock',room,art:gate.next,label:'Next venue · '+(gate.next+1)+' / '+rooms.length,
    title:rooms[gate.next].name,gate,action:'Set up '+name,
    line:gate.ready?'Finish a gig to open this venue.':gate.rebooked?'Rebooked at '+name+' ✓':'5 min · '+gate.pass+'+ at '+(s.unlocked===1?'the bar or rooftop':name)}
  if(s.shows.every(n=>n>=3))return {kind:'tours',art:room,title:'City resident',label:'All venues complete',
    line:s.series.tapes.filter(Boolean).length+' / '+s.series.tapes.length+' tours on tape',action:'My tours'}
  const wins=s.shows[room]
  return {kind:'residency',art:room,room,title:name,label:wins?'Residency · '+wins+' / 3 wins':'First rebooking',
    line:'Score '+rooms[room].pass+'+ to '+(wins===2?'earn residency.':'get booked again.'),action:'Set up '+name}
}

export function goalCard(s,{book,tour,route}){
  const g=nextGoal(s)
  const head=group('goalHead',group('',el('small',g.label),el('h2',g.title)),venueArt(g.art))
  const card=group('goalCard',head,el('p',g.line))
  if(g.gate){
    const {need,left}=g.gate
    const bar=el('progress')
    bar.setAttribute('aria-label','Reputation for '+g.title)
    bar.max=need;bar.value=Math.min(need,s.rep)
    card.append(group('goalRow',el('b',s.rep+' / '+need+' REP'),el('span',left?left+' to go':'Target met ✓')),bar)
  }
  if(g.bonus)card.append(el('b',g.bonus,'goalBonus'))
  const start=button(g.action+' ↗',g.kind==='map'?tour:g.kind==='tours'?route:()=>book(g.room),'primary')
  start.id='goalPlay'
  card.append(start)
  const wins=s.shows.reduce((a,b)=>a+b,0)
  return group('goalFocus',group('goalRow',el('b',rank(s)),el('span',wins+' rebooking'+(wins===1?'':'s'))),card)
}

export function goalSection(art,title,detail,...items){
  const fold=el('details','','goalGroup')
  fold.setAttribute('name','phoneGoals')
  const heading=el('summary')
  heading.append(icon(art),el('b',title),el('span',detail))
  fold.append(heading,...items)
  fold.ontoggle=()=>{if(fold.open)fold.scrollIntoView({block:'nearest'})}
  return fold
}
