import {neighbors} from './street-stories.js'

// Store only the choices the player made. Lines and art come from this build.
// One new conversation per person per career night, separate from home visits.
const known=key=>typeof key==='string'&&Object.hasOwn(neighbors,key)
export function readBonds(raw,night){
  const result={}
  for(const [key,actor] of Object.entries(neighbors)){
    const data=raw?.[key],list=[]
    if(!Array.isArray(data))continue
    for(const entry of data.slice(0,actor.scenes.length)){
      if(!Number.isSafeInteger(entry?.night)||entry.night<1||entry.night>night||
        entry.night<=(list.at(-1)?.night||0)||![0,1].includes(entry.reply))break
      const item={night:entry.night,reply:entry.reply,aside:entry.aside===true,danced:entry.danced===true}
      if(list.length===actor.scenes.length-1&&Number.isInteger(entry.mix)&&entry.mix>=0&&entry.mix<=7)item.mix=entry.mix
      list.push(item)
    }
    if(list.length)result[key]=list
  }
  return result
}
export function keepsake(s,key){
  if(!known(key))return null
  const story=neighbors[key],path=s.bonds?.[key]
  return path?.length===story.scenes.length?story.ends[path.at(-1).reply]:null
}
export function meet(s,key){
  if(!known(key))return null
  const actor=neighbors[key],path=s.bonds?.[key]||[],last=path.at(-1)
  const ready=path.length<actor.scenes.length&&(!last||last.night<s.night)
  const index=ready?path.length:path.length-1
  const scene=actor.scenes[index],ending=keepsake(s,key)
  const prompt=index===0?scene.prompt:scene.prompt[path[index-1].reply]
  const reply=ready?'':scene.replies[last.reply][1]
  // A single, quiet invitation on the friend's page. It expires when answered.
  const invite=ready&&last?actor.invites[index-1][last.reply]:''
  return {actor,index,prompt,scene,ready,ending,last,reply,invite,
    line:ready?prompt:ending&&last.night<s.night?ending.after:reply,
    status:ready?path.length?'New story':'Say hello':ending?ending.title:'Hang out'}
}
export function chooseLine(s,key,index,choice){
  const m=meet(s,key)
  if(!m?.ready||index!==m.index||![0,1].includes(choice))return null
  const path=(s.bonds[key]??=[])
  path.push({night:s.night,reply:choice,aside:false,danced:false})
  const before=s.hearts[key]||0
  s.hearts[key]=Math.min(5,before+1)
  return {earned:s.hearts[key]-before,ending:keepsake(s,key),contact:index===0?m.actor.text:''}
}
export function askMore(s,key,index){
  if(!known(key))return false
  const path=s.bonds[key]
  if(!path?.length||path.length-1!==index||path[index].aside)return false
  path[index].aside=true
  return true
}
export function memories(s,key){
  if(!known(key))return []
  const path=s.bonds?.[key]||[]
  return path.map(({night,reply,aside},i)=>{
    const scene=neighbors[key].scenes[i]
    const prompt=i?scene.prompt[path[i-1].reply]:scene.prompt
    const [answer,response]=scene.replies[reply]
    return {night,prompt,answer,response,extra:aside?[scene.ask,scene.aside]:null}
  })
}

export function hasStep(s,key){
  return known(key)&&!!s.bonds?.[key]?.some(ch=>ch.danced)
}
export function learnStep(s,key){
  if(!known(key)||!s.bonds?.[key]?.length)return false
  s.bonds[key].at(-1).danced=true
  s.streetStep=key
  return true
}
