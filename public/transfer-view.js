import {traceText} from './level-trace.js'
import {transitionTitle,transitionStats,transitionGuide} from './transfers.js'
import {el,button,group} from './ui.js'
import {stamp} from './engine.js'
import {byLesson} from './lessons.js'

export function textIndex(items,trace){
  if(!items?.length)return []
  return ['Deck transitions · estimates from the on-air decks',...items.map(m=>
    stamp(m.t)+'  /  '+transitionTitle(m)+'\r\n'+transitionStats(m)+'\r\n'+transitionGuide(m).tip+(m.trades||[]).map(t=>'\r\n'+stamp(t)+'  /  Low EQ trade'+(trace?'   '+traceText(trace,t):'')).join(''))]
}
export function transitions(items,play,learn){
  const pane=el('details','','tape')
  const title=el('summary','Deck transitions  ·  '+items.length+(items[0].i>1?' recent':''))
  const menu=el('select')
  menu.setAttribute('aria-label','Choose a deck transition')
  const right=button('›',()=>pick(menu.selectedIndex+1)),left=button('‹',()=>pick(menu.selectedIndex-1))
  right.setAttribute('aria-label','Next transition');left.setAttribute('aria-label','Previous transition')
  const card=group('takeCard')
  for(const m of items)menu.add(new Option(stamp(m.t)+' · D'+m.from.id+' → D'+m.to.id+'    /    '+(m.blend>=2?Math.round(m.blend)+'s blend':'Short change'),m.i))
  function pick(i){
    menu.selectedIndex=i
    left.disabled=i===0;right.disabled=i===items.length-1
    const m=items[i],{tip,lesson}=transitionGuide(m),targets=group('takeTargets')
    if(m.blend>=2)targets.append(button('In · '+stamp(m.start),()=>play(m.start,'Blend starts',tip)))
    targets.append(button('Hand off · '+stamp(m.t),()=>play(m.t,'New deck solo',tip)))
    for(const t of m.trades||[])targets.append(button('Low EQ · '+stamp(t),()=>play(t,'Low EQ trade','Did the weight shift the way you intended? Check the low end against the master.')))
    if(learn)targets.append(button('Drill · '+byLesson[lesson].name+' ↗',()=>learn(lesson)))
    card.replaceChildren(el('b',transitionTitle(m)),el('span',transitionStats(m)),el('p',tip),targets)
  }
  const row=group('changeMenu',left,menu,right)
  menu.onchange=()=>pick(menu.selectedIndex)
  pick(0)
  pane.append(title,row,card,el('small','Estimates from two on-air decks and the master. dB compares solo levels up to two seconds either side of the overlap. Grid offsets can reflect timing data. Listen before adjusting.'))
  return pane
}
