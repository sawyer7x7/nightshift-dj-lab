import {el,button,group,$} from './ui.js'
import {readCues} from './scan-points.js'
import {scanDesk} from './scan-desk.js'

export function scanSet({file=null,markers=[],learn}={}){
  const dialog=$('scan')
  if(dialog.open)return
  let closed=false,worker,desk,catalog=[],version=0,cueId=0
  const confirm=el('dialog','','saveScan')
  confirm.setAttribute('aria-label','Unsaved listening notes')
  function guard(next){
    if(!desk?.changed()){next();return}
    desk.stop()
    const proceed=()=>{confirm.close();next()}
    confirm.replaceChildren(el('b','Keep your listening notes?'),el('p','The listening points you added will disappear when you leave this mix. Add any unfinished text as a mark before exporting.'),
      group('labRow',button('Keep listening',()=>confirm.close()),button('Discard',proceed),button('Export & continue',()=>{desk.save();proceed()},'primary')))
    confirm.showModal()
  }
  const close=button('×',()=>guard(()=>dialog.close()),'labClose')
  close.setAttribute('aria-label','Close set review')
  const heading=group('labHeader',group('',el('div','Cue Lab  /  Local recording','caption'),el('h2','Set review')),close)
  const pick=el('input'),cue=el('input')
  pick.type=cue.type='file';pick.hidden=cue.hidden=true
  pick.id='scanAudio';cue.id='scanSheet';pick.multiple=true;pick.accept='.mp3,.wav,.cue';cue.accept='.cue'
  const browse=button('Choose a mix',()=>pick.click(),'primary'),attach=button('Add .cue tracklist',()=>cue.click())
  const controls=group('labRow scanSource',browse,attach,el('small','WAV or MP3  ·  Up to 4 hours'),pick,cue)
  const sheet=el('small','','scanHint')
  const title=el('strong','','mixFilename'),warning=el('p','','scanWarning'),body=group('scanBody')
  warning.setAttribute('role','status')
  function clean(){
    worker?.terminate();worker=null;desk?.close();desk=null
    version++;body.replaceChildren();dialog.onkeydown=null
  }
  function notice(text){warning.textContent=text}
  function intro(){
    const features=[
      ['01','Scan without playback','See how the level, bass, energy and estimated BPM move. This review has no score or career rewards.'],
      ['02','Hear the handoff','Choose a point on the waveform or add a tracklist from the same recording. Try VirtualDJ’s recordWriteCueFile option for future MP3 mixes.'],
      ['03','Choose two moments','Pin A and B. Listen blind, mark your next adjustment and export your notes before you close.']
    ]
    body.append(group('scanWelcome',...features.map(([k,name,copy])=>group('',el('div',k,'caption'),el('b',name),el('p',copy)))))
    body.append(el('small','Audio stays on this computer. You choose when it plays. Closing this panel releases your file and discards unexported notes.','scanHint'))
  }
  async function readTracklist(f){
    const id=++cueId
    try{
      const value=await readCues(f)
      if(closed||id!==cueId)return
      catalog=value.tracks
      sheet.textContent=f.name+'  /  '+catalog.length+' track starts · Verify against your mix.'
      attach.textContent='Replace tracklist'
      desk?.tracks(catalog);notice('')
    }catch(e){if(!closed&&id===cueId)notice(e.message)}
  }
  function scan(mix,prior=[]){
    clean();notice('');dialog.scrollTop=0
    const token=version
    title.textContent=mix.name
    browse.textContent='Change mix';browse.classList.remove('primary')
    const label=el('span','Opening audio…'),bar=el('i')
    const stop=button('Cancel scan',()=>{clean();title.textContent='';intro()})
    body.append(group('scanLoading',group('labRow',label,stop),group('progressBar',bar),el('small','Analysing locally. Nothing is playing.')))
    function failure(reason){
      if(token!==version||closed)return
      clean();notice(reason);intro()
    }
    try{
      worker=new Worker(new URL('./scan-worker.js',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>{
        if(closed||token!==version)return
        if(data.error){failure(data.error);return}
        if(data.result){
          worker.terminate();worker=null;body.replaceChildren()
          const study=learn?id=>guard(()=>{dialog.close();learn(id)}):null
          const detach=()=>{catalog=[];cueId++;sheet.textContent='';attach.textContent='Add .cue tracklist'}
          desk=scanDesk({dialog,body,mix,read:data.result,prior,catalog,learn:study,notice,detach})
          return
        }
        bar.style.width=data.percent+'%';label.textContent='Scanning  ·  '+data.percent+'%'
      }
      worker.onerror=()=>failure('The scan stopped. Try another recording, or listen in Free play.')
      worker.postMessage(mix)
    }catch(e){failure(e.message)}
  }
  function files(chosen){
    const list=[...chosen],tracks=list.filter(f=>/\.cue$/i.test(f.name)),mix=list.filter(f=>!tracks.includes(f))
    if(mix.length>1||tracks.length>1){notice('Choose one recording and, optionally, its single CUE sheet.');return}
    if(mix.length){
      guard(()=>{
        if(desk){cueId++;catalog=[];sheet.textContent='';attach.textContent='Add .cue tracklist'}
        scan(mix[0],!file&&markers.length?markers:[])
        file=null;markers=[]
        if(tracks.length)readTracklist(tracks[0])
      })
      return
    }
    if(tracks.length)readTracklist(tracks[0])
  }
  pick.onchange=()=>{files(pick.files);pick.value=''}
  cue.onchange=()=>{const f=cue.files[0];if(f)readTracklist(f);cue.value=''}
  dialog.ondragover=e=>{e.preventDefault();dialog.classList.add('overMix')}
  dialog.ondragleave=()=>dialog.classList.remove('overMix')
  dialog.ondrop=e=>{e.preventDefault();dialog.classList.remove('overMix');files(e.dataTransfer.files)}
  dialog.oncancel=e=>{e.preventDefault();guard(()=>dialog.close())}
  dialog.onclose=()=>{
    closed=true;clean()
    dialog.oncancel=dialog.onclose=dialog.ondrop=dialog.ondragover=dialog.ondragleave=null
    dialog.classList.remove('overMix');dialog.replaceChildren()
  }
  dialog.replaceChildren(heading,controls,title,sheet,warning,body,confirm)
  dialog.showModal();dialog.scrollTop=0
  if(file){scan(file,markers);markers=[];file=null}
  else intro()
}
