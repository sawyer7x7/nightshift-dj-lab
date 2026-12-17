import {dollars} from './money.js'
import {$,el,group,button} from './ui.js'
import {rooms} from './engine.js'
import {fields} from './look.js'
import {costOf} from './market.js'
import {Projector} from './projector.js'
import {cleanPlan,cueNames,visualSlots,bindings} from './show-plan.js'
const id=(node,k)=>{node.id=k;return node}
const checked=(node,state)=>node.setAttribute('aria-pressed',String(state))

function setting(label,k,items,current,change){
  const line=el('label',label)
  const select=id(el('select'),k)
  for(const [v,text,off] of items){
    const op=new Option(text,v)
    op.disabled=!!off
    select.add(op)
  }
  select.value=current;select.onchange=()=>change(+select.value)
  line.append(select);return line
}
const names=['Breakdowns and quiet passages','The steady middle of your set','Sustained high energy','Four beats after a chosen move']
export function lightDesk({s,save,warn,playing}){
  const rack=new Projector()
  const panel=$('lightDesk')
  let clean=()=>{}
  function close(){
    if(panel.open)panel.close()
    clean();clean=()=>{}
  }
  function open(){
    const room=rack.room
    if(!rooms[room]||!rack.screen||panel.open)return
    const machine=rack.controller
    const prior=machine.manual
    let slot=Math.max(0,machine.active<0?1:machine.active),draft=cleanPlan(s,s.lighting[room])
    let running=false,done=false,used=false
    const title=group('labHeader',group('',el('div',rooms[room].name+'  /  '+(playing()?'Set running':'Stage preview'),'caption'),el('h2','Lighting desk')),button('×',close,'labClose'))
    title.lastChild.setAttribute('aria-label','Close lighting desk')
    const enabled=el('input')
    enabled.type='checkbox';enabled.checked=draft.enabled;enabled.id='lightsAuto'
    const label=el('label','','enableShow')
    label.append(enabled,el('span','Run these cues automatically'))
    const options=group('deskGrid',label,
      setting('Change on','lightGrid',[[1,'Next beat'],[4,'Every 4 beats'],[8,'Every 8 beats'],[16,'Every 16 beats']],draft.grid,v=>draft.grid=v),
      setting('Accent trigger','lightTrigger',bindings.map((v,i)=>[i,v.name]),draft.trigger,v=>draft.trigger=v))
    const view=el('canvas')
    view.width=672;view.height=256;view.setAttribute('aria-label','LED wall preview')
    const ctx=view.getContext('2d')
    const pad=group('deskPads')
    const status=el('small','','deskStatus')
    const choices=group('deskGrid choiceGrid')
    const sceneTitle=el('b')
    const auto=button('Watch auto',()=>{running=!running;reflect()})
    const tabs=cueNames.map((name,i)=>{
      const b=button('',()=>{slot=i;running=false;controls()})
      b.dataset.scene=i
      b.append(el('kbd','⇧ '+(i+1)),el('strong',name));pad.append(b)
      return b
    })
    const file=id(el('input'),'vjFile')
    file.type='file';file.accept='image/png,image/jpeg,image/webp,video/mp4,video/webm';file.hidden=true
    const fileLabel=el('small')
    const pick=button('Choose local media',()=>file.click())
    const clear=button('Remove',()=>{rack.remove();updateFile()})
    const error=el('small','','cueError')
    const updateFile=()=>{
      fileLabel.textContent=rack.file?.name||'No media loaded'
      clear.hidden=!rack.file
    }
    file.onchange=async()=>{
      const f=file.files[0];file.value=''
      if(!f)return
      pick.disabled=true;error.textContent='Opening local file…'
      try{
        const ok=await rack.use(f)
        if(done||!ok)return
        if(!draft.cues[slot].screen)edit('screen',70)
        running=false;controls()
        error.textContent=''
      }catch(e){error.textContent=e.message}
      finally{pick.disabled=false;updateFile()}
    }
    updateFile()
    function edit(key,value){
      draft.cues[slot]={...draft.cues[slot],[key]:value}
      running=false;reflect()
    }
    function reflect(){
      machine.preview=running?-1:slot
      for(const [i,b] of tabs.entries())checked(b,!running&&i===slot)
      sceneTitle.textContent=cueNames[slot]+'  /  '+names[slot]
      auto.textContent=running?'Edit cue':'Watch auto'
      checked(auto,running)
      draft.enabled=running||enabled.checked
    }
    function controls(){
      const item=draft.cues[slot]
      choices.replaceChildren()
      for(const k of visualSlots){
        const [,values]=fields.stage[k],label={mural:'LED program',beams:'Beam pattern',palette:'Palette'}[k]
        const items=[[-1,'Use stage look']]
        values.forEach((name,i)=>{
          const price=costOf(s,'stage',k,i)
          items.push([i,name+(price?' · '+dollars(price):''),price])
        })
        choices.append(setting(label,'cue-'+k,items,item[k],v=>edit(k,v)))
      }
      choices.append(setting('Light intensity','cue-dimmer',[45,65,85,105].map(i=>[i,i+'%']),item.dimmer,v=>edit('dimmer',v)),
        setting('Local media','cue-screen',[[0,'Off'],[40,'40% mix'],[70,'70% mix'],[100,'Full screen']],item.screen,v=>edit('screen',v)))
      reflect()
    }
    const apply=button('Save for '+rooms[room].name,()=>{
      draft.enabled=enabled.checked
      s.lighting[room]=cleanPlan(s,draft);rack.saved=s.lighting[room];save()
      used=true;close();warn('Saved lighting for '+rooms[room].name+(enabled.checked?'  ·  Auto on':'  ·  Manual cues'))
    },'primary')
    apply.id='saveLights'
    enabled.onchange=()=>{running=enabled.checked;reflect()}
    const monitor=group('cueMonitor',view,status)
    const editor=group('cueEditor',group('labRow cueTitle',sceneTitle,auto),pad,choices)
    const attachments=group('labRow cueFile',pick,file,clear,fileLabel)
    const tip=el('small','Use looks you own. Press L to reopen, Shift + 1–4 to hold a cue or Shift + 0 to resume your saved plan.','cueText')
    const handling=el('small','Local image or muted MP4 / WebM. The file stays in this tab and can appear in saved game photos. Gentle lights freezes video. Close the file with Remove.','cueText')
    const cancel=button('Cancel',close)
    panel.replaceChildren(title,options,group('cueMain',monitor,editor),tip,group('cueMedia',attachments,handling,error),group('labRow cueFinish',cancel,apply))
    machine.set(draft);controls()
    panel.showModal();panel.scrollTop=0
    function preview(){
      if(!panel.open||!rack.screen||done)return
      ctx.drawImage(rack.screen,0,0)
      const i=machine.preview>=0?machine.preview:machine.active
      status.textContent=(running?'Auto test':'Cue preview')+'  /  '+(cueNames[i]||'Stage')+
        (draft.cues[i]?.screen&&!rack.file?'  ·  Choose local media':rack.file?.blocked?'  ·  Video paused':'')
    }
    const timer=setInterval(preview,66)
    preview()
    clean=()=>{
      if(done)return
      done=true;clearInterval(timer)
      if(pick.disabled)rack.ticket++
      if(rack.room===room){
        rack.restore()
        if(!used&&prior>=0)machine.fire(prior)
      }
      panel.replaceChildren()
      panel.onclose=panel.oncancel=null
    }
    panel.onclose=close
    panel.oncancel=e=>{e.preventDefault();close()}
  }
  const key=e=>{
    if(rack.room===8)return false
    if(e.key.toLowerCase()==='l'){open();return true}
    if(!e.shiftKey||!/^Digit[0-4]$/.test(e.code)||rack.editing)return false
    const i=Number(e.code.at(-1))-1
    if(!rack.controller.fire(i))return false
    warn(i<0?'Lights  ·  Saved plan':'Lights  ·  '+cueNames[i]+' queued  /  Shift + 0 to release')
    return true
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&!rack.visible?.())rack.pause()})
  window.addEventListener('pagehide',()=>rack.pause())
  return {rack,open,close,key}
}
