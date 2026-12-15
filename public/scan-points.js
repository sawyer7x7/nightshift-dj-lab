import {perSecond} from './scan-meter.js'
import {timecode} from './compare-model.js'
import {stamp} from './engine.js'
const clean=v=>String(v||'').normalize('NFC').replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,130)
const field=v=>clean(v?.trim().replace(/^"(.*)"$/,'$1').replace(/\\"/g,'"'))
export function cueTracks(text){
  if(typeof text!=='string'||text.length>1048576)throw Error('Choose a text CUE sheet under 1 MB.')
  let title='',author='',record=null,files=0
  const tracks=[]
  for(const raw of text.split(/\r\n?|\n/)){
    const match=raw.trim().match(/^(\S+)\s+(.+)$/)
    if(!match)continue
    const [,key,v]=match
    switch(key.toUpperCase()){
      case 'FILE':
        if(++files>1)throw Error('Choose a CUE sheet for one continuous recording.')
        break
      case 'TRACK':
        record=/^\d+\s+AUDIO$/i.test(v)?{title:'',author:''}:null
        break
      case 'PERFORMER':
        if(record)record.author=field(v);else author=field(v)
        break
      case 'TITLE':
        if(record)record.title=field(v);else title=field(v)
        break
      case 'INDEX':{
        if(!record||record.used||!/^0?1\s/.test(v))break
        const m=/^0?1\s+(\d{1,5}):(\d{1,2}):(\d{1,2})\s*$/.exec(v)
        if(!m||+m[2]>=60||+m[3]>=75)throw Error('Check the INDEX 01 times in the CUE sheet.')
        const t=+m[1]*60+Number(m[2])+m[3]/75
        if(t<(tracks.at(-1)?.t??0))throw Error('Track timestamps must run forward in one continuous mix.')
        if(tracks.length>=500)throw Error('Choose a CUE sheet with at most 500 tracks.')
        const name=record.title||'Track '+(tracks.length+1)
        tracks.push({t,title:[record.author||author,name].filter(Boolean).join(' — '),type:'track',skill:'phrase',copy:'Imported track time. Follow the outgoing phrase into the next one. The actual blend can start before or after this marker.'})
        record.used=true;break
      }
    }
  }
  if(!tracks.length)throw Error('No audio track starts found. Choose a CUE sheet with TRACK and INDEX 01 entries.')
  return {title,tracks}
}
export async function readCues(file){
  if(!file||file.size>1048576)throw Error('Choose a text CUE sheet under 1 MB.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  let text
  const utf16=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':''
  try{text=new TextDecoder(utf16||'utf-8',{fatal:true}).decode(bytes)}
  catch{text=new TextDecoder('windows-1252').decode(bytes)}
  return cueTracks(text)
}
const db=v=>10*Math.log10(Math.max(1e-10,v))
const mean=(a,i,j)=>{
  let sum=0
  for(let k=i;k<j;k++)sum+=a[k]
  return sum/(j-i)
}
const signed=n=>(n>=.05?'+':'')+(Math.abs(n)<.05?'0.0':n.toFixed(1))
export const nearTime=(t,other)=>Math.abs(t-other)<.055
export const readClock=t=>timecode(Math.round(t*100)/100)
export function brief(data,t){
  const {levels,lows,tempo,energy}=data,n=levels.length
  const start=Math.max(0,Math.floor((t-2.5)*perSecond)),a=Math.max(0,Math.round((t-.5)*perSecond))
  const b=Math.min(n,Math.round((t+.5)*perSecond)),end=Math.min(n,Math.ceil((t+2.5)*perSecond))
  const around=Math.max(0,Math.min(n-1,Math.floor(t*perSecond)))
  const bpm=tempo[around],local=levels[around],p=db(local)
  const center=p<-60?'Very quiet':p.toFixed(1)+' dBFS'
  const word=(bpm?'~'+Math.round(bpm)+' BPM':'Tempo unclear')+'  ·  '+center+'  ·  '+Math.round(100*energy[around])+'% energy'
  if(a-start<12||end-b<12)return {word,bpm,change:'Select a moment with music on both sides to compare levels.'}
  const A=mean(levels,start,a),B=mean(levels,b,end)
  if(Math.min(A,B)<1e-6)return {word,bpm,change:'Very quiet on at least one side. Check what happens when the beat returns.'}
  const overall=db(B)-db(A),bass=db(mean(lows,b,end))-db(mean(lows,start,a))
  return {word,bpm,overall,bass,change:'Two seconds before and after  /  master '+signed(overall)+' dB  ·  lows '+signed(bass)+' dB'}
}

export function findMoments(data){
  const {levels,lows,energy,moves,nearMax,duration}=data
  const n=levels.length, marks=[]
  const mark=(i,title,copy,skill,importance,type='listen')=>{
    marks.push({t:i/perSecond,title,copy,skill,importance,type})
  }
  let start=null
  for(let i=0;i<n;i++){
    if(levels[i]<.000001){start??=i;continue}
    if(start!==null&&start>0&&i-start>=8){
      const s=(i-start)/perSecond
      mark(start,'Quiet gap',s.toFixed(1)+'s below about −60 dBFS. Listen for the return at '+readClock(i/perSecond)+'. Was this a planned pause or a missed entry?','release',12+Math.min(6,s),'gap')
    }
    start=null
  }
  for(const m of moves){
    const speed=Math.round(m.from)+' → '+Math.round(m.to)+' BPM'
    mark(m.t*perSecond,speed,m.copy+' This marks the reading. The music can change several seconds earlier.',m.half?'half':'phrase',10,'tempo')
  }
  let best=0,peak=-1
  for(let i=0;i+32<=n;i+=2){
    const avg=mean(energy,i,i+32)
    if(avg>peak){best=i+16;peak=avg}
    if(i%8===0&&mean(nearMax,i,i+32)*32>=4)
      mark(i+16,'Near full scale','Repeated samples near full scale within four seconds. Compare your master and recording meters. This alone cannot establish clipping.','level',8.2,'level')
    if(i<24||i+48>n)continue
    const a=mean(levels,i-24,i-3),b=mean(levels,i+3,i+24)
    if(Math.min(a,b)<.00001)continue
    const delta=db(b)-db(a)
    const bass=db(mean(lows,i+3,i+24))-db(mean(lows,i-24,i-3))
    const lift=mean(energy,i+8,i+48)-mean(energy,i-24,i)
    if(Math.abs(delta)>3.8){
      mark(i,delta>0?'Level rises':'Level falls','About '+signed(delta)+' dB across this passage. Compare the two sections in cue before deciding whether to adjust trim.','level',Math.min(8,3+Math.abs(delta)*.42),'level')
    }
    if(Math.abs(bass-delta)>4.4&&Math.abs(bass)>4.6&&Math.sign(bass-delta)===Math.sign(bass)){
      mark(i,bass>0?'Bass returns':'Lows recede','Low band '+signed(bass)+' dB while the master changed '+signed(delta)+' dB. '+(bass>0?'Did the bass land on the downbeat? Compare a return one bar later.':'Count how much space you hear before the next kick.'),'bass',Math.min(8.5,3.4+Math.abs(bass-delta)*.34),'bass')
    }
    if(Math.abs(lift)>.23){
      mark(i,lift>0?'Energy lifts':'Energy eases','Estimated energy '+(lift>0?'+':'')+Math.round(lift*100)+' points. Listen for the instrument or rhythm carrying the change.','release',4+4*Math.abs(lift),'energy')
    }
  }
  if(peak>.25)mark(best,'Strongest stretch','Estimated energy averaged '+Math.round(peak*100)+'% across four seconds. Compare the lead-in with another section of the mix.','release',7.8,'energy')
  const room=Math.min(56,Math.max(5,Math.ceil(duration/25))),chosen=[]
  const space=Math.min(24,Math.max(3.5,duration/70))
  for(const point of marks.sort((a,b)=>b.importance-a.importance||a.t-b.t)){
    if(chosen.some(q=>Math.abs(q.t-point.t)<(point.type==='tempo'&&q.type==='gap'?3:space)))continue
    chosen.push(point)
    if(chosen.length>=room)break
  }
  return chosen.sort((a,b)=>a.t-b.t)
}
export function exportReview(name,data,tracks,notes,found,pins,alignment=''){
  const line=p=>readClock(p.t)+'  '+clean(p.title)+(p.copy?'  /  '+p.copy:'')
  return ['NIGHTSHIFT   /   LISTENING NOTES',clean(name)+'   /   '+readClock(data.duration),data.overview||'Tempo uncertain',
    'Offline estimates. Check by ear. Cues can precede or follow a mix change.','',
    'MY NOTES',...(alignment?[alignment]:[]),...notes.map(line),'','A / B',...pins.flatMap((t,i)=>t==null?[]:['AB'[i]+'   '+readClock(t)]),'',
    'TRACKLIST',...tracks.map(q=>stamp(q.t)+'  '+clean(q.title)),'',
    'LISTEN AGAIN',...found.map(line)].join('\r\n')
}
