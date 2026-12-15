import {el,button} from './ui.js'
export function action(id,label,cb,cls=''){
  const b=button(label,cb,cls)
  b.id='set'+id
  return b
}
export function input(id,value,limit=40,kind='text'){
  const t=el('input')
  t.type=kind;t.autocomplete='off';t.value=value;t.maxLength=limit;t.id='set'+id
  return t
}
export function choose(id,list,value){
  const d=el('select');d.id='set'+id
  for(const [id,name] of list)d.add(new Option(name,id))
  d.value=value;return d
}
export function label(title,node,cls=''){
  const l=el('label','','setField '+cls);l.append(el('span',title),node);return l
}
export function pick(id,accept,callback,multiple=false){
  const file=input(id,'',10,'file')
  file.hidden=true;file.accept=accept;file.multiple=multiple
  file.onchange=()=>{
    const items=Array.from(file.files)
    file.value=''
    if(items.length)callback(multiple?items:items[0])
  }
  return file
}
export const audioTypes='audio/*,.aif,.aiff,.flac,.m4a,.mp3,.wav,.ogg'
export function saveAs(name,source){
  const blob=typeof source==='string'?new Blob([source],{type:'text/plain;charset=utf-8'}):source
  const link=el('a');link.download=name;link.href=URL.createObjectURL(blob)
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export const safeName=t=>'Nightshift - '+(t.replace(/[\\/:*?"<>|]/g,'-').trim()||'Set')
export function messageBox(name,title){
  const box=el('dialog','','setSmall')
  box.id='set'+name;box.setAttribute('aria-label',title)
  box.onclose=()=>box.remove()
  document.body.append(box)
  return box
}
export function confirmChange(title,copy,ok,fn){
  const box=messageBox('Confirm',title)
  const cancel=button('Go back',()=>box.close())
  box.append(el('h2',title),el('p',copy),cancel,action('ConfirmAction',ok,()=>{box.close();fn()},'primary'))
  box.showModal();cancel.focus()
}
export function workerPanel(label,handle,onSuccess,onError){
  const cancel=new AbortController()
  const box=messageBox('Job',label)
  const status=el('p','Preparing…'),stop=action('StopJob','Cancel',()=>{cancel.abort();box.close()})
  const meter=el('progress');status.setAttribute('role','status');meter.setAttribute('aria-label',label)
  box.append(el('h2',label),meter,status,stop)
  box.oncancel=()=>cancel.abort()
  box.showModal()
  ;(async()=>{
    try{
      const result=await handle(cancel.signal,s=>{status.textContent=s})
      if(cancel.signal.aborted)return
      box.close();onSuccess(result)
    }catch(e){box.close();if(!cancel.signal.aborted)onError(e.message||'Please try a different file.')}
  })()
}
