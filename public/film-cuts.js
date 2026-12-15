import {planVideo,scenePlan} from './video-plan.js'
import {lane,tracks} from './composition.js'

export const partSeconds=film=>32*60/film.song.bpm
export function inCut(edit,index){return index>=edit.from&&index<edit.from+edit.length}
export function includePart(edit,i){
  const first=Math.min(i,edit.from),end=Math.max(i+1,edit.from+edit.length)
  return planVideo({...edit,from:first,length:end-first})
}
export function isTemplate(edit){
  const defaults=scenePlan(edit.preset)
  return defaults.every((d,i)=>['venue','cam','guest'].every(k=>d[k]===edit.scenes[i][k]))
}
export function layers(song,i){
  return tracks.map((_,n)=>lane(song.parts[i],n)&&(n!==4||song.riff.some(x=>x>=0))&&(n!==5||!!song.guest))
}
export function phraseTip(song,i){
  const parts=layers(song,i),last=i?layers(song,i-1):[]
  const full=parts[0]||parts[2],before=last[0]||last[2]
  const arrives=n=>parts[n]&&!last[n]
  if(!parts.some(Boolean))return 'Silence here. Check Arrange if you meant to keep a tail.'
  if(i&&before&&!full)return 'The low end drops away. Hold a close-up and listen for the return.'
  if(i&&full&&!before)return 'Low end back in. Try a wide shot on that first downbeat.'
  if(i&&arrives(2))return 'Hear the bass enter over the kick. A footwork shot can mark the swap.'
  if(arrives(5))return 'A second voice enters. Give a regular a close-up for the reply.'
  if(i&&arrives(4))return 'The hook arrives. Listen for space around it before adding a second melody.'
  if(i===7)return 'Listen for the last clean bar. Would you start your next record here or earlier?'
  if(!i)return 'Count four beats per bar. Watch the picture change with the phrase.'
  if(last[2]&&!parts[2])return 'Bass out, rhythm still running. Try bringing a new bass line in here.'
  if(parts[4]&&parts[5])return 'Two lead parts. Check that each one has space to answer the other.'
  if(!parts[4]&&parts[1])return 'A clear rhythmic phrase. Try counting all eight bars without watching.'
  return 'Hold this view for eight bars. Listen for the next change before cutting.'
}

export function editHistory(initial){
  const states=[planVideo(initial)]
  let at=0
  function push(raw){
    const edit=planVideo(raw)
    if(JSON.stringify(edit)===JSON.stringify(states[at]))return false
    states.splice(at+1)
    states.push(edit)
    if(states.length>32)states.shift()
    at=states.length-1
    return true
  }
  return {push,read:()=>planVideo(states[at]),
    get undo(){return at>0},get redo(){return at<states.length-1},
    step(dir){at=Math.min(states.length-1,Math.max(0,at+dir));return planVideo(states[at])}}
}
