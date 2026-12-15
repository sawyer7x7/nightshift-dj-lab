import {$,el,button,group} from './ui.js'
import {matches,choices,order,credit} from './floor-choices.js'
import {ChoicePlayer} from './choice-player.js'
import {scoreLines,mixAt,printReply,contrast} from './choice-music.js'
import {regulars} from './regulars.js'
import {cues} from './audience.js'
import {rooms} from './engine.js'
import {byLesson} from './lessons.js'
import {byPair} from './pair-music.js'
const cap=text=>el('div',text,'readCap')
const letters='123'
const action=(label,id,click,cls='')=>{const b=button(label,click,cls);b.id=id;return b}
const who=r=>regulars[r.key].name
const title=r=>who(r)+'  /  '+rooms[r.room].name
export function sceneList(s,enter,back){
  const grid=group('readGrid')
  for(const r of choices){
    const q=s.choices[r.key],done=!!(q.heard&1)
    const call=button('',()=>enter(r),'readCard')
    call.dataset.read=r.key
    const p=byPair[r.pair]
    call.style.setProperty('--guest',p.colors[r.room%2])
    call.append(group('readSplit',cap('0'+(r.room+1)+'  /  '+who(r)),el('span',done?'★':'☆')),
      el('strong',r.title),el('small',rooms[r.room].name+' · '+p.bpm+' BPM'),
      el('small',q.first?'First listen ★':done?'Request filled':q.plays?'Try again ↗':byLesson[r.skill].tag+' ↗','readTag'))
    grid.append(call)
  }
  const info=el('p','Listen to three ways out of the same phrase. Choose one for a guest, then watch the floor and compare what happened.')
  const foot=group('readSplit',button('← Cue Lab',back),el('small','Practice only · No fee, grade or booking changes'))
  return group('readList',info,grid,foot)
}

function gridMap(r,take){
  const v=scoreLines(r,take)
  const table=el('table','','readMap')
  table.setAttribute('aria-label','Deck parts by bar, counted on A')
  const header=table.insertRow()
  const labels=['Tops','Low end','Music','Hook']
  header.append(el('th','Bar'))
  for(let i=0;i<8;i++)header.append(el('th',i+1))
  for(let k=0;k<4;k++){
    const row=table.insertRow()
    row.append(el('th',labels[k]))
    for(let i=0;i<8;i++){
      const levels=mixAt(v,i*4+2),a=levels[k]>.04,b=levels[k+4]>.04
      const text=a?b?'AB':'A':b?'B':'–'
      const td=el('td',text)
      if(a)td.classList.add('hasA')
      if(b)td.classList.add('hasB')
      row.append(td)
    }
  }
  return table
}
function response(report,key){
  const summary=report.best,member=report.regulars.find(p=>p.key===key)
  const feedback=member?.favorite?member.name+' reacted most to the '+cues[member.favorite].toLowerCase()+'.':
    (regulars[key].name+' made no clear gesture.')
  const line=summary?summary.n+' of '+report.guests+' reacted to the '+cues[summary.kind].toLowerCase()+'. '+summary.lead+' led the response.':
    'No single cue drew a clear group response.'
  return group('readAside',cap('Simulated crowd'),el('p',line+' '+feedback))
}
export function floorReads({s,save,enter,reset,report,focus,leave,menu,mix,practice}){
  const card=$('readDesk')
  let player=null,r,options,index,selected,patch=null,step=0,cut=false,played,last=0,stats,context
  function exit(to=menu){
    if(!player)return
    player.close();player=null;patch=null
    card.hidden=true;card.replaceChildren()
    document.body.classList.remove('readingFloor','clean')
    leave()
    to?.()
  }
  function close(){return action('×','readClose',()=>exit(),'readX')}
  function put(...items){
    const x=close();x.setAttribute('aria-label','Leave the floor')
    card.replaceChildren(group('readSplit',cap(title(r)),x),...items)
    if($('readPause'))x.before($('readPause'))
    card.scrollTop=0;card.hidden=false
  }
  async function begin(request){
    if(player)return
    r=request;options=order();played=new Map();step=0
    const pair=byPair[r.pair]
    selected=-1;index=-1;cut=false;stats=null;last=-1
    context=pair.names.join(' → ')+'  ·  '+pair.bpm+' BPM'
    for(const d of document.querySelectorAll('dialog[open]'))d.close()
    document.body.classList.add('readingFloor')
    enter(r)
    put(el('h2',r.title),el('p','Preparing both records…'))
    let current
    try{
      current=player=new ChoicePlayer(r,+$('volume').value/100)
      await current.load()
      if(player!==current)return
      listen()
      if(document.hidden)pause(true)
    }catch{
      if(player&&player!==current)return
      if(current?.closed)return
      if(!current)player={mode:'error',close(){},volume(){}}
      put(el('p','The audio could not start. Check playback and try again.'),button('Try again',()=>exit(()=>begin(request))))
    }
  }
  function pause(on){
    if(!player||!['room','live'].includes(player.mode))return
    player.pause(on)
    if($('readPause'))$('readPause').textContent=on?'Resume':'Pause'
    if(on&&$('readClock'))$('readClock').textContent='Paused'
    if($('readPlay'))$('readPlay').disabled=on||index<0
    for(const b of card.querySelectorAll('[data-cue],#readJump'))b.disabled=on
    if($('readListen'))$('readListen').disabled=on||selected<0
  }
  function preview(i){
    if(!player||player.paused||player.mode!=='room')return
    selected=i;index=options[i]
    for(const [k,b] of Array.from(card.querySelectorAll('[data-cue]')).entries())b.setAttribute('aria-pressed',String(k===i))
    $('readPlay').disabled=false;$('readPlay').textContent='Play take '+letters[i]+' to room ↗'
    player.preview(index,cut?8:0)
  }
  function commit(){
    if(player.mode!=='room'||index<0||player.paused)return
    player.commit(index)
    live()
  }
  function transport(){
    const bars=group('readBars'),clock=el('output'),tag=el('span')
    clock.id='readClock';clock.setAttribute('aria-live','off')
    const controls=group('readSplit readEnd',action('Pause','readPause',()=>pause(!player.paused)),action('Find '+who(r),'readFocus',()=>focus(r)))
    const pips=[]
    for(let i=1;i<=8;i++){
      const bar=el('span',i)
      pips.push(bar);bars.append(bar)
    }
    patch=(q,floor)=>{
      if(player.paused)return
      const live=player.mode==='live',cue=!!player.cue
      const t=live?q.beat:cue?player.cursor:q.beat%32
      const at=Math.floor(t),bar=Math.min(7,Math.floor(t/4))
      const left=live&&q.t<0
      clock.textContent=left?'In '+Math.ceil(-q.t/player.step)+' beats':'Bar '+(bar+1)+'  /  Beat '+(at%4+1)
      tag.textContent=live?left?'Queued '+letters[selected]:'On air · '+letters[selected]:cue?'Cue only · '+letters[selected]:'Room · Deck A'
      pips.forEach((p,i)=>{
        p.classList.toggle('past',i<bar);p.classList.toggle('current',!left&&i===bar)
      })
      const count=$('readMoving')
      if(count)count.textContent=(floor.moving||0)+' / '+(floor.total||0)+' moving'
      if($('readMoment')&&floor.line)$('readMoment').textContent=floor.line
      if($('readListen'))$('readListen').textContent=cue?'Hear room':'Replay cue'
      if($('readListen'))$('readListen').disabled=!cue&&selected<0||player.paused
    }
    return [group('readSplit readClock',tag,clock),bars,controls]
  }
  function listen(){
    const hints=el('details','','readHint')
    hints.append(el('summary','Listening tip'),el('p',r.clue))
    const bank=group('readBank')
    for(let i=0;i<3;i++){
      const btn=button('',()=>preview(i))
      btn.append(el('b',letters[i]),el('small',played.has(i)?played.get(i)?'Matched':'Tried':'Cue'))
      btn.title='Cue '+letters[i]+' · '+['Z','X','C'][i];btn.dataset.cue=i;btn.setAttribute('aria-pressed','false')
      btn.setAttribute('aria-label','Audition '+letters[i]);bank.append(btn)
    }
    const play=action('Choose a cue','readPlay',commit,'primary')
    play.disabled=true
    const skip=action(cut?'From bar 3':'From bar 1','readJump',()=>{
      cut=!cut;skip.textContent=cut?'From bar 3':'From bar 1'
      skip.setAttribute('aria-pressed',String(cut))
      if(player.cue)preview(selected)
    })
    skip.title='Choose where the private preview starts. The room always hears all eight bars.'
    skip.setAttribute('aria-pressed',String(cut))
    const replay=action('Replay cue','readListen',()=>{
      if(player.cue)player.release()
      else if(selected>=0)preview(selected)
    })
    replay.disabled=true
    const [clock,bars,controls]=transport()
    put(el('h2',r.title),el('small',context),el('p',r.request,'readTask'),hints,
      clock,bars,bank,group('readSplit readPair',skip,replay),play,
      el('small','Cue is private. The room keeps dancing to deck A.'),controls)
  }
  function live(){
    const count=el('b','','readCount');count.id='readMoving'
    const moment=el('p','Listen to the first two bars.');moment.id='readMoment'
    const [clock,bars,controls]=transport()
    put(el('h2',r.title),el('p',r.request,'readTask'),clock,bars,count,moment,controls)
  }

  function compare(){
    const other=index?0:1
    const bar=el('select'),start=contrast(r,index,other)
    bar.id='readBars';bar.setAttribute('aria-label','Two bars to replay')
    for(let i=1;i<=7;i++)bar.add(new Option('Bars '+i+'–'+(i+1),i))
    bar.value=start
    const label=index?'Request':'Alternative'
    const output=el('output','Your take → '+label.toLowerCase(),'readNow')
    output.id='readSide'
    const explain=el('p','','readExplain')
    explain.textContent=label+' · '+r.takes[other].note
    explain.hidden=true
    const play=action('Hear both','readBoth',()=>{
      if(player.clip)player.hush('clip')
      else player.listenBack(index,other,+bar.value)
      patch()
    })
    bar.onchange=()=>{if(player.clip)player.listenBack(index,other,+bar.value)}
    patch=()=>{
      const x=player.clip
      const b=x?Math.max(0,(player.ac.currentTime-x.start)/player.step):0
      const buttonLabel=x?'Stop':'Hear both'
      if(play.textContent!==buttonLabel)play.textContent=buttonLabel
      if(b>=8&&explain.hidden)explain.hidden=false
      const current=x?(b<8?'Your take':label)+'  ·  Bar '+(x.bar+Math.floor(b%8/4))+' / '+(x.bar+1):'Your take → '+label.toLowerCase()
      if(output.textContent!==current)output.textContent=current
    }
    return group('readCompare',output,group('readPair',bar,play),explain)
  }
  function done(){
    patch=null;player.mode='done'
    const take=r.takes[index],good=index===0
    stats=report()
    if(!played.has(selected)){credit(s,r,index);played.set(selected,good);save()}
    const more=el('details','','readHint')
    more.append(el('summary','See both decks · bar by bar'),gridMap(r,take),
      el('small','Midpoint of each bar. Tops include hats and claps. Low end includes the kick. AB means both decks are audible.'))
    const instruction=el('details','','readHint')
    instruction.append(el('summary','Try the request on your decks'),el('p',r.transfer),
      group('readPair',action('Mix room ↗','readMix',()=>exit(()=>mix(r.pair))),action('Live input ↗','readInput',()=>exit(()=>practice(r,'live')))),
      action('VirtualDJ window ↗','readWindow',()=>exit(()=>practice(r,'window'))))
    const download=action('Save WAV','readWave',()=>{
      const {data,file}=printReply(r,index,player.wave)
      const a=el('a');a.href=URL.createObjectURL(new Blob([data],{type:'audio/wav'}));a.download=file
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
    })
    const again=action('Play again','readAgain',()=>{
      player.room();commit()
    })
    const retry=action(good?'Compare':'Try again','readRetry',()=>{
      player.room();index=selected=-1;listen()
    },good?'':'primary')
    const next=action(r.room===7?'All rooms ↗':'Next guest ↗','readNext',()=>{
      const next=choices[r.room+1]
      exit(next?()=>begin(next):menu)
    },good?'primary':'')
    put(cap((good?'★  Request filled':'Different direction')+'  ·  '+matches(s)+' / 8'),el('h2',take.title),
      el('p',take.note,'readTask'),compare(),response(stats,r.key),more,instruction,
      group('readPair',again,download),group('readPair',retry,next))
  }
  function frame(n,dt,floor){
    if(!player)return null
    if(player.mode==='done'&&patch&&n>last){patch();last=n+.06}
    if(player.mode==='error'||player.mode==='done')return {s:{energy:0,pulse:false,lost:true},events:[],c:{a:step},bpm:player.bpm||120,paused:true}
    const q=player.frame(dt)
    step=q.c.a
    if(q.start)reset()
    if(q.done){
      if(document.body.classList.contains('clean'))document.body.classList.remove('clean')
      done()
    }else if(patch&&n>last){
      patch(q,floor);last=n+.065
    }
    return q
  }
  function key(e){
    if(!player)return false
    const k=e.key.toLowerCase()
    if(k==='escape'){
      if(document.body.classList.contains('clean'))document.body.classList.remove('clean')
      else exit()
      return true
    }
    if(e.repeat)return false
    if(k===' '&&e.target.tagName!=='BUTTON'){pause(!player.paused);e.preventDefault();return true}
    if(player.mode==='room'){
      const i=['z','x','c'].indexOf(k)
      if(i>=0){preview(i);return true}
      if(k==='enter'&&e.target.tagName!=='BUTTON'){commit();return true}
    }
    return false
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return
    if(player?.clip)player.hush('clip')
    pause(true)
  })
  return {begin,frame,key,active:()=>!!player,level:v=>player?.volume(v)}
}
