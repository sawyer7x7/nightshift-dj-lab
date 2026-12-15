import {checkQuestion,planCheck,saveRound,correctCount} from './ear-check.js'
import {byLesson,degrees,goal,initialAdjustment,describeError} from './lessons.js'
import {earPlayer} from './ear-audio.js'
import {$,el,group,button,icon} from './ui.js'

function line(set){
  const strip=group('roundStrip')
  for(const [i,v] of set.entries()){
    const cell=group('roundPoint',el('span',v.correct==null?'0'+(i+1):v.correct?'✓':'↺'),el('strong',byLesson[v.id].tag))
    cell.classList.add(v.correct==null?'later':v.correct?'rightCall':'retryCall')
    if(v.current)cell.classList.add('currentCall')
    strip.append(cell)
  }
  return strip
}

export function starter(s,begin){
  const recent=s.listening?.[0],first=planCheck(s)[0]
  const info=first.why.startsWith('Take')?'First up from '+first.why+' · '+byLesson[first.id].tag:
    recent?'Last round '+correctCount(recent)+'/4 · Next up, '+byLesson[first.id].tag:'Four short listening decisions · Starts with '+byLesson[first.id].tag
  const b=button('Start warm-up ↗',begin,'duoLink');b.id='earRun'
  return group('earStart',icon('learn'),group('',el('strong','Trust your ears'),el('small',info)),b)
}

export function earRound({s,panel,save,setGain,header,show,menu,open,training}){
  const plan=planCheck(s),results=[],player=earPlayer(progress)
  const volume=el('input')
  const read=el('span')
  volume.type='range';volume.min=0;volume.max=100;volume.value=$('volume').value
  volume.setAttribute('aria-label','Nightshift playback volume')
  const vol=group('labVol',icon('learn'),volume,read)
  const body=group('earSession'),stage=group('earProgress')
  const back=button('← All skills',menu,'labBack')
  header('Cue Lab / Four clips','Trust your ears',vol)
  panel.append(stage,body,back)
  const note=el('small','','callNotice')
  note.setAttribute('role','status')
  const fill=el('i'),bar=group('callBar',fill)
  const play=button('Hear clip',()=>listen('clip'),'hearOne')
  play.id='hearOne'
  const contrast=button('Hear the other version',()=>listen('contrast'))
  const controls=group('earTools',play,contrast)
  const picks=group('callPicks')
  let current,active='',heard=false,answered=false
  function gain(){
    player.level(+volume.value/100);read.textContent=volume.value+'%'
  }
  function stop(){
    player.stop();active='';fill.style.width='0%'
    sync()
  }
  function sync(){
    for(const b of picks.children)b.disabled=!heard||answered
    const clean=current?.clean
    play.textContent=active==='clip'?'Stop':heard?'Hear clip again':'Hear clip'
    contrast.hidden=!answered
    contrast.textContent=active==='contrast'?'Stop':clean?'Hear the change':'Hear reference'
    play.setAttribute('aria-pressed',String(active==='clip'))
    contrast.setAttribute('aria-pressed',String(active==='contrast'))
    note.textContent=!+volume.value?'Raise the volume to listen.':active?'Listening…':answered?'Compare the two before moving on.':heard?'Make your call. You can play the clip again.':'Listen through to the end before choosing.'
  }
  volume.oninput=()=>{setGain(+volume.value);gain();if(!+volume.value)stop();sync()}
  function progress(label,p){
    if(active!==label||!panel.open)return
    fill.style.width=100*p+'%'
    if(p===1){
      if(label==='clip'&&+volume.value)heard=true
      active='';sync()
    }
  }
  async function listen(label){
    const toggle=active===label
    stop()
    if(toggle||!+volume.value||!current)return
    active=label;sync()
    const {q,clean,setting}=current
    const value=label==='clip'?setting:clean?initialAdjustment(q):goal(q)
    try{await player.play(q,label,value)}
    catch{stop();note.textContent='Check your output device and try again.'}
  }
  function choose(index){
    if(!heard||answered)return
    answered=true;stop()
    const {q,answer,clean,options}=current
    const correct=index===answer
    results.push({id:q.unit.id,level:q.difficulty,correct})
    for(const [i,b] of Array.from(picks.children).entries()){
      if(i===answer)b.classList.add('rightCall')
      else if(i===index)b.classList.add('retryCall')
    }
    const last=results.length===4
    if(last&&saveRound(s,results))save()
    progressBar()
    const why=clean?'This version used the reference setting. Try the other version to hear a change.':'Listen for this difference · '+describeError(q)+'.'
    const intro=el('strong',(correct?'Good ear. ':'Listen for this. ')+options[answer]+'.')
    const advance=button(last?'My practice plan ↗':'Next clip →',last?finish:next,'primary')
    advance.id='nextCheck'
    body.append(group('callResult',intro,el('p',why),el('p',q.unit.reason),advance))
    advance.scrollIntoView({block:'nearest'})
  }
  function progressBar(){
    stage.replaceChildren(line(plan.map((x,i)=>({...x,...results[i],current:i===results.length&&!answered}))))
  }
  function next(){
    stop()
    const i=results.length,q=plan[i]
    current=checkQuestion(q.id,q.level)
    heard=false;answered=false
    progressBar()
    picks.replaceChildren(...current.options.map((label,n)=>button(label,()=>choose(n))))
    body.replaceChildren(el('div','0'+(i+1)+'   /   '+q.why+'   ·   '+degrees[q.level]+'   ·   '+current.q.bpm+' BPM','caption'),
      el('strong',current.question,'callQuestion'),bar,controls,note,picks)
    sync();show()
  }
  function finish(){
    stop();current=null
    const total=results.filter(x=>x.correct).length
    const topic=(results.find(x=>!x.correct)||results[0]).id
    const item=byLesson[topic]
    const leader=el('strong',total+' / 4  ·  '+(total===4?'Take '+item.tag.toLowerCase()+' to your decks.':'Revisit '+item.tag.toLowerCase()+'.'),'callQuestion')
    const recap=group('callRecap')
    for(const r of results){
      const b=button('',()=>open(r.id))
      b.append(el('b',r.correct?'✓':'↺'),el('span',byLesson[r.id].name+'  ·  '+degrees[r.level]),el('small',r.correct?'Listen ↗':'Repair ↗'))
      if(!r.correct)b.className='retryCall'
      recap.append(b)
    }
    const list=s.listening.slice(0,6)
    const more=button('Another four',()=>{plan.splice(0,4,...planCheck(s));results.length=0;next()})
    body.replaceChildren(leader,recap,training(item),group('callAgain',el('small','Recent rounds, newest first  /  '+list.map(r=>correctCount(r)+'/4').join('  ·  ')),more))
    show()
  }
  gain();next()
  return stop
}
