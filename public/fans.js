import {regulars} from './regulars.js'
import {catalog,partnerCode} from './lineups.js'

export const signalNames={break:'breakdowns',return:'bass returns',peak:'peaks',swap:'bass swaps',blend:'blends',
  drums:'drum fills',vocal:'vocal chops',melody:'melodic layers',transition:'deck changes',mashup:'mashups'}
const values=Object.keys(signalNames)
export const favoriteOf=person=>values.filter(v=>person?.moves?.[v]>0).sort((a,b)=>person.moves[b]-person.moves[a])[0]
const valid=id=>typeof id==='string'&&(/^m\.[a-f0-9]{16}$/.test(id)||/^r\.[0-7]$/.test(id))
export const vinylCode=i=>catalog[i]?'r.'+i:''
export function musicToken(title,artist=''){
  const clean=v=>String(v||'').normalize('NFKC').toLowerCase().replace(/\.[a-z0-9]{2,4}$/,'').replace(/\s+/g,' ').trim()
  const name=clean(title)
  if(!name||partnerCode(name)||partnerCode(artist))return ''
  // A local comparison key, not a recording. Only this short identifier
  // is persisted, never a filename, track title, artist or waveform.
  let a=2166136261,b=358921733
  for(const char of clean(artist)+'\n'+name){
    const n=char.codePointAt(0)
    a=Math.imul(a^n,16777619);b=Math.imul(b^n,2246822519)
  }
  return 'm.'+[a,b].map(n=>(n>>>0).toString(16).padStart(8,'0')).join('')
}
const read=n=>Number.isInteger(n)?Math.min(99999,Math.max(0,n)):0
export function readFans(raw){
  const result={}
  for(const key of Object.keys(regulars)){
    const data=raw?.[key];if(!data||!read(data.visits))continue
    const vinyl=[]
    for(const v of (Array.isArray(data.vinyl)?data.vinyl:[]).slice(0,8)){
      if(valid(v?.id))vinyl.push({id:v.id,night:read(v.night)})
    }
    const moves={}
    for(const kind of values)if(read(data.moves?.[kind]))moves[kind]=read(data.moves[kind])
    result[key]={visits:read(data.visits),last:read(data.last),recalls:read(data.recalls),vinyl,moves}
    if(values.includes(data.lastMoment)&&moves[data.lastMoment])result[key].lastMoment=data.lastMoment
  }
  return result
}
const what=id=>id.startsWith('r.')?catalog[Number(id.slice(2))]?.name||'this record':'this record'
export class Listeners{
  constructor(book,source=''){
    this.book=book||{};this.single=valid(source)?source:''
    this.active=new Map();this.spins=[];this.recognized=new Set();this.next=0;this.at=-.25
  }
  hear(t,signal,decks,events){
    if(!signal){
      this.active.clear();return []
    }
    if(t-this.at>=.22){
      this.at=t
      const tracks=this.single?[this.single]:decks
        .filter(d=>d.is_audible&&(!Number.isFinite(d.volume)||d.volume>.075))
        .map(d=>musicToken(d.get_title,d.get_artist)).filter(Boolean)
      for(const key of this.active.keys())if(!tracks.includes(key))this.active.delete(key)
      for(const id of tracks){
        let cut=this.active.get(id)
        if(!cut||t-cut.end>1){
          cut={start:t,end:t,id};this.active.set(id,cut)
          this.spins.push(cut)
          if(this.spins.length>600)this.spins.shift()
        }
        cut.end=t
      }
    }
    if(t<this.next)return []
    for(const [key,person] of Object.entries(this.book)){
      if(this.recognized.has(key))continue
      const signature=favoriteOf(person)
      const familiar=signature&&person.moves[signature]>=2&&events.some(e=>e.kind===signature)
      const record=person.vinyl.find(({id})=>{
        const p=this.active.get(id);return p&&p.end-p.start>=2.25&&t-p.end<.8
      })
      if(!familiar&&!record)continue
      this.recognized.add(key);this.next=t+5.25
      const subject=familiar?signalNames[signature]:what(record.id)
      const copy=regulars[key].name+(familiar?' recognizes your '+subject:' remembers '+subject+' from night '+record.night)
      return [{key,t,copy,subject,kind:familiar?signature:'record',night:familiar?person.last:record.night}]
    }
    return []
  }
  heardAt(t){
    if(!Number.isFinite(t))return ''
    return this.spins.findLast(p=>p.end-p.start>=1.5&&p.start<=t+.36&&p.end+.62>=t)?.id||''
  }
}
export function rememberFans(s,regularsHere,listeners,night){
  const noticed=[]
  for(const p of regularsHere||[]){
    if(!Object.hasOwn(regulars,p.key))continue
    const item=s.crowdBook[p.key]??={visits:0,last:0,recalls:0,vinyl:[],moves:{}}
    item.visits++;item.last=night
    delete item.lastMoment
    if(values.includes(p.favorite)){
      item.moves[p.favorite]=(item.moves[p.favorite]||0)+1
      if(Number.isFinite(p.t)&&p.t>=0)item.lastMoment=p.favorite
      const id=listeners?.heardAt(p.t)
      if(valid(id))item.vinyl=[{id,night},...item.vinyl.filter(o=>o.id!==id)].slice(0,8)
    }
    if(p.recognized){
      item.recalls++;noticed.push({key:p.key,kind:p.recognized.kind,night:p.recognized.night})
    }
  }
  return noticed
}
