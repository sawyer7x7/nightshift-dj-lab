import {button,group,el,$} from './ui.js'
import {comparePlayer} from './compare-player.js'
import {direction} from './crate-grade.js'
import {clamp} from './engine.js'
import {readClock} from './scan-points.js'
import {envelope} from './compare-model.js'

const pressed=(b,v)=>b.setAttribute('aria-pressed',String(v))
function plot(canvas,rows,limits,beat,needle,target){
  const g=canvas.getContext('2d')
  const scale=canvas.width/Math.max(1,canvas.clientWidth)
  const [min,max]=limits
  const X=t=>clamp((t-min)/(max-min))*canvas.width
  const h=canvas.height
  g.fillStyle='#0c0c18';g.fillRect(0,0,canvas.width,h)
  for(let k=0;k<=2;k++){
    g.fillStyle='#2a293e';g.fillRect(0,h*.5*k-1,canvas.width,2)
  }
  const w=X(min+beat*2)-X(min)
  for(const row of rows){
    if(row.t<min||row.t>max)continue
    const x=X(row.t)
    g.fillStyle=row.problem==='dip'?'#eebc4b40':row.problem?'#e2779e3c':'#aeb8ff0b'
    g.fillRect(x-w*.48,0,w*.96,h)
    for(const j of [0,1]){
      const t=j?row.b:row.a,lo=j?row.lowB:row.lowA
      const baseline=h*.5,sign=j?1:-1
      g.fillStyle=j?'#783c67':'#204d55'
      g.fillRect(x-w*.43,baseline,w*.86,sign*t*h*.395)
      g.fillStyle=j?'#ff91cd':'#61f2e1'
      g.fillRect(x-w*.25,baseline,w*.5,sign*lo*h*.39)
    }
  }
  if(target>=min&&target<=max){
    g.fillStyle='#fff';g.fillRect(X(target),0,Math.max(1.8,scale),h)
    if(canvas.clientWidth>=420){
      g.font='bold 20px Consolas, monospace';g.fillText('TRADE',X(target)+9,24)
    }
  }
  g.fillStyle='#dcfc59';g.fillRect(X(needle)-scale,0,2*scale+1,h)
}

// Each dot represents a two-beat estimate, with a break between uncertain
// windows. Positive means B trails A. The goal band belongs to this drill.
function timingPlot(canvas,rows,min,max,beat,pos){
  const g=canvas.getContext('2d')
  const h=canvas.height,w=canvas.width
  const scale=Math.max(1,w/Math.max(1,canvas.clientWidth))
  const X=t=>clamp((t-min)/(max-min))*w
  const span=Math.max(88,...rows.map(r=>Math.abs(r.ms||0)*1.32))
  const Y=ms=>h*(.5-.5*ms/span)
  g.fillStyle='#0c0c18';g.fillRect(0,0,w,h)
  g.fillStyle='#143434';g.fillRect(0,Y(25),w,Y(-25)-Y(25))
  g.fillStyle='#5fa6a1';g.fillRect(0,Y(0),w,2)
  g.fillStyle='#c5c4e5'
  g.font='bold '+Math.min(24,Math.round(11*scale))+'px Consolas, monospace'
  g.fillText('B LATE',14,27);g.fillText('B EARLY',14,h-11)
  let prev=null,close=null
  for(const r of rows){
    if(r.t<min||r.t>max)continue
    if(r.ms==null){prev=null;continue}
    const x=X(r.t),y=Y(r.ms),ok=Math.abs(r.ms)<=25
    g.strokeStyle='#9f9bd8';g.lineWidth=3
    if(prev&&r.t-prev.t<beat*2.5){
      g.beginPath();g.moveTo(X(prev.t),Y(prev.ms));g.lineTo(x,y);g.stroke()
    }
    const selected=Math.abs(pos-r.t)<=beat
    if(selected)close=r
    g.fillStyle=ok?'#62efdb':'#ffae8a'
    g.beginPath();g.arc(x,y,selected?9:6,0,Math.PI*2);g.fill()
    prev=r
  }
  g.fillStyle='#dcfc59';g.fillRect(X(pos)-scale,0,2*scale+1,h)
  return close?direction(close.ms):'No reading'
}

// Play both versions at the same point in B's phrase, using short gain
// ramps and attenuating only the louder excerpt.
export function cratePlayer(pair,data,notice){
  const {samples,ref,refAt,rate,result:r}=data,rows=r.readings
  const beat=60/pair.bpm,target=r.bAt+32*beat
  const min=Math.max(0,(rows[0]?.t??r.start)-beat)
  const max=Math.min(r.duration,Math.max(min+beat*4,(rows.at(-1)?.t??r.end)+beat))
  let cursor=clamp(target,min,max),pos=cursor,playing=-1,loop=false,segments=[],regionStart=0
  let timing=false,auditioned=false,onHear=null
  const canvas=el('canvas');canvas.width=1640;canvas.height=196
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Estimated contributions of A above center and B below, with the low end highlighted')
  const time=el('output'),position=el('input')
  position.setAttribute('aria-label','Mix position')
  position.type='range';position.min=min;position.max=max;position.step='.01'
  const volume=el('input')
  volume.type='range';volume.min=0;volume.max=100;volume.value=$('volume').value
  volume.setAttribute('aria-label','Replay volume')
  const level=()=>Math.pow(+volume.value/100,1.5)
  const counter=el('span',volume.value+'%')
  const clock=el('small')
  const a=button(data.demo?'Play example':'Play my take',()=>listen(0))
  a.id='crateMine'
  const b=button('Play reference',()=>listen(1))
  b.id='crateTarget'
  const hold=button('Loop',()=>{loop=!loop;pressed(hold,loop)});pressed(hold,false)
  const size=el('select');size.setAttribute('aria-label','Loop size')
  for(const count of [4,8,16])size.add(new Option(count+' bars',count))
  size.value='8'
  const sound=comparePlayer({
    tick(i,t){
      if(!i&&!auditioned&&t>.64){auditioned=true;onHear?.()}
      pos=regionStart+t;draw()
    },
    ended(i){playing=-1;if(loop)listen(i);else stop()},
    problem(m){stop();notice(m)}
  })
  function buttons(){
    pressed(a,playing===0);pressed(b,playing===1)
    a.textContent=playing===0?'Stop':data.demo?'Play example':'Play my take'
    b.textContent=playing===1?'Stop':'Play reference'
  }
  volume.oninput=()=>{
    sound.level(level());counter.textContent=volume.value+'%'
    $('volume').value=volume.value;$('volume').dispatchEvent(new Event('input'))
  }
  function item(samples,hz,at,length){
    const pcm=samples.subarray(Math.round(at*hz),Math.round((at+length)*hz))
    return {pcm:[pcm],rate:hz,region:{start:0,length:pcm.length/hz},rms:envelope([pcm]).rms}
  }
  function cue(){
    const length=Math.min(samples.length/rate,+size.value*4*beat)
    regionStart=clamp(cursor-length*.42,0,r.duration-length)
    const refPos=refAt+regionStart-r.bAt
    segments=[item(samples,rate,regionStart,length)]
    if(refPos>=0&&refPos+length<=ref.length/44100&&r.stable)segments.push(item(ref,44100,refPos,length))
    b.disabled=segments.length<2
    clock.textContent=readClock(regionStart)+' – '+readClock(regionStart+length)+(b.disabled?' · no matching reference':' · level matched')
  }
  function draw(){
    position.value=pos
    time.textContent=readClock(pos)
    if(timing)label.textContent=timingPlot(canvas,rows,min,max,beat,pos)
    else plot(canvas,rows,[min,max],beat,pos,target)
  }
  function stop(){
    sound.stop();playing=-1;pos=cursor;buttons();draw()
  }
  function seek(t){
    cursor=clamp(t,min,max);stop();cue()
  }
  function listen(i){
    if(!segments[i])return
    if(playing===i){stop();return}
    if(level()===0){notice('Raise replay volume first.');return}
    notice('');playing=i;buttons()
    const target=Math.min(...segments.map(x=>x.rms))
    const gain=target>.0001?target/segments[i].rms:1
    sound.play(segments[i],i,Math.min(1,gain),level())
  }
  position.oninput=()=>seek(+position.value)
  size.onchange=()=>seek(cursor)
  canvas.onpointerdown=e=>{
    const rect=canvas.getBoundingClientRect()
    seek(min+(e.clientX-rect.left)/rect.width*(max-min))
  }
  const label=el('b'),title=el('b'),hint=el('small')
  const levels=button('Lows',()=>chart(false)),dots=button('Timing',()=>chart(true))
  dots.disabled=!r.timing
  dots.id='crateTiming'
  const legend=group('crateLegend',levels,dots,title,label,hint)
  function chart(time){
    timing=!!time&&!!r.timing;pressed(levels,!timing);pressed(dots,timing)
    title.textContent=timing?'B at cursor':'A · '+pair.names[0]
    label.textContent=timing?'':'B · '+pair.names[1]
    hint.textContent=timing?'Each dot covers two beats. Green is within 25 ms. Gaps are uncertain.':'Bright bars estimate each bass part. White marks the planned trade.'
    canvas.setAttribute('aria-label',timing?'B relative to A. Late above the line and early below. Use Mix position to read each estimate.':'Estimated contributions of A above center and B below, with the low end highlighted')
    draw()
  }
  const view=group('crateDeck',legend,canvas,group('crateSeek',time,position,clock),
    group('crateRow',a,b,hold,size,group('crateVolume',el('small','Vol'),volume,counter)))
  cue();buttons();chart(false)
  const resize=new ResizeObserver(draw);resize.observe(canvas)
  function mask(action){
    onHear=action
    view.classList.toggle('callBlind',!!action)
    size.value=action?'16':'8'
    seek(target)
  }
  return {view,seek,chart,mask,heard:()=>auditioned,space:()=>playing<0?listen(0):stop(),close(){resize.disconnect();sound.close();segments=[];samples.fill(0);ref.fill(0)}}
}
