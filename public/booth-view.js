import {bytes,fps,getFrame} from './booth-tape.js'
import {tickText,percent,namesOf} from './booth-lesson.js'
import {group,el} from './ui.js'
const {min,max,floor,round,ceil}=Math
const palette=['#76e3f8','#ff9cd5','#c7aaff','#f9b75f']
const lime='#dfff67',dim='#434259',finite=Number.isFinite
const fill=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
export function scenePlot(canvas,ruler,q,v,seek){
  const c=canvas.getContext('2d')
  let window=0,from=0,to=q.time,selected,range,width=0
  const widthInSeconds=()=>min(window||q.time,q.time)
  function draw(cursor,loop,mark,force=false){
    const w=round(max(190,canvas.clientWidth)),h=128
    const span=widthInSeconds(),needs=cursor<from||cursor>to||window&&cursor>=to-span*.08&&to<q.time
    if(w!==width||needs||force||selected!==mark||range!==loop){
      if(needs||force){
        from=max(0,min(cursor-span*.32,q.time-span))
        to=from+span
      }
      width=w;range=loop;selected=mark
      canvas.width=w*2;canvas.height=h*2;c.scale(2,2)
      c.font='bold 11px monospace'
      const x=t=>w*(t-from)/span
      fill(c,0,0,w,h,'#0b0b19')
      if(loop)fill(c,x(loop.a),0,x(loop.b)-x(loop.a),h,'#34402c')
      c.textAlign='left'
      for(let j=0;j<w;j++){
        const begin=floor((from+j/w*span)*fps),end=min(q.count,ceil((from+(j+1)/w*span)*fps))
        let e=0,m=0,rms=-72,n=0,count=0,mask=0
        for(let i=begin;i<end;i++){
          if(!finite(v.level[i])&&!finite(v.energy[i]))continue
          rms=max(rms,finite(v.level[i])?v.level[i]:-72)
          if(finite(v.energy[i])){e+=v.energy[i];n++}
          if(finite(v.moving[i])){m+=v.moving[i];count++}
          for(let k=0;k<4;k++){
            const off=i*bytes+16+14*k
            if(q.data[off]||q.data[off+1])mask|=1<<k
          }
        }
        if(!n&&rms===-72){fill(c,j,14,1,89,'#241d30');continue}
        const power=max(0,(rms+52)/52)*68
        fill(c,j,86-power,1,power,'#303852')
        if(n)fill(c,j,84-e/n*67,1.2,2.2,lime)
        if(count)fill(c,j,84-m/count*67,1.15,1.7,'#f590ff')
        for(let k=0;k<4;k++)if(mask&(1<<k))fill(c,j,90+4*k,1,3,palette[k])
      }
      for(const m of q.events){
        if(m.t<from||m.t>to)continue
        const n=round(x(m.t))
        const a=m===mark?lime:m.kind==='mark'?'#ffbc6e':'#eaeafa91'
        fill(c,n-1,5,3,6,a)
        if(m===mark)fill(c,n,13,1,94,'#efff8680')
      }
      c.fillStyle='#e2e3ff'
      const marks=w>490?5:w>335?3:2
      for(let i=0;i<=marks;i++){
        const pos=i*w/marks
        c.textAlign=i===0?'left':i===marks?'right':'center'
        c.fillText(tickText(from+span*i/marks).slice(0,-2),pos,122)
      }
    }
    ruler.style.left=(100*(cursor-from)/span).toFixed(3)+'%'
  }
  function locate(e){
    const r=canvas.getBoundingClientRect()
    return max(0,min(q.time,from+(e.clientX-r.left)/r.width*(to-from)))
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);seek(locate(e))}
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)&&e.buttons)seek(locate(e))}
  return {draw,zoom:v=>{window=v;width=0}}
}
function dial(name){
  const value=el('b'),meter=el('i')
  return {view:group('deskGauge',el('small',name),group('deskRail',meter),value),paint:v=>{
    meter.style.width=finite(v)?max(0,v*100)+'%':'0%'
    value.textContent=percent(v)
  }}
}
export function deckShelf(){
  const cards=[]
  const groupBox=group('boothCards')
  const label=el('small','','boothSparse')
  const parts=['Voice','Music','Kick','Hats','Bass']
  for(let id=1;id<=4;id++){
    const name=el('strong'),title=el('small'),meter=el('i')
    const state=el('span'),phrase=group('boothPhase',meter)
    const hints=group('boothParts')
    const gain=dial('Ch fader'),low=dial('Low EQ')
    const cell=group('boothCard',group('boothTop',name,state),title,phrase,gain.view,low.view,hints)
    cell.style.setProperty('--lane',palette[id-1])
    name.textContent='D'+id
    groupBox.append(cell)
    function show(d,hide){
      cell.hidden=hide
      if(hide)return
      cell.classList.toggle('idle',!d)
      title.textContent=d?namesOf(d):'No audible reading'
      title.title=title.textContent
      state.textContent=d?.bpm?d.bpm.toFixed(1)+' BPM':d?'On air':'—'
      meter.hidden=d?.beat==null
      meter.style.left=(d?.beat||0)*98+'%'
      gain.view.firstChild.textContent=d?.level!=null?'Output':'Ch fader'
      gain.paint(d?.level??d?.volume);low.paint(d?.low)
      const slots=d?.parts?.map((v,i)=>[i===0&&d.instrumental?'Solo':parts[i],v])
      if(slots){
        if(hints.children.length!==5)hints.replaceChildren(...slots.map(()=>el('span')))
        slots.forEach(([n,v],i)=>{
          const label=hints.children[i]
          label.textContent=n+' '+percent(v)
          label.classList.toggle('muted',v==null||v<.1)
        })
      }else hints.textContent=d?.hook!=null?'Hook '+(d.hook?'open':'off'):d?.ready===false?'Stems not ready':d?'No separate part readings':''
    }
    cards.push({id,show})
  }
  groupBox.append(label)
  return {view:groupBox,show:(at,total)=>{
    const playing=at?.pulse&&!at?.lost
    const decks=playing?at.decks:[]
    const visible=new Set(decks.map(x=>x.id))
    for(let i=1;i<=4&&visible.size<2;i++)visible.add(i)
    for(const {id,show} of cards)show(decks.find(d=>d.id===id),!visible.has(id)||!total)
    label.hidden=!!total
    if(!total)label.textContent='Master audio only. Deck controls, track titles and stem positions are unavailable for this passage.'
  }}
}
export function signalStrip(canvas,q,t,v){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  fill(c,0,0,w,h,'#0b0b19')
  const center=w*.5,unit=60/(getFrame(q,t)?.bpm||120),range=unit*12
  for(let j=0;j<w;j+=3){
    const moment=t+range*(j-center)/w,i=floor(moment*fps)
    if(i<0||i>=q.count)continue
    const level=v.level[i],amp=finite(level)?max(0,(level+58)/58):0
    const y=h*min(1,amp)
    fill(c,j,(h-y)*.5,2,y,j<center?'#6be4e5':'#ff9ed7')
  }
  fill(c,center-1,0,2,h,lime)
}
