import {sceneList} from './floor-reads.js'
import {matches} from './floor-choices.js'
import {starter,earRound} from './ear-round.js'
import {scanSet} from './scan-view.js'
import {tapView} from './tap-view.js'
import {compareMixes} from './compare-ui.js'
import {$,group,button,icon,el} from './ui.js'
import {syllabus,degrees,drill,byLesson,format,answer,describeError,initialAdjustment,feedback,completeSkill} from './lessons.js'
import {arrange,clipSetting,earPlayer} from './ear-audio.js'
import {pauseReview} from './review.js'

const colors=['#94f4e5','#a6befe','#ffb873','#ff82b7','#d4f969','#be9afa','#ff907b','#8adeff']
const title=t=>el('div',t,'caption')
function mark(unit){
  const i=syllabus.indexOf(unit),sign=group('cueBadge',icon(unit.icon))
  sign.style.setProperty('--tone',colors[i]);return sign
}
function scope(q,v){
  const {labels,events,beats}=arrange(q,v)
  const tracks=group('scopeTracks')
  const laneNames=group('laneNames',...labels.map(t=>el('span',t)))
  const scale=[0,1].map(i=>Math.max(.18,...events.filter(e=>e.lane===i&&e.draw).map(e=>e.v)))
  if(q.unit.id==='level')scale[0]=scale[1]=Math.max(...scale)
  for(let i=0;i<beats;i++){
    const bar=el('i','',i%4===0?'major':'')
    bar.style.left=100*i/beats+'%'
    if(i%4===0)bar.append(el('small',i+1))
    tracks.append(bar)
  }
  const lanes=[group('lane'),group('lane')]
  for(const {b,lane,v,draw,len} of events){
    if(!draw)continue
    const hit=el('i')
    Object.assign(hit.style,{left:b*100/beats+'%',height:Math.max(6,v*88/scale[lane])+'%',width:Math.min(.25,len||.065)*100/beats+'%'})
    lanes[lane].append(hit)
  }
  tracks.append(...lanes,el('div','','scopeNeedle'))
  return group('labScope',laneNames,tracks)
}
export function academy({s,save,read,setGain,mentors,practice,studio,journal,planner}){
  const panel=$('academy')
  let stop=()=>{},active=null
  function reset(){
    stop();stop=()=>{};active=null
    panel.replaceChildren();panel.scrollTop=0
  }
  function show(){
    if(!panel.open){pauseReview();panel.showModal()}
    panel.scrollTop=0
    panel.querySelector('h2')?.focus({preventScroll:true})
  }
  function header(tag,name,extra){
    const close=button('×',()=>panel.close(),'labClose')
    close.setAttribute('aria-label','Leave Cue Lab')
    const h=el('h2',name);h.tabIndex=-1
    const bar=group('labHeader',group('',title(tag),h),extra||el('span'),close)
    panel.append(bar)
  }
  function training(unit){
    return group('cueTry',el('strong','Bring it to the booth'),el('p',unit.transfer),
      group('labRow',button('Mix room ↗',()=>{stop();studio(unit.id)},'duoLink'),button('32s pad pattern',()=>launch(unit,'arcade')),button('VirtualDJ window',()=>launch(unit,'window')),button('Live input',()=>launch(unit,'live')),button('My recording',()=>launch(unit,'file'))))
  }
  function launch(unit,src){
    stop();panel.close()
    practice(unit.id,src)
  }
  function menu(){
    reset()
    const e=s.ears
    const done=Object.values(e.units).reduce((n,p)=>n+degrees.filter((_,i)=>p.fixed&(1<<i)).length,0)
    header('Headphones  /  Practice studio','Cue Lab',el('b',done+' / 24 stars','labCounter'))
    const intro=el('p','Hear two mixes. Pick the one that matches the brief. Fix the other one, then try the move on your decks.')
    const levels=group('labChoices',...degrees.map((n,i)=>{
      const b=button(n,()=>{e.level=i;save();menu()});b.setAttribute('aria-pressed',e.level===i);return b
    }))
    const info=group('labBar',levels,el('span','+10 CR on your first fix in each skill'))
    const list=group('labCards')
    for(const [idx,u] of syllabus.entries()){
      const p=e.units[u.id]
      const card=button('',()=>open(u.id),'labCard')
      card.dataset.skill=u.id;card.style.setProperty('--tone',colors[idx])
      const stars=group('cueStars',...degrees.map((n,i)=>{
        const filled=!!(p.fixed&1<<i)
        const star=el('span',filled?'★':'☆',filled?'earned':'')
        star.title=n+(filled?' · fixed':'');star.setAttribute('aria-label',star.title);return star
      }))
      card.append(group('labRow',mark(u),el('span','0'+(idx+1),'labNo')),el('small',u.tag),el('strong',u.name),
        group('labRow',stars,el('span',p.tries?p.correct+'/'+p.tries+' heard':'Start ↗','labSmall')))
      list.append(card)
    }
    const mix=button('Mix room ↗',()=>studio(),'duoLink')
    mix.id='openMixRoom'
    const studioLink=group('openPractice',icon('deck'),group('',el('strong','Try a handoff on two decks'),el('small','Four pairs of records  ·  '+s.pairBadges.length+' / 4 complete')),mix)
    const diary=button('Mix journal ↗',journal,'journalLink')
    const foot=group('labRow journalFoot',el('small','Use headphones at a comfortable level. No controller needed.','labFoot'),diary)
    const learnMore=button('Workshops · '+s.study.signed.length+'/8 ↗',()=>mentors(),'classLink')
    foot.insertBefore(learnMore,diary)
    const compare=button('Compare mixes ↗',()=>compareMixes(),'duoLink')
    compare.id='compareLink'
    foot.insertBefore(compare,diary)
    const trainer=button('Beat trainer ↗',tapView,'duoLink');trainer.id='beatTrainer'
    foot.insertBefore(trainer,learnMore)
    const scan=button('Scan a set ↗',()=>scanSet({learn:open}),'duoLink')
    scan.id='scanLink'
    const build=button('Set builder ↗',planner,'duoLink');build.id='setLab'
    studioLink.append(build,scan)
    const warmup=starter(s,()=>{
      reset();stop=earRound({s,panel,save,setGain,header,show,menu,open,training})
    })
    const readButton=button('Read the floor ↗',rooms,'duoLink')
    readButton.id='readLink'
    warmup.append(readButton)
    panel.append(warmup,intro,info,list,studioLink,foot)
    show()
  }
  function rooms(){
    reset()
    header('Cue Lab  /  Audience practice','Read the floor',el('b',matches(s)+' / 8 requests','labCounter'))
    panel.append(sceneList(s,read,menu))
    show()
  }
  function open(id){
    if(!byLesson[id])return menu()
    reset()
    const q=drill(id,s.ears.level),u=q.unit,sound=earPlayer(update)
    const back=button('← All skills',menu,'labBack')
    const volume=el('input');volume.type='range';volume.min=0;volume.max=100;volume.value=$('volume').value
    const readout=el('span',volume.value+'%')
    volume.setAttribute('aria-label','Nightshift playback volume')
    const volumeBar=group('labVol',icon('learn'),volume,readout)
    const heard=new Set(),labels=['A','B']
    const notices=el('div','','labPrompt');notices.setAttribute('role','status')
    const clips=group('labClips'),result=group('labResult'),repair=group('labRepair')
    const buttons={},choose=[],wraps={},bars={}
    let value=initialAdjustment(q),tried=false,diagram,confirm,slider
    function gain(){
      sound.level(+volume.value/100);readout.textContent=volume.value+'%'
    }
    volume.oninput=()=>{if(!+volume.value)stop();setGain(+volume.value);gain();message()}
    gain()
    header('Cue Lab  /  '+degrees[q.difficulty]+'  /  '+q.bpm+' BPM',u.name,volumeBar)
    const intro=group('earQuestion',mark(u),group('',el('strong',u.ask),el('p',u.listen)))
    function transport(label,name){
      const b=buttons[label]=button('',()=>play(label),'labTransport')
      b.append(icon('play'),el('span',name));bars[label]=el('i')
      return wraps[label]=group('labWave',b,group('cueBar',bars[label]))
    }
    for(const [i,name] of labels.entries()){
      const choice=button('Choose '+name,()=>reveal(i),'pickClip');choice.disabled=true;choose.push(choice)
      clips.append(group('clipBox',transport(i,'Mix '+name),choice))
    }
    panel.append(intro,clips,notices,result,repair)
    const foot=group('labNav',back,button('New pair',()=>open(id),'labAgain'))
    panel.append(foot,training(u))
    function diagramFor(label,setting){
      const name=label==='fix'?'Your adjustment':'Mix '+labels[label]+(label===q.correct?' · reference':' · original')
      const next=group('diagramWrap',el('small',name),scope(q,setting))
      if(diagram)diagram.replaceWith(next)
      diagram=next
    }
    function paintButton(label,on){
      const b=buttons[label]
      b.firstChild.replaceWith(icon(on?'stop':'play'))
      b.setAttribute('aria-pressed',on)
    }
    stop=()=>{
      sound.stop()
      if(active!=null){paintButton(active,false);active=null}
    }
    function update(label,p){
      if(active!==label||!panel.open)return
      bars[label].style.width=100*p+'%'
      const seconds=q.unit.beats*60/q.bpm
      if(diagram)diagram.querySelector('.scopeNeedle').style.left=100*Math.max(0,Math.min(1,(p*(seconds+.098)-.039)/seconds))+'%'
      if(p===1){
        paintButton(label,false);active=null
        if(+volume.value){
          if(label==='fix'){tried=true;confirm.disabled=false}
          else{heard.add(label);wraps[label].classList.add('heard')}
        }
        message()
      }
    }
    function message(){
      if(q.fixed)return
      const muted=+volume.value===0
      if(q.answer==null){
        choose.forEach(b=>b.disabled=heard.size<2)
        notices.textContent=muted?'The game is muted. Raise the volume here to listen.':heard.size===2?'Which one fits the brief? You can replay either mix.':heard.size===1?'Hear mix '+(heard.has(0)?'B':'A')+' to the end to unlock your choice.':'Listen to both examples all the way through.'
      }else if(muted)notices.textContent='Raise the volume to hear your fix.'
      else if(active==='fix')notices.textContent='Playing your adjustment…'
      else notices.textContent=tried?'Check your fix or keep adjusting.':'Adjust the mix and play your fix through to the end.'
    }
    async function play(label){
      const toggle=active===label
      stop();message()
      if(toggle||!+volume.value)return
      active=label;paintButton(label,true)
      const adjustment=label==='fix'?value:clipSetting(q,label)
      if(diagram)diagramFor(label,adjustment)
      message()
      try{await sound.play(q,label,adjustment)}
      catch{if(active===label){stop();notices.textContent='Audio unavailable. Check your playback device and try again.'}}
    }
    function reveal(pick){
      if(heard.size<2||!answer(s.ears,q,pick))return
      stop();save()
      const good=q.answer===q.correct
      for(const [i,b] of choose.entries()){
        b.disabled=true;b.textContent=i===q.correct?'Reference ✓':'To fix'
        b.classList.toggle('correct',i===q.correct)
      }
      result.append(el('strong',(good?'You heard it. ':'Listen again. ')+'Mix '+labels[q.correct]+' fits. Mix '+labels[1-q.correct]+' · '+describeError(q)+'.'),el('p',u.reason))
      const [a,b,step]=u.range
      slider=el('input');slider.type='range';slider.min=a;slider.max=b;slider.step=step;slider.value=value
      slider.setAttribute('aria-label',u.control)
      const val=el('output',format(q,value))
      const control=group('fixControl',group('labRow',el('b',u.control),val),slider,group('labRow',el('small',format(q,a)),el('small',format(q,b))))
      slider.oninput=()=>{
        stop();value=+slider.value;tried=false;val.textContent=format(q,value);confirm.disabled=true
        diagramFor('fix',value);notice.textContent='';message()
      }
      confirm=button('Check fix',check,'primary checkFix');confirm.disabled=true
      const notice=el('small','','labHint');notice.setAttribute('role','status')
      diagramFor('fix',value)
      const row=group('fixRow',transport('fix','Hear my fix'),confirm)
      repair.append(diagram,control,row,notice)
      function check(){
        if(!tried||q.fixed)return
        stop();diagramFor('fix',value)
        const done=completeSkill(s,q,value)
        notice.textContent=feedback(q,value)
        if(!done)return
        save();slider.disabled=true
        confirm.hidden=true
        notices.textContent='★  '+degrees[q.difficulty]+' fixed'+(done.first?'   /   +10 CR':'')+'   /   '+done.stars+' of 8 skills practiced'
        notices.classList.add('labPass')
        const next=syllabus[(syllabus.indexOf(u)+1)%syllabus.length]
        foot.prepend(button('Workshop ↗',()=>mentors(id),'classLink'))
        row.append(button('Next · '+next.name+' →',()=>open(next.id),'primary'))
        if(q.difficulty<2)foot.insertBefore(button('Try '+degrees[q.difficulty+1],()=>{s.ears.level++;save();open(id)}),foot.lastChild)
      }
      message()
      if(repair.getBoundingClientRect().bottom>panel.getBoundingClientRect().bottom-14)repair.scrollIntoView({block:'nearest'})
    }
    message();show()
  }
  panel.addEventListener('close',()=>{if(!panel.open)reset()})
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&panel.open)stop()})
  $('learnLink').onclick=menu
  return {open,menu,rooms}
}
