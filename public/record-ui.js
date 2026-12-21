import {$,el,button,group,icon} from './ui.js'
import {cutId,blocks,keyText,genres,showTime,labelText,demoError,sourceTrack} from './composition.js'
import {editHistory,previewSection,nextTitle,fillMissing} from './draft-tools.js'
import {recordById,recordStage,cutDemo,recordLimit,updateArtwork} from './label.js'
import {songFiles} from './record-transfer.js'
import {drawCover,recordCover} from './record-art.js'
import {cuttingRoom} from './single-audio.js'
import {caption,choose,hookEditor,arrangementEditor,createEditor} from './record-matrix.js'
import {deliver,shelf,exportPage} from './record-shelf.js'
import {chooseTrack} from './record-library.js'

const names=['Fine tune','','Remix','Shelf','Files','Sleeve']
const playing={hook:'Loop hook',section:'Loop 8 bars',all:'Full track'}
export function recordDesk({s,save,setGain,refresh,play,mix,video}){
  const dialog=$('recordsDesk')
  const mark=message=>{
    if(!stamp)return
    stamp.textContent=message||''
    stamp.classList.toggle('important',!!message)
  }
  let tab=0,artwork=false,id='',section=2,art,display,mode,info,stamp,sectionSelect,issue,playButtons
  let worker=null,packing=false,repaint=false,saveTimer=0,last=null
  let edits,paintChoices,half=0
  const resetHistory=()=>{
    edits=editHistory(s.label.draft,s.label.videos.draft)
    half=0
  }
  function enableHistory(){
    if($('rdUndo'))$('rdUndo').disabled=!edits.canUndo
    if($('rdRedo'))$('rdRedo').disabled=!edits.canRedo
  }
  function saveDraft(){
    edits.remember(s.label.draft,s.label.videos.draft)
    enableHistory();save()
  }
  function stepBack(redo){
    flush()
    const state=edits.step(redo)
    if(!state)return
    s.label.draft=state.draft
    if(state.shots)s.label.videos.draft=state.shots
    else delete s.label.videos.draft
    if(!sourceTrack(state.draft))half=0
    change(redo?'Redone.':'Undone.')
  }
  const read=()=>recordById(s,id)||s.label.draft
  const full=()=>id?read():{...read(),artist:s.name}
  // Audition only. Saving, exporting and history always use the edited draft.
  let reference=null
  const sound=cuttingRoom(()=>reference||read(),()=>+$('volume').value/100,move,mark)
  function setReference(base=null){
    reference=base
    const b=$('rdCompare')
    if(!b)return
    b.setAttribute('aria-pressed',String(!!reference))
    b.textContent=reference?'Hear edit':'Hear base'
  }
  function compare(base){
    flush()
    setReference(reference?null:base)
    // The player reads the next step on its own clock, even in Full track.
    if(!sound.current)sound.play('section',section)
    mark(+$('volume').value?(reference?'Base':'Edit')+' · '+read().bpm+' BPM':'Sound muted · Raise Sound to compare.')
  }
  const changedDesign=(song,r)=>r.title!==labelText(song.title)||r.shape!==song.shape||r.palette!==song.palette
  function updateCover(){
    const r=full()
    drawCover(art.getContext('2d'),art.width,art.height,r)
    art.setAttribute('aria-label',(r.title||'Untitled')+' record cover')
    paintChoices?.()
    info.textContent=r.bpm+' BPM · '+keyText(r.key)
    if(issue){
      const already=recordById(s,cutId(r))
      const error=demoError(r)
      issue.textContent=already?!already.issue&&changedDesign(r,already)?'Update sleeve':'View on shelf ↗':'Save to shelf ↗'
      issue.title=error||(already?issue.textContent:'Save this arrangement for your gigs')
      const instant=$('rdInstant')
      if(instant){
        const revised=already&&changedDesign(r,already)
        instant.hidden=!!error||!!(revised&&already.issue)
        instant.textContent=revised?'Update & mix ↗':already?'Mix now ↗':'Save & mix ↗'
      }
      if($('rdRepair')){
        $('rdRepair').hidden=!error
        $('rdRepair').title=error
      }
    }
  }
  function changed(){
    updateCover();mark('')
  }
  function flush(){
    if(!saveTimer)return
    clearTimeout(saveTimer);saveTimer=0
    s.label.draft.title=labelText(s.label.draft.title)
    saveDraft()
  }
  function cleanup(){
    flush()
    reference=null
    sound.close();worker?.terminate();worker=null;packing=false
    if(repaint){repaint=false;refresh()}
  }
  new MutationObserver(()=>{if(!dialog.open)cleanup()}).observe(dialog,{attributes:true,attributeFilter:['open']})
  function move(pos){
    if(!pos&&reference){setReference();mark('')}
    if(!display)return
    display.textContent=pos?(pos.mode==='hook'?'Hook':blocks[pos.section]+' · Bar '+pos.bar)+' / '+(1+Math.floor(pos.step/4))+' · '+showTime(pos.time):'Ready · '+showTime(256*60/read().bpm)
    if(mode!==pos?.mode||!last){
      for(const [key,b] of Object.entries(playButtons))b.setAttribute('aria-pressed',String(pos?.mode===key))
      $('rdStop').disabled=!pos
    }
    const toggle=(attr,n,value)=>{
      if(n!=null)for(const cell of dialog.querySelectorAll('['+attr+'="'+n+'"]'))cell.classList.toggle('sounding',value)
    }
    const col=p=>p?((p.bar-1)*16+p.step)%read().riff.length:null
    if(col(last)!==col(pos)){
      toggle('data-note-col',col(last),false);toggle('data-note-col',col(pos),true)
    }
    if(last?.section!==pos?.section){
      toggle('data-part-col',last?.section,false);toggle('data-part-col',pos?.section,true)
    }
    mode=pos?.mode;last=pos
    const active=dialog.querySelector('.rdGrooves [aria-pressed="true"]')
    if(active)active.querySelector('.rdPreset span').textContent=pos?.mode==='section'&&pos.section===previewSection(read())?'■':'▶'
  }
  function audition(key){
    flush()
    if(reference){setReference();mark('')}
    if(sound.current?.mode===key){sound.stop();return}
    sound.play(key,key==='hook'?0:section)
  }
  function pick(index){
    if(reference){setReference();mark('')}
    section=index;sectionSelect.value=index
    for(const cell of dialog.querySelectorAll('.rdBlock'))cell.setAttribute('aria-pressed',String(+cell.dataset.partCol===index))
    sound.play('section',section)
  }
  function previewGroove(){
    flush()
    if(reference){setReference();mark('');return}
    section=previewSection(read())
    if(sound.current?.mode==='section'&&sound.current.section===section){sound.stop();return}
    pick(section)
    mark(+$('volume').value?'':'Sound is muted. Raise the slider to hear your groove.')
  }
  function applyEdit({song,section:index,hint},focus){
    flush()
    reference=null
    s.label.draft=song
    const continuous=sound.switchLoop(index)
    if(!continuous)sound.stop()
    section=index;saveDraft();redraw()
    $(focus)?.focus({preventScroll:true})
    if(!continuous)pick(section)
    mark(+$('volume').value?hint:'Sound is muted. Raise the slider to hear the edit.')
  }
  function browse(starters){
    flush();sound.stop()
    chooseTrack({dialog,s,starters,gain:()=>+$('volume').value/100,use(song){
      // Capture external changes, including a video made since our last edit.
      edits.remember(s.label.draft,s.label.videos.draft)
      delete s.label.videos.draft
      half=0
      applyEdit({song,section:previewSection(song)},'rdStyle'+song.genre)
      if(+$('volume').value)mark('Editing a copy · Undo restores the previous draft.')
    }})
  }
  function go(code,venue,booked,source){
    s.label.selected=code;save();repaint=false
    dialog.close();play(venue,booked,source)
  }
  function select(i,code=''){
    flush()
    reference=null
    artwork=i===5
    if(artwork)i=2
    const before=read()
    tab=i;id=i===3?(recordById(s,code)?.id||recordById(s,s.label.selected)?.id||s.label.items[0]?.id||''):i===4?code:''
    if(before!==read()){sound.stop();section=previewSection(read())}
    redraw();dialog.scrollTop=0
  }
  const chooseDraft=detail=>{resetHistory();section=previewSection(s.label.draft);select(2);mark(detail)}
  const openRecord=code=>select(3,code)
  function change(message=''){
    reference=null
    const focus=document.activeElement?.id
    const live=sound.current
    if(live)sound.stop(false)
    saveDraft();redraw();mark(message)
    if(focus&&$(focus))$(focus).focus({preventScroll:true})
    if(live)sound.play(live.mode,live.section)
  }
  function print(now=false){
    flush()
    const finish=code=>{
      if(now){go(code,s.unlocked,false,'club');return}
      openRecord(code)
    }
    const already=recordById(s,cutId(s.label.draft))
    if(already){
      if(changedDesign(s.label.draft,already)){
        if(already.issue){openRecord(already.id);mark('Released sleeves are locked. Choose Remix to make a new version.');return}
        if(!updateArtwork(s)){mark('Name the record before updating its sleeve.');return}
        save();repaint=true
      }
      finish(already.id);return
    }
    const result=cutDemo(s)
    if(result.error){mark(result.error);return}
    save();repaint=true;finish(result.record.id)
    if(!now)mark('Saved to your shelf · Choose Free play to try the mix.')
  }
  function stopPrint(message='ZIP cancelled.'){
    worker?.terminate();worker=null;packing=false
    if(!dialog.open)return
    if(tab===4)redraw()
    mark(message)
  }
  function startPrint(song,option){
    if(worker)return
    if(!song.parts.some(mask=>mask)){mark('Switch on a part before exporting.');return}
    let job
    try{
      job=worker=new Worker('./single-worker.js',{type:'module'})
      packing=option===-1
      const done=message=>{if(worker===job)stopPrint(message)}
      job.onerror=()=>done('Print failed. Check available memory or try one file at a time.')
      job.onmessage=({data})=>{
        if(job!==worker)return
        if(data.progress){mark(song.title+' · '+data.progress+' · Keep Records open.');return}
        if(data.error){done(data.error);return}
        deliver(data.blob||new Blob([data.data],{type:'audio/wav'}),data.file)
        done('Ready · '+data.file)
      }
      redraw()
      mark('Printing locally. Keep Records open until the download starts.')
      if(packing){
        const cover=recordCover(song,1800)
        cover.toBlob(async image=>{
          if(job!==worker)return
          try{
            const data=await image.arrayBuffer()
            if(job===worker)job.postMessage({song,pack:true,cover:data,shots:s.label.videos?.[song.id||'draft']},[data])
          }catch{done('Could not prepare the cover for this pack.')}
        },'image/png')
      }else job.postMessage({song,option})
    }catch{stopPrint('Print unavailable in this browser.')}
  }
  function importDraft(song,shots){
    flush();sound.stop()
    if(shots)s.label.videos.draft=shots
    else delete s.label.videos.draft
    s.label.draft=song;save();section=2
    chooseDraft('Song opened. Your demos are still on the shelf.')
  }
  function redraw(){
    const old=last
    last=null
    paintChoices=null
    const r=full()
    const close=button('×',()=>dialog.close(),'rdClose')
    close.setAttribute('aria-label','Close Records')
    const range=el('input');range.type='range';range.min=0;range.max=100;range.value=$('volume').value;range.id='rdGain'
    const level=el('output',range.value+'%')
    range.oninput=()=>{setGain(+range.value);level.textContent=range.value+'%'}
    const volume=el('label','','rdVolume');volume.append('Sound',range,level)
    const movie=button('Video ↗',()=>{
      if(worker)return
      flush();sound.stop()
      video(full(),id||'draft')
      if(!id)$('musicFilm').addEventListener('close',()=>{
        if(dialog.open){edits.remember(s.label.draft,s.label.videos.draft);enableHistory()}
      },{once:true})
    })
    movie.id='rdVideo';movie.disabled=!!worker
    movie.title='Direct a music video for this track'
    const top=group('rdHeader',icon('vinyl'),el('h2','Records'),caption('Bedroom studio'),volume,movie,close)
    art=el('canvas');art.width=art.height=660;art.setAttribute('role','img');art.setAttribute('aria-label','Record cover')
    const center=group('rdArt',art)
    if(tab<3&&!artwork){
      const cover=button('',()=>select(5),'rdCoverLink')
      cover.title='Design sleeve';cover.setAttribute('aria-label',cover.title)
      cover.append(art);center.replaceChildren(cover)
    }
    info=el('div','','rdMeta')
    const title=el('label','','rdName')
    title.append(caption(id?'On the shelf · '+r.artist:'Track name'))
    if(!id&&tab!==3){
      const nameInput=el('input');nameInput.id='rdTitle';nameInput.value=r.title;nameInput.maxLength=28;nameInput.placeholder='Name this track'
      nameInput.oninput=e=>{
        s.label.draft.title=e.target.value;changed()
        clearTimeout(saveTimer)
        saveTimer=setTimeout(flush,280)
      }
      nameInput.onchange=()=>{flush();nameInput.value=s.label.draft.title;updateCover()}
      nameInput.onkeydown=e=>{if(e.key==='Enter')nameInput.blur()}
      title.append(nameInput)
    }else title.append(el('strong',r.title))
    const subtitle=el('small',(sourceTrack(r)?.genre||genres[r.genre].name)+' · '+(id?recordStage(r):'Draft autosaves'),'rdSub')
    const side=group('rdSide',center,group('rdTitleArea',title,info,subtitle))
    if(tab===4)side.lastChild.append(songFiles({dialog,s,read:full,apply:importDraft,mark}))
    if(tab<3){
      const suggest=button('Suggest name',()=>{
        flush()
        const song=s.label.draft
        song.title=nextTitle(song,s.label.items)
        $('rdTitle').value=song.title
        saveDraft();changed()
      })
      suggest.id='rdSuggest'
      const undo=button('Undo',()=>stepBack(false)),redo=button('Redo',()=>stepBack(true))
      undo.id='rdUndo';redo.id='rdRedo'
      undo.title='Undo · Ctrl+Z';redo.title='Redo · Ctrl+Shift+Z'
      side.lastChild.insertBefore(group('rdEdits',suggest,undo,redo),info)
    }
    const nav=group('rdTabs')
    for(const i of [2,5,0,3,4]){
      const b=button(names[i]+(i===3?' '+s.label.items.length:''),()=>select(i,i===3||i===4?id:''))
      b.dataset.recordTab=i
      b.setAttribute('aria-pressed',String(artwork?i===5:tab===i||i===0&&tab===1));nav.append(b)
    }
    issue=null
    const opts={s,save:saveDraft,mark,refresh:changed,preview:n=>sound.listen(n),section,pick,change,previewGroove,browse,applyEdit,compare,
      half,setHalf:i=>{half=i;redraw()}}
    const creator=tab===2?createEditor({...opts,artwork}):null
    paintChoices=creator?.render
    const page=tab===0?hookEditor(opts):tab===1?arrangementEditor(opts):tab===2?creator.page:tab===3?shelf({
      s,save:()=>{repaint=true;saveDraft()},mix:id=>{dialog.close();mix(id)},record:recordById(s,id),go,openRecord,chooseDraft,redraw,mark
    }):exportPage({song:r,startPrint,mark,stopPrint,packing,printing:!!worker})
    if(tab<2){
      const tools=group('rdTools rdSubtabs')
      for(const [i,v] of ['Hook grid','Sections & sounds'].entries()){
        const b=button(v,()=>select(i))
        b.dataset.musicTab=i
        if(i)b.dataset.recordTab=i
        b.setAttribute('aria-pressed',String(i===tab));tools.append(b)
      }
      page.prepend(tools)
    }
    const body=group('rdMain',side,group('rdEditor',nav,page))
    const soundBtns=group('rdPlay')
    playButtons={}
    for(const [key,value] of Object.entries(playing)){
      const b=button(value,()=>audition(key));b.dataset.audition=key
      b.prepend(icon(key==='all'?'play':'sync'))
      soundBtns.append(b);playButtons[key]=b
    }
    if(tab===2&&sound.current?.mode!=='hook')playButtons.hook.hidden=true
    const stop=button('',()=>sound.stop());stop.id='rdStop';stop.title='Stop playback';stop.setAttribute('aria-label','Stop playback')
    stop.append(icon('stop'));soundBtns.append(stop)
    const part=choose('Listen from',blocks.map((n,i)=>[i,n]),section,n=>pick(+n),'rdSection')
    sectionSelect=part.querySelector('select')
    display=el('span','','rdClock')
    const action=tab===3?button('Export ↗',()=>select(4,id),'rdExport'):id?button('Shelf ↗',()=>openRecord(id)):(issue=button('Save to shelf ↗',()=>print(),tab===2?'':'primary'))
    if(issue)issue.id='rdPress'
    const controls=group('rdControls',soundBtns,part,display,action)
    if(tab===2){
      const instant=button('Save & mix ↗',()=>print(true),'primary')
      instant.id='rdInstant'
      instant.title='Open Free play with this record on deck A and a suggested partner on B'
      controls.append(instant)
    }
    if(issue){
      const repair=button('Fill gaps',()=>{
        flush();s.label.draft=fillMissing(s.label.draft,s.label.items)
        change('Filled missing parts. Use Undo to go back.')
      })
      repair.id='rdRepair';controls.insertBefore(repair,action)
    }
    stamp=el('div','','rdStatus');stamp.id='rdStatus';stamp.setAttribute('role','status')
    stamp.textContent=worker?'Printing your WAV…':tab===3?s.label.items.length+' / '+recordLimit+' saved':tab===4?'Exports stay on your computer.':demoError(r)||(tab===2?artwork?'Shuffle the sleeve or choose a design and ink.':'Tap a mix or sound to hear 8 bars.':'Your draft saves automatically.')
    dialog.replaceChildren(top,body,group('rdFooter',controls,stamp))
    enableHistory();updateCover();move(old)
  }
  function open(code=''){
    if(dialog.open)return
    const meeting=s.label.items.find(v=>v.first&&!v.route)
    const track=recordById(s,code)||meeting
    resetHistory()
    section=previewSection(track||s.label.draft);mode=null;last=null
    artwork=false;tab=track?3:2;id=track?.id||''
    redraw();dialog.showModal();dialog.scrollTop=0
  }
  dialog.addEventListener('keydown',e=>{
    if(dialog.querySelector('dialog[open]'))return
    if(tab<3&&(e.ctrlKey||e.metaKey)&&!e.altKey&&!e.repeat&&!['SELECT','INPUT'].includes(e.target.tagName)&&['KeyZ','KeyY'].includes(e.code)){
      e.preventDefault();stepBack(e.shiftKey||e.code==='KeyY');return
    }
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||['SELECT','INPUT','BUTTON'].includes(e.target.tagName))return
    if(e.code==='Space'){e.preventDefault();if(sound.current)sound.stop();else audition('section')}
  })
  return {open,level(v){
    sound.level(v)
    const knob=$('rdGain')
    if(knob){
      knob.value=Math.round(v*100)
      knob.parentElement.querySelector('output').textContent=knob.value+'%'
    }
  }}
}
