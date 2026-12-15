import {FileMarks} from './report-marks.js'
import {alignMarks} from './align-marks.js'
import {el,button,group,$} from './ui.js'
import {clamp,stamp} from './engine.js'
import {parseCue} from './compare-model.js'
import {compareMixes} from './compare-ui.js'
import {comparePlayer,cutSource,localSong} from './compare-player.js'
import {brief,findMoments,readClock,nearTime,exportReview} from './scan-points.js'
import {chart} from './scan-graph.js'
import {byLesson} from './lessons.js'
const named=(item,id)=>{item.id=id;return item}
const set=(btn,v)=>btn.setAttribute('aria-pressed',String(v))
const select=(label,items)=>{
  const e=el('select');e.setAttribute('aria-label',label)
  for(const [value,text] of items)e.add(new Option(text,value))
  return e
}
export function scanDesk({dialog,body,mix,read,prior,catalog,learn,notice,detach}){
  const duration=read.duration
  const sourceMarks=new FileMarks(prior,duration)
  let marks=sourceMarks.visible()
  const auto=findMoments(read),pins=[null,null]
  let list=[],page='auto',cursor=0,focus=null,playing=false,loop=false,pace=false,dirty=false,job=0,region,offset=0,tracks=[],tempo=0
  const source=localSong(mix).catch(()=>null)
  const head=group('scanHeader',el('b',stamp(duration)+'  ·  '+read.format+'  ·  '+read.rate/1000+' kHz'),
    el('small',read.overview||'Tempo uncertain · trust your ears'))
  const summary=el('small','','scanHint')
  if(read.power<1e-6)summary.textContent='Almost silent. Check your original recording or scan another file.'
  else if(read.monoRatio<.1)summary.textContent='The stereo channels nearly cancel in mono. Check the low end on a mono system. Bass and tempo estimates may be weak.'
  else if(prior.length)summary.textContent='Report markers are under My notes. Check that the first beat aligns with your recording.'
  const zoom=select('Waveform zoom',[[0,'Full mix'],[120,'2 minutes'],[32,'32 seconds'],[8,'8 seconds']])
  zoom.onchange=paint
  const graph=chart(read,t=>seek(t))
  const mode=button('Show BPM',()=>{pace=!pace;paint()})
  const legend=group('plotLegend',el('span','Bass'),el('span','Highs'),el('span','Energy'))
  const ruler=el('input');ruler.type='range';ruler.min='0';ruler.max=duration;ruler.step='.01'
  ruler.setAttribute('aria-label','Review position in seconds')
  ruler.oninput=()=>seek(+ruler.value)
  const field=named(el('input'),'mapTime')
  field.type='text';field.setAttribute('aria-label','Time in minutes and seconds')
  field.onchange=()=>{
    const v=parseCue(field.value)
    if(v===null||v>duration){field.value=readClock(cursor);notice('Use a time in this recording, such as 01:23.50.');return}
    seek(v)
  }
  field.onkeydown=e=>{if(e.key==='Enter')field.blur()}
  const where=el('output'),measure=el('small','','scanHint')
  const length=select('Playback window',[[12,'12 seconds'],[24,'24 seconds'],[48,'48 seconds'],['b4','4 bars'],['b8','8 bars'],['b16','16 bars']])
  length.onchange=()=>{stop();paint()}
  const transport=named(button('Play excerpt',()=>playing?stop():play(),'primary'),'scanPlay')
  const repeat=button('Loop',()=>{loop=!loop;set(repeat,loop)});set(repeat,false)
  const vol=el('input');vol.type='range';vol.min=0;vol.max=100;vol.value=$('volume').value
  vol.setAttribute('aria-label','Listening volume')
  const percent=el('span',vol.value+'%')
  const volume=()=>Number(vol.value/100)**1.5
  vol.oninput=()=>{percent.textContent=vol.value+'%';sound.level(volume());$('volume').value=vol.value;$('volume').dispatchEvent(new Event('input'))}
  const clock=el('small')
  const sound=comparePlayer({
    tick(i,t){graph.move(region.start+t);clock.textContent='Playing  /  '+readClock(region.start+t)},
    ended(){if(loop&&playing)play();else stop()},
    problem(e){stop();notice(e)}
  })
  const findings=group('scanResults')
  const tabs=group('scanTabs')
  const note=named(el('input'),'mapNote')
  note.placeholder='What will you try next time?';note.setAttribute('aria-label','Note for selected time');note.maxLength=190
  const pinButtons=pins.map((v,i)=>button('Set '+('AB'[i]),()=>{pins[i]=cursor;paint()}))
  const compare=named(button('Compare A / B ↗',()=>{
    stop()
    compareMixes({file:mix,markers:pins.slice(),moments:list,skill:focus?.skill||'bass',exit:()=>{
      vol.value=$('volume').value;percent.textContent=vol.value+'%'
    }})
  }),'scanAB')
  const lead=el('strong'),copy=el('p')
  const skill=button('',()=>{
    stop()
    if(learn)learn(focus?.skill||'bass')
  })
  skill.hidden=!learn
  const memo=button('Mark & save',()=>{
    if(!note.value.trim()){note.focus();return}
    const old=marks.find(m=>nearTime(m.t,cursor))
    if(sourceMarks.own.length>=120&&(!old||old.at!=null)){notice('You can mark up to 120 moments. Export your notes to keep a copy.');return}
    const q={t:cursor,type:'note',title:note.value.trim(),skill:focus?.skill||'phrase',copy:'Your note. Listen to the lead-in, then try the same switch with one adjustment.'}
    if(old)sourceMarks.remove(old)
    sourceMarks.own.push(q);marks=sourceMarks.visible()
    dirty=true;saved.textContent='Export to keep notes. Closing this view clears them.';note.value='';page='note';refresh();seek(cursor,q)
  })
  note.onkeydown=e=>{if(e.key==='Enter')memo.click()}
  const remove=button('Remove mark',()=>{
    const old=marks.find(m=>nearTime(m.t,cursor))
    if(!old)return
    sourceMarks.remove(old);marks=sourceMarks.visible();dirty=true;refresh();seek(cursor)
  })
  const timeShift=el('input');timeShift.type='number';timeShift.step='.25';timeShift.min=-3600;timeShift.max=3600;timeShift.value=0
  timeShift.setAttribute('aria-label','Shift imported track times in seconds')
  const count=el('small')
  const cueBar=group('cueAdjust',el('small','CUE offset in seconds'),timeShift,count,button('Detach',()=>{detach();applyTracks([])}))
  timeShift.onchange=()=>{offset=clamp(+timeShift.value||0,-3600,3600);timeShift.value=offset;applyTracks(catalog,true)}
  const save=named(button('Export notes ↓',()=>{
    const extra=note.value.trim()?[{t:cursor,title:note.value.trim()}]:[]
    const out=exportReview(mix.name,read,tracks,[...marks,...extra].sort((a,b)=>a.t-b.t),auto,pins,sourceMarks.describe())
    const a=el('a');a.download='Nightshift-listening-notes.txt'
    a.href=URL.createObjectURL(new Blob([out],{type:'text/plain;charset=utf-8'}));a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);dirty=false
    saved.textContent='Notes exported. Files stay on this device.'
  }),'saveMap')
  const saved=el('small','Export to keep notes. Closing this view clears them.')
  function readings(){
    const q=brief(read,cursor)
    tempo=q.bpm
    where.textContent=q.word;measure.textContent=q.change
    for(const option of length.options)if(option.value[0]==='b')option.disabled=!tempo||Number(option.value.slice(1))*240/tempo>48
    if(length.selectedOptions[0].disabled)length.value='12'
    field.value=readClock(cursor);ruler.value=cursor
    const track=tracks.findLast(m=>m.t<=cursor+.001)
    lead.textContent=(track&&track!==focus?track.title+'  /  ':'')+(focus?.title||'Listen here')
    copy.textContent=focus?.copy||'Count into the next phrase. Is the kick still clear? Pin this point and an alternative for a blind listen.'
    remove.hidden=!marks.some(m=>nearTime(m.t,cursor))
    skill.textContent='Ear test · '+byLesson[focus?.skill||'bass'].name+' ↗'
    for(const v of findings.children)v.setAttribute('aria-pressed',String(v.point===focus))
  }
  function paint(){
    const seconds=length.value[0]==='b'?Number(length.value.slice(1))*240/tempo:Number(length.value)
    const span=Math.min(duration,seconds||12)
    const lead=focus?.type==='tempo'?Math.min(span*.77,10):span*5/12
    const start=clamp(cursor-lead,0,duration-span)
    region={start,end:start+span,at:cursor,length:span}
    mode.textContent=pace?'Show energy':'Show BPM';set(mode,pace)
    legend.lastChild.textContent=pace?'Tempo · 65–200':'Energy';legend.classList.toggle('pace',pace)
    graph.draw({points:list,pins,at:cursor,zoom:+zoom.value,pace,start,end:region.end})
    pinButtons.forEach((btn,i)=>{btn.textContent='AB'[i]+'  ·  '+(pins[i]===null?'Set here':readClock(pins[i]));set(btn,pins[i]!==null)})
    compare.disabled=pins.includes(null)||Math.abs(pins[0]-pins[1])<.25
    if(!playing)clock.textContent=readClock(start)+' – '+readClock(region.end)+(length.value[0]==='b'?' · est. 4/4':'')
  }
  function stop(){
    job++;sound.stop();playing=false;transport.textContent='Play excerpt';graph.move(null)
    if(region)clock.textContent=readClock(region.start)+' – '+readClock(region.end)
  }
  async function play(){
    stop();playing=true;transport.textContent='Stop';notice('')
    const ticket=job
    try{
      const info=await source
      if(job!==ticket)return
      if(!info)throw Error('Use another browser for playback or try a PCM WAV export.')
      const item=await cutSource(info,region)
      if(ticket===job)sound.play(item,0,1,volume())
    }catch(e){if(ticket===job){stop();notice(e.message)}}
  }
  function seek(t,item=null){
    stop();notice('')
    cursor=clamp(t,0,duration);focus=item||list.find(v=>nearTime(v.t,cursor))||null
    readings();paint()
  }
  function rows(){
    tabs.replaceChildren();findings.replaceChildren()
    const pages=[['auto','Listen again',auto],['track','Tracks',tracks],['note','My notes',marks]]
    for(const [id,title,items] of pages){
      const b=button(title+' · '+items.length,()=>{page=id;rows()})
      b.disabled=!items.length&&id==='track';set(b,id===page);tabs.append(b)
      if(page!==id)continue
      for(const q of items){
        const row=button('',()=>{if(q.type==='tempo'&&length.value==='12')length.value='24';seek(q.t,q)})
        row.point=q;set(row,focus===q)
        row.append(el('time',readClock(q.t)),el('span',q.title))
        findings.append(row)
      }
      if(!items.length)findings.append(el('p',page==='auto'?'No clear changes stood out. Choose a point on the waveform.':'Choose a moment and add a note.'))
    }
  }
  function refresh(){
    sync.refresh()
    list=[...marks,...tracks,...auto].sort((a,b)=>a.t-b.t)
    rows()
  }
  function applyTracks(newTracks,keep=false){
    catalog=newTracks
    if(!keep){timeShift.value=offset=0}
    tracks=catalog.map(m=>({...m,t:m.t+offset})).filter(m=>m.t>=0&&m.t<=duration)
    cueBar.hidden=!catalog.length
    count.textContent=tracks.length+' / '+catalog.length+' in range'
    page=tracks.length?'track':'auto'
    refresh()
    const q=tracks[1]||tracks[0]||auto[0]||marks[0]
    seek(q?.t??Math.min(duration/2,10),q)
    if(catalog.length&&!tracks.length)notice('Track times are outside this mix. Check the offset and the recording.')
  }
  const sync=alignMarks(sourceMarks,()=>cursor,m=>{
    marks=sourceMarks.visible();page='note';dirty=true;saved.textContent='Export to keep your adjusted times.'
    refresh();seek(cursor,m&&!m.removed?m:null)
  })
  const skip=button('−0.25',()=>seek(cursor-.25)),next=button('+0.25',()=>seek(cursor+.25))
  const plotControls=group('plotControls',legend,group('labRow',mode,zoom))
  const playbar=group('mapPlay',transport,repeat,length,clock,group('scanGain',vol,percent))
  const adjust=group('mapSeek',skip,field,next,ruler)
  const player=group('mapPlayer',plotControls,graph.plot,adjust,playbar,group('labRow mapPair',...pinButtons,compare))
  const detail=group('mapPoint',lead,copy,where,measure)
  const side=group('mapFindings',tabs,findings)
  body.append(head,summary,group('mapMain',player,side),sync,cueBar,detail,group('labRow mapMemo',note,memo,remove),
    group('mapExport',saved,skill,save),el('small','Automatic suggestions are estimates. Levels are short-term RMS, not perceived loudness. Bass and highs use the mono sum. Check the source by ear.','scanHint'))
  dialog.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||['SELECT','TEXTAREA','INPUT'].includes(e.target.tagName))return
    if(e.code==='Space'&&!e.repeat&&e.target.tagName!=='BUTTON'){e.preventDefault();transport.click()}
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();seek(cursor+(e.key==='ArrowRight'?1:-1)*(e.shiftKey&&tempo?240/tempo:.25))}
  }
  applyTracks(catalog)
  return {stop,tracks:applyTracks,changed:()=>dirty||!!note.value.trim(),save:()=>save.click(),close:()=>{stop();sound.close()}}
}
