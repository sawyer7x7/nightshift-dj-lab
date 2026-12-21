import {stageTag} from './side-stages.js'
import {rooms} from './engine.js'
import {byLesson} from './lessons.js'

export const typeNames={club:'Desktop decks',decks:'Two-deck set',arcade:'Cue game',freestyle:'Freestyle',file:'Recording',window:'VirtualDJ window',live:'Live input',pattern:'Pad drill'}
export const metricNames=type=>type==='freestyle'?['Arc','Phrases','Timing','Variety']:
  ['pattern','arcade'].includes(type)?['Timing','Streak','Cues','Variety']:['Arc','Flow','Groove','Changes']
export const isAudio=kind=>['file','window','live','decks','club'].includes(kind)
// A longer slot pays more for the extra time at a bigger venue. The
// residency premium and any one-night plans still apply to the base once.
export function lengthPay(minutes,source,room=0){
  if(!isAudio(source)||!Number.isInteger(room)||!rooms[room])return 0
  return minutes===10?115+8*room:minutes===30?350+30*room:minutes===60?740+65*room:0
}
export const displaySource=type=>typeNames[type]||'Practice'
const text=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/gu,' ').trim().slice(0,n):''
const int=(n,max=100)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.round(n))):0
const three=a=>[0,1,2].map(i=>Number.isFinite(a?.[i])?int(a[i]):null)
export const phaseNames=['Opening','Middle','Close']
export function readLog(raw){
  if(!Array.isArray(raw))return []
  return raw.filter(r=>r&&Number.isInteger(r.room)&&rooms[r.room]&&typeof r.type==='string'&&Object.hasOwn(typeNames,r.type)&&Array.isArray(r.ratings)&&r.ratings.length===4&&typeof r.focus==='string'&&Object.hasOwn(byLesson,r.focus)).slice(0,40)
    .map(r=>({
      num:int(r.num,1e8),night:int(r.night,1e7),room:r.room,...stageTag(r.room,r.sideKey),type:r.type,seconds:int(r.seconds,24*60*60),paid:r.paid===true,
      pattern:r.pattern===true,score:int(r.score),ratings:r.ratings.map(v=>int(v)),focus:r.focus,arc:three(r.arc),floor:int(r.floor),
      markers:Array.isArray(r.markers)?r.markers.slice(0,12).filter(Number.isFinite).map(v=>int(v*1000,int(r.seconds,24*60*60)*1000)/1000):[],
      memo:text(r.memo,220),flag:['keep','retry'].includes(r.flag)?r.flag:'',
      advice:text(r.advice,320),lead:text(r.lead,92),at:r.at==null?null:int(r.at,int(r.seconds,24*60*60))
    }))
}
export function addTake(s,entry){
  const record=readLog([{...entry,num:(s.journal[0]?.num||0)+1}])[0]
  if(!record||!entry.paid&&entry.seconds<12)return null
  s.journal.unshift(record);s.journal.length=Math.min(40,s.journal.length)
  return record
}
export function getArc(bins){
  return bins.map(v=>v.time>=.85?Math.round(100*v.sum/v.time):null)
}
export function energyAdvice(id,levels){
  const room=rooms[id]
  const deltas=room.target.map((goal,i)=>levels[i]==null?0:levels[i]-Math.round(goal*100))
  const gap=Math.max(...deltas.map(Math.abs)),which=deltas.findIndex(v=>Math.abs(v)===gap)
  if(gap<14)return ''
  const advice=which===0?(deltas[0]>0?'Open with fewer layers. Keep the busiest hook for later.':'Give the opening a clearer pulse before the first break.'):
    which===1?(deltas[1]>0?'Leave a little more room for a breakdown in the middle.':'Try a drum layer through the middle to keep feet moving.'):
    deltas[2]>0?'Leave some air in the last phrase and make the landing gentler.':'Try a stronger kick return or a fuller hook for the close.'
  return (which===2?'Closing':phaseNames[which])+' energy averaged '+levels[which]+'% against '+Math.round(room.target[which]*100)+'% in the brief. '+advice
}
export function related(s,entry){
  // Compare like for like. A pad drill and a performance behind two
  // physical decks use different metrics and should never share a trend.
  return s.journal.filter(r=>r.room===entry.room&&r.type===entry.type&&r.paid===entry.paid&&
    (r.type!=='pattern'||r.focus===entry.focus)&&(!r.paid||r.seconds===entry.seconds))
}
export function keepLine(item){
  return item.advice||byLesson[item.focus].transfer
}
