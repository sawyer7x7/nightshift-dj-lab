import {$,button,el,group} from './ui.js'
import {prepareTrack,PrepPlayer} from './prep-deck.js'
import {preparePair} from './pair-sound.js'
import {anchorAt} from './prep-beats.js'
import {bound,position,parsePosition,decimals,sign,beginAt,planMix,rides,stepName,headline,writeCard,reference} from './prep-plan.js'
import {drawPrep} from './prep-plot.js'
const id=(node,name)=>{node.id=name;return node}
const label=(text,input)=>{const row=el('label',text);row.append(input);return row}
const state=(node,on)=>node.setAttribute('aria-pressed',String(on))
function box(name,items,value){
  const input=id(el('select'),name)
  for(const [id,label] of items)input.add(new Option(label,id))
  input.value=value
  return input
}
function field(name,value,kind='text'){
  const input=id(el('input'),name);input.type=kind;input.value=value
  return input
}
export function prepStudio(pair,toDecks,entry=null){
  const panel=$('prep')
  if(panel.open)return
  const decks=[null,null],actors=[],jobs=[null,null],zoom=[false,false]
  const prefs={style:entry?.style||'trade',bars:entry?.bars||8,trade:entry?.bars/2||4,sync:entry?.style!=='cut',match:true}
  let plan=null,moves=[],closed=false,frame=-2,playing='',loadingPair=false
  const player=new PrepPlayer(draw,ended)
  const close=button('×',()=>panel.close(),'labClose')
  close.setAttribute('aria-label','Close record prep')
  const head=group('labHeader',group('',el('div','Mix room   /   Your tracks','caption'),el('h2','Prep a blend')),close)
  const tracks=group('prepTracks')
  const example=id(button('Load '+pair.name,()=>useExample()),'prepExample')
  const intro=group('prepIntro',el('p','Pick two records from your computer or use the practice pair. Click a waveform to set its cue. Confirm the beat and the start of the phrase by ear.'),example)
  const method=box('prepStyle',Object.entries(rides).map(([k,v])=>[k,v.name]),prefs.style)
  const duration=box('prepBars',[8,16,32].map(n=>[n,n+' bars']),prefs.bars)
  const turn=box('prepTurn',[],prefs.trade)
  const sync=field('prepSync','','checkbox'),match=field('prepMatch','','checkbox')
  sync.checked=prefs.sync;match.checked=true
  const options=group('prepOptions',label('Technique',method),label('Length',duration),label('Move on',turn),label('Match tempo',sync),label('Match RMS',match))
  function onOptions(){
    if(prefs.bars!==+duration.value){
      prefs.bars=+duration.value;prefs.trade=prefs.bars/2
      if(decks[0]?.suggested)decks[0].cue=beginAt(decks[0],0,prefs.bars)
    }else if(turn.value)prefs.trade=+turn.value
    turn.replaceChildren()
    for(let i=1;i<prefs.bars;i++)turn.add(new Option('Bar '+(i+1),i))
    turn.value=prefs.trade
    Object.assign(prefs,{style:method.value,sync:sync.checked,match:match.checked})
    invalidate()
  }
  for(const node of [method,duration,turn,sync,match])node.onchange=onOptions
  const info=el('p','','prepInfo')
  const status=el('div','','prepMsg')
  status.setAttribute('role','status')
  const time=el('strong','Ready'),task=el('span')
  const volume=field('prepVolume',$('volume').value,'range')
  volume.min=0;volume.max=100
  const volNow=el('span',volume.value+'%')
  volume.setAttribute('aria-label','Nightshift playback volume')
  const level=()=>Math.pow(+volume.value/100,1.5)
  volume.oninput=()=>{
    $('volume').value=volume.value;$('volume').dispatchEvent(new Event('input'))
    volNow.textContent=volume.value+'%';player.level(level())
  }
  const updates=group('prepProgress',time,task,group('prepVol',el('small','Vol'),volume,volNow))
  const listen=id(button('Hear blend',()=>play('mix'),'primary'),'prepPlay')
  const overlap=id(button('At the swap',()=>play('turn')),'prepSpot')
  const hands=id(button('Try by hand',()=>play('manual')),'prepTry')
  const replay=id(button('My take',()=>play('replay')),'prepReplay')
  const stop=id(button('Stop',()=>halt()),'prepStop')
  const buttons=group('prepListen',listen,overlap,hands,replay,stop)
  const x=field('prepFader','0','range');x.max=100;x.min=0;x.step=1;x.setAttribute('aria-label','Crossfader from A to B')
  const low=id(button('W · Lows on A',()=>{if(!low.disabled&&player.run)player.control(+x.value/100,!player.run.swap)}),'prepSwap')
  x.oninput=()=>player.control(+x.value/100,player.run?.swap)
  const mixer=group('prepMixer',el('b','A'),x,el('b','B'),low)
  const card=id(button('Save cue sheet ↓',()=>{
    if(!plan||plan.fail)return
    const a=el('a')
    a.download='Nightshift-'+plan.bars+'-bar-practice.txt'
    const url=URL.createObjectURL(new Blob([writeCard(plan)],{type:'text/plain;charset=utf-8'}))
    a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
  }),'prepSave')
  const live=id(button('Try on my decks ↗',()=>{
    if(!plan||plan.fail)return
    const p=plan
    cleanup();panel.close()
    toDecks(rides[p.style].lesson,p)
  }),'prepLive')
  const footer=group('prepBottom',el('small','Local files stay in memory until you leave. Only Save cue sheet writes their names to a text file. Speed changes pitch. No changes to VirtualDJ.'),card,live)
  const copy=id(button('Apply to plan',()=>{
    if(!plan||plan.fail||!entry?.apply)return
    const issue=entry.apply({...plan,sync:prefs.sync})
    if(issue){message(issue,true);return}
    panel.close()
  }),'prepApply')
  if(entry){
    intro.firstChild.textContent=entry.style==='cut'?'Cut exercise · Practise a cut at the midpoint of eight bars with B already rolling. In the set, launch B directly at the end of A.':entry.stem?'Practise the bass exchange under the two full mixes. Use the isolated hook on your decks.':'These are your planned cues. Check both downbeats and make one adjustment at a time.'
    example.hidden=true
    footer.firstChild.textContent='Open audio stays in Set builder until you start a new plan or reload. Tempo matching changes pitch.'
    if(entry.apply)footer.insertBefore(copy,live)
  }
  const message=(value,bad=false)=>{status.textContent=value;status.classList.toggle('prepError',bad)}
  function paint(i,now=null){
    drawPrep(actors[i].plot,decks[i],i,plan,now,zoom[i])
  }
  function recordSide(i){
    const code=i?'B':'A',key='prep'+code
    const input=id(el('input'),key+'File')
    input.type='file';input.accept='audio/*,.flac,.wav,.aif,.mp3,.m4a,.ogg';input.hidden=true
    const pick=button('Choose file',()=>input.click())
    pick.hidden=!!entry
    input.onchange=()=>{if(input.files[0])load(i,input.files[0]);input.value=''}
    const name=el('strong','Choose track '+code)
    const header=group('prepSideTop',el('b',code),name,input,pick)
    const plot=id(el('canvas'),key+'Plot');plot.width=960;plot.height=164
    plot.setAttribute('aria-label',code+' waveform and cue position')
    const bpm=field(key+'Tempo','','number')
    bpm.min=45;bpm.max=240;bpm.step=.01
    const cue=field(key+'Cue','')
    cue.maxLength=12;cue.placeholder='00:00.000'
    const detected=el('small','Use one track up to 12 min and 160 MB.')
    const hint=el('small','')
    const transform=f=>{
      const d=decks[i]
      if(!d)return
      d.bpm=bound(decimals(f(d.bpm)),45,240)
      invalidate()
    }
    const half=button('½',()=>transform(v=>v/2))
    const twice=button('×2',()=>transform(v=>2*v))
    half.title='Half the BPM count';twice.title='Double the BPM count'
    const at=t=>{
      const d=decks[i]
      if(!d)return
      d.cue=bound(t,0,d.length-.09);d.suggested=false;invalidate()
    }
    const reset=button('Suggest',()=>{
      const d=decks[i]
      d.cue=beginAt(d,i,prefs.bars);d.suggested=true;invalidate()
    })
    const nearest=button('Snap',()=>{
      const d=decks[i],v=anchorAt(d.hits,d.bpm,d.cue,d.length)
      if(v.fit<.13){message('No clear repeating attack here. Set the cue by ear.',true);return}
      at(v.first)
    })
    nearest.title='Move the cue to a nearby estimated beat'
    const focus=button('Zoom',()=>{zoom[i]=!zoom[i];state(focus,zoom[i]);paint(i)})
    const solo=id(button('Hear '+code,()=>play(i?'b':'a')) ,key+'Solo')
    const nudge=(name,amt)=>button(name,()=>at(decks[i].cue+(Math.abs(amt)>=1?amt*60/decks[i].bpm:amt)))
    cue.onchange=()=>{
      const value=parsePosition(cue.value)
      if(value==null){cue.value=position(decks[i].cue);message('Enter seconds or mm:ss.mmm, like 01:14.205.',true)}
      else at(value)
    }
    bpm.onchange=()=>{if(!bpm.value||+bpm.value<45||+bpm.value>240){bpm.value=decks[i].bpm;message('Use 45–240 BPM.',true)}else transform(()=>+bpm.value)}
    plot.onclick=e=>{
      if(!plot.window||!decks[i]||jobs[i])return
      const {start,span}=plot.window
      at(start+span*e.offsetX/plot.clientWidth)
    }
    const fields=group('prepFields',label('BPM',bpm),half,twice,label('Cue',cue),reset)
    const adjust=group('prepAdjust',nudge('−1 beat',-1),nudge('−10ms',-.01),nudge('+10ms',.01),nudge('+1 beat',1),nearest,focus,solo)
    const side=group('prepSide',header,plot,detected,fields,adjust,hint)
    tracks.append(side)
    const controls=[...fields.querySelectorAll('input,button'),...adjust.querySelectorAll('button')]
    actors.push({plot,pick,name,detected,focus,refresh:()=>{
      const d=decks[i]
      for(const control of controls)control.disabled=!d||!!jobs[i]
      pick.disabled=!!jobs[i]||loadingPair
      if(!jobs[i]){
        name.textContent=d?.name||(i?'Incoming':'Outgoing')
        name.title=d?.name||''
        detected.textContent=d?position(d.length)+'   ·   '+(d.known?entry?'Planned tempo':'Practice grid':d.strength<.1?'Uncertain tempo · enter by ear':d.fit<.32?'Check half / double time':'Estimated '+d.native+' BPM')+(d.single?' · phase issue, analyzing left only':''):'One track, 5 seconds to 12 minutes, up to 160 MB.'
      }
      cue.value=d?position(d.cue):'';bpm.value=d?.bpm??''
      hint.hidden=!plan
      if(plan)hint.textContent=stepName(plan)+' at '+position(plan.switchCues[i])+'  /  End '+position(plan.endCues[i])+
        (plan.level[i]<.99?'  ·  Preview '+sign(20*Math.log10(plan.level[i]))+' dB':'')
      paint(i)
    }})
  }
  function resting(){
    const off=!plan||!!plan.fail||jobs.some(Boolean)
    for(const b of [listen,overlap,hands,live,card,copy])b.disabled=off
    replay.disabled=off||moves.length===0
    stop.disabled=!playing
    example.disabled=loadingPair||jobs.some(Boolean)
    x.disabled=playing!=='manual'
    low.hidden=prefs.style!=='trade';low.disabled=x.disabled
    for(const [b,k] of [[listen,'mix'],[hands,'manual'],[overlap,'turn'],[replay,'replay']])state(b,playing===k)
    if(!playing){
      x.value=0;low.textContent='W · Lows on A';state(low,false)
      time.textContent=plan?'Bar 1 / '+plan.bars:'Set both cues'
      task.textContent=plan?stepName(plan)+' on bar '+(plan.trade+1):'Listen to each start before blending.'
      paint(0);paint(1)
    }
  }
  function invalidate(){
    player.stop();moves=[];playing='';frame=-2
    plan=planMix(decks,prefs)
    info.textContent=plan?reference(plan):'The first cue on B lines up with your cue on A. BPM is an estimate. Change it to match your records.'
    overlap.textContent=plan?.style==='trade'?'Hear swap':plan?.style==='cut'?'Hear cut':'Hear midpoint'
    message(plan?.fail||rides[prefs.style].tip,!!plan?.fail)
    for(const a of actors)a.refresh()
    resting()
  }
  function halt(){
    player.stop();playing='';resting()
    message(plan?.fail||rides[prefs.style].tip,!!plan?.fail)
  }
  function draw(run,t,solo){
    if(closed||t-frame<.032)return
    frame=t
    if(solo>=0){
      paint(solo,t+decks[solo].cue)
      time.textContent=solo?'B · Solo':'A · Solo'
      task.textContent=position(t+decks[solo].cue)+'  ·  Original speed'
      return
    }
    const p=plan,b=t/p.bar
    paint(0,decks[0].cue+t)
    paint(1,t>=0?decks[1].cue+t*p.speed:null)
    if(!run.manual)x.value=Math.round(run.x*100)
    low.textContent='W · Lows on '+(run.swap?'B':'A')
    state(low,run.swap)
    time.textContent=b<0?'Count in':b>=p.bars?'Deck B':'Bar '+(Math.floor(b)+1)+' of '+p.bars+'  ·  Beat '+(1+Math.floor(b*4)%4)
    const beatsLeft=Math.ceil((p.trade-b)*4)
    task.textContent=b<0?'Start B in '+Math.ceil(-b*4):beatsLeft>0?stepName(p)+' in '+beatsLeft+(beatsLeft===1?' beat':' beats'):beatsLeft>=-3?stepName(p)+' now':b<p.bars?'Finish on B by bar '+p.bars:'Listen to the new groove'
  }
  function ended(run){
    if(closed)return
    playing=''
    if(run.manual)moves=run.moves.slice()
    resting()
    if(run.manual){
      const trade=moves.find(a=>a.swap)
      const at=moves.find(a=>a.x>=.95)
      const finish=!at?'The crossfader didn’t reach B. Try finishing the handoff.':at.t<-.07?'You crossed to B during the count-in, before the track started.':'Reached B at '+decimals(Math.max(0,at.t/plan.bar),1)+' bars.'
      const delta=trade?(trade.t-plan.switchAt)*4/plan.bar:0
      const when=Math.abs(delta)<.12?'right on target':decimals(Math.abs(delta),1)+' beats '+(delta<0?'early':'late')
      const change=run.hasShelf?(trade?' First low swap '+when+'.':' Try W on bar '+(1+plan.trade)+'.'):''
      message(moves.length?finish+change+' Compare My take with Hear blend.':'No moves captured. Drag the fader or press comma and period to move it.')
    }else if(['a','b'].includes(run.method))message('Did the first kick land where you expected? Use Zoom to position the cue accurately.')
    else message('Did one part bury the other? Compare again with a different cue or swap bar.')
  }
  async function play(kind){
    const solo=kind==='a'||kind==='b'
    if(!solo&&(!plan||plan.fail)||jobs.some(Boolean))return
    if(!level()){message('Raise Vol to hear this preview.',true);return}
    playing=kind;frame=-200;resting()
    if(kind==='manual'){x.value=0;low.textContent='W · Lows on A';state(low,false)}
    message(kind==='manual'?'Drag A to B or press , and . to move the fader.'+(prefs.style==='trade'?' Use W to trade lows.':'')+' Space stops playback.':
      kind==='replay'?'Playing your last control movements.':solo?'Solo at original speed and level.':'Space stops playback. '+rides[prefs.style].tip)
    try{await player.play(decks,plan,kind,level(),moves)}
    catch{halt();message('Couldn’t play this passage. Check the selected cues and playback device.',true)}
  }
  async function load(index,file,known=0){
    const job=jobs[index]=new AbortController(),a=actors[index]
    halt()
    a.name.textContent='Reading record…'
    a.detected.textContent='Finding pulse and level…'
    a.refresh();resting()
    try{
      if(!file){
        const cut=await preparePair(pair.id,index,job.signal)
        file=new File([cut.data],cut.file,{type:'audio/wav'})
      }
      const d=await prepareTrack(file,index,prefs.bars,job.signal,known)
      if(closed||job.signal.aborted)return
      if(entry){d.cue=bound(entry.cues[index],0,d.length-.09);d.suggested=false}
      else d.suggested=true
      decks[index]=d;zoom[index]=false;state(a.focus,false)
      invalidate()
    }catch(e){if(!closed)message(e.message,true)}
    finally{
      if(!closed){jobs[index]=null;a.refresh();resting()}
    }
  }
  async function useExample(){
    loadingPair=true
    await Promise.all([load(0,null,pair.bpm),load(1,null,pair.bpm/(pair.ratio||1))])
    loadingPair=false
    if(!closed){for(const a of actors)a.refresh();resting()}
  }
  function keyboard(e){
    if(e.altKey||e.ctrlKey||e.metaKey||['SELECT','TEXTAREA'].includes(e.target.tagName)||e.target.tagName==='INPUT'&&e.target.type!=='range')return
    if(e.code==='Space'&&playing){e.preventDefault();halt()}
    else if(playing==='manual'){
      if(e.code==='KeyW'&&!e.repeat){e.preventDefault();low.click()}
      if(['Comma','Period'].includes(e.code)){
        e.preventDefault()
        x.value=bound(+x.value+(e.code==='Comma'?-1:1)*(e.shiftKey?1:5),0,100)
        x.oninput()
      }
    }
  }
  function cleanup(){
    if(closed)return
    closed=true
    for(const job of jobs)job?.abort()
    player.dispose();decks.fill(null);moves=[]
    panel.removeEventListener('keydown',keyboard)
    panel.replaceChildren()
  }
  for(const i of [0,1])recordSide(i)
  panel.replaceChildren(head,intro,tracks,options,info,updates,mixer,buttons,status,footer)
  panel.addEventListener('keydown',keyboard)
  panel.onclose=()=>{cleanup();panel.onclose=null}
  onOptions();panel.showModal();panel.scrollTop=0
  if(entry)for(let i=0;i<2;i++)load(i,entry.files[i],entry.bpms[i])
}
