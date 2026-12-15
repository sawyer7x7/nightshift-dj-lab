import {button,group,el} from './ui.js'
import {inspectTrace,atColumn,readColumn} from './run-trace.js'
import {names} from './run-plan.js'
const {max,min,round,floor,abs}=Math
const cyan='#7ce7fd',pink='#ff9ed7',acid='#deff65',alert='#ff995e',quiet='#8491ac'
function seconds(t){
  const v=round(t*10)
  return String(floor(v/600)).padStart(2,'0')+':'+String(floor(v/10)%60).padStart(2,'0')+'.'+(v%10)
}
export function traceHint(p){
  const v=inspectTrace(p)
  if(v.dueling>.86)return {at:v.firstStack,copy:'Both low controls were up together. Listen for where the kick gets wider. Try cutting the old low end one beat earlier.'}
  if(v.off>.35){
    const back=v.fixed==null?'Hold the fader here. Nudge the incoming kick towards the other one.':'They came back together at '+seconds(v.fixed)+'. Compare the two passages.'
    return {at:v.firstBad,copy:'The grids were over 0.16 beats apart for about '+v.off.toFixed(1)+' seconds. '+back}
  }
  if(v.first==null)return {at:p.cue,copy:'Check the fader and incoming start. The new record never made it above the on-air threshold here.'}
  if(p.cue===p.end)return {at:p.cue,copy:'Count four beats before the cut. Did the incoming downbeat arrive where you expected?'}
  if(v.release!=null)return {at:v.release,copy:'Listen to the last note of the outgoing hook. Would a shorter loop leave room for the new lead?'}
  if(v.trade!=null)return {at:v.trade,copy:'Follow the low controls through the midpoint. Can you hear one clear bassline on either side of the exchange?'}
  return {at:p.mid,copy:'Listen at the midpoint. Try passing the low end while both records are easy to hear.'}
}
function draw(canvas,p,index,old,next){
  const w=max(198,canvas.clientWidth||528),h=169
  canvas.width=w*2;canvas.height=h*2
  const c=canvas.getContext('2d')
  c.scale(2,2)
  const a=59,x=i=>a+i*step,step=(w-a-8)/max(1,p.columns-1)
  const block=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height)}
  const text=(s,x,y,color,align='left')=>{c.textAlign=align;c.fillStyle=color;c.fillText(s,x,y)}
  const xFrom=t=>x(atColumn(p,t)),bars=p.cue!==p.end
  const tones=old==='A'?[cyan,pink]:[pink,cyan]
  const [o,n]=tones
  c.font='bold 11px monospace'
  block(0,0,w,h,'#090b19')
  if(bars)block(xFrom(p.cue),18,xFrom(p.end)-xFrom(p.cue),h-24,'#1b1e30')
  for(let i=0;i<p.columns;i++){
    if((i-atColumn(p,p.cue))%16===0)block(x(i),20,.7,139,'#343549')
    const q=readColumn(p,i)
    if(!q)continue
    const dx=x(i),bw=max(1,step+.1)
    if(q.out)block(dx,49-q.outLevel*25,bw,q.outLevel*25,o)
    if(q.incoming)block(dx,52,bw,q.inLevel*25,n)
    if(q.hook)block(dx,17,bw,4,'#bf9eff')
    if(q.oldLow)block(dx,113,bw,7,q.newLow?alert:o)
    if(q.newLow)block(dx,121,bw,7,q.oldLow?alert:n)
    if(q.phase!=null)block(dx,147-q.phase*26,bw,3,abs(q.phase)>.16?alert:acid)
  }
  for(const [pos,label,color] of [[39,old+' level',o],[70,next+' level',n],[97,'Fader','#faf7ff'],[123,'Low EQ',quiet],[152,'Grids',quiet]])text(label,4,pos,color)
  block(a,50,w-a-8,1,'#515676')
  block(a,148,w-a-8,.6,quiet)
  c.strokeStyle='#fefbff';c.lineWidth=1.65;c.beginPath()
  for(let i=0;i<p.next;i++){
    const q=readColumn(p,i)
    if(q)c.lineTo(x(i),86+17*q.x)
  }
  c.stroke()
  const flags=bars?[[p.cue,'In'],[p.mid,'Swap'],[p.end,'Out']]:[[p.cue,'Cut']]
  for(const [t,name] of flags){
    const px=xFrom(t)
    block(px,15,.9,h-19,'#bec4e290')
    text(name,px,12,'#cbd6ed',px>w-24?'right':px<a+13?'left':'center')
  }
  block(x(index)-.55,16,1.25,h-20,acid)
}
export function traceCard(note,jump){
  const {trace:p,j}=note
  if(!p?.next)return null
  const old=names[(j-1)%2],next=names[j%2],v=traceHint(p)
  const root=el('details','','traceCard')
  const tab=el('summary','Inspect moves · '+seconds(v.at))
  const screen=el('canvas'),range=el('input'),time=el('time'),tips=el('p',v.copy),numbers=el('small')
  screen.setAttribute('aria-hidden','true')
  range.type='range';range.min=0;range.step=1;range.max=p.next-1;range.value=min(p.next-1,atColumn(p,v.at))
  range.setAttribute('aria-label','Inspect this handoff one quarter beat at a time')
  function data(){return readColumn(p,+range.value)}
  function paint(){
    if(!root.open)return
    const value=data()
    if(!value)return
    draw(screen,p,+range.value,old,next)
    time.textContent=seconds(value.t)
    const fader=Math.round(value.x*100)+'% toward '+next
    const lows=value.oldLow?value.newLow?'both':old:value.newLow?next:'neither'
    const off=value.phase==null?'one grid or less':abs(value.phase)<.015?'grids together':'grids '+abs(value.phase).toFixed(2)+' beats apart'
    numbers.textContent=[fader,'Lows on '+lows,off,value.hook?'Hook active':''].filter(Boolean).join('  ·  ')
    range.setAttribute('aria-valuetext',seconds(value.t)+' '+numbers.textContent)
  }
  function choose(e){
    if(e.type==='pointermove'&&!e.buttons)return
    const r=screen.getBoundingClientRect()
    range.value=round((e.clientX-r.left-59)/(r.width-67)*(p.columns-1))
    paint()
  }
  screen.onpointerdown=e=>{screen.setPointerCapture?.(e.pointerId);choose(e)}
  screen.onpointermove=choose
  const row=group('traceSeek',time,range)
  if(jump)row.append(button('Hear here',()=>{const q=data();if(q)jump(q.t,v.copy)}))
  range.oninput=paint
  const key=el('small','Levels after the fader. Low EQ shows the active controls. Orange marks shared lows or separated grids. Check by ear, especially with your own cue points.')
  root.append(tab,tips,screen,row,numbers,key)
  root.ontoggle=paint
  return root
}
