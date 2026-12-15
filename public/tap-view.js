import {$,el,button,group} from './ui.js'
import {tapPattern,tapAudio,placeTap,exercises,assess,sign,loadOffset,padOffset,offsetKey} from './tap-trainer.js'
const caption=text=>el('div',text,'caption')
const ms=n=>n==null?'—':sign(n)+' ms'
const colors=['#70ecdf','#f4e78a','#fba2bd','#b5abff']
export function tapView(){
  const panel=$('pocket')
  if(panel.open)return
  let mode='pulse',context,plan,source,gain,raf,opening=false,run=0,extras=0,last=-9,active=false
  const quit=button('×',()=>panel.close(),'labClose')
  quit.setAttribute('aria-label','Close beat trainer')
  const head=group('labHeader',group('',caption('Cue Lab   /   Counting'),el('h2','Beat trainer')),quit)
  const nav=group('tapNav')
  const level=el('input');level.type='range';level.min=0;level.max=100;level.value=$('volume').value
  level.setAttribute('aria-label','Nightshift playback volume')
  const volume=el('small',level.value+'%')
  const syncVol=()=>{
    volume.textContent=level.value+'%';$('volume').value=level.value
    $('volume').dispatchEvent(new Event('input'))
    if(gain&&context)gain.gain.setTargetAtTime((level.value/100)**1.5,context.currentTime,.012)
  }
  level.oninput=syncVol
  const rate=el('input');rate.type='number';rate.min=70;rate.max=180;rate.value=124
  rate.setAttribute('aria-label','Tempo in beats per minute')
  const bpm=group('trainRate',caption('BPM'),rate)
  const setup=group('labRow',bpm,group('abVol',caption('Volume'),level,volume))
  const hint=el('p','','tapHint'),result=group('tapResult'),label=caption('Ready')
  const hit=button('Tap · Space',()=>{},'trainerPad')
  hit.id='trainerTap'
  const pips=group('tapPips',...[1,2,3,4].map(n=>el('i',String(n))))
  const graphic=el('canvas');graphic.width=1200;graphic.height=182
  graphic.setAttribute('aria-label','Press timing from early above the line to late below it.')
  const start=button('Start  ↗',()=>active||opening?stop(true):begin(),'primary')
  start.id='trainerStart'
  const cue=el('small','Count in for four clicks.','trainerCount')
  const monitor=group('tapSurface',group('labRow',label,pips),hit,cue)
  const footprint=group('tapOffset')
  const choice=el('input');choice.type='checkbox'
  const hands=el('label','','tapDistance');hands.append(choice,el('span','Hide beat lights'))
  const footer=group('labRow',hands,start)
  function save(value){
    try{localStorage.setItem(offsetKey,padOffset(value));offsetInfo()}
    catch{footprint.replaceChildren(el('small','Could not store a correction on this browser.'))}
  }
  function offsetInfo(){
    const n=loadOffset()
    const reset=button('Reset',()=>save(0))
    footprint.replaceChildren(group('labRow',caption('Playable pad correction  /  '+ms(n)),reset),
      el('small','An optional local adjustment for the timing game. Your taps include personal timing and device delay. Live scores, recorded music and these drills always use the original clock.'))
    reset.disabled=!n
  }
  function paint(show=false){
    const c=graphic.getContext('2d'),w=graphic.width,h=graphic.height
    c.fillStyle='#0b0a16';c.fillRect(0,0,w,h)
    c.fillStyle='#223039';c.fillRect(110,h/2-21,w-110,42)
    c.fillStyle='#9a9bb5';c.fillRect(110,h/2,w-110,2)
    c.font='bold 18px Consolas, monospace';c.fillText('EARLY',16,28);c.fillText('0 ms',16,h/2+5);c.fillText('LATE',16,h-16)
    const width=(w-122)/plan.targets.length
    for(const [i,q] of plan.targets.entries()){
      const x=110+width*(i+.5)
      if(q.silent){c.fillStyle='#c58dff16';c.fillRect(x-width*.5,0,width,h)}
      const y=h/2+Math.min(70,Math.max(-70,(q.ms||0)*.35))
      c.fillStyle=q.ms==null?'#666184':Math.abs(q.ms)<60?'#c7fc73':q.silent?'#c491ff':'#ff8aa9'
      if(q.ms!=null){
        c.fillRect(x-2,h/2,4,y-h/2);c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.fill()
      }else if(show){c.fillText('×',x-6,h/2+5)}
      else c.fillRect(x-3,h/2-3,6,6)
    }
  }
  function grid(){
    plan=tapPattern(mode,rate.value)
    rate.value=plan.bpm;rate.disabled=mode==='double'
    hint.textContent=exercises[mode][1]
    label.textContent='Ready  /  '+plan.targets.length+' taps'
    hit.textContent='Tap · Space';hit.disabled=true
    cue.textContent='Listen to four clicks, then tap with Space or the pad.'
    pips.hidden=false;result.replaceChildren();paint()
    start.textContent='Start · '+Math.ceil(plan.time)+'s ↗'
    for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.train===mode))
  }
  for(const [i,[key,[title]]] of Object.entries(exercises).entries()){
    const b=button(title,()=>{mode=key;grid()})
    b.dataset.train=key;b.style.setProperty('--train',colors[i]);nav.append(b)
  }
  rate.onchange=grid
  function stop(reset=false){
    active=opening=false;run++;cancelAnimationFrame(raf)
    if(source){source.onended=null;source.stop();source.disconnect();source=null}
    if(context){context.close().catch(()=>{});context=gain=null}
    for(const b of nav.children)b.disabled=false
    hit.disabled=true;rate.disabled=mode==='double';start.disabled=false
    for(const el of pips.children)el.classList.remove('on')
    if(reset)grid()
  }
  function summary(){
    stop()
    const r=assess(plan,extras)
    const metrics=group('tapScores',...[
      ['Beats hit',r.played+' / '+r.total],
      ['Median tap',ms(r.center)],['Typical spread',r.spread==null?'—':r.spread+' ms'],['Within 60 ms',r.raw+' / '+r.total]
    ].map(([a,b])=>group('',el('small',a),el('b',b))))
    label.textContent='Take complete'
    pips.hidden=true;hit.textContent='Your timing';cue.textContent='Early taps sit above the line, late taps below. '+(extras?extras+' extra tap'+(extras===1?'':'s')+'.':'')
    result.replaceChildren(metrics,el('p',r.text))
    if(r.suggested!=null)result.append(button('Apply '+ms(r.suggested)+' to playable pads',()=>save(r.suggested),'duoLink'))
    if(mode==='pulse'&&r.suggested==null)result.append(el('small','An adjustment is offered after at least 12 consistent taps on Lock in.'))
    paint(true);start.textContent='Try again ↗'
    result.scrollIntoView({block:'nearest'})
  }
  function pulse(){
    if(!active||!context)return
    const t=context.currentTime-plan.origin
    if(t-last<.082||t<plan.targets[0].at-plan.targets[0].window)return
    last=t
    if(!placeTap(plan,t))extras++
    hit.classList.add('lit')
    if(mode!=='gap'&&!choice.checked)paint()
  }
  hit.onpointerdown=e=>{if(e.isPrimary&&e.button===0){pulse();e.preventDefault()}}
  hit.onclick=e=>{if(e.detail===0)pulse()}
  function update(){
    if(!active)return
    const t=context.currentTime-plan.origin,i=Math.max(0,Math.floor(t/plan.step)),event=plan.events[i]
    if(!event)return
    const hide=event.silent||choice.checked&&event.beat>=0
    hit.classList.toggle('lit',t-last<.09)
    label.textContent=event.section
    pips.hidden=hide
    let count=event.beat<0?4+event.beat:event.half?Math.floor((event.beat-8)/2):event.beat
    for(const [n,lamp] of Array.from(pips.children).entries())lamp.classList.toggle('on',!hide&&n===count%4)
    hit.textContent=event.beat<0?'Count in…':event.silent?'Stay with it':mode==='bars'?'One tap per bar':'Tap · Space'
    cue.textContent=event.beat<0?'Start on the first kick.':event.silent?'Keep tapping. The drums will return.':mode==='double'?'Follow the kick at '+(event.half?'80':'160')+' BPM.':mode==='bars'?'One, two, three, four.':'Tap the beat you hear.'
    raf=requestAnimationFrame(update)
  }
  async function begin(){
    if(!+level.value){cue.textContent='Raise the volume to hear your count-in.';return}
    grid();last=-9;extras=0
    const token=++run
    opening=true
    start.textContent='Stop'
    for(const b of nav.children)b.disabled=true
    rate.disabled=true
    try{
      const ac=context=new AudioContext()
      await ac.resume()
      if(token!==run||!panel.open)return
      const data=tapAudio(plan)
      const buffer=ac.createBuffer(1,data.length,32000)
      buffer.copyToChannel(data,0)
      source=ac.createBufferSource()
      gain=ac.createGain();gain.gain.value=(level.value/100)**1.5
      source.buffer=buffer;source.connect(gain).connect(ac.destination)
      plan.origin=ac.currentTime+.135
      source.onended=()=>{if(token===run)summary()}
      source.start(plan.origin)
      active=true;opening=false;hit.disabled=false
      hit.focus({preventScroll:true});monitor.scrollIntoView({block:'nearest'})
      update()
    }catch{
      if(token===run){stop(true);cue.textContent='Choose a working audio output and try again.'}
    }
  }
  panel.onkeydown=e=>{
    if(!active||e.code!=='Space'||e.ctrlKey||e.metaKey||e.altKey)return
    e.preventDefault()
    if(!e.repeat)pulse()
  }
  panel.onclose=()=>{stop();panel.replaceChildren();panel.onclose=panel.onkeydown=null}
  panel.replaceChildren(head,nav,hint,setup,monitor,graphic,footer,result,footprint)
  grid();offsetInfo();panel.showModal();panel.scrollTop=0
}
