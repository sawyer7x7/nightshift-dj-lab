// A time index of measurements, never the audio. One 72-byte row per eighth
// of a second for up to four hours. Zero means "unknown" on every meter.
// Row 0..15 = master and floor. Then four 14-byte decks addressed by ID.
import {stageTag} from './side-stages.js'
import {partKeys} from './stem-watch.js'
import {gridDifference} from './timing.js'
import {padLabels} from './flx-performance.js'
const {floor,round,min,max,abs,log10}=Math
const valid=Number.isFinite
export const fps=8,capacity=4*3600*fps,bytes=72,maxDocument=15*1024*1024
const songLimit=2048,markLimit=4096,midiLimit=18000
export const tracks=['file','live','window','decks','club']
export const clocks=['','Estimated','Tapped','Deck','OS2L','Set grid']
export const moves={
  swap:'Bass trade',transition:'Handoff',mashup:'Layered parts',dip:'Softer entry',
  vocal:'Vocal control',drums:'Drum control',melody:'Instrument control',blend:'Sustained blend',
  peak:'Energy peak',break:'Bass break',return:'Bass return',gap:'Quiet spot',texture:'Tone change',
  mark:'Your mark',keep:'Keep',retry:'Try again',entry:'New deck',cut:'Cut',drop:'Signal lost',back:'Signal back',opener:'Partner handoff',change:'Track change'
}
export const hardware=['Trim','High EQ','Mid EQ','Low EQ','Fader','Crossfader','Color FX','Drum stem','Vocal stem','Instrument stem','Mix Point Link',...padLabels]
const cleanText=v=>typeof v==='string'?v.slice(0,140).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim():''
const number=(x,a,b)=>valid(x)&&x>=a&&x<=b
const whole=(x,a,b)=>Number.isInteger(x)&&number(x,a,b)
const near=x=>round(x*1000)/1000
const normalized=x=>valid(x)?1+round(min(1,max(0,x))*254):0
const field=x=>number(x,0,1)?normalized(x):0
const gauge=x=>x?(x-1)/254:null
const decibel=x=>valid(x)&&x>=0?normalized(1+20*log10(max(.0001,x))/72):0
const amplitude=x=>x?(gauge(x)-1)*72:null
const word=(a,i)=>a[i]+a[i+1]*256
const setWord=(a,i,v)=>{a[i]=v&255;a[i+1]=v>>8}
const tempo=x=>number(x,40,260)?round(x*100):0
const bpm=v=>number(v,4000,26000)?v/100:null
const deckAt=(row,id)=>row+16+(id-1)*14
const phase=n=>valid(n)?field(n-floor(n)):0
const kindKeys=new Set(Object.keys(moves))
const active=(d)=>d&&d.is_audible!==false&&whole(d.id,1,4)
const generic=()=>({artist:'',title:''})
export class BoothTape{
  constructor(room,source,sideKey){
    this.room=room;this.sideKey=sideKey;this.source=source;this.count=0
    this.data=new Uint8Array(480*bytes);this.songs=[];this.keys=new Map()
    this.events=[];this.midi=[];this.lastMotion=new Map()
    this.last=0;this.lastDecks=new Map();this.clipped=false
  }
  song(d){
    const title=cleanText(d.get_title),artist=cleanText(d.get_artist)
    if(!title&&!artist)return 1
    const key=title+'\n'+artist
    if(this.keys.has(key))return this.keys.get(key)
    if(this.songs.length>=songLimit)return 1
    const id=this.songs.push({title,artist})+1
    this.keys.set(key,id);return id
  }
  mark(t,kind,deck=0){
    if(this.events.length>=markLimit){this.clipped=true;return}
    if(!kindKeys.has(kind)||!number(t,0,14400)||!whole(deck,0,4))return
    const prev=this.events.at(-1)
    if(prev&&prev.kind===kind&&prev.deck===deck&&t-prev.t<.5)return
    this.events.push({t:near(t),kind,deck})
  }
  // Only named controls on audible decks. A crossfader is mixer-wide.
  motion(t,m,heard){
    if(!number(t,0,14400)||!heard||m?.monitorOnly||!whole(m?.deck,0,4)||!number(m.value,0,1))return
    const key=hardware.indexOf(m.label)
    if(key<0||m.label!=='Beat FX'&&(key===5)!==(m.deck===0))return
    const id=key+64*m.deck,prev=this.lastMotion.get(id)
    const value=round(m.value*127)
    if(prev&&t>=prev[0]&&t-prev[0]<.12&&key<7){
      prev[3]=value;return
    }
    if(this.midi.length>=midiLimit){this.clipped=true;return}
    const entry=[near(t),key,m.deck,value]
    this.midi.push(entry);this.lastMotion.set(id,entry)
  }
  sample(t,now,s,ds,events,speed,clock,moving,beat){
    if(!s||!valid(t)||t<0||t<this.last)return
    const j=floor(t*fps)
    if(j>=capacity){this.clipped=true;return}
    const fresh=j>=this.count
    const i=j*bytes
    if(i>=this.data.length){
      const larger=new Uint8Array(min(capacity*bytes,max((j+1)*bytes,this.data.length*2)))
      larger.set(this.data);this.data=larger
    }
    const a=this.data
    if(fresh){this.sum=0;this.samples=0}
    else a.fill(0,i,i+bytes)
    this.count=j+1
    if(!!s.lost!==!!this.lost)this.mark(t,s.lost?'drop':'back')
    this.lost=!!s.lost
    a[i]=1|(s.pulse?2:0)|(s.lost?4:0)
    this.last=t
    if(s.lost){this.lastDecks.clear();return}
    a[i+1]=field(s.energy);a[i+2]=field(moving)
    if(valid(s.level)&&s.level>=0){this.sum+=s.level*s.level;this.samples++}
    a[i+3]=this.samples?decibel(Math.sqrt(this.sum/this.samples)):0
    a[i+4]=field(s.lowShare);a[i+5]=field(s.highShare);a[i+6]=field(s.thump);a[i+7]=field(s.shimmer)
    const c=clocks.indexOf(clock)
    if(c>0&&s.pulse&&tempo(speed)){
      setWord(a,i+8,tempo(speed));a[i+10]=c;a[i+12]=phase(beat)
    }
    a[i+14]=decibel(s.peak);a[i+15]=field(s.melody)
    if(!s.pulse){
      if(t-(this.lastMusic??0)>.45)this.lastDecks.clear()
      if(events?.some(m=>m.kind==='gap'))this.mark(t,'gap')
      return
    }
    this.lastMusic=t
    let live=0
    const pair=[]
    for(const d of ds||[]){
      if(!active(d)||live&(1<<d.id))continue
      live|=1<<d.id;pair.push(d)
      const id=d.id,k=deckAt(i,id),song=this.song(d)
      const prev=this.lastDecks.get(id)
      if(prev==null&&t>.48)this.mark(t,'entry',id)
      else if(prev>1&&song>1&&prev!==song&&this.songs[prev-2].title!==this.songs[song-2].title)this.mark(t,'change',id)
      this.lastDecks.set(id,song)
      setWord(a,k,song);setWord(a,k+2,tempo(d.get_bpm))
      if(valid(d.get_beatpos)&&(!valid(d.at)||number(now-d.at,-.03,.75))){
        a[k+4]=phase(d.get_beatpos+(valid(d.at)&&tempo(d.get_bpm)?(now-d.at)*d.get_bpm/60:0))
      }
      a[k+5]=field(d.volume);a[k+6]=field(d.eq_low);a[k+7]=field(d.get_level)
      if(this.source==='decks'&&typeof d.hook==='boolean'){a[k+8]=3;a[k+9]=field(+d.hook)}
      else if(d.stemReady===true){
        // Same five control values. A desktop instrumental has a solo
        // in the vocal slot, including in a replay with titles removed.
        a[k+8]=this.source==='club'&&d.instrumental?4:2
        for(let h=0;h<partKeys.length;h++)a[k+9+h]=field(d.parts?.[partKeys[h]]?.value)
      }else if(d.stemReady===false)a[k+8]=1
      if((this.source==='decks'||this.source==='club')&&valid(d.crossfader))a[i+11]=field(d.crossfader)
    }
    for(const id of this.lastDecks.keys())if(!(live&(1<<id)))this.lastDecks.delete(id)
    if(pair.length===2){
      const grid=gridDifference(pair,now)
      if(grid?.beats!=null)a[i+13]=field(grid.beats*2)
    }
    for(const ev of events||[])this.mark(ev.controlTime??ev.t??t,ev.kind)
  }
  finish(duration,marks=[]){
    if(this.count<fps||!number(duration,.5,7*86400))return null
    for(const m of marks)this.mark(m.t,'mark')
    const time=min(14400,max(this.last,duration)),count=this.count
    const events=this.events.filter(m=>m.t<=time+.01).sort((a,b)=>a.t-b.t)
    return {room:this.room,...stageTag(this.room,this.sideKey),source:this.source,count,time:near(time),data:this.data.subarray(0,count*bytes),songs:this.songs.slice(),events,midi:this.midi.filter(m=>m[0]<=time+.01),clipped:this.clipped||duration>14400}
  }
}
export function getFrame(q,t){
  const j=floor(t*fps)
  if(!Number.isFinite(j)||j<0||j>=q.count)return null
  const i=j*bytes,a=q.data
  if(!(a[i]&1))return null
  const out={t:j/fps,lost:!!(a[i]&4),pulse:!!(a[i]&2),energy:gauge(a[i+1]),moving:gauge(a[i+2]),db:amplitude(a[i+3]),low:gauge(a[i+4]),high:gauge(a[i+5]),thump:gauge(a[i+6]),shimmer:gauge(a[i+7]),bpm:bpm(word(a,i+8)),clock:clocks[a[i+10]]||'',cross:gauge(a[i+11]),phase:gauge(a[i+12]),diff:a[i+13]?gauge(a[i+13])*.5:null,peak:amplitude(a[i+14]),melody:gauge(a[i+15]),decks:[]}
  if(!out.pulse||out.lost)return out
  for(let id=1;id<=4;id++){
    const k=deckAt(i,id),index=word(a,k)
    if(!index)continue
    const state=a[k+8],instrumental=state===4&&q.source==='club',parts=state===2||instrumental
    out.decks.push({id,index,song:q.songs[index-2]||generic(),bpm:bpm(word(a,k+2)),beat:gauge(a[k+4]),
      volume:gauge(a[k+5]),low:gauge(a[k+6]),level:gauge(a[k+7]),ready:parts?true:state===1?false:null,
      instrumental,parts:parts?partKeys.map((name,h)=>gauge(a[k+9+h])):null,hook:state===3?gauge(a[k+9]):null})
  }
  return out
}
export function overview(q){
  const level=new Float32Array(q.count).fill(NaN),energy=level.slice(),moving=level.slice()
  let signal=0,seen=0,decks=0,dual=0,stems=0,grids=0
  const data=q.data
  for(let j=0,i=0;j<q.count;j++,i+=bytes){
    if(!(data[i]&1)||data[i]&4)continue
    seen++
    level[j]=amplitude(data[i+3])??NaN;energy[j]=gauge(data[i+1])??NaN;moving[j]=gauge(data[i+2])??NaN
    if(!(data[i]&2))continue
    signal++
    let n=0,parts=false
    for(let id=1;id<=4;id++){
      const k=deckAt(i,id)
      if(word(data,k)){n++;if(data[k+8]>=2)parts=true}
    }
    if(n)decks++
    if(n===2)dual++
    if(parts)stems++
    if(data[i+13])grids++
  }
  return {level,energy,moving,signal,seen,decks,dual,grids,stems}
}
function pack(a){
  let out=''
  for(let n=0;n<a.length;n+=12288)out+=btoa(String.fromCharCode(...a.subarray(n,n+12288)))
  return out
}
export function saveTape(q,names=false){
  const {room,source,time,count,events,midi,clipped}=q
  return JSON.stringify({format:'nightshift.booth',version:1,fps,room,...stageTag(room,q.sideKey),source,time,count,clipped,offset:number(q.offset,-14400,14400)?near(q.offset):0,
    songs:names?q.songs.map(s=>({artist:cleanText(s.artist),title:cleanText(s.title)})):null,events,midi,frames:pack(q.data)})
}
export function openTape(text){
  const fail=()=>{throw Error('Choose a valid Nightshift booth replay file.')}
  if(typeof text!=='string'||text.length>maxDocument)fail()
  let q
  try{q=JSON.parse(text)}catch{fail()}
  if(!q||q.format!=='nightshift.booth'||q.version!==1||q.fps!==fps)fail()
  const {count,time,room,source,songs,events,midi,frames}=q
  if(!whole(count,fps,capacity)||!number(time,.5,14400)||count>time*fps+1.01||!whole(room,0,7)||!tracks.includes(source))fail()
  if(typeof frames!=='string'||frames.length!==count*bytes*4/3||/[^A-Za-z0-9+/]/.test(frames))fail()
  if(!Array.isArray(events)||events.length>markLimit||!Array.isArray(midi)||midi.length>midiLimit)fail()
  if(songs!=null&&(!Array.isArray(songs)||songs.length>songLimit))fail()
  const data=new Uint8Array(count*bytes)
  for(let i=0;i<frames.length;i+=16384){
    let part
    try{part=atob(frames.slice(i,i+16384))}catch{fail()}
    for(let j=0;j<part.length;j++)data[i*3/4+j]=part.charCodeAt(j)
  }
  return {room,...stageTag(room,q.sideKey),source,time,count,data,clipped:q.clipped===true,offset:number(q.offset,-14400,14400)?near(q.offset):0,
    songs:(songs||[]).map(v=>({artist:cleanText(v?.artist),title:cleanText(v?.title)})),
    events:events.map(m=>{
      if(!m||!number(m.t,0,time+.01)||!kindKeys.has(m.kind)||!whole(m.deck,0,4))fail()
      return {t:near(m.t),kind:m.kind,deck:m.deck}
    }).sort((a,b)=>a.t-b.t),
    midi:midi.map(m=>{
      if(!Array.isArray(m)||m.length!==4||!number(m[0],0,time+.01)||!whole(m[1],0,hardware.length-1)||!whole(m[2],0,4)||!whole(m[3],0,127))fail()
      return [near(m[0]),m[1],m[2],m[3]]
    }).sort((a,b)=>a[0]-b[0])}
}
