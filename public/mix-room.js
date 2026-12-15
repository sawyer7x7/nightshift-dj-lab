import {recordById} from './label.js'
import {recordCover} from './record-art.js'
import {cratePanel} from './crate-panel.js'
import {prepStudio} from './prep-ui.js'
import {regulars} from './regulars.js'
import {exampleBeats,walk,teachersByPair,stepOf,playExample,questions} from './mix-example.js'
import {workshops,status} from './workshops.js'
import {boothFeed} from './console.js'
import {$,button,group,el,icon} from './ui.js'
import {pairs,byPair,laneNames,studioPair} from './pair-music.js'
import {BlendSession,path,studioReward} from './blend-session.js'
import {PairPlayer,preparePair} from './pair-sound.js'
import {stamp} from './engine.js'
import {pauseReview} from './review.js'

const cap=t=>el('div',t,'caption')
const modes={
  guide:['Guided','Follow five steps with tempo hints and visible beat grids.'],
  blind:['By ear','Same steps. Listen for drift and use small nudges. Reveal the grids at any time.'],
  free:['Open mix','Both records start together. Try your own blend and review the controls.']
}
function cover(p){
  const image=group('practiceArt',el('i'),icon('vinyl'))
  image.style.setProperty('--a',p.colors[0]);image.style.setProperty('--b',p.colors[1])
  image.dataset.cut=p.id
  return image
}
function choice(text,on,fn,cls=''){
  const b=button(text,fn,cls);b.setAttribute('aria-pressed',String(on));return b
}
function paint(canvas,decks,c,ear){
  const g=canvas.getContext('2d')
  g.fillStyle='#0e0c18';g.fillRect(0,0,1200,128)
  if(ear){
    g.fillStyle='#e5e4fb';g.font='bold 28px Consolas';g.textAlign='center';g.fillText('BY EAR   /   FOLLOW THE KICKS',600,76);return
  }
  g.lineWidth=2;g.textAlign='left';g.font='bold 18px Consolas'
  for(const i of [0,1]){
    const {trace}=decks[i],now=i?c.b:c.a,y=32+i*64,col=i?'#ff83bd':'#95f9e0'
    g.fillStyle=col
    for(let x=0;x<1200;x+=3){
      const b=now+(x-488)/132
      const index=(Math.floor(b*32)%1024+1024)%1024
      const h=trace[index]*28
      g.fillRect(x,y-h,2.51,h*2)
    }
    for(let k=Math.floor(now)-4;k<now+6;k++){
      const x=488+(k-now)*132
      g.fillStyle=k%4===0?'#fffffff0':'#ffffff6b'
      g.fillRect(x-1,y-31,k%4===0?4:2,62)
      if(k%4===0){
        g.fillStyle='#0d0c1dee';g.fillRect(x+3,y-31,26,21)
        g.fillStyle=col;g.fillText(((k/4%8+8)%8)+1,x+10,y-14)
      }
    }
  }
  g.fillStyle='#070610';g.fillRect(0,62,1200,4)
  g.fillStyle='#d6fc56';g.fillRect(486,0,4,128)
}
export function mixRoom({s,save,learn,mentors,enter,leave,hardware}){
  let picker=$('pairPicker'),desk=$('pairDesk'),panel=$('pairAdvice'),recap=$('pairRecap')
  let pair=pairs[0],mode='guide',player=null,mix=null,bonus=0,loaded=false,open=false,paused=false
  let example=false,chapter=0
  let painted=-1,visible=-1,draw,hotkeys,pending=false
  function select(info){
    if(open||pending)return
    if(pair.song){
      const record=recordById(s,pair.reference)
      pair=record?studioPair(record):pairs[0]
    }
    if(info?.single&&recordById(s,info.single))pair=studioPair(recordById(s,info.single))
    if(info==='half')pair=byPair.gravity
    if(typeof info==='string'&&Object.hasOwn(byPair,info))pair=byPair[info]
    pauseReview();drawPicker()
    if(!picker.open)picker.showModal()
    picker.scrollTop=0
  }
  function drawPicker(){
    const x=button('×',()=>picker.close(),'labClose');x.setAttribute('aria-label','Close mix room')
    const list=group('pairList')
    for(const p of pairs){
      const b=choice('',p===pair,()=>{pair=p;drawPicker()},'pairChoice')
      b.dataset.pair=p.id
      const bpm=p.bpm+(p.ratio?' → '+p.bpm/p.ratio:'')+' BPM'
      b.append(cover(p),group('',el('strong',p.name),el('small',p.style),el('small',bpm+'  /  '+p.code)),el('span',s.pairBadges.includes(p.id)?'★':'','doneStar'))
      list.append(b)
    }
    const saved=s.label?.items||[]
    if(saved.length){
      const selected=recordById(s,pair.reference)||recordById(s,s.label.selected)||saved[0]
      const b=choice('',!!pair.song,()=>{pair=studioPair(selected);drawPicker()},'pairChoice myExercise')
      b.id='ownPair'
      b.append(recordCover(selected,160),group('',el('strong','My edit · '+selected.title),
        el('small','Practice with your hook'+(selected.trained?'  ✓':'')),el('small',selected.artist+'  /  '+selected.bpm+' BPM')))
      const chosen=el('select');chosen.id='chooseOwnPair';chosen.setAttribute('aria-label','Mix in one of my records')
      for(const r of saved)chosen.append(new Option(r.title,r.id))
      chosen.value=selected.id
      chosen.onchange=()=>{pair=studioPair(recordById(s,chosen.value));drawPicker()}
      const own=group('personalMix',b)
      if(saved.length>1)own.append(chosen)
      list.append(own)
    }
    const levels=group('mixModes',...Object.entries(modes).map(([k,[name]])=>choice(name,mode===k,()=>{mode=k;drawPicker()})))
    const status=el('small',pair.song?'These are 40-bar exercise edits. Keep the special B file separate from your 64-bar release.':pair.partner?'These tracks also fit '+pair.partner+'’s guest set by tempo and key.':'Count two A beats for every B beat. Both phrases start on the one.')
    const download=group('printCuts',...[0,1].map(i=>{
      const b=button((i?'B':'A')+'  ·  '+pair.names[i]+'  ↓',()=>cut(b,i,status))
      return b
    }))
    const check=button('Check my mix ↗',()=>cratePanel({s,save,pair,learn:id=>{picker.close();learn(id)}}),'duoLink')
    check.id='checkCrate'
    download.append(check)
    const stage=group('loadMix',group('',cap('Practice on the FLX10'),el('p',pair.song?'Download both exercise WAVs. A is in your key and tempo. B has your hook and all four parts.':'Save both WAVs and load one per deck in VirtualDJ. Check your handoff by sound alone.'),status),download)
    const launch=button('Start mix ↗',()=>start(),'primary')
    const watch=button('Watch mix ↗',()=>start(true),'showPair')
    watch.id='watchPair'
    watch.title=regulars[teachersByPair[pair.id]].name+' demonstrates this handoff in '+Math.round(60*exampleBeats/pair.bpm)+' seconds.'
    launch.id='startPair'
    const personal=button('Prep a blend ↗',()=>prepStudio(pair,(id,plan)=>{
      picker.close();$('academy').close();$('report').close();hardware(id,plan)
    }),'duoLink')
    personal.id='prepOwn'
    const prep=group('prepLink',el('span','Have two tracks? Set cues, audition the blend and take your plan to VirtualDJ.'),personal)
    const badge=pair.song?'Practice edit · no credits or score change':mode==='free'?'Unlimited practice':s.pairBadges.includes(pair.id)?'★  Handoff completed':'+15 CR for your first handoff with this pair'
    picker.replaceChildren(group('labHeader',group('',cap('Cue Lab  /  Two decks'),el('h2','Mix room')),x),
      el('p','Pick a pair of original records. Match their tempos, trade the lows and make space for the hook.'),
      list,levels,el('p',modes[mode][1]),stage,prep,group('pairLaunch',el('small',badge),button('Use live input',()=>{
        picker.close();$('academy').close();$('report').close()
        hardware(pair.ratio?'half':'bass')
      }),watch,launch))
  }
  async function cut(b,i,note){
    const label=b.textContent
    b.disabled=true;b.textContent='Rendering…'
    try{
      const {data,file}=await preparePair(pair,i)
      if(!b.isConnected||!picker.open)return
      const link=el('a');link.download=file
      link.href=URL.createObjectURL(new Blob([data],{type:'audio/wav'}))
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1800)
      note.textContent=file+'  ·  Check your downloads.'
    }catch{note.textContent='WAV unavailable. Use the practice crate from the project folder.'}
    finally{b.disabled=false;b.textContent=label}
  }
  function exit(toMenu=true){
    if(!open)return
    open=false;loaded=false
    player?.close();player=null
    panel.hidden=desk.hidden=true
    document.body.classList.remove('pairPlaying','pairWatching')
    leave()
    if(toMenu)select()
  }
  function record(){
    if(!example&&mix.done&&!mix.awarded){
      mix.awarded=true;bonus=studioReward(s,mix)
      const userRecord=recordById(s,pair.reference)
      if(userRecord)userRecord.trained=true
      if(bonus||userRecord)save()
    }
  }
  function endExample(){
    if(!open||!example)return
    const name=regulars[teachersByPair[pair.id]].name
    exit(false)
    const [question,a,b,correct,why]=pair.song?['When did your hook take over?','Together with the new bass.','Two bars after the bass swap.',1,'The lows changed on beat 33. The old hook stopped one bar later. Yours entered on beat 41.']:questions[pair.id]
    const response=el('p',pair.song?'Listen to the order of the two changes.':'Try the same records yourself. Only your own handoff can earn this pair’s star.','watchAnswer')
    response.setAttribute('aria-live','polite')
    const buttons=group('watchOptions')
    for(const [j,text] of [a,b].entries()){
      const one=button(text,()=>{
        for(const [i,other] of [...buttons.children].entries())other.setAttribute('aria-pressed',i===j)
        response.textContent=(j===correct?'Exactly. ':'Listen again. ')+why
      })
      buttons.append(one)
    }
    const actions=group('labRow',button('Home',()=>recap.close()),button('Records',()=>{recap.close();select()}),
      button('Watch again',()=>{recap.close();start(true)}),button('Your turn ↗',()=>{recap.close();start()},'primary'))
    recap.replaceChildren(cap(pair.name+'  /  '+name),el('h2','What changed?'),el('p',question),buttons,response,actions)
    recap.showModal();recap.scrollTop=0
  }
  function report(){
    if(!open||!loaded)return
    if(example){exit();return}
    record()
    const current=mix
    exit(false)
    const result=current.done?'Handoff complete':mode==='free'?'Open mix':'Practice take'
    const title=cap(pair.name+'  /  '+modes[mode][0]+'  ·  '+stamp(current.at))
    const stats=group('pairReadings',...current.results().map(([k,v,tip])=>group('',cap(k),el('strong',v),el('small',tip))))
    const actions=group('labRow',button('Home',()=>recap.close()),button('Other records',()=>{recap.close();select()}),
      button('Again ↗',()=>{recap.close();start()},'primary'))
    recap.replaceChildren(title,el('h2',result),el('p',bonus?'First handoff bonus  ·  +15 CR':mode==='free'?'Explore at your own pace. No booking or reputation change.':current.phase+' of 5 steps. '+(current.done?pair.song?'Your rehearsal is marked on the shelf.':'This pair’s reward is already in your wallet.':'Next up · '+path[current.phase].name+'.')),
      stats,el('p',current.used.size?'Assists used · '+[...current.used].join(' / '):'No matching or swap assists used.'),
      el('small','These measurements describe the practice controls. Try the same pair in VirtualDJ and compare by ear.'),actions)
    const any=workshops.filter(w=>w.pair===pair.id&&!s.study.signed.includes(w.id))
    const student=any.find(w=>status(s,w.id).ready)||any[0]
    if(!pair.song&&current.done&&student&&mentors)actions.append(button('Workshop ↗',()=>mentors(student.id),'classLink'))
    recap.showModal();recap.scrollTop=0
  }
  async function start(watch=false){
    if(open||pending)return
    pending=open=true;loaded=paused=false;example=watch===true;chapter=0
    bonus=0;painted=visible=-1
    picker.close();$('academy').close();$('report').close()
    enter(example?teachersByPair[pair.id]:null)
    document.body.classList.add('pairPlaying')
    document.body.classList.toggle('pairWatching',example)
    desk.hidden=false
    desk.replaceChildren(group('loadingPair',el('strong','Preparing two records…'),button('Cancel',()=>exit())))
    mix=new BlendSession(pair,example?'example':mode,!example&&Math.random()>.5)
    try{
      player=new PairPlayer(mix,+$('volume').value/100)
      await player.play()
      if(!open||!player)return
      build();loaded=true
    }catch(e){
      if(open){
        desk.replaceChildren(group('loadingPair',el('strong','Couldn’t start the practice decks. Check your playback device.'),button('Back',()=>exit())))
      }
    }finally{pending=false}
  }
  function build(){
    const btm=group('pairControls'),bar=group('pairWaves'),canvas=el('canvas')
    canvas.width=1200;canvas.height=128
    canvas.setAttribute('aria-label','Beat grids. The center line is the playback position.')
    const beatA=el('b'),beatB=el('b'),phase=el('output'),clock=el('span')
    const capA=group('deckLabel leftSide',cap('A  /  '+pair.names[0]),beatA)
    const capB=group('deckLabel rightSide',cap('B  /  '+pair.names[1]),beatB)
    const intro=group('labRow',capA,phase,capB)
    bar.append(intro,canvas)
    const all=[]
    const monitor=mode=>{mix.monitor=mode;player.route()}
    const cue=button('Cue both',()=>monitor('both'))
    const master=button('Master',()=>monitor('master'))
    cue.id='pairCue';master.id='pairMaster'
    const controls=group('mixModes',cue,master)
    const reveal=button('Hide grids',()=>mix.reveal());reveal.id='revealBeats'
    const finish=button('End & review',report,'pairEnd')
    const pause=button('Pause',togglePause);pause.id='pairPause'
    const footer=group('pairFooter',clock,controls,reveal,pause,finish)
    const lanes=i=>{
      const row=group('stemRow')
      all[i]=[]
      for(const [k,name] of laneNames.entries()){
        const b=button(name,()=>{mix.tick(player.t);mix.toggle(player.t,i,k);player.route()})
        b.dataset.lane=(i?'b':'a')+k
        b.setAttribute('aria-label',(i?'B ':'A ')+name)
        all[i].push(b);row.append(b)
      }
      return row
    }
    const pitch=el('input')
    pitch.id='pairPitch';pitch.type='range';pitch.min=mix.target-5;pitch.max=mix.target+5;pitch.step=.1;pitch.value=mix.speed
    pitch.setAttribute('aria-label','Deck B tempo')
    pitch.oninput=()=>player.speed(+pitch.value)
    const match=button('Match BPM',()=>{player.speed(mix.target,true);pitch.value=mix.speed})
    match.id='matchBpm'
    const align=button('Align phrase',()=>player.nudge('align'))
    align.id='matchPhase'
    const rates=group('pitchStrip',el('span','B tempo'),pitch,match)
    const unit=.012/mix.step
    const shifts=[[-1,'−1 beat'],[-unit,'−12 ms'],[unit,'+12 ms'],[1,'+1 beat']]
    const nudges=group('nudgeStrip',...shifts.map(([v,label])=>button(label,()=>player.nudge(v))),align)
    const rateBox=group('rateBox',rates,nudges)
    const fader=el('input')
    fader.type='range';fader.id='pairFade';fader.min=0;fader.max=100;fader.value=0
    fader.setAttribute('aria-label','A to B crossfader')
    fader.oninput=()=>{mix.fade(player.t,+fader.value/100);player.route()}
    const swap=button('W · Swap lows on the one',()=>{mix.tick(player.t);mix.trade(player.t);player.route()})
    swap.id='pairTrade'
    const sliders=group('crossLine',el('b','A'),fader,el('b','B'))
    const stemA=group('gates leftSide',cap('A / parts'),lanes(0))
    const stemB=group('gates rightSide',cap('B / parts'),lanes(1))
    const core=group('masterMix',sliders,swap)
    const lower=group('stemBox',stemA,core,stemB)
    btm.append(lower,rateBox)
    const current=el('strong'),task=el('p'),tip=el('small'),progress=el('i')
    const status=cap(''),score=el('small')
    panel.replaceChildren(group('labRow',status,score),current,task,group('progressBar',progress),tip)
    panel.hidden=false
    desk.replaceChildren(bar,btm,footer)
    let highlighted=null
    const teacher=regulars[teachersByPair[pair.id]].name
    if(example){
      btm.inert=true;controls.inert=true
      reveal.textContent='Records';reveal.onclick=()=>exit()
      finish.textContent='Your turn ↗';finish.classList.add('primary')
      finish.onclick=()=>{exit(false);start()}
      function jump(index){
        if(!open||!loaded||!example)return
        chapter=(index+walk.length)%walk.length
        playExample(player,walk[chapter][0])
        visible=painted=-1
        current.textContent=walk[chapter][1]
      }
      const prior=button('‹ Back',()=>jump(chapter-1)),repeat=button('Repeat',()=>jump(chapter)),forward=button('Next ›',()=>jump(chapter+1))
      const move=group('lessonSteps',prior,repeat,forward)
      panel.append(move)
    }
    async function togglePause(){
      if(!open||!loaded)return
      pause.disabled=true
      try{
        if(!paused)await player.ac.suspend()
        else await player.ac.resume()
        if(!open)return
        paused=!paused
        pause.textContent=paused?'Resume':'Pause'
        desk.classList.toggle('isPaused',paused)
      }finally{pause.disabled=false}
    }
    desk.classList.remove('isPaused')
    hotkeys=e=>{
      const key=e.key.toLowerCase()
      if(example){if(e.code==='Space'){if(!e.repeat)pause.click();e.preventDefault();return true}return false}
      const go=({j:()=>player.nudge(-unit),k:()=>player.nudge(unit),b:()=>cue.click(),m:()=>master.click(),w:()=>swap.click(),z:()=>all[0][3].click(),x:()=>all[1][3].click(),
        ',':()=>{fader.value=+fader.value-5;fader.oninput()},'.':()=>{fader.value=+fader.value+5;fader.oninput()}})[key]
      if(!go)return false
      e.preventDefault()
      if(!e.repeat||['j','k',',','.'].includes(key))go()
      return true
    }
    draw=({t,c,s},n,floor)=>{
      if(n>painted){
        paint(canvas,player.decks,c,mix.ear);painted=n+.033
      }
      if(n<visible)return
      visible=n+.084
      const held=path[mix.phase],free=mix.mode==='free'
      const press=(b,v)=>b.setAttribute('aria-pressed',String(!!v))
      for(const i of [0,1])for(let k=0;k<4;k++)press(all[i][k],mix.gates[i][k])
      press(cue,mix.monitor==='both');press(master,mix.monitor==='master')
      beatA.textContent=mix.ear?'·  ·  ·':mix.bpm+' BPM'
      beatB.textContent=mix.ear?'·  ·  ·':mix.speed.toFixed(1)+' BPM'
      const beats=Math.abs(c.delta)
      phase.textContent=mix.ear?'Grids hidden':c.locked?'Phrases aligned':beats>.51?'B '+beats.toFixed(1)+' beats '+(c.delta>0?'ahead':'behind'):'B '+Math.abs(Math.round(c.ms))+' ms '+(c.ms>0?'early':'late')
      phase.classList.toggle('good',c.locked&&!mix.ear)
      swap.textContent=mix.nextTrade===null?'W · Swap lows on the one':'In '+Math.max(1,Math.ceil((mix.nextTrade-t)/mix.step))+' beats · Cancel'
      press(swap,mix.nextTrade!==null)
      clock.textContent=stamp(t)+'  ·  '+(mix.monitor==='both'?'Cue both bypasses mutes and fader':'Hearing the floor')
      if(example){
        chapter=stepOf(c.a)
        const [start,title,line,target]=walk[chapter]
        const until=walk[chapter+1]?.[0]||exampleBeats
        const highlight=$(target)||desk.querySelector('[data-lane="'+target+'"]')
        if(highlighted!==highlight){
          highlighted?.classList.remove('watchAction');highlighted=highlight;highlighted?.classList.add('watchAction')
        }
        pitch.value=mix.speed;fader.value=Math.round(mix.x*100)
        status.textContent=teacher+'  /  Demo'
        score.textContent='Bar '+(1+Math.min(15,Math.floor(c.a/4)))+' / 16'
        current.textContent=title
        task.textContent=chapter===1&&pair.ratio?'B is now exactly half A’s speed. Count two fast beats per slow beat. Can you hear the offset?':line
        tip.textContent=(chapter+1)+' / '+walk.length+'  ·  '+(mix.monitor==='both'?'Listening in cue':'Master mix')
        progress.style.width=(100*Math.max(0,Math.min(1,(c.a-start)/(until-start))))+'%'
        return
      }
      reveal.textContent=mix.ear?'Show grids':'Hide grids'
      finish.classList.toggle('primary',mix.done)
      finish.textContent=mix.done?'Results ↗':'End & review'
      status.textContent=free?'Open mix':mix.done?'5 / 5  ·  Complete':'Step 0'+(mix.phase+1)+' / 05'
      score.textContent=(floor.moving||0)+' dancing'
      current.textContent=mix.done?'You’re on deck B':free?pair.name:held.name
      task.textContent=mix.done?(bonus?'First handoff  ·  +15 CR':'Review your mix, or keep the floor moving.'):free?'Cues are private. The crowd follows the master.':held.copy
      progress.style.width=(mix.done?100:free?100*s.energy:100*mix.hold/held.hold)+'%'
      tip.textContent=mix.hint(c)
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(open&&loaded&&document.hidden&&!paused&&!$('pairPause').disabled)$('pairPause').click()
  })
  function frame(n,dt,floor){
    if(!open||!loaded)return null
    if(example&&player.t>=exampleBeats*mix.step){endExample();return null}
    const track=player.read(dt)
    track.s.board=boothFeed(mix.x,mix.gates[0][1],mix.gates[1][1])
    record();draw(track,n,floor)
    return {...track,bpm:mix.bpm,paused}
  }
  function key(e){
    if(!open)return false
    if(e.key==='Escape'){document.body.classList.remove('clean');if(loaded)report();else exit();return true}
    if(!loaded)return true
    return hotkeys(e)
  }
  return {select,frame,key,active:()=>open,level:v=>player?.volume(v)}
}
