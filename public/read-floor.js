import {el,group,button} from './ui.js'
import {stamp,clamp} from './engine.js'
import {cues} from './audience.js'
import {byLesson} from './lessons.js'
import {responseTable,squares,activityAt,lessonsByTaste} from './floor-notes.js'

const foam=['#9cf0e6','#7bcbff','#bf9cff','#ff9cbb','#ffbc81','#d8fe71','#fda1ee','#91e6b0']
export function roomReadout(floor,points,duration,hop,seek,learn){
  const rows=responseTable(floor,points)
  if(!rows.length)return
  const view=el('details','','roomReadout')
  view.id='floorReading'
  const label=el('summary','Read the room · '+rows.length+' groups')
  const track=group('profiles')
  const when=el('output'),scrub=el('input')
  scrub.setAttribute('aria-label','Choose time to compare groups')
  scrub.type='range';scrub.min=0;scrub.max=duration;scrub.step=.1
  scrub.oninput=()=>seek(+scrub.value)
  const header=el('strong'),metric=el('p','','responseFact')
  const actions=group('heatActions'),practice=el('p')
  const study=group('roomStudy',header,metric,practice,actions)
  let chosen=rows.find(row=>row.name===floor.best?.lead)||rows[0],t=0
  function choose(row){
    chosen=row
    const [skill,tip]=lessonsByTaste[row.id]
    study.style.setProperty('--foam',foam[row.id])
    const top=row.hits[0]
    header.textContent=row.name+'  /  '+row.size+(row.size===1?' guest':' guests')+'  ·  '+row.mean+'% moving on average'
    actions.replaceChildren()
    if(top){
      const b=button(stamp(top.t)+' · '+cues[top.kind]+' ('+top.count+'/'+row.size+')',()=>seek(top.t,top))
      b.title='Go to the biggest recorded response for this group'
      actions.append(b)
    }
    practice.textContent=tip
    if(learn)actions.append(button('Try '+byLesson[skill].name+' ↗',()=>learn(skill),'drill'))
  }
  function show(time){
    t=clamp(time,0,duration)
    if(!view.open)return
    when.textContent=stamp(t);scrub.value=t;scrub.setAttribute('aria-valuetext',stamp(t))
    track.style.setProperty('--marker',100*t/duration+'%')
    for(const [i,row] of rows.entries()){
      const {before,after,width}=activityAt(points,t,hop,row)
      const line=track.children[i]
      line.setAttribute('aria-pressed',String(chosen===row))
      line.lastElementChild.textContent=after==null?'—':after+'%'
      if(chosen!==row)continue
      const cue=row.hits.find(h=>Math.abs(h.t-t)<.12)
      const moving=before!=null&&after!=null?'Dancing '+before+'% → '+after+'% across the change.':after!=null?'Dancing after this point  '+after+'%.':'No full reading here.'
      metric.textContent=moving+' '+(cue?cue.count+' reacted to the '+cues[cue.kind].toLowerCase()+'.':'Comparing '+width.toFixed(1)+' s either side where available.')
    }
  }
  for(const row of rows){
    const strip=group('heatStrip')
    strip.setAttribute('aria-hidden','true')
    for(const n of squares(points,duration,row)){
      const b=el('i')
      if(n!==null){b.style.background=foam[row.id];b.style.opacity=.095+.905*n}
      strip.append(b)
    }
    const line=button('',e=>{
      choose(row)
      if(strip.contains(e.target)&&e.detail){
        const rect=strip.getBoundingClientRect()
        seek(clamp((e.clientX-rect.x)/rect.width)*duration)
      }else show(t)
    },'roomLine')
    line.style.setProperty('--foam',foam[row.id])
    line.append(el('span',row.name),strip,el('b'))
    track.append(line)
  }
  view.ontoggle=()=>show(t)
  view.append(label,el('small','Brighter bars mean more of that group was dancing. Choose a group or a point in its row to inspect the mix.'),
    group('heatKey',el('span','Group'),el('span','00:00  →  '+stamp(duration)),el('span','After')),
    track,group('heatTools',when,scrub),study,
    el('small','The time button jumps to a standout reaction. A cheer can happen while a dancer is standing still. These are simulated responses and have no effect on your grade.'))
  choose(chosen)
  return {view,show}
}
