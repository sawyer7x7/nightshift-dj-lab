import {$,el,button,group} from './ui.js'
import {blocks,tracks,showTime,keyText,trackFile} from './composition.js'
import {rooms} from './engine.js'
import {regulars} from './regulars.js'
import {deliver} from './record-shelf.js'
import {FilmStage} from './video-scene.js'
import {matchVideo,planVideo,shotAt,scenePlan,filmSize,casting,templates,shapes,captions,movieCams,homeCams} from './video-plan.js'
import {editHistory,isTemplate,layers,phraseTip,inCut,includePart,partSeconds} from './film-cuts.js'
import {makeFilm,filmRate} from './film-export.js'
import {filmPlayer} from './film-player.js'

const names=[...rooms.map(r=>r.name),'My home']
const field=id=>$('mv'+id)
const message=(id,value)=>{if(field(id).textContent!==value)field(id).textContent=value}
function options(id,labels,value){
  const node=field(id)
  node.replaceChildren(...labels.map((label,i)=>new Option(label,i)))
  if(value<0)node.prepend(new Option('Custom shots',-1))
  node.value=value
}

export function filmEditor({s,save,setGain,settings}){
  const dialog=$('musicFilm'),canvas=field('Canvas'),timeline=field('Timeline')
  let history,key,film,scene,selected,job,render,output,sound,desired,buttons,stamp
  const active=()=>dialog.open
  const status=text=>message('Status',text)
  function level(v){
    field('Gain').value=Math.round(v*100);message('GainRead',field('Gain').value+'%')
    player.volume(v)
  }
  const player=filmPlayer(()=>+field('Gain').value/100,draw,()=>field('Repeat').checked,
    playing=>message('Play',playing?'Pause':'Play'),()=>status('Preview audio unavailable. You can still scrub and export.'))
  field('Gain').oninput=()=>setGain(+field('Gain').value)
  field('Repeat').onchange=()=>player.loop()
  const enabled=()=>{
    const busy=!!render,ready=!!sound&&!busy&&!!scene
    for(const id of ['Still','Play','Start','Seek','Make'])field(id).disabled=!ready
    for(const id of ['Cancel','Meter'])field(id).hidden=!busy
    for(const id of ['Make','Format','Still'])field(id).hidden=busy
    field('Save').hidden=busy||!output
    field('Gain').disabled=busy
    field('Close').disabled=busy
    dialog.querySelector('.mvControls').inert=busy
    timeline.inert=busy
    field('Undo').disabled=!history.undo
    field('Redo').disabled=!history.redo
  }
  function range(){
    const {edit,song,duration}=film
    const [w,h]=filmSize(edit.shape)
    options('Preset',templates.map(t=>t.name),isTemplate(edit)?edit.preset:-1)
    options('From',blocks,edit.from)
    options('Length',Array.from({length:8-edit.from},(_,j)=>(j+1)*8+' bars'),edit.length-1)
    options('Titles',captions,edit.titles)
    options('Shape',shapes,edit.shape)
    field('Screen').checked=edit.sleeve
    field('Seek').max=duration
    message('Spec',w+' × '+h+' · '+filmRate+' fps · '+showTime(duration)+' · Stereo')
    buttons=blocks.map((name,i)=>{
      const inside=inCut(edit,i)
      const b=button('',()=>jump(i))
      b.dataset.part=i;b.classList.toggle('outside',!inside)
      const list=layers(song,i)
      const lamps=list.map(on=>el('i','',on?'lit':''))
      const bars=group('mvParts',...lamps)
      const detail=tracks.filter((_,n)=>list[n]).join(' + ')||'Silence'
      b.title=(inside?'Edit ':'Extend clip to ')+name+' · '+detail
      b.setAttribute('aria-label',b.title)
      b.append(el('small',inside?'B'+(i*8+1):'+'),el('span',name),bars)
      return b
    })
    timeline.replaceChildren(...buttons)
    select(selected)
    enabled()
  }
  function select(index){
    const {edit,song}=film
    selected=inCut(edit,index)?index:edit.from
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
    const {cam,venue,guest}=edit.scenes[selected],home=venue===8
    message('Part',blocks[selected])
    message('Bars','Bars '+(selected*8+1)+'–'+(selected*8+8))
    options('Venue',names,venue)
    options('Cam',home?homeCams:movieCams,cam)
    options('Guest',home?['Off set']:casting.map(k=>regulars[k].name),home?0:guest)
    field('Guest').disabled=home
    message('Notes',home?'Your current home, gear and decor.':cam===0&&!scene?.still?'Director cuts on the beat every two bars.':'Fan shots follow the person you pick here.')
    message('Tip',phraseTip(song,selected))
    buttons[selected].classList.add('current')
    for(const b of buttons)if(b!==buttons[selected])b.classList.remove('current')
  }
  function readout(t){
    const shot=shotAt(film,t,scene?.still)
    const {beat,block,cam,home}=shot
    field('Seek').value=t
    message('Clock',showTime(t)+' / '+showTime(film.duration))
    message('Beat',blocks[block]+' · Bar '+(Math.floor(beat/4)+1)+' · Beat '+(1+Math.floor(beat%4)))
    message('Angle',names[shot.scene.venue]+' / '+(home?homeCams:movieCams)[cam])
    if(selected!==block)select(block)
  }
  function draw(t){
    if(!scene||!sound||render)return
    scene.draw(t)
    readout(t)
  }
  function update(edit,part=selected,store=true){
    player.pause()
    const prev=film.edit
    const fresh=planVideo(edit)
    if(store&&!history.push(fresh))return
    const recut=prev.from!==fresh.from||prev.length!==fresh.length
    film=matchVideo(film.song,fresh)
    s.label.videos[key]=planVideo(fresh)
    save()
    stamp=''
    selected=part
    range()
    if(recut||!sound&&!job)prepare()
    else if(sound){
      scene.resize(...filmSize(fresh.shape,432));scene.reset(film,sound)
      draw(player.clock())
      status(note())
    }
  }
  function jump(i){
    if(render)return
    if(!inCut(film.edit,i)){update(includePart(film.edit,i),i);return}
    const t=(i-film.edit.from)*partSeconds(film)
    if(sound)player.seek(t)
    else{select(i);desired=t}
  }
  function changeScene(raw){
    const edit=planVideo(film.edit)
    Object.assign(edit.scenes[selected],raw)
    update(edit)
  }
  const onChange=(id,fn)=>{field(id).onchange=e=>fn(+e.target.value)}
  onChange('From',from=>update({...film.edit,from},from))
  onChange('Length',i=>update({...film.edit,length:i+1}))
  onChange('Shape',shape=>update({...film.edit,shape}))
  onChange('Titles',titles=>update({...film.edit,titles}))
  onChange('Preset',preset=>{
    if(preset>=0)update({...film.edit,preset,scenes:scenePlan(preset)})
  })
  onChange('Cam',cam=>changeScene({cam}))
  onChange('Venue',venue=>changeScene({venue,cam:0}))
  onChange('Guest',guest=>changeScene({guest}))
  field('Screen').onchange=()=>update({...film.edit,sleeve:field('Screen').checked})
  field('Undo').onclick=()=>update(history.step(-1),selected,false)
  field('Redo').onclick=()=>update(history.step(1),selected,false)
  field('Play').onclick=()=>player.playing?player.pause():player.play()
  field('Start').onclick=()=>player.seek(0)
  field('Seek').oninput=e=>player.seek(+e.target.value)
  function note(){
    if(output&&stamp)return stamp
    if(output)return 'Changes saved. Save again downloads your previous movie.'
    return 'Choose a section to edit. + extends your clip. Only this song and the game scene are exported.'
  }
  function prepare(){
    job?.terminate();job=null
    sound=null
    desired=(selected-film.edit.from)*partSeconds(film)
    player.load(null,film.duration)
    enabled()
    readout(desired)
    field('Load').hidden=false
    message('Load','Preparing audio…')
    status('Reading the music for the lights and crowd…')
    const fail=text=>{
      job?.terminate();job=null
      message('Load','No preview')
      field('Load').hidden=false
      status(text)
    }
    try{
      const worker=job=new Worker('./film-worker.js',{type:'module'})
      worker.onerror=()=>{if(job===worker)fail('Close other video apps or try a shorter clip.')}
      worker.onmessage=({data})=>{
        if(job!==worker||!active())return
        if(data.error){fail(data.error);return}
        worker.terminate();job=null
        try{
          if(!scene)scene=new FilmStage(canvas,s,settings())
          scene.resize(...filmSize(film.edit.shape,432))
          sound=data
          scene.reset(film,sound)
          player.load(sound,film.duration)
          player.seek(desired)
          field('Load').hidden=true
          status(note());enabled()
        }catch{
          player.close();sound=null;enabled()
          fail('Cannot open the 3D preview. Close other 3D apps and reopen Video.')
        }
      }
      worker.postMessage({song:film.song,edit:film.edit})
    }catch{fail('Open the local Nightshift preview to prepare a soundtrack.')}
  }
  field('Still').onclick=()=>{
    if(!sound||render)return
    player.pause()
    const t=player.clock(),file=trackFile(film.song,'Bar '+(1+Math.floor(shotAt(film,t).beat/4)))+'.png'
    try{
      scene.resize(...filmSize(film.edit.shape))
      scene.draw(t)
      canvas.toBlob(blob=>{
        if(blob)deliver(blob,file)
        if(active())status(blob?'Saved '+file:'Could not write that picture.')
      },'image/png')
    }finally{
      scene.resize(...filmSize(film.edit.shape,432));draw(t)
    }
  }
  function cancel(){
    if(!render)return
    render.abort()
    field('Cancel').disabled=true
    status('Stopping…')
  }
  function download(){if(output)deliver(output.blob,output.name)}
  field('Save').onclick=download
  field('Cancel').onclick=cancel
  field('Make').onclick=async()=>{
    if(!scene||render||!sound)return
    player.pause()
    const controller=render=new AbortController()
    enabled()
    field('Meter').value=0
    field('Cancel').disabled=false;field('Cancel').focus({preventScroll:true})
    status('Checking video formats…')
    try{
      const progress=({frames,frame,seconds,format,done})=>{
        if(controller.signal.aborted)return
        field('Meter').max=frames;field('Meter').value=frame
        const eta=seconds>2&&frame>0?' · About '+showTime(seconds*(frames-frame)/frame)+' left':''
        status(done?'Finishing…':format.toUpperCase()+' · '+Math.floor(frame/frames*100)+'%'+eta)
        readout(frame/filmRate)
      }
      const clip=await makeFilm({scene,sound,film,extension:field('Format').value,signal:controller.signal,progress})
      if(!active()||controller.signal.aborted)return
      const kind=['Wide','Vertical','Square'][film.edit.shape]
      output={blob:clip.blob,name:trackFile(film.song,kind+' '+(film.edit.length*8)+' bars')+'.'+clip.format}
      download()
      stamp='Ready · '+clip.format.toUpperCase()+' · '+(clip.blob.size/1000000).toFixed(1)+' MB · Save again until you close Video.'
      status(stamp)
    }catch(e){
      if(render===controller)status(controller.signal.aborted?'Export cancelled. Your shots are saved.':e.message?.length<=126?e.message:'Export failed. Try WebM or a shorter clip.')
    }finally{
      if(render===controller){
        render=null
        if(active()){
          enabled()
          scene.resize(...filmSize(film.edit.shape,432));scene.reset(film,sound)
          draw(player.clock())
          field('Make').focus({preventScroll:true})
        }
      }
    }
  }
  dialog.oncancel=e=>{if(render){e.preventDefault();cancel()}}
  dialog.onkeydown=e=>{
    if(e.key==='Escape'||e.repeat||e.altKey)return
    if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&!render){
      e.preventDefault()
      field(e.shiftKey?'Redo':'Undo').click()
    }else if(e.code==='Space'&&!e.ctrlKey&&!e.metaKey&&!['SELECT','BUTTON','INPUT'].includes(e.target.tagName)){
      e.preventDefault();field('Play').click()
    }
  }
  field('Close').onclick=()=>dialog.close()
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active())player.pause()})
  function release(){
    job?.terminate();job=null
    render?.abort();render=null
    player.close()
    scene?.close();scene=null
    history=film=sound=output=buttons=null
    canvas.width=768;canvas.height=432
    timeline.replaceChildren()
  }
  new MutationObserver(()=>{if(!active())release()}).observe(dialog,{attributes:true,attributeFilter:['open']})
  function open(song,id='draft'){
    if(active())return
    key=id
    s.label.videos??={}
    history=editHistory(s.label.videos[key])
    film=matchVideo(song,history.read())
    selected=film.edit.from;stamp=''
    message('Title',film.song.title||'Studio take')
    message('Artist',film.artist+' · '+film.song.bpm+' BPM · '+keyText(film.song.key))
    level(+$('volume').value/100)
    field('Repeat').checked=false;field('Format').value=''
    dialog.showModal();dialog.scrollTop=0
    range();prepare()
  }
  return {open,level,active}
}
