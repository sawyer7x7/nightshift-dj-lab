import {el,button,group} from './ui.js'
import {readClock} from './scan-points.js'

export function alignMarks(source,here,update){
  const panel=el('details','','alignMarks')
  panel.hidden=!source.items.length
  const label=el('summary','Align report markers')
  const anchor=el('select')
  anchor.setAttribute('aria-label','Report mark to align')
  for(const [i,v] of source.items.entries())anchor.add(new Option(readClock(v.at)+'  ·  '+v.title,i))
  const first=button('Match here',()=>apply(1)),other=button('Match second',()=>apply(2))
  const reset=button('Reset',()=>apply(0)),status=el('small')
  status.setAttribute('role','status')
  panel.append(label,el('small','Find a known moment on the waveform. Select the same report mark below and match it here. Only imported marks move.'),
    group('matchLine',anchor,first,other,reset),status)
  function state(){
    label.textContent=source.describe()||'Align report markers'
    reset.disabled=!source.first
    other.hidden=source.items.length<2
    other.disabled=!source.first
    status.textContent=source.first?'Matched '+readClock(source.first.at)+' to '+readClock(source.first.inFile)+
      (source.other?' and '+readClock(source.other.at)+' to '+readClock(source.other.inFile)+'.':
      source.items.length>1?'. If the recording drifts, match a second point near the other end.':'.'):''
  }
  function apply(count){
    const m=source.items[+anchor.value]
    const point={at:m.at,inFile:here()}
    const error=count===0?source.align():count===1?source.align(point):source.align(source.first,point)
    if(error){status.textContent=error;return}
    state();update(count?m:null)
  }
  panel.refresh=()=>{label.textContent=source.describe()||'Align report markers'}
  state()
  return panel
}
