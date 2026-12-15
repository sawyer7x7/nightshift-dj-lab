import {blankPlan,saveSet,makeCut,leafOf,generated} from './set-model.js'
import {fileTags} from './set-import.js'
import {localSong} from './compare-player.js'
import {prepareTrack} from './prep-deck.js'

export function setJob(mode,plan,signal,progress=()=>{}){
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    const job=new Worker(new URL('./set-worker.js',import.meta.url),{type:'module'})
    const done=({file,data,blob,error})=>{
      signal.removeEventListener('abort',cancel)
      job.terminate()
      if(error)reject(Error(error))
      else resolve(blob||new File([data],file,{type:'audio/wav'}))
    }
    const cancel=()=>done({error:'Preparation stopped.'})
    signal.addEventListener('abort',cancel,{once:true})
    job.onerror=()=>done({error:'Couldn’t prepare the audio. Try a shorter set.'})
    job.onmessage=e=>e.data.progress?progress(e.data.progress):done(e.data)
    job.postMessage({mode,set:saveSet(plan)})
  })
}
export async function getSide(track,signal){
  signal.throwIfAborted()
  if(track.file)return track.file
  if(!generated(track))throw Error('Attach the audio for '+track.title+' first.')
  return setJob('side',{...blankPlan(),tracks:[track]},signal)
}
export async function openLocal(file,original){
  const {duration}=await localSong(file)
  if(!Number.isFinite(duration)||duration<1||duration>14400)throw Error('Choose a record between 1 second and 4 hours.')
  const tags=fileTags(file.name)
  const cut=makeCut({...tags,...original,leaf:file.name,length:duration,bpm:original?.bpm||tags.bpm,key:original?.key||tags.key})
  return {...cut,file}
}
export async function measureTempo(track,signal){
  const d=await prepareTrack(track.file,1,8,signal)
  if(!d.strength||d.strength<.05)throw Error('No clear repeating beat. Enter the BPM by hand.')
  return Math.round(d.bpm*100)/100
}
export function attachmentFor(tracks,file){
  const f=file.name.toLowerCase()
  const byName=tracks.filter(t=>!generated(t)&&!t.file&&leafOf(t)?.toLowerCase()===f)
  if(byName.length===1)return byName[0]
  const tags=fileTags(file.name)
  const plain=s=>s.toLowerCase().trim()
  const candidates=tracks.filter(t=>!generated(t)&&!t.file&&!t.leaf&&plain(t.title)===plain(tags.title)&&(!t.artist||plain(t.artist)===plain(tags.artist)))
  return candidates.length===1?candidates[0]:null
}
