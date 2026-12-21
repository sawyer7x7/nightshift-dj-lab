import {stageTag} from './side-stages.js'
import {dollars} from './money.js'
import {rooms} from './engine.js'
import {pay} from './market.js'
import {acts} from './lineups.js'

export const campaigns=[
  {name:'Hometown',title:'Night bus radio',sponsor:'zig',color:'#b4ff6c',prize:60,
    brief:'Get rebooked twice.',pitch:'I found the tape deck. Give me three nights and I’ll make us something to put on the shelf.',
    practice:'phase',win:r=>wins(r)>=2},
  {name:'Double bill',title:'Signal exchange',sponsor:'ren',color:'#ff9483',prize:85,
    brief:'Play one back-to-back and get two rebookings.',pitch:'I’ll take the opening spot. Or ask someone else. As long as two of us share that booth.',
    practice:'bass',win:r=>wins(r)>=2&&r.shows.some(v=>v.partner)},
  {name:'Prime time',title:'After midnight',sponsor:'vinyl',color:'#96e2ff',prize:110,
    brief:'Average 82 points across all three shows.',pitch:'Anyone can find one killer record. I want to see what you do on the nights between big dates.',
    practice:'release',win:r=>r.shows.reduce((v,g)=>v+g.score,0)>=246},
  {name:'Festival return',title:'Orbit forever',sponsor:'ara',color:'#ff95f6',prize:140,
    brief:'Get three rebookings. Close at High Voltage.',pitch:'We came up in rooms with one working light. For this finale I’m bringing the entire rig.',
    practice:'phrase',win:r=>wins(r)===3&&r.stops[2]===7}
]
export const budgets=[
  {name:'DIY',cost:0,sale:0,fans:0},
  {name:'Print shop',cost:60,sale:30,fans:15},
  {name:'Merch truck',cost:150,sale:70,fans:25}
]
const small=(x,limit=1e7)=>Number.isSafeInteger(x)&&x>=0?Math.min(x,limit):0
const title=s=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim().slice(0,24):''
const usable=(a,k)=>Number.isInteger(k)&&!!a[k]
const wins=r=>r.shows.filter(v=>v.passed??v.score>=rooms[v.room].pass).length
export const eligibleStops=s=>s.shows.map((v,i)=>v&&i<=s.unlocked?i:-1).filter(i=>i>=0)
export const canDesign=s=>eligibleStops(s).length>=3
export function seriesLock(s,code){
  if(!usable(campaigns,code))return 'Pick a tour.'
  if(!canDesign(s))return 'Get rebooked at three different venues first.'
  if(code===2&&s.unlocked<4)return 'Open Greenline to unlock.'
  if(code===3&&(!s.shows[7]||s.unlocked!==7))return 'Earn a rebooking at High Voltage first.'
  return ''
}
export function progress(run){
  const n=wins(run)
  if(run.code===2)return run.shows.reduce((n,g)=>n+g.score,0)+' / 246 points'
  return n+' / '+(run.code===3?3:2)+' rebookings'+(run.code===1?(run.shows.some(v=>v.partner)?' · B2B ✓':' · B2B needed'):'')
}
export const onRoute=(s,id)=>s.series?.active?.stops[s.series.active.shows.length]===id?s.series.active:null
export const currentStop=s=>s.series?.active?.stops[s.series.active.shows.length]??null
export const victory=r=>!!r&&r.shows.length===3&&campaigns[r.code].win(r)
export function receipts(r){
  const budget=budgets[r.budget]
  const prize=victory(r)?campaigns[r.code].prize:0
  return {revenue:budget.sale*wins(r),outlay:budget.cost,bonus:prize,
    net:prize+budget.sale*wins(r)-budget.cost,fans:budget.fans*r.shows.length}
}
export function restoreSeries(s,raw){
  const series={active:null,archive:[],tapes:campaigns.map(()=>null),count:small(raw?.count)}
  function restore(v,active){
    if(!v||!usable(campaigns,v.code)||seriesLock(s,v.code)||!usable(budgets,v.budget)||!Array.isArray(v.stops)||v.stops.length!==3||new Set(v.stops).size!==3||
       !v.stops.every(id=>eligibleStops(s).includes(id))||v.code===3&&v.stops[2]!==7||!title(v.name))return null
    if(!Array.isArray(v.shows)||v.shows.length>3||active!==!!(v.shows.length<3))return null
    const shows=[]
    for(const [index,entry] of v.shows.entries()){
      if(!entry||entry.room!==v.stops[index]||!Number.isInteger(entry.score))return null
      // A completed pre-milestone tour keeps the verdict of its old venue.
      const prior=[62,65,67,69,70,72,74,77][entry.room]
      shows.push({score:small(entry.score,100),night:small(entry.night,s.night),room:entry.room,...stageTag(entry.room,entry.sideKey),
        passed:typeof entry.passed==='boolean'?entry.passed:entry.score>=prior,
        partner:typeof entry.partner==='string'&&Object.hasOwn(acts,entry.partner)?entry.partner:''})
    }
    return {name:title(v.name),artist:title(v.artist)||s.name,code:v.code,budget:v.budget,stops:v.stops.slice(),number:small(v.number),shows}
  }
  series.active=restore(raw?.active,true)
  if(Array.isArray(raw?.archive))series.archive=raw.archive.slice(0,8).map(v=>restore(v,false)).filter(Boolean)
  for(const i of campaigns.keys()){
    const winner=restore(raw?.tapes?.[i],false)
    if(winner?.code===i&&victory(winner))series.tapes[i]=winner
  }
  return series
}
export function beginSeries(s,choice,quoted){
  const {code,budget,name,stops}=choice||{}
  if(s.series.active||seriesLock(s,code)||!usable(budgets,budget)||!title(name)||!Array.isArray(stops)||
    new Set(stops).size!==3||stops.length!==3||!stops.every(v=>eligibleStops(s).includes(v))||code===3&&stops[2]!==7)return false
  const cost=budgets[budget].cost
  if(quoted!==cost||!pay(s,'Tour · '+title(name),cost))return false
  s.series.active={code,budget,name:title(name),artist:s.name,stops:[...stops],shows:[],number:++s.series.count}
  return true
}
// Called only for a completed, paid career booking. It sees the result after
// the promoter and cannot change points, rebooking rules or reputation.
export function recordShow(s,id,score,partner,passed=score>=rooms[id].pass,sideKey){
  const run=onRoute(s,id)
  if(!run)return null
  run.shows.push({room:id,...stageTag(id,sideKey),score,passed,partner:partner||'',night:s.night})
  const contract=campaigns[run.code],tier=budgets[run.budget]
  const gross=passed?tier.sale:0
  const complete=run.shows.length===3,won=victory(run),fresh=won&&!s.series.tapes[run.code]
  const bonus=won?contract.prize:0
  const perks=[run.name+' · '+run.shows.length+'/3 · '+progress(run)]
  if(tier.cost)perks.push(tier.name+' · +'+dollars(gross)+' and +'+tier.fans+' fans')
  if(complete){
    s.series.active=null
    s.series.archive.unshift(run);s.series.archive.length=Math.min(s.series.archive.length,8)
    if(won){
      if(fresh)s.series.tapes[run.code]=run
      perks.push('Tour complete · +'+dollars(bonus)+(fresh?' · New souvenir tape':''))
    }else perks.push('Tour ended · Try another route for the souvenir tape')
  }
  return {run,complete,won,fresh,perks,cash:gross+bonus,fans:tier.fans,from:contract.sponsor}
}
