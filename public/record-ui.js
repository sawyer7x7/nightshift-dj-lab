import {$,el,button,group,icon} from './ui.js'
import {cutId,makeTrack,blocks,keyText,genres,showTime,labelText} from './composition.js'
import {recordById,recordStage,cutDemo,recordLimit,updateArtwork} from './label.js'
import {songFiles} from './record-transfer.js'
import {drawCover,recordCover} from './record-art.js'
import {cuttingRoom} from './single-audio.js'
import {caption,choose,hookEditor,arrangementEditor,sleeveEditor} from './record-matrix.js'
import {deliver,shelf,exportPage} from './record-shelf.js'

const names=['Hook','Arrange','Sleeve','Shelf','Export']
const playing={hook:'Loop hook',section:'Loop 8 bars',all:'Full track'}
export function recordDesk({s,save,setGain,refresh,play,mix,video}){
  const dialog=$('recordsDesk')
  const mark=message=>{
    if(!stamp)return
    stamp.textContent=message||''
    stamp.classList.toggle('important',!!message)
  }
  let tab=0,id='',section=2,art,display,mode,info,stamp,sectionSelect,issue,playButtons
  let worker=null,packing=false,repaint=false,saveTimer=0,last=null
  const read=()=>recordById(s,id)||s.label.draft
  const full=()=>id?read():{...read(),artist:s.name}
  const sound=cuttingRoom(read,()=>+$('volume').value/100,move,mark)
  const changedDesign=(song,r)=>r.title!==labelText(song.title)||r.shape!==song.shape||r.palette!==song.palette
  function updateCover(){
    const r=full()
    drawCover(art.getContext('2d'),art.width,art.height,r)
    info.textContent=r.bpm+' BPM · '+keyText(r.key)
    if(issue){
      const already=recordById(s,cutId(r))
      issue.textContent=already?!already.issue&&changedDesign(r,already)?'Update sleeve ↗':'View demo ↗':'Press demo ↗'
      issue.title=already?'Find this music on your shelf':'Save this arrangement for your gigs'
    }
  }
  function changed(){
    updateCover();mark('')
  }
  function flush(){
    if(!saveTimer)return
    clearTimeout(saveTimer);saveTimer=0
    s.label.draft.title=labelText(s.label.draft.title)
    save()
  }
  function cleanup(){
    flush()
    sound.close();worker?.terminate();worker=null;packing=false
    if(repaint){repaint=false;refresh()}
  }
  new MutationObserver(()=>{if(!dialog.open)cleanup()}).observe(dialog,{attributes:true,attributeFilter:['open']})
  function move(pos){
    if(!display)return
    display.textContent=pos?(pos.mode==='hook'?'Hook':blocks[pos.section]+' · Bar '+pos.bar)+' / '+(1+Math.floor(pos.step/4))+' · '+showTime(pos.time):'Ready · '+showTime(256*60/read().bpm)
    if(mode!==pos?.mode||!last){
      for(const [key,b] of Object.entries(playButtons))b.setAttribute('aria-pressed',String(pos?.mode===key))
      $('rdStop').disabled=!pos
    }
    const toggle=(attr,n,value)=>{
      if(n!=null)for(const cell of dialog.querySelectorAll('['+attr+'="'+n+'"]'))cell.classList.toggle('sounding',value)
    }
    if(last?.step!==pos?.step){
      toggle('data-note-col',last?.step,false);toggle('data-note-col',pos?.step,true)
    }
    if(last?.section!==pos?.section){
      toggle('data-part-col',last?.section,false);toggle('data-part-col',pos?.section,true)
    }
    mode=pos?.mode;last=pos
  }
  function audition(key){
    flush()
    if(sound.current?.mode===key){sound.stop();return}
    sound.play(key,key==='hook'?0:section)
  }
  function pick(index){
    section=index;sectionSelect.value=index
    for(const cell of dialog.querySelectorAll('.rdBlock'))cell.setAttribute('aria-pressed',String(+cell.dataset.partCol===index))
    sound.play('section',section)
  }
  function go(code,venue,booked,source){
    s.label.selected=code;save();repaint=false
    dialog.close();play(venue,booked,source)
  }
  function select(i,code=''){
    flush()
    const before=read()
    tab=i;id=i===3?(recordById(s,code)?.id||recordById(s,s.label.selected)?.id||s.label.items[0]?.id||''):i===4?code:''
    if(before!==read())sound.stop()
    redraw();dialog.scrollTop=0
  }
  const chooseDraft=detail=>{select(0);mark(detail)}
  const openRecord=code=>select(3,code)
  function change(message=''){
    const focus=document.activeElement?.id
    const live=sound.current
    if(live)sound.stop(false)
    save();redraw();mark(message)
    if(focus&&$(focus))$(focus).focus({preventScroll:true})
    if(live)sound.play(live.mode,live.section)
  }
  function print(){
    flush()
    const already=recordById(s,cutId(s.label.draft))
    if(already){
      if(changedDesign(s.label.draft,already)){
        if(already.issue){mark('This version is released. Change the music to make a remix.');return}
        if(!updateArtwork(s)){mark('Name the record before updating its sleeve.');return}
        save();repaint=true
      }
      openRecord(already.id);return
    }
    const result=cutDemo(s)
    if(result.error){mark(result.error);return}
    save();repaint=true;openRecord(result.record.id);mark('Demo saved and loaded. Play it on stage or export the full WAV.')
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
    })
    movie.id='rdVideo';movie.disabled=!!worker
    movie.title='Direct a music video for this track'
    const top=group('rdHeader',icon('vinyl'),el('h2','Records'),caption('Bedroom studio'),volume,movie,close)
    art=el('canvas');art.width=art.height=660;art.setAttribute('role','img');art.setAttribute('aria-label','Record cover')
    const center=group('rdArt',art)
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
    const subtitle=el('small',genres[r.genre].name+' · '+(id?recordStage(r):'Draft autosaves'),'rdSub')
    const files=songFiles({dialog,s,read:full,apply:importDraft,mark})
    const side=group('rdSide',center,group('rdTitleArea',title,info,subtitle,files))
    const nav=group('rdTabs')
    names.forEach((name,i)=>{
      const b=button(name+(i===3?' '+s.label.items.length:''),()=>select(i,i>=3?id:''));b.dataset.recordTab=i
      b.setAttribute('aria-pressed',String(tab===i));nav.append(b)
    })
    issue=null
    const opts={s,save,mark,refresh:changed,preview:n=>sound.listen(n),section,pick,change}
    const page=tab===0?hookEditor(opts):tab===1?arrangementEditor(opts):tab===2?sleeveEditor(opts):tab===3?shelf({
      s,save:()=>{repaint=true;save()},mix:id=>{dialog.close();mix(id)},record:recordById(s,id),go,openRecord,chooseDraft,redraw,mark
    }):exportPage({song:r,startPrint,mark,stopPrint,packing,printing:!!worker})
    const body=group('rdMain',side,group('rdEditor',nav,page))
    const soundBtns=group('rdPlay')
    playButtons={}
    for(const [key,value] of Object.entries(playing)){
      const b=button(value,()=>audition(key));b.dataset.audition=key
      b.prepend(icon(key==='all'?'play':'sync'))
      soundBtns.append(b);playButtons[key]=b
    }
    const stop=button('',()=>sound.stop());stop.id='rdStop';stop.title='Stop playback';stop.setAttribute('aria-label','Stop playback')
    stop.append(icon('stop'));soundBtns.append(stop)
    const part=choose('Listen from',blocks.map((n,i)=>[i,n]),section,n=>pick(+n),'rdSection')
    sectionSelect=part.querySelector('select')
    display=el('span','','rdClock')
    const action=tab===3?button('Export ↗',()=>select(4,id),'rdExport'):id?button('Shelf ↗',()=>openRecord(id)):(issue=button('Press demo ↗',print,'primary'))
    if(issue)issue.id='rdPress'
    const controls=group('rdControls',soundBtns,part,display,action)
    stamp=el('div','','rdStatus');stamp.id='rdStatus';stamp.setAttribute('role','status')
    stamp.textContent=worker?'Printing your WAV…':tab===3?s.label.items.length+' / '+recordLimit+' saved · Release deals never change your grade.':tab===4?'Exports are local. No music is uploaded.':'Loop a section to hear changes. Save the finished arrangement with Press demo.'
    dialog.replaceChildren(top,body,group('rdFooter',controls,stamp))
    updateCover();move(old)
  }
  function open(code=''){
    if(dialog.open)return
    const meeting=s.label.items.find(v=>v.first&&!v.route)
    const track=recordById(s,code)||meeting
    section=2;mode=null;last=null
    tab=track?3:0;id=track?.id||''
    redraw();dialog.showModal();dialog.scrollTop=0
  }
  dialog.addEventListener('keydown',e=>{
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
