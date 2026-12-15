import {$,el,button,group} from './ui.js'
import {alignedLevels,excerpt,listenOrder,parseCue,prompts,timecode} from './compare-model.js'
import {cutSource,localSong,comparePlayer} from './compare-player.js'
import {byLesson} from './lessons.js'

const caption=t=>el('small',t,'tapeLabel')
function select(title,options){
  const n=el('select');n.setAttribute('aria-label',title)
  for(const [value,label] of options)n.add(new Option(label,value))
  return n
}
function describe(src,at){
  return timecode(src?.clip?src.clip.t:at)
}
function draw(canvas,item,ratio,hide){
  const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas
  ctx.clearRect(0,0,w,h)
  ctx.fillStyle='#0c0b17';ctx.fillRect(0,0,w,h)
  const v=hide?null:item?.bars
  const n=v?.length||120
  for(let j=0;j<n;j++){
    const x=j*w/n
    const h2=v?Math.min(h*.45,h*(.014+.47*(v[j]**.64))):h*.035
    ctx.fillStyle=j/n<ratio?'#d6ff6d':hide?'#4a4765':'#7dabc3'
    ctx.fillRect(x,h*.5-h2,Math.max(1,w/n-1),h2*2)
  }
  if(!hide&&item){
    ctx.fillStyle='#ff78b8'
    ctx.fillRect(Math.min(w-3,item.region.fraction*w),0,3,h)
  }
  if(ratio>0){
    ctx.fillStyle='#fff';ctx.fillRect(Math.min(w-3,w*ratio),0,3,h)
  }
}

export async function compareMixes({file,moments=[],chosen,skill='bass',markers=[],note,exit}={}){
  const dialog=$('compare')
  if(dialog.open)return
  const slots=[0,1].map((_,i)=>({source:null,at:markers[i]??0,request:0})),sources=[]
  let closed=false,revision=0,playing=-1,blind=false,order=[0,1],clips=[],loop=false,ready=false
  const heard=new Set(),cards=[]
  const close=button('×',()=>dialog.close(),'labClose')
  close.setAttribute('aria-label','Close comparison')
  const title=group('labHeader',group('',caption('Cue Lab  /  Critical listening'),el('h2','Compare mixes')),close)
  const focus=select('Listening focus',Object.keys(prompts).map(id=>[id,byLesson[id].tag]))
  focus.value=Object.hasOwn(prompts,skill)?skill:'bass'
  const ask=el('strong'),tip=el('p')
  const task=group('abQuestion',focus,group('',ask,tip))
  const duration=select('Listen for',[[6,'6 seconds'],[12,'12 seconds'],[24,'24 seconds'],[48,'48 seconds'],['b4','4 bars'],['b8','8 bars'],['b16','16 bars']])
  duration.value='12'
  const bpm=el('input');bpm.type='number';bpm.min=45;bpm.max=220;bpm.value=120
  bpm.setAttribute('aria-label','Tempo in BPM for four-beat bars')
  const rate=group('abRate',bpm,el('small','BPM · 4/4'))
  const loopButton=button('Loop',()=>{loop=!loop;loopButton.setAttribute('aria-pressed',String(loop))})
  loopButton.setAttribute('aria-pressed','false')
  const volume=el('input');volume.type='range';volume.min=0;volume.max=100;volume.value=$('volume').value
  volume.setAttribute('aria-label','Nightshift playback volume')
  const volLabel=el('small',volume.value+'%')
  const vol=group('abVol',el('small','Vol'),volume,volLabel)
  const gainValue=()=>Math.pow(+volume.value/100,1.5)
  volume.oninput=()=>{
    $('volume').value=volume.value;$('volume').dispatchEvent(new Event('input'))
    volLabel.textContent=volume.value+'%'
    player.level(gainValue())
  }
  const match=el('input');match.type='checkbox';match.checked=true
  const amount=el('span')
  const volumeChoice=el('label','','abMatch');volumeChoice.append(match,el('b','Match RMS'),amount)
  const grid=group('abGrid')
  const message=el('div','','abStatus');message.setAttribute('role','status')
  const player=comparePlayer({tick,ended,problem:text=>{stop();message.textContent=text}})
  const blindButton=button('Blind test ↗',()=>blind?reveal(-1):conceal(),'primary')
  blindButton.id='shuffleCuts'
  const answer=group('abResult'),choice=group('abChoices')
  const actions=group('abControls',duration,rate,loopButton,vol)
  const compareNote=el('small','A and B play each excerpt from its start. Space stops. The pink line marks your cue. Files stay on this device.','abInfo')
  function updateQuestion(){
    const [q,t]=prompts[focus.value]
    ask.textContent=q;tip.textContent=t
    answer.replaceChildren()
  }
  focus.onchange=updateQuestion
  const levels=()=>alignedLevels(clips[0]?.rms,clips[1]?.rms)
  function refreshLevels(){
    const ratio=levels()
    const n=ratio?Math.abs(20*Math.log10(Math.min(...ratio))):0
    match.disabled=!ratio||blind
    amount.textContent=blind?match.checked&&ratio?'On':'Off':
      !slots.every(q=>q.source)?'Only the louder passage is reduced.':
      !ratio?clips.every(c=>c?.rms!=null)?'A passage is too quiet to match.':'Play both to the end to estimate levels.':
      !match.checked?'Original playback levels.':n<.15?'Similar levels already.':
      (ratio[0]<1?'A':'B')+' reduced by '+n.toFixed(1)+' dB · approximate'
  }
  match.onchange=()=>{stop();refreshLevels()}
  function seconds(){
    const v=duration.value
    return v.startsWith('b')?Math.min(48,240*Number(v.slice(1))/Math.max(45,Math.min(220,+bpm.value||120))):+v
  }
  function setPlayLabels(){
    for(const [i,c] of cards.entries()){
      const name=(blind?'XY':'AB')[i]
      c.play.textContent=(playing===i?'■  Stop ':'▶  Play ')+name
      c.play.setAttribute('aria-pressed',String(playing===i))
      c.play.disabled=!ready||!clips[order[i]]
      c.header.textContent=name
      c.card.classList.toggle('abActive',playing===i)
    }
  }
  function stop(){
    playing=-1;player.stop()
    setPlayLabels()
  }
  function paint(){
    for(const [i,c] of cards.entries()){
      const item=clips[order[i]]
      draw(c.wave,item,0,blind)
      c.result.textContent=!item?'Pick a file or replay':blind?'Listen before you decide':
        item.region.length.toFixed(1)+'s'+(item.rms==null?'  ·  waveform builds on play':item.rms>0?'  ·  '+(20*Math.log10(item.rms)).toFixed(1)+' dBFS RMS':'  ·  quiet')
      c.sourceControls.hidden=c.choose.hidden=blind
    }
    refreshLevels();setPlayLabels()
  }
  function read(){
    for(const [i,c] of cards.entries()){
      const slot=slots[i],src=slot.source
      c.cue.value=describe(src,slot.at)
      c.cue.disabled=!src||!!src.clip
      c.seek.disabled=c.cue.disabled
      c.seek.max=src?.duration||1;c.seek.value=slot.at
      c.source.replaceChildren(new Option('Choose an excerpt',''))
      for(const [j,o] of sources.entries())c.source.add(new Option(o.name,j))
      c.source.value=src?String(sources.indexOf(src)):''
      c.source.hidden=!sources.length
      const list=src?.cues||[]
      c.list.replaceChildren(new Option('Jump to a marker',''))
      for(const q of list)c.list.add(new Option(timecode(q.t)+'  ·  '+q.title,q.t))
      c.list.hidden=!src||!list.length||!!src.clip
      c.name.textContent=src?src.clip?'Temporary mono clip':timecode(src.duration)+'  ·  Local file':markers.length?'Select your recording to use the saved marker.':'Choose any set recording.'
      c.name.title=src?.name||''
    }
  }
  async function prepare(){
    if(closed)return
    stop()
    answer.replaceChildren();heard.clear()
    const token=++revision
    ready=false;clips=[];blindButton.disabled=true
    read();paint()
    const cuts=excerpt(slots,seconds())
    message.textContent=cuts.some(Boolean)?'Loading excerpts…':'Pick a recording to start. You can compare two times in one file or use two different sets.'
    try{
      const result=await Promise.all(slots.map((slot,i)=>cutSource(slot.source,cuts[i])))
      if(closed||token!==revision)return
      clips=result;ready=true
      blindButton.disabled=!clips.every(Boolean)
      if(clips.every(Boolean)){
        const equal=slots[0].source===slots[1].source&&Math.abs(cuts[0].start-cuts[1].start)<.02
        message.textContent=equal?'Both excerpts start at the same point. Move a cue or choose another file.':
          'Both excerpts play for '+cuts[0].length.toFixed(1)+'s.'+(cuts[0].length<seconds()-.02?' Limited by the shorter recording.':'')+' Try listening without seeing the labels.'
        blindButton.disabled=equal
      }else if(cuts.some(Boolean))message.textContent='Add one more passage to compare.'
      paint()
    }catch(e){if(!closed&&token===revision)message.textContent=e.message}
  }
  function played(i){
    heard.add(i)
    if(blind)for(const btn of choice.children)btn.disabled=heard.size!==2
  }
  function tick(i,elapsed,length){
    if(playing!==i||closed)return
    const c=cards[i],item=clips[order[i]]
    if(elapsed>=Math.min(1.65,length*.8))played(i)
    draw(c.wave,item,elapsed/length,blind)
    c.result.textContent=elapsed.toFixed(1)+'  /  '+length.toFixed(1)+'s'
  }
  function ended(i){
    if(closed||i!==playing)return
    played(i);playing=-1;paint()
    if(loop)start(i)
  }
  function start(i){
    if(!ready||!clips[order[i]]||closed)return
    if(i===playing){stop();paint();return}
    stop();paint()
    if(!gainValue()){message.textContent='Raise Vol to hear this excerpt.';return}
    if(blind)message.textContent='Pick the version you prefer after you have heard both.'
    playing=i;setPlayLabels()
    const j=order[i],g=match.checked?levels()?.[j]??1:1
    player.play(clips[j],i,g,gainValue())
  }
  function changeBlind(value){
    stop();blind=value
    focus.disabled=duration.disabled=bpm.disabled=value
    dialog.classList.toggle('listeningBlind',value)
    blindButton.textContent=blind?'Reveal both':'Blind test ↗'
    order=listenOrder(value)
    heard.clear();paint()
    choice.hidden=!value
    for(const btn of choice.children)btn.disabled=true
  }
  function conceal(){
    if(!ready||!clips.every(Boolean)||blindButton.disabled)return
    changeBlind(true);answer.replaceChildren()
    compareNote.textContent='X and Y play the shuffled passages. Space stops. You can reveal both without making a choice.'
    message.textContent='Listen to X and Y, then pick what works for this transition.'
  }
  function reveal(i){
    if(!blind||i!==-1&&heard.size!==2)return
    const chosen=i===-1?'':('AB'[order[i]]),mapping='X was '+'AB'[order[0]]+'   /   Y was '+'AB'[order[1]]
    changeBlind(false)
    answer.replaceChildren(caption(mapping),el('strong',chosen?'You picked '+chosen+' at '+describe(slots['AB'.indexOf(chosen)].source,slots['AB'.indexOf(chosen)].at):'Trust your ears'),
      el('p',prompts[focus.value][1]))
    message.textContent='It’s your call. Change the listening focus and try again.'
    compareNote.textContent='A and B restart the selected clips. Space stops. Files stay on this device.'
    if(note){
      const n=el('textarea')
      n.maxLength=220;n.rows=2;n.placeholder='What made the difference? What will you try next?'
      n.setAttribute('aria-label','Private listening note')
      const save=button('Add to mix journal',()=>{
        if(!n.value.trim()){n.focus();return}
        const result=note(n.value.trim())
        status.textContent=result===true?'Added to the selected take.':result
        if(result===true){save.disabled=true;n.disabled=true}
      })
      const status=el('small')
      answer.append(n,group('labRow',save,status))
    }
  }
  function makeCard(i){
    const id='AB'[i],slot=slots[i]
    const header=el('strong',id,'abLetter')
    const pick=el('input');pick.type='file';pick.accept='audio/*';pick.hidden=true
    pick.id='loadCut'+id
    const source=select('Source '+id,[]),list=select('Jump to a marker for '+id,[])
    const choose=button('Open file…',()=>{pick.value='';pick.click()},'loadCut')
    const name=el('small','','abSourceName')
    const cue=el('input');cue.type='text';cue.className='cutTime'
    cue.setAttribute('aria-label','Cue '+id+' time in minutes and seconds')
    cue.title='Minutes and seconds, e.g. 12:34.5'
    const seek=el('input');seek.type='range';seek.min=0;seek.max=1;seek.step='.01'
    seek.setAttribute('aria-label','Move cue '+id)
    const controls=group('abSources',pick,source,name,list,group('abSeek',el('small','Cue'),cue,seek))
    const result=el('small','','abReading')
    const wave=el('canvas');wave.width=750;wave.height=116
    const play=button('',()=>start(i),'abPlay')
    const card=group('abCard',group('abTop',header,choose,play),controls,wave,result)
    grid.append(card)
    cards.push({header,card,name,play,source,list,seek,cue,wave,choose,result,sourceControls:controls})
    function change(t){
      if(!slot.source)return
      slot.at=Math.max(0,Math.min(slot.source.duration,t))
      prepare()
    }
    list.onchange=()=>{if(list.value!=='')change(+list.value)}
    cue.onchange=()=>{
      const t=parseCue(cue.value)
      if(t==null){message.textContent='Enter a time such as 2:34.5 or a number of seconds.';read();return}
      change(t)
    }
    cue.onkeydown=e=>{if(e.key==='Enter')cue.blur()}
    seek.oninput=()=>{cue.value=timecode(+seek.value)}
    seek.onchange=()=>change(+seek.value)
    source.onchange=()=>{
      slot.request++
      const src=source.value===''?null:sources[+source.value]
      slot.source=src
      change(src?.clip?.lead??(markers[i]??slot.at))
      if(!src)prepare()
    }
    pick.onchange=async()=>{
      const f=pick.files?.[0]
      if(!f||closed)return
      stop();message.textContent='Reading recording…'
      const request=++slot.request
      choose.disabled=true
      try{
        const src=await localSong(f)
        if(closed||slot.request!==request)return
        // A new file from a previous journal entry can share its markers.
        src.cues=markers.map((t,j)=>({t,title:'Marker '+(j+1)})).filter(q=>q.t<=src.duration)
        const empty=slots.every(s=>!s.source)
        sources.push(src);slot.source=src
        slot.at=Math.min(src.duration,markers[i]??(empty?src.duration*(i?.7:.3):slots[1-i].at))
        if(empty){
          const other=slots[1-i]
          other.source=src;other.at=Math.min(src.duration,markers[1-i]??src.duration*(i?.3:.7))
        }
        await prepare()
      }catch(e){if(!closed&&slot.request===request)message.textContent=e.message}
      finally{choose.disabled=false;pick.value=''}
    }
  }
  for(const i of [0,1]){
    makeCard(i)
    choice.append(button('I prefer '+'XY'[i],()=>reveal(i)))
  }
  choice.hidden=true
  duration.onchange=()=>{rate.hidden=!duration.value.startsWith('b');prepare()}
  rate.hidden=true
  bpm.onchange=()=>{bpm.value=Math.max(45,Math.min(220,+bpm.value||120));prepare()}
  updateQuestion()
  const privacy=el('small','Match RMS reduces the louder passage by average signal level. Different timbres can still sound louder. Only notes you choose to save enter your journal.','abInfo')
  dialog.replaceChildren(title,task,grid,actions,volumeChoice,group('abCommands',message,blindButton),choice,answer,compareNote,privacy)
  dialog.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||['SELECT','TEXTAREA','INPUT'].includes(e.target.tagName))return
    const index=(blind?'xy':'ab').indexOf(e.key.toLowerCase())
    if(index>=0){e.preventDefault();start(index)}
    if(e.code==='Space'&&playing!==-1){e.preventDefault();stop();paint()}
  }
  dialog.onclose=()=>{
    closed=true;revision++;player.close()
    for(const slot of slots)slot.source=null
    clips=[];sources.length=0
    dialog.replaceChildren();dialog.classList.remove('listeningBlind')
    dialog.onclose=dialog.onkeydown=null
    exit?.()
  }
  dialog.showModal();dialog.scrollTop=0
  await prepare()
  if(file){
    const token=revision
    try{
      const src=await localSong(file)
      if(closed||revision!==token)return
      src.cues=moments.map(m=>({t:m.t,title:m.title||'Cue'}))
      sources.push(src)
      for(const q of slots)q.source=src
      const p=chosen?.t??markers[0]??moments[0]?.t??src.duration*.3
      slots[0].at=Math.min(src.duration,p)
      slots[1].at=Math.min(src.duration,(!chosen?markers[1]:null)??moments.find(m=>Math.abs(m.t-p)>5)?.t??src.duration*(p/src.duration<.5?.75:.25))
      await prepare()
    }catch(e){if(!closed)message.textContent=e.message}
  }else{
    for(const m of moments){
      const clip=m.audio
      if(clip)sources.push({name:timecode(clip.t)+' · '+clip.title,duration:clip.length/clip.rate,clip})
    }
    if(sources.length){
      const first=sources.find(src=>src.clip===chosen?.audio)||sources[0]
      const second=sources.find(src=>src!==first&&Math.abs(src.clip.t-first.clip.t)>3)||sources.find(src=>src!==first)
      for(const [i,src] of [first,second].entries())if(src)Object.assign(slots[i],{source:src,at:src.clip.lead})
      await prepare()
    }
  }
}
