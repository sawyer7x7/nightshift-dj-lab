import {getFrame,fps,moves,hardware} from './booth-tape.js'
const {min,max,abs,round,floor}=Math
const finite=Number.isFinite
export const tickText=t=>{
  const a=round(max(0,t)*10)
  const two=n=>String(n).padStart(2,'0')
  return two(floor(a/600))+':'+two(floor(a/10)%60)+'.'+a%10
}
export const percent=v=>finite(v)?round(v*100)+'%':'—'
export const asDB=v=>finite(v)?(v<=-72?'≤−72':v.toFixed(1))+' dBFS':'—'
export const namesOf=d=>[d.song.artist,d.song.title].filter(Boolean).join(' — ')||(d.index>1?'Record '+(d.index-1):'On air')
export const pretty=m=>m?(m.deck?'D'+m.deck+' · ':'')+(moves[m.kind]||'Marker'):'Start'
export const markNames=['All moments','Handoffs','Bass','Stems','My marks','Signal']
const categories=[[],['transition','cut','dip','blend','entry','change','opener'],['swap','break','return'],['vocal','melody','drums','mashup'],['mark','keep','retry'],['gap','back','drop']]
export function includeEvent(m,i){return !i||categories[i].includes(m.kind)}
export function barLength(q,t){
  const rate=getFrame(q,min(t,q.time-.01))?.bpm
  return rate?240/rate:null
}
export function pickLoop(q,t,bars){
  if(!bars)return null
  const unit=barLength(q,t)
  if(!unit)return null
  const span=min(q.time,bars*unit)
  const left=max(0,min(q.time-span,t-span*.5))
  return {a:left,b:left+span,bars}
}
export function evidence(q,t){
  const at=getFrame(q,t)
  const gestures=[]
  let lo=0,hi=q.midi.length
  while(lo<hi){const k=(lo+hi)>>1;if(q.midi[k][0]<=t+.02)lo=k+1;else hi=k}
  for(let i=lo-1;i>=0&&gestures.length<2;i--){
    const [time,key,deck,value]=q.midi[i]
    if(time<t-1.2)break
    if(gestures.some(m=>m.key===key&&m.deck===deck))continue
    gestures.push({time,key,deck,copy:(deck?'D'+deck+' · ':'')+hardware[key]+(key<7?' '+percent(value/127):' pressed')})
  }
  if(!at||at.lost)return {at,gestures:[],summary:at?'Signal lost':'No reading here'}
  const lines=[]
  if(at.diff!=null)lines.push(at.diff.toFixed(2)+' beats apart')
  if(at.decks.length>2)lines.push('More than two channels')
  if(at.cross!=null)lines.push('Fader '+percent(at.cross)+' to B')
  if(!lines.length&&at.pulse)lines.push(at.decks.length?at.decks.length+' on air':'Master only')
  return {at,gestures,summary:lines.join('  /  ')||'Quiet'}
}
export function inspectMoment(q,m){
  if(!m)return 'Choose a marker or point to a passage. Use a short loop and listen for one thing at a time.'
  const prompt={
    transition:'A different deck carried the groove. Count four kicks into the switch and four out. Did the pulse stay clear?',
    cut:'Listen for the last beat on the old record and the first on the new one. Could the cut land a beat earlier?',
    entry:'An additional deck was reported on air. Listen for the first sound you can actually pick out.',
    change:'The on-air title changed. Check the phrase against the track you heard.',
    blend:'Two records held the groove. Check whether you can still pick out one clear lead.',
    swap:'The low controls traded places and bass was present afterward. Listen for two kicks or a brief drop in weight.',
    mashup:'Parts were layered or changed across two decks. Listen for space between the hook and the new backing.',
    drums:'A drum control changed. Count the kick before and after. Did it land in the same pocket?',
    melody:'An instrument control changed. Can you still follow the old melody after the change?',
    vocal:'A vocal control changed. Listen for the last word before the new phrase starts.',
    dip:'Energy softened across a change. Did the next phrase earn the space?',
    break:'The low end pulled back. Hold the count while the kick is out.',
    return:'Bass came back after a break. Was the release where you expected it?',
    peak:'Energy rose above the recent groove. Listen for the layer that did the work.',
    texture:'The balance shifted. Was it a new lead, a filter, or a different track?',
    gap:'This passage was quiet. Check it in your recording. A quiet passage can be deliberate.',
    keep:'Name one detail worth keeping. Could you recreate it on a different pair of tracks?',
    retry:'Change only one variable when you repeat this passage. Try the start, the level or the bass exchange.',
    mark:'Your mark. Play two bars either side. Which sound do you want to protect next time?',
    opener:'The partner handed you the booth. Check whether your first kick carries the groove.',
    drop:'The input disappeared here. Missing time cannot be graded as a musical decision.',
    back:'Measurements resumed. Check whether the recorded audio covers the gap.'
  }
  return prompt[m.kind]||'Compare the four beats on either side.'
}
const questions={
  swap:'Tap when you hear the weight pass from one bassline to the next.',
  transition:'Tap when you hear the outgoing record give way.',
  cut:'Tap on the first beat of the new groove.',
  break:'Tap when the low end drops away.',
  return:'Tap as the bass comes back.',
  melody:'Tap when the melodic layer changes.',
  vocal:'Tap when you hear the vocal change.',
  drums:'Tap when the drum pattern changes.',
  mashup:'Tap when you hear the hook with the new backing.'
}
export function targets(q,duration,offset){
  const found=[]
  for(const m of q.events){
    if(!questions[m.kind]||m.t+offset<3||m.t<3||m.t+offset>duration-1.1||m.t>q.time-1.1)continue
    const at=getFrame(q,m.t)
    if(!at?.pulse||at.lost)continue
    if(found.some(x=>x.kind===m.kind&&abs(x.t-m.t)<3))continue
    found.push({...m,question:questions[m.kind],bpm:at.bpm})
  }
  return found
}
export function trialWindow(q,target,r,offset,duration){
  const beat=target.bpm?60/target.bpm:.5
  const a=max(0,-offset,target.t-beat*(6+floor(10*r)))
  const b=min(q.time,duration-offset,target.t+4.1)
  return {a,b}
}
export function answer(target,t){
  const diff=finite(t)?t-target.t:null
  const time=diff==null?'No tap this pass.':abs(diff)<.25?'Within a quarter second of the marker.':(target.bpm?(abs(diff)*target.bpm/60).toFixed(1)+' beats':abs(diff).toFixed(2)+' s')+(diff>0?' after':' before')+' the marker.'
  return time+' '+pretty(target)+' was logged at '+tickText(target.t)+'. Allow for reaction time, routing delay and any file offset.'
}
export function csvTape(q,names=false,offset=0){
  const rows=[['Set seconds','Recording seconds','Moment','Deck','Tempo','Clock','Energy pct','Moving pct','Master dBFS','Active decks','On-air titles']]
  for(const m of q.events){
    const row=getFrame(q,m.t)
    const ds=row?.decks||[],toPct=x=>x!=null?round(x*100):''
    rows.push([m.t,Number((m.t+offset).toFixed(3)),moves[m.kind],m.deck||'',row?.bpm||'',row?.clock||'',toPct(row?.energy),toPct(row?.moving),finite(row?.db)?Number(row.db.toFixed(1)):'',
      ds.map(d=>'D'+d.id).join(' + '),names?ds.map(namesOf).join(' / '):''])
  }
  const clean=x=>{
    const s=String(x).replace(/[\r\n\t]/g,' ')
    const safe=typeof x==='string'&&/^\s*[+=@-]/.test(s)?"'"+s:s
    return '"'+safe.replaceAll('"','""')+'"'
  }
  return rows.map(row=>row.map(clean).join(',')).join('\r\n')+'\r\n'
}
