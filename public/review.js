import {reviewMarks} from './report-marks.js'
import {roomReadout} from './read-floor.js'
import {scanSet} from './scan-view.js'
import {levelView} from './level-view.js'
import {compareMixes} from './compare-ui.js'
import {transitions} from './transfer-view.js'
import {listenBack} from './listen-back.js'
import {el,$,button,group} from './ui.js'
import {stamp,clamp} from './engine.js'
import {cues} from './audience.js'

// A compact set history, intentionally no sample data or file references.
// Fold adjacent pairs as needed to keep memory bounded even in long free play.
function foldGroups(a,b){
  const out=new Float32Array(a.length)
  for(let i=0;i<a.length;i++)out[i]=(a[i]+b[i])/2
  return out
}
export class Timeline {
  constructor(){this.points=[];this.hop=.24;this.next=0}
  add(t,e,moving,available,bands){
    if(t<this.next)return
    if(this.points.length>=1800){
      const result=[]
      for(let i=0;i<this.points.length;i+=2){
        const a=this.points[i],b=this.points[i+1]
        const groups=a.groups&&b.groups?foldGroups(a.groups,b.groups):null
        result.push({groups,t:(a.t+b.t)/2,e:(a.e+b.e)/2,m:(a.m+b.m)/2,ok:a.ok&&b.ok})
      }
      this.points=result;this.hop*=2
    }
    this.points.push({t,groups:bands?Float32Array.from(bands):null,e:clamp(e),m:clamp(moving),ok:available})
    this.next=t+this.hop
  }
}
export function moments(floor,notes){
  const top=[...floor.highlights].sort((a,b)=>b.n-a.n)
  const choices=notes.filter(n=>n.tag.startsWith('Marker ')).map(n=>({title:n.tag,t:n.t,copy:n.copy}))
  const base=choices.length
  for(const q of top){
    if(choices.some(m=>m.kind===q.kind))continue
    choices.push({...q,title:cues[q.kind]})
    if(choices.length===base+6)break
  }
  for(const n of notes){
    if(n.t==null||!['Check','Handoff','Swap','Grid','Tempo feel','Tempo change','Stems','Possible mashup','Peak','Longest blend','Return','Blend','Layers','Pacing','Back to the floor','Headroom','Level change'].includes(n.tag))continue
    if(!choices.some(m=>Math.abs(m.t-n.t)<1.75))choices.push({title:n.tag,t:n.t,copy:n.copy})
    if(choices.length>=base+9)break
  }
  return choices.sort((a,b)=>a.t-b.t)
}
let release,pause
export function pauseReview(){pause?.()}
export function closeReview(){
  release?.();release=null;pause=null
  $('review').replaceChildren()
}
export function openReview(timeline,floor,notes,time,file,clips,items=[],learn=null,comparison=null){
  closeReview()
  const area=$('review'),points=timeline.points
  if((time<3||!floor.guests||points.length<3)&&!clips?.clips.length){clips?.clear();return}
  const list=moments(floor,notes)
  for(const audio of clips?.clips||[]){
    let target=list.find(m=>!m.audio&&(audio.kind==='mark'?m.title===audio.title:
      !m.title.startsWith('Marker')&&Math.abs(m.t-audio.t)<1.4&&(m.kind===audio.kind||m.title===audio.title||audio.kind==='stem'&&['melody','vocal','drums'].includes(m.kind))))
    if(!target){
      target={title:audio.title,t:audio.t,copy:audio.kind==='opener'?'Listen to how you left the guest track. Did the new groove settle before the low end changed?':'Replay this change and compare the pulse and level on either side.'}
      list.push(target)
    }
    target.audio=audio
  }
  list.sort((a,b)=>a.t-b.t)
  const chart=el('canvas');chart.width=1072;chart.height=136
  chart.setAttribute('role','img');chart.setAttribute('aria-label','Music energy and share of dancers moving over time')
  const controls=group('moments'),caption=el('p','','detail'),legend=group('legend',el('span','Music energy'),el('span',floor.guests===1?(floor.regulars[0]?.name||'Friend')+' dancing':'Floor moving'),el('span',stamp(time)))
  const g=chart.getContext('2d'),X=t=>clamp(t/time)*1060+6,Y=v=>127-v*119
  let pace=false
  const tempo=comparison?.tempo
  const readings=tempo?.path.filter(p=>p.bpm).map(p=>p.bpm)||[]
  const low=readings.length?Math.floor((Math.min(...readings)-4)/5)*5:0
  const high=readings.length?Math.ceil((Math.max(...readings)+4)/5)*5:1
  function paint(active,cursor=null){
    g.fillStyle='#0d0b18';g.fillRect(0,0,1072,136)
    g.strokeStyle='#353449';g.lineWidth=1.4
    for(let i=0;i<5;i++){g.beginPath();g.moveTo(0,Y(i/4));g.lineTo(1072,Y(i/4));g.stroke()}
    if(pace){
      g.beginPath();g.strokeStyle='#d6fc56';g.lineWidth=3;g.lineJoin='round'
      let open=false
      for(const p of tempo.path){
        if(!p.bpm){open=false;continue}
        const x=X(p.t),y=Y((p.bpm-low)/(high-low))
        if(open)g.lineTo(x,y);else g.moveTo(x,y)
        open=true
      }
      g.stroke()
    }else for(const [k,c] of [['e','#d6fc56'],['m','#7de7f5']]){
      g.lineWidth=3.28;g.lineJoin='round';g.strokeStyle=c;g.beginPath()
      let up=true
      for(const p of points){
        if(!p.ok){up=true;continue}
        if(up)g.moveTo(X(p.t),Y(p[k]))
        else g.lineTo(X(p.t),Y(p[k]))
        up=false
      }
      g.stroke()
    }
    for(const mark of list){
      g.fillStyle=mark===active?'#fe7ead':mark.audio?'#94f4e5':'#ffffff65'
      g.fillRect(X(mark.t)-1.5,0,mark===active?4:1.5,136)
      g.beginPath();g.arc(X(mark.t),10,mark===active?7:4,0,7);g.fill()
    }
    if(cursor!=null){g.fillStyle='#fff';g.fillRect(X(cursor)-1.5,0,3,136)}
  }
  let selected=null
  const trace=levelView(comparison?.trace,t=>{
    const same=selected?.audio
    const audio=same&&t>=same.t-same.lead&&t<same.t-same.lead+same.length/same.rate?same:null
    show({t,audio,copy:'Listen to the bass and master around this point. Check how the change felt on the floor.'})
  },time)
  const replay=listenBack(file,clips,time,t=>{paint(selected,t);trace?.paint(t)})
  pause=replay.stop
  function updateGain(){replay.sync()}
  $('academy').addEventListener('close',updateGain)
  release=()=>{if($('compare').open)$('compare').close();replay.close();$('academy').removeEventListener('close',updateGain)}
  const trend=el('small','','pointDetail')
  const ruler=el('input')
  ruler.type='range';ruler.min=0;ruler.max=time;ruler.step=.1
  ruler.setAttribute('aria-label','Choose a time to inspect on the chart')
  const output=el('output')
  const seek=group('timelineSeek',output,ruler)
  const people=roomReadout(floor,points,time,timeline.hop,(t,hit)=>{
    const existing=list.find(q=>Math.abs(q.t-t)<.025&&(!hit||q.kind===hit.kind))
    const take=existing?.audio||list.find(m=>m.audio&&t>=m.t-m.audio.lead&&t<m.t-m.audio.lead+m.audio.length/m.audio.rate)?.audio
    show(existing||{t,audio:take,copy:hit?hit.lead+' led the response to the '+cues[hit.kind].toLowerCase()+'.':file?'Listen for the change in movement here.':'Read the room at this point in the set.'})
  },learn)
  function show(m){
    people?.show(m.t)
    selected=m;replay.select(m);paint(m);trace?.select(m.t)
    Array.from(controls.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(list[i]===m)))
    ruler.value=m.t;output.textContent=stamp(m.t)
    ruler.setAttribute('aria-valuetext',stamp(m.t))
    const change=localChange(points,m.t,timeline.hop)
    const near=tempo?.path.find(p=>p.t>=m.t-tempo.stride*.5&&p.t<=m.t+tempo.stride)
    trend.textContent=change+(near?.bpm?'  ·  '+Math.round(near.bpm)+' BPM':'')
    caption.textContent=m.copy||(floor.guests===1?(floor.regulars[0]?.name||'Your friend')+' reacted to the '+m.title.toLowerCase()+'.':m.lead+' reacted most. '+m.n+' of '+floor.guests+' guests responded.')
  }
  for(const m of list)controls.append(button((m.audio?'▶  ':'')+stamp(m.t)+' · '+m.title,()=>show(m),m.audio?'hasReplay':''))
  function scrub(t){
    const match=list.find(q=>Math.abs(q.t-t)<Math.min(time*.009,1.35))
    show(match||{t,copy:file?'Replay this passage. Compare the incoming level with what came just before it.':'Check how much of the floor was moving here.'})
  }
  ruler.oninput=()=>scrub(+ruler.value)
  chart.onclick=e=>{const r=chart.getBoundingClientRect();scrub(time*clamp((e.clientX-r.left)/r.width))}
  if(tempo?.overview()&&readings.length>=3){
    const [title,right]=legend.children
    const original=right.textContent
    const tip=el('small','Choose a marker or click the chart.')
    const change=button('Tempo map',()=>{
      pace=!pace
      change.textContent=pace?'Crowd & energy':'Tempo map'
      change.setAttribute('aria-pressed',String(pace))
      title.textContent=pace?'Tempo · bottom '+low+' BPM':'Music energy'
      right.textContent=pace?'Top '+high+' BPM':original
      tip.textContent=pace?'Gaps mean no reliable beat reading. Half and double time can look alike.':'Choose a marker or click the chart.'
      chart.setAttribute('aria-label',pace?'Reported or estimated tempo in BPM over time':'Music energy and share of dancers moving over time')
      paint(selected)
    })
    change.id='tempoMode';change.setAttribute('aria-pressed','false')
    area.append(group('tempoMode',change,tip))
  }
  area.append(legend,chart,seek,controls,group('detailRow',caption),trend,replay.row)
  if(people)area.append(people.view)
  if(trace)area.append(trace.view)
  if(comparison){
    const compare=button('Compare two transitions ↗',()=>{
      replay.stop()
      compareMixes({...comparison,chosen:selected,moments:list,file,exit:updateGain})
    },'duoLink')
    compare.id='compareTransitions'
    const scan=button(file?'Scan full recording ↗':'Match a recording ↗',()=>{
      replay.stop();scanSet({file,markers:reviewMarks(comparison.markers,items),learn})
    },'duoLink')
    scan.id='scanReport'
    area.append(group('labRow reviewActions',compare,scan))
  }
  if(items?.length)area.append(transitions(items,(t,title,copy)=>{
    const near=list.filter(m=>m.audio&&Math.abs(m.t-t)<1.6).sort((a,b)=>Math.abs(a.t-t)-Math.abs(b.t-t))[0]
    show({t,title,copy:title+' · '+copy,audio:near?.audio})
    if(title==='Low EQ trade'&&trace){trace.view.open=true;trace.view.scrollIntoView({block:'center'})}
    else seek.scrollIntoView({block:'center'})
  },learn))
  if(clips)area.append(el('small',clips.clips.length?'▶ marks a temporary replay. Closing this report clears the clips.':'No usable replay was captured.','clipInfo'))
  if(list.length)show([...list].sort((a,b)=>(Number(!!b.audio)-Number(!!a.audio))||((b.n||0)-(a.n||0)))[0])
  else scrub(Math.min(5,time/2))
  return (t,copy)=>{
    const audio=list.find(m=>m.audio&&t>=m.t-m.audio.lead&&t<m.t-m.audio.lead+m.audio.length/m.audio.rate)?.audio
    show({t,audio,copy})
    seek.scrollIntoView({block:'center'})
  }
}
export function localChange(points,t,hop=.24){
  const width=Math.max(2.25,2.2*hop)
  const read=items=>{
    if(!items.length||items.some(v=>!v.ok))return null
    return ['e','m'].map(k=>Math.round(items.reduce((n,v)=>n+v[k],0)*100/items.length))
  }
  const before=read(points.filter(p=>p.t>=t-width&&p.t<t))
  const after=read(points.filter(p=>p.t>=t&&p.t<t+width))
  if(!(before&&after))return ''
  return 'Around this point   /   Energy '+before[0]+'% → '+after[0]+'%   ·   Dancing '+before[1]+'% → '+after[1]+'%'
}
