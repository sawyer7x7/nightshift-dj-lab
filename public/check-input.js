import {el,button,group,$} from './ui.js'
import {startAudio,stopAudio,readAudio} from './audio.js'
import {measureFeed,routing,routingReport,readDb} from './routing.js'
import {clamp} from './engine.js'

const now=()=>performance.now()/1000
export function routeCheck({ready,endCheck,choose}){
  const panel=$('routing')
  let kind='',active=false,timer=0,ticket=0,reading=false,all=[],measureFrom=0,started=0
  let status,meter,cta,skip,notice,bar,step=0,frames=[]
  function stop(){
    ticket++;clearInterval(timer);timer=0
    if(active)stopAudio()
    active=reading=false;frames=[]
  }
  function heading(label,subtitle='Music feed  /  Isolation check'){
    const close=button('×',()=>panel.close(),'labClose')
    close.setAttribute('aria-label','End isolation check')
    return group('labHeader',group('',el('div',subtitle,'caption'),el('h2',label)),close)
  }
  function name(){
    return kind==='window'?'VirtualDJ window':$('device').selectedOptions[0]?.textContent||'Live input'
  }
  function prompt(error=''){
    stop()
    const feed=button('Test live input',()=>listen('live')),windowButton=button('Share window audio',()=>listen('window'))
    feed.disabled=!$('device').value
    const note=el('p',error,'routeWarn');note.setAttribute('role','alert')
    panel.replaceChildren(heading('Check your routing'),
      el('p','We’ll compare three short level readings. This checks whether the crowd could hear your cue or mic. This check stays on your computer. It makes no recording and sends no sound to the speakers.'),
      ...($('useWindow').hidden?[]:[group('routeChoice',group('',el('b','VirtualDJ window'),el('small','Choose just the application window and enable audio. Its video is discarded immediately.')),windowButton)]),
      group('routeChoice',group('',el('b','Selected live input'),el('small',$('device').value?$('device').selectedOptions[0].textContent:'Choose a music device in Inputs first.')),feed),
      note,button('Back to inputs',()=>panel.close()))
    panel.scrollTop=0
  }
  async function listen(source){
    if(active||!ready())return
    kind=source;active=true;all=[];step=0
    const id=++ticket
    panel.replaceChildren(heading('Opening feed'),el('p',name()),button('Cancel',()=>panel.close()))
    try{
      await startAudio(source,$('device').value,()=>{},null,null,{allowQuietWindow:true})
      if(id!==ticket||!panel.open)return
      started=now()
      drawStep()
      timer=setInterval(tick,69)
    }catch(e){if(ticket===id&&panel.open)prompt(e.message||'Audio unavailable. Check the source and try again.')}
  }
  function tick(){
    if(!active||!panel.open)return
    const n=now(),s=readAudio(n-started,.069,kind)
    const db=20*Math.log10(Math.max(.00001,s.level||0))
    meter.style.width=(clamp((db+72)/72)*100)+'%'
    meter.classList.toggle('over',s.peak>.988)
    status.textContent=s.lost?'Signal lost':db<-77?'Very quiet':readDb(db)
    if(n-started>180){prompt('The test stopped after three minutes. Choose a source to start again.');return}
    if(!reading)return
    frames.push({level:s.level,peak:s.peak,lost:s.lost})
    const elapsed=n-measureFrom
    bar.style.width=clamp(elapsed/5)*100+'%'
    cta.textContent='Measuring  ·  '+Math.max(0,Math.ceil(5-elapsed))+'s'
    if(elapsed>=5){
      reading=false
      const result=measureFeed(frames);frames=[];all[step]=result
      if(result.lost){drawStep('Signal interrupted. Check the source and repeat.');return}
      if(step===0&&routingReport(all).results[0].state==='retry'){
        drawStep('Master too quiet. Play a loud section and retry, or try another feed.');return
      }
      advance()
    }
  }
  function advance(){
    if(++step>=routing.length)complete()
    else drawStep()
  }
  function drawStep(warning=''){
    const q=routing[step]
    meter=el('i');status=el('output','Waiting');bar=el('i')
    cta=button('Measure 5 seconds',()=>{
      if(reading)return
      reading=true;frames=[];measureFrom=now()
      cta.disabled=skip.disabled=true;notice.textContent='Hold this setup for five seconds.'
    },'primary');cta.id='measureFeed'
    skip=button('Skip mic',()=>{if(step===2&&!reading){all[step]=null;complete()}})
    skip.hidden=step!==2
    notice=el('p',warning,'routeWarn');notice.setAttribute('role','status')
    const before=group('completedSteps')
    for(let i=0;i<step;i++)before.append(el('small',routing[i].title+'   /   '+readDb(all[i].loud)))
    panel.replaceChildren(heading(q.title,'Step 0'+(step+1)+' / 03   ·   Isolation check'),el('small',name()),el('p',q.action,'routeLead'),
      group('routeDb',group('readRail',meter),status),before,notice,group('progressBar',bar),
      group('labRow',button('Change feed',()=>prompt()),skip,cta))
    panel.scrollTop=0
  }
  function complete(){
    stop()
    const {results,heading:label,note}=routingReport(all)
    const display=group('routeRead')
    results.forEach((r,i)=>{
      const m=all[i]
      const info=!m||m.lost?'':readDb(m.loud)+' loud  /  '+readDb(m.peak)+' sample peak'
      display.append(group('routeCheck '+r.state,group('labRow',el('b',routing[i].title),el('strong',r.label)),el('small',info),el('p',r.copy)))
    })
    const use=button('Select source ↗',()=>{
      panel.close();$('config').close();choose(kind)
    },'primary')
    use.id='useChecked'
    panel.replaceChildren(heading(label),el('small',name()+'  ·  Listening stopped'),display,el('p',note),
      el('small',kind==='window'?'Choose the same window again when starting your set.':'This changes only the selected input in Nightshift.'),
      group('labRow',button('Test again',()=>prompt()),use))
    panel.scrollTop=0
  }
  $('isolate').onclick=()=>{
    endCheck()
    if(!ready())return
    prompt();panel.showModal()
  }
  panel.addEventListener('close',()=>{stop();all=[];panel.replaceChildren()})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&panel.open&&active&&timer&&reading){reading=false;frames=[];drawStep('Pass paused. Keep this tab visible while measuring.')}
  })
}
