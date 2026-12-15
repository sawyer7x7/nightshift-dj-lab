import {practiceDemo} from './run-plan.js'
import {$,el,button,group} from './ui.js'
import {rooms} from './engine.js'
import {labelText} from './composition.js'
import {blankPlan,setExamples,saveSet,readSet,maxCuts,makeCut,fullTitle,generated} from './set-model.js'
import {onClock,schedule,countLabel,moveName,suggest,timingLabel} from './set-route.js'
import {parseList,playlistText} from './set-import.js'
import {getSide,attachmentFor,openLocal,measureTempo} from './set-audio.js'
import {SetFollow} from './set-follow.js'
import {setEditor} from './set-editor.js'
import {recordBrowser} from './set-library.js'
import {setOutput} from './set-output.js'
import {setCover,timelinePlot} from './set-graph.js'
import {action,input,choose,label,pick,audioTypes,saveAs,safeName,confirmChange,workerPanel} from './set-tools.js'

export function setDesk({s,context,launch,hardware,notify}){
  const panel=$('setDesk')
  let plan=blankPlan(),library={tracks:[],skipped:0},armed=false,history=[],active=0,tab=0
  let refresh=null
  const message=el('p','','setNotice')
  message.id='setMessage';message.setAttribute('role','status')
  function notice(str,bad=false){message.textContent=str;message.classList.toggle('bad',bad)}
  const fail=e=>notice(e,true)
  const onClose=()=>{if(!panel.open){panel.replaceChildren();refresh=null}}
  panel.addEventListener('close',onClose)
  const record=()=>{history.push({plan:{...plan,tracks:plan.tracks.slice()},active,tab});if(history.length>24)history.shift()}
  function disarm(){
    armed=false;notify()
    if($('setLiveTab'))$('setLiveTab').textContent='Play live ↗'
  }
  function mutation(){
    if(armed){disarm();notice('Plan changed. Choose Play live to use the new version in your next gig.')}
    if($('setUndo'))$('setUndo').disabled=!history.length
  }
  function undo(){
    const prev=history.pop()
    if(!prev)return
    plan=prev.plan;active=prev.active;tab=prev.tab
    mutation();render();notice('Last change undone.')
  }
  function changeSet(next){
    plan=next;active=0;tab=0;history=[];library={tracks:[],skipped:0}
    disarm();render()
  }
  function replace(next){
    if(plan.tracks.length||library.tracks.length||history.length)confirmChange('Replace plan?','This clears your open plan and any attached audio from this tab. Save your plan first to keep it.','Replace',()=>changeSet(next))
    else changeSet(next)
  }
  function open(){
    if(panel.open)return
    if(!plan.tracks.length&&!library.tracks.length&&!history.length){
      const c=context();plan=blankPlan(c.room,c.minutes)
    }
    render();panel.showModal();panel.scrollTop=0
    requestAnimationFrame(()=>refresh?.())
  }
  function add(records){
    if(records.length+plan.tracks.length>maxCuts){fail('A set holds up to '+maxCuts+' tracks.');return}
    record()
    active=plan.tracks.length
    plan.tracks=plan.tracks.concat(records)
    tab=0;mutation();render()
    if(records.length===1&&records[0].title==='Untitled'){$('setTitle').focus();$('setTitle').select()}
  }
  function loadPlan(file){
    workerPanel('Opening set',async()=>readSet(await playlistText(file)),replace,fail)
  }
  function loadList(file){
    workerPanel('Reading titles',async()=>parseList(await playlistText(file),file.name),items=>{
      library=items;render();browse()
    },fail)
  }
  function browse(){recordBrowser(s,plan,library,add,()=>$('setListFile').click())}
  function attachFiles(files,one=false){
    const count=files.length
    if(count>maxCuts){fail('Select up to '+maxCuts+' records at once.');return}
    workerPanel('Reading audio',async(signal,progress)=>{
      const data=plan.tracks.slice(),old=data.length
      let attached=0,added=0,skipped=0,first=-1
      for(const [i,file] of files.entries()){
        signal.throwIfAborted()
        progress((i+1)+' / '+count+'  ·  '+file.name)
        const existing=one?data[active]:attachmentFor(data,file)
        const pos=existing?data.indexOf(existing):data.length
        if(pos>=maxCuts){skipped++;continue}
        try{
          const t=await openLocal(file,existing)
          if(existing&&existing.path&&existing.leaf===t.leaf)t.path=existing.path
          data[pos]=t
          if(first<0)first=pos
          if(pos<old)attached++;else added++
        }catch(e){if(count===1)throw e;skipped++}
      }
      return {data,added,attached,skipped,first}
    },({data,added,attached,skipped,first})=>{
      if(first===-1){fail('No audio added. Check the file format and the remaining slots.');return}
      record();plan.tracks=data;active=first;tab=0
      mutation();render();notice([added&&added+' added',attached&&attached+' attached',skipped&&skipped+' skipped','Use Find BPM on a local track to estimate its tempo.'].filter(Boolean).join(' · '),!!skipped)
    },fail)
  }
  function scan(){
    const t=plan.tracks[active]
    workerPanel('Finding BPM',signal=>measureTempo(t,signal),bpm=>{
      change({bpm,estimate:true},true)
      notice('Estimated '+bpm+' BPM. Listen for half-time or double-time and adjust by ear.')
    },fail)
  }
  function change(fields,draw=false){
    const t=plan.tracks[active]
    const next=makeCut({...t,...fields})
    if(t.file)next.file=t.file
    if(t.path)next.path=t.path
    record();plan.tracks[active]=next;notice('');mutation()
    if(draw)render()
    else refresh?.()
    return schedule(plan).steps[active]
  }
  function chooseTrack(i){
    if(i<0||i>=plan.tracks.length)return
    active=i;notice('');refresh?.(true)
  }
  function move(direction){
    const tracks=plan.tracks
    if(active+direction<0||active+direction>=tracks.length)return
    record()
    const [t]=tracks.splice(active,1);active+=direction;tracks.splice(active,0,t)
    mutation();refresh?.(true)
    notice('Moved '+t.title+' to slot '+(active+1)+'.')
  }
  function drop(){
    record()
    plan.tracks.splice(active,1)
    active=Math.max(0,Math.min(plan.tracks.length-1,active))
    mutation();render();notice('Track removed. Undo brings it back.')
  }
  function sort(){
    const next=suggest(plan)
    if(next.every((t,i)=>t===plan.tracks[i])){
      notice('No better order found for the tempo, key and energy ratings you’ve entered. You can always move tracks by hand.');return
    }
    record()
    active=next.indexOf(plan.tracks[active]);plan.tracks=next
    mutation();refresh?.(true);notice('Reordered for the room’s energy curve, tempo and key. Pinned slots stayed put. Use Undo to compare.')
  }
  function stage(index,again=false){
    setOutput({...context(),s,plan,selected:active,again,tab:index,armed,disarm,launch:selection=>{
      armed=!selection.reference&&!selection.player
      panel.close();launch(plan,selection)
    }})
  }
  function drill(){
    const route=schedule(plan),i=active,move=route.steps[i].move
    if(!move||!i)return
    const a=plan.tracks[i-1],b=plan.tracks[i]
    workerPanel('Preparing both decks',async(signal,progress)=>{
      const files=[]
      for(const t of [a,b]){progress('Preparing '+t.title);files.push(await getSide(t,signal))}
      return files
    },files=>{
      const cut=move.method==='cut',bars=move.bars||8
      const cues=cut?[Math.max(a.cue,move.aCue-bars*240/(a.bpm||120)),b.cue]:[move.aCue,move.bCue]
      hardware({files,bars,cues,bpms:[a.bpm,b.bpm],style:move.method==='stem'?'trade':move.method,stem:move.method==='stem',
        close:()=>panel.close(),apply:cut?null:p=>{
          if(!p.sync||p.blocked||p.trade!==p.bars/2)return 'Keep tempo matching on and use the middle bar to copy this move.'
          if(generated(a)&&p.tempos[0]!==a.bpm||generated(b)&&p.tempos[1]!==b.bpm)return 'Use the original tempo for Nightshift records.'
          if(p.endCues[0]<a.cue+1||p.endCues[0]>(a.length||14400)+.04||p.cues[1]+1>(b.end||b.length))return 'Move the cues inside the selected tracks.'
          const x={...a,bpm:p.tempos[0],end:Math.min(a.length||14400,p.endCues[0])}
          const y={...b,bpm:p.tempos[1],cue:p.cues[1],bars:p.bars,method:move.method==='stem'&&p.style==='trade'?'stem':p.style}
          const test=plan.tracks.slice();test[i-1]=x;test[i]=y
          const result=schedule({...plan,tracks:test}).steps[i].move
          if(result.bars!==p.bars||result.method==='cut')return 'Use a shorter blend or move the cue back. The plan keeps each overlap within half a track.'
          record();plan.tracks=test;mutation();refresh?.(true);notice('Applied both deck cues and the new transition to the plan.')
          return ''
        }
      })
    },fail)
  }
  function welcome(){
    const view=group('setWelcome')
    const cards=group('setCards')
    const pitch=['Seven tracks from disco to melodic house. Try a 32-bar blend, a hook loop and two bass swaps.',
      'Eight tracks in a change of pace. Carry a two-step groove into a 160 to 80 BPM handoff.',
      'Three tracks at a small bar. Learn one swap and a slow blend without committing to a full night.']
    for(const [i,example] of setExamples().entries()){
      const card=action('Example'+i,'',()=>replace(example),'setDemo')
      const route=schedule(example)
      card.append(setCover(i),group('setCopy',el('small',rooms[example.room].name+'  /  '+onClock(route.duration)),el('strong',example.name),el('p',pitch[i]),el('b',i===0?'Start a ten-minute set ↗':'Open plan ↗')))
      cards.append(card)
    }
    const manual=action('Manual','Type a track',()=>add([makeCut()]))
    const onboard=group('setOnboard',el('strong','Bring your own tracks'),
      el('p','In VirtualDJ, right-click a list and choose Export. Use Text → CSV for track details or Playlist Only → M3U for file references. Attach the actual audio to rehearse.'),
      group('setRow',action('Import','Import playlist',()=>$('setListFile').click(),'setAccent'),
        action('Audio','Add audio',()=>$('setFiles').click()),action('Browse','Browse records',browse),manual))
    const mini=action('MiniPlan','Try a short set ↗',()=>replace(practiceDemo()),'setAccent')
    view.append(group('setBar',el('p','Choose a plan, mix it here or take your cues to VirtualDJ.'),mini),cards,onboard)
    return view
  }
  function work(){
    const fields=group('setPlanTop')
    const name=input('Name',plan.name,54)
    name.onchange=()=>{record();plan.name=name.value=labelText(name.value,54)||'After dark';mutation()}
    const venue=choose('Room',rooms.map((r,i)=>[i,r.name]),plan.room)
    const slot=choose('Length',[10,30,60].map(n=>[n,n+' min']),plan.minutes)
    const total=el('b','','setTotal'),remaining=el('span','','setRemaining')
    const caption=group('setTimer',total,remaining)
    fields.append(label('Plan',name),label('Venue',venue),label('Slot',slot),caption,action('HandsTab','Play here',()=>stage(3),'setAccent'),action('ListenTab','Listen',()=>stage(0),'setAccent'),action('LiveTab',armed?'Following ✓':'Play live ↗',()=>stage(1),'primary'))
    const graph=el('canvas','','setGraph'),target=el('small'),advice=el('small')
    graph.id='setTimeline'
    const curve=group('setCurve',graph,group('setBar',target,advice))
    const left=group('setOrder'),rows=group('setRows')
    rows.id='setOrder';rows.setAttribute('aria-label','Track order')
    const right=group('setEdit')
    const addTrack=action('Browse','Add tracks',browse,'setAccent')
    const audio=action('Audio','Audio',()=>$('setFiles').click())
    const manual=action('Manual','Type',()=>add([makeCut()]))
    const list=action('Import','Playlist',()=>$('setListFile').click())
    const optimize=action('Suggest','Suggest order',sort)
    optimize.title='Try to match the room, BPM and key. Pinned slots stay put.'
    left.append(group('setBar',group('setRow',addTrack,audio,list,manual),optimize),rows)
    const view=group('setWork',fields,curve,group('setGrid',left,right))
    let current=null
    graph.onclick=e=>{
      const i=graph.areas?.findIndex(p=>e.offsetX>=p.x&&e.offsetX<p.end)
      if(i>=0)chooseTrack(i)
    }
    function draw(edit=false){
      current=schedule(plan)
      total.textContent=(current.estimated?'≈ ':'')+onClock(current.duration)
      remaining.textContent=timingLabel(current.remaining)
      remaining.classList.toggle('bad',current.remaining<-.5)
      target.textContent='– –  '+rooms[plan.room].name+' · '+rooms[plan.room].target.map(t=>Math.round(t*100)+'%').join(' → ')
      advice.textContent=current.estimated?current.estimated+' lengths estimated at 4 min':countLabel(plan.tracks.length)+' · Energy ratings / 10'
      timelinePlot(graph,current,plan,active)
      const offset=rows.scrollTop
      while(rows.children.length>current.steps.length)rows.lastChild.remove()
      for(const step of current.steps){
        const {i,cut:t,move:m,at}=step
        const b=rows.children[i]||button('',()=>chooseTrack(i),'setCut')
        b.setAttribute('aria-pressed',String(active===i))
        b.setAttribute('aria-label',(i+1)+' · '+fullTitle(t)+' · '+onClock(at))
        const id=el('b',String(1+i).padStart(2,'0')+(t.pin?' •':''))
        const label=group('',el('strong',t.title),el('small',moveName(m)))
        const bpm=group('',el('span',(t.estimate?'≈':'')+(t.bpm||'—')),el('small',t.key||'Key ?'))
        const power=el('span',t.energy||'–','setPower')
        if(t.energy)power.style.setProperty('--level',t.energy*10+'%')
        power.title='Energy '+(t.energy||'unknown')+' · Target near '+Math.round(step.target)
        b.title=fullTitle(t)+(t.file?' · Audio attached':generated(t)?' · Nightshift original':' · Planning only')
        b.replaceChildren(id,el('time',onClock(at)),label,bpm,power)
        if(!b.parentNode)rows.append(b)
      }
      rows.scrollTop=offset
      const count=plan.tracks.length
      addTrack.disabled=manual.disabled=list.disabled=count>=maxCuts
      optimize.disabled=count<2||plan.tracks.filter(t=>!t.pin).length<2
      if($('setLiveTab'))$('setLiveTab').textContent=armed?'Following ✓':'Play live ↗'
      if(edit){
        const item={...current.steps[active],hasNext:active<count-1}
        right.replaceChildren(setEditor({item,prev:current.steps[active-1],tab,change,drill,notice,move,drop,attach:()=>$('setLinkFile').click(),estimate:scan,selectTab:i=>{tab=i;draw(true)}}))
        right.scrollTop=0
        requestAnimationFrame(()=>{
          const row=rows.children[active]
          if(!row)return
          const y=row.getBoundingClientRect().top-rows.getBoundingClientRect().top
          if(y<0)rows.scrollTop+=y
          else if(y+row.offsetHeight>rows.clientHeight)rows.scrollTop+=y+row.offsetHeight-rows.clientHeight
        })
      }
    }
    venue.onchange=slot.onchange=()=>{
      record();plan.room=+venue.value;plan.minutes=+slot.value;mutation();draw()
      notice(rooms[plan.room].brief)
    }
    refresh=draw;draw(true)
    return view
  }
  function render(){
    const old=panel.scrollTop
    notice('');refresh=null
    const close=action('Close','×',()=>panel.close(),'labClose')
    close.setAttribute('aria-label','Close set builder')
    const clear=action('Clear','New',()=>replace(blankPlan(plan.room,plan.minutes)))
    const project=action('Load','Open plan',()=>$('setProjectFile').click())
    const save=action('Save','Save plan ↓',()=>saveAs(safeName(plan.name)+'.nightshift-set.json',saveSet(plan)))
    const output=action('Export','Export ↗',()=>stage(2))
    const back=action('Undo','Undo',undo)
    back.disabled=!history.length
    const activeSet=plan.tracks.length>0
    clear.hidden=!activeSet&&!history.length&&!library.tracks.length
    back.hidden=!activeSet&&!history.length
    save.hidden=output.hidden=!activeSet
    const header=group('setTop',group('',el('div','Cue Lab  /  Booth tools','caption'),el('h2','Set builder')),group('setRow',back,clear,project,save,output),close)
    const files=group('',pick('ProjectFile','.nightshift-set.json,.json',loadPlan),
      pick('ListFile','.m3u,.m3u8,.csv,.tsv,.txt',loadList),pick('Files',audioTypes,files=>attachFiles(files),true),pick('LinkFile',audioTypes,f=>attachFiles([f],true)))
    files.hidden=true
    const copy=el('small','This tab keeps the open plan. Save it before reloading. New clears files and undo history. No library changes or uploads.','setPrivacy')
    panel.replaceChildren(header,files,activeSet?work():welcome(),message,copy)
    panel.scrollTop=old;requestAnimationFrame(()=>refresh?.())
  }
  window.addEventListener('resize',()=>{if(panel.open)refresh?.()})
  function ready(id,src){
    return armed&&plan.room===id&&['window','live','file'].includes(src)
  }
  function follow(id,src,example=false){
    if(!example&&!ready(id,src))return null
    armed=false
    return new SetFollow(plan,example)
  }
  function openAt(index,again=false){
    if(Number.isInteger(index)&&plan.tracks[index]){active=index;tab=index?1:0}
    open()
    if(again&&panel.open)stage(3,again)
  }
  return {open,ready,follow,openAt}
}
