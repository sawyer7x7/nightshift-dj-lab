import {pairRequest} from './pair-music.js'
import {recordById} from './label.js'
import {callPanel,evaluateCall,nextExample,saveRound,matchLessons} from './listening-call.js'
import {countAlong} from './crate-count.js'
import {button,group,el,$} from './ui.js'
import {startAudio,stopAudio,exerciseTap} from './audio.js'
import {examples} from './crate-example.js'
import {checkpoint,targets,feedback,storeCheck,direction} from './crate-grade.js'
import {readClock} from './scan-points.js'
import {localSong} from './compare-player.js'
import {cratePlayer} from './crate-player.js'
import {byLesson} from './lessons.js'

const mark=(n,txt)=>group('crateStep',el('b',n),el('span',txt))

const rows=(s,pair)=>s.checkpoints.filter(x=>x.id===pair.id)
const score=p=>targets(p).filter(Boolean).length
const historyText=p=>score(p)+' / '+targets(p).filter(v=>v!=null).length+(p.ms==null?'': '  ·  '+direction(p.ms))+(p.at==null?'':'  ·  '+({dip:'Bass dip',both:'Bass overlap',clear:'Clean bass',placement:'Check swap'})[p.lows])

async function openFile(file,max=180){
  if(!file||file.size>85*1024*1024)throw Error('Choose a recording of this drill under 85 MB.')
  const {duration}=await localSong(file)
  if(duration<12||duration>max)throw Error('Use 12 seconds to '+(max===180?'three minutes':'three minutes 30 seconds')+' from the two practice records. Use Scan a set for longer recordings.')
  const buffer=await new OfflineAudioContext(1,1,44100).decodeAudioData(await file.arrayBuffer())
  if(buffer.duration>max+1||buffer.numberOfChannels>2)throw Error('Choose a short mono or stereo recording.')
  const a=buffer.getChannelData(0),take=new Float32Array(a)
  if(buffer.numberOfChannels===2){
    const b=buffer.getChannelData(1)
    for(let i=0;i<a.length;i++)take[i]=(a[i]+b[i])*.5
  }
  return {take,rate:buffer.sampleRate}
}

export function cratePanel({pair,s,save,learn}){
  const dialog=el('dialog')
  dialog.id='crateCheck'
  dialog.setAttribute('aria-label','Check my mix')
  const close=button('×',()=>dialog.close(),'labClose')
  close.setAttribute('aria-label','Close mix check and discard audio')
  const cap=el('div','Mix room  /  '+pair.name,'caption'),heading=el('h2','Check my mix')
  const banner=group('labHeader',group('',cap,heading),close)
  const note=el('p','','crateNotice')
  note.setAttribute('role','status')
  const body=group('crateBody')
  dialog.append(banner,body,note)
  let ticket=0,worker,detach,live=false,player,countGuide,listenFirst=false,lastExample=''
  const study=pair.song?recordById(s,pair.reference):s
  const book=study.mystery[pair.id]
  const slow=pair.bpm<96,limit=slow?210:170
  const endTime=slow?'03:30':'02:50'
  function mystery(){
    lastExample=nextExample(lastExample)
    analyze({rate:44100,demo:lastExample},'mystery')
  }
  const notice=m=>{note.textContent=m}
  function release(){
    ++ticket
    player?.close();player=null
    countGuide?.close();countGuide=null
    worker?.terminate();worker=null
    detach?.(true);detach=null
    if(live){stopAudio();live=false}
  }
  function reset(label){
    release();heading.textContent=label
    notice('');body.replaceChildren();dialog.scrollTop=0
  }
  const ready=key=>ticket===key&&dialog.open
  const retry=()=>button('Try again',intro)
  const cancel=()=>button('Discard & back',intro)
  function intro(){
    reset('Check my mix')
    const bpm=pair.bpm,step=60/bpm
    const tip=group('crateBrief',mark('A  /  00:00','Start '+pair.names[0]+' at '+bpm+' BPM. Keep A’s lows up.'),
      mark('B  /  '+readClock(step*96),'At A’s bar 25, launch '+pair.names[1]+' from its first beat at '+(bpm/(pair.ratio||1))+' BPM with lows down.'),
      mark('Swap  /  '+readClock(step*128),'Trade the lows as B’s first hook lands. Finish on B over the next eight A bars.'))
    body.append(el('p','Play these two Practice crate WAVs in VirtualDJ or another mixer. This exercise matches the sound alone. No deck data or MIDI needed.'),tip,
      el('small','Use the original speeds, no loops or effects. Include eight bars of solo music on each side.'+(pair.ratio?' Count two fast beats for each slower one.':'')+' Allow about '+readClock(step*256)+' for the full mix.'))
    const file=el('input')
    file.id='crateFile';file.type='file';file.hidden=true;file.accept='audio/wav,audio/flac,audio/mpeg,.wav,.mp3,.flac'
    file.onchange=async()=>{
      const f=file.files[0]
      if(!f)return
      reset('Reading your mix')
      const key=ticket
      body.append(el('p','Decoding locally…'),cancel())
      try{
        const data=await openFile(f,slow?210:180)
        if(ready(key))analyze(data,'file')
      }catch(e){if(ready(key)){intro();notice(e.message||'Try a WAV of this mix.')}}
    }
    const pick=button('Use a recording',()=>file.click(),'primary')
    const record=button('Use live audio ↗',captureMenu)
    record.id='crateLive'
    const examplesRow=group('crateRow')
    for(const [demo,item] of Object.entries(examples)){
      const b=button(item.name,()=>analyze({rate:44100,demo},'demo'))
      b.dataset.example=demo;examplesRow.append(b)
    }
    const listen=el('input')
    listen.type='checkbox';listen.id='hearFirst';listen.checked=listenFirst
    listen.onchange=()=>{listenFirst=listen.checked}
    const first=el('label','','callToggle')
    first.append(listen,document.createTextNode('Let me listen before the notes'))
    const mysteryButton=button('Mystery mix ↗',mystery,'duoLink')
    mysteryButton.id='mysteryMix'
    body.append(group('crateRow crateActions',pick,record,file,el('small','WAV, MP3 or FLAC · up to '+(slow?'3 min 30 sec':'3 minutes')),first),
      group('crateRow callIntro',group('',el('b','Call the handoff by ear'),el('small','Beat alignment and bass  /  '+book.wins+' perfect · '+book.run+' in a row · Best '+book.best)),mysteryButton),
      el('h3','Hear a worked example'),examplesRow,
      el('p','Listen to your take against the reference. Only your practice results stay in the career. Closing this window discards any audio.'))
    const old=rows(study,pair).slice(0,4)
    if(old.length)body.append(el('h3','Recent results'),...old.map(p=>el('small',(p.live?'Live':'Recording')+'  ·  '+historyText(p))))
  }
  function captureMenu(){
    reset('Record the exercise')
    const input=$('device'),vl=!!input.value
    const name=vl?input.selectedOptions[0].textContent:'Choose a clean input under Inputs first.'
    const master=button('Record selected input',()=>begin('live'),'primary')
    master.disabled=!vl;master.id='crateRec'
    body.append(el('p','Choose one feed. Nightshift will keep up to '+(slow?'3 minutes 30':'2 minutes 50')+' seconds of mono audio in memory for this exercise, including any mic on the feed. It will stop when you finish or leave. Nothing is uploaded.'),
      group('crateSource',group('',el('b','Live input'),el('small',name)),master),
      group('crateSource',group('',el('b','VirtualDJ window'),el('small','Choose just VirtualDJ with application audio. Video is discarded.')),button('Share & record window',()=>begin('window'))),
      el('p','Check routing in Inputs first. Start the recording here, then play A from the first kick. Keep the game open. No audio is sent to your speakers during capture.'),
      button('Back',intro))
  }
  async function begin(kind){
    reset('Opening input')
    live=true
    const key=ticket
    const count=el('strong','00:00  /  '+endTime),meter=el('meter')
    meter.min=0;meter.max=72;meter.setAttribute('aria-label','Input level')
    const status=el('small','Waiting for the selected input…')
    const stop=button('Stop & check',done,'primary')
    stop.disabled=true;stop.id='endCrate'
    countGuide=countAlong(pair,done)
    countGuide.view.hidden=true
    body.append(group('crateMeter',count,meter,status),countGuide.view,group('crateRow',cancel(),stop))
    function done(){
      if(!ready(key)||!detach)return
      const data=detach(false)
      detach=null;stopAudio();live=false
      if(data.take.length<12*data.rate){data.take.fill(0);captureMenu();notice('Try a longer take. Include several solo bars from each track.');return}
      analyze(data,'live')
    }
    try{
      await startAudio(kind,$('device').value,()=>{},null,null,{allowQuietWindow:true})
      if(!ready(key))return
      const endTap=await exerciseTap(limit,(t,rms,lost)=>{
        if(!ready(key))return
        countGuide.update(t,rms)
        count.textContent=readClock(Math.floor(t))+'  /  '+endTime
        meter.value=72+20*Math.log10(Math.max(.0001,rms))
        status.textContent=lost?'Feed missing. Check the source.':rms<.0004?'Very quiet. Start deck A or check the routing.':'Hearing the master. Finish your mix, then stop to compare.'
      },done)
      if(!ready(key)){endTap?.(true);return}
      if(!endTap)throw Error('Check the input and try again.')
      detach=endTap;countGuide.view.hidden=false;stop.disabled=false;heading.textContent='Recording exercise'
    }catch(e){if(ready(key)){captureMenu();notice(e.message)}}
  }
  function analyze(data,kind){
    reset('Checking your mix')
    const key=ticket,progress=el('p','Preparing the two reference records…')
    body.append(progress,cancel())
    function fail(m){if(ready(key)){intro();notice(m)}}
    worker=new Worker('./crate-worker.js',{type:'module'})
    worker.onerror=()=>fail('The analysis worker stopped. Try a shorter take.')
    worker.onmessage=({data:reply})=>{
      if(!ready(key))return
      if(reply.progress){progress.textContent=reply.progress;return}
      if(reply.error){fail(reply.error);return}
      result({...reply,demo:data.demo},kind)
    }
    worker.postMessage({...pairRequest(pair),...data},data.take?[data.take.buffer]:[])
  }
  function result(data,kind){
    const r=data.result
    const game=kind==='mystery'
    reset(game?'Mystery mix':data.demo?examples[data.demo].name:'Your handoff')
    if(r.status!=='matched'){
      data.samples.fill(0)
      body.append(el('p',r.status==='order'?'Start A well before B. Make sure each track is on the correct deck.':r.status==='gap'?'These copies were far apart. Bring B in while A is still playing.':'I couldn’t identify both records confidently. Check the pair, recording level and original tempos.'),
        ...r.ok.map((ok,i)=>mark('AB'[i]+' · '+pair.names[i],ok?'Matched':'No reliable match')),el('p','No result saved. Use this exercise’s two WAVs without loops or tempo changes.'),retry())
      return
    }
    const p=checkpoint(pair,r,kind==='live'),found=feedback(pair,r,p),checks=targets(p)
    const prev=rows(study,pair)[0]
    let credit=[]
    if(!data.demo){
      storeCheck(study,p)
      if(pair.song)study.checkpoints.length=Math.min(study.checkpoints.length,6)
      credit=matchLessons(s,p)
      save()
    }
    const count=checks.filter(v=>v!=null).length
    const subtitle=el('small',!count?'No reliable goals measured  /  Nothing saved. Listen to your take and try again.':(data.demo?'Example':'Practice')+'  /  '+score(p)+' of '+count+' measured goals met'+(count<3?' · '+(3-count)+' uncertain':'')+(!data.demo&&prev?'   /   Previous · '+historyText(prev):''))
    const cards=group('crateCards')
    player=cratePlayer(pair,data,notice)
    if(game||!data.demo&&listenFirst){
      heading.textContent=game?'Mystery mix':'Make your call'
      body.append(callPanel(game,player,reveal))
    }else reveal(null)
    function reveal(guess){
      const report=guess&&evaluateCall(guess,r,game?data.demo:'')
      if(game&&report){saveRound(study.mystery,pair.id,report);save()}
      player.mask(null)
      heading.textContent=data.demo?examples[data.demo].name:'Your handoff'
      notice('');body.replaceChildren();dialog.scrollTop=0
      if(guess)body.append(el('p',report?'Your call  /  '+report.hits+' of '+report.total+' · '+report.lines.join('   /   ')+(game?'   /   Run '+book.run:''):'Too little evidence to check your call. No streak changed.','callScore'))
      if(credit.length)body.append(el('small','Workshop rehearsal ✓   '+credit.join('  ·  '),'creditLine'))
      const pick=(i)=>{
        const item=found[i]
        player.seek(item.t);player.chart(i===1)
        for(const [idx,v] of [...cards.children].entries())v.setAttribute('aria-pressed',String(idx===i))
        skill.textContent='Ear test · '+byLesson[item.skill].name+' ↗'
        skill.onclick=()=>{dialog.close();learn(item.skill)}
      }
      const skill=button('')
      for(const [i,item] of found.entries()){
        const b=button('',()=>pick(i))
        b.dataset.met=String(checks[i])
        b.append(el('b',item.heading+'   ·   '+readClock(item.t)),el('strong',item.title),el('small',item.detail))
        cards.append(b)
      }
      const again=game?button('Next mystery ↗',mystery,'primary'):retry()
      body.append(subtitle,cards,player.view,
        group('crateRow crateResult',el('small',game?'Two right answers build your streak. Try another take with this pair.':'Select a note or click the graph. Estimates use the supplied recordings. Check the blend by ear.'),skill,again))
      if(game)body.lastChild.append(button('Menu',intro))
      pick(Math.max(0,checks.indexOf(false)))
    }
  }
  dialog.onclose=()=>{release();dialog.remove()}
  dialog.onkeydown=e=>{
    if(player&&e.code==='Space'&&!['INPUT','BUTTON','SELECT'].includes(e.target.tagName)){e.preventDefault();if(!e.repeat)player.space()}
  }
  document.body.append(dialog);intro();dialog.showModal()
}
