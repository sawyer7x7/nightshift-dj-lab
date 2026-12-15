import {partKeys} from './stem-watch.js'
// Treat each field as a separate observation. A fresh title must never
// keep a stale on-air flag, tempo, EQ reading or grid position alive.
const validBpm=n=>Number.isFinite(n)&&n>=40&&n<=260
const onAir=v=>v===true||v===1||typeof v==='string'&&['1','true','on','yes'].includes(v.trim().toLowerCase())
const numbers=['eq_low','get_level','volume','get_beatpos','get_bpm']
export class DeckState {
  constructor(){this.clear()}
  clear(){
    this.clock={};this.last=-Infinity
    this.rows=Array.from({length:4},(_,i)=>({id:i+1,when:{}}))
  }
  read(m,t){
    if(m.lost){this.clear();return}
    if(validBpm(m.bpm))this.clock={bpm:m.bpm,pos:m.pos,at:t}
    const row=this.rows[m.deck-1],key=m.field
    if(!row)return
    const v=m.value
    if(key==='is_audible'){
      row[key]=onAir(v)
      if(!row[key]){
        // A recently unloaded song cannot act as the new track during a fast restart.
        for(const k of [...numbers,'get_title','get_artist'])delete row.when[k]
      }
      if(!row[key]||t-row.when[key]>.9){
        for(const k of partKeys)delete row.when[k]
        delete row.when.stemReady
      }
    }else if(key==='stemReady'){
      row[key]=onAir(v)
      if(!row[key])for(const k of partKeys)delete row.when[k]
    }else if(partKeys.includes(key)&&typeof v==='number'&&v>=0&&v<=1&&row.is_audible)row[key]=v
    else if(['get_title','get_artist'].includes(key)&&typeof v==='string')row[key]=v.trim().slice(0,140)
    else if(numbers.includes(key)&&typeof v==='number'&&Number.isFinite(v)&&(key!=='get_bpm'||validBpm(v)))row[key]=v
    else return
    row.when[key]=t;this.last=t
  }
  silent(t){
    return this.rows.filter(row=>row.is_audible===false&&t-row.when.is_audible<1).map(row=>row.id)
  }
  active(t){
    const result=[]
    for(const row of this.rows){
      if(!row.is_audible||t-row.when.is_audible>1.5)continue
      const deck={id:row.id,is_audible:true,at:row.when.get_beatpos}
      for(const key of numbers)if(t-row.when[key]<1)deck[key]=row[key]
      for(const key of ['get_title','get_artist'])if(t-row.when[key]<4.5)deck[key]=row[key]
      if(t-row.when.stemReady<.63){
        deck.stemReady=row.stemReady
        if(deck.stemReady){
          deck.parts={}
          for(const k of partKeys)if(t-row.when[k]<.58)deck.parts[k]={value:row[k],at:row.when[k]}
        }
      }
      result.push(deck)
    }
    return result
  }
}
export function deckSummary(d){
  const parts=['D'+d.id]
  if(d.get_bpm)parts.push(d.get_bpm.toFixed(1)+' BPM')
  if(Number.isFinite(d.volume))parts.push('Fader '+Math.round(d.volume*100)+'%')
  if(Number.isFinite(d.eq_low))parts.push('Low '+Math.round(d.eq_low*100)+'%')
  return parts.join('  ·  ')
}
