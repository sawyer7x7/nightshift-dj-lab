import {score,leadSteps} from './club-score.js'
import {arrangements} from './club-cuts.js'
import {backbeats} from './drum-bank.js'
import {makeTrack,sourceTrack} from './composition.js'

// Start a 64-bar DJ edit with the original two-bar hook, instruments and
// backing phrases. Never mutate the master or store raw audio in the save.
export function boothEdit(track){
  if(!track||sourceTrack({origin:track.ref})!==track)return null
  const genre=[3,1,0,0,2,4,0,1,1][track.group]
  const riff=Array(32).fill(-1)
  leadSteps(track).forEach((n,i)=>{riff[n]=track.motif[i]})
  return makeTrack({origin:track.ref,title:track.title+' Edit',bpm:track.bpm,key:track.root%12,genre,voice:track.lead,riff,
    shape:track.group%6,palette:(track.slot+track.group)%6,parts:[arrangements[track.ref].editIntro,15,47,63,24,63,31,3]})
}

// Cache one small score per recent backing track. No rendered audio or save
// objects are kept. Worklets and exports get the same timing as the preview.
const cache=new Map()
function backing(track){
  if(cache.has(track.ref))return cache.get(track.ref)
  const sections=Array.from({length:track.bars/8},()=>Array.from({length:6},()=>new Map()))
  for(const e of score(track.id,{separateLead:true})){
    if(e.lane===4)continue
    const row=e.lane===0?(e.name==='kick'?0:1):e.lane===1?2:e.lane===2?3:5
    const step=Math.floor(e.at*4),index=step%128,events=sections[Math.floor(step/128)][row]
    if(!events.has(index))events.set(index,[])
    events.get(index).push({...e,row,offset:e.at-step/4})
  }
  const end=sections.length
  const selected=[0,1,2,3,end-4,end-3,end-2,end-1].map(i=>sections[i].map((map,row)=>
    map.size?map:sections[3][row]))
  if(cache.size>=4)cache.delete(cache.keys().next().value)
  cache.set(track.ref,selected)
  return selected
}
export const pitchShift=(track,key)=>(key-track.root%12+18)%12-6
export function editBacking(track,part,step,layers,key,bpm){
  const section=backing(track)[part],result=[]
  const shift=pitchShift(track,key)
  for(const row of [0,1,2,3,5]){
    if(!layers[row])continue
    const events=section[row].get(step)
    if(!events)continue
    for(const e of events){
      const transpose=row>=2&&e.name!=='rise'
      result.push({row,inst:e.name,n:e.midi+(transpose?shift:0),gain:e.level,sec:e.len*track.bpm/bpm,
        pan:e.pan,send:e.send,at:e.offset*60/bpm,bus:row>=3?1:0})
    }
  }
  return result
}
// A kit change keeps the human timing and ghost notes. A kick index is
// never passed to an unrelated clap or hi-hat sampler.
const kitBack=['clap','clap','clap','brush','kitSnare','snap','crowdClap','skin','stick','whip','gated']
const kitTop=['hat','hat','hat','grain','hiHat','chick','hiHat','handTamb','grain','chick','chick']
const tops=['hat','open','hiHat','chick','grain','handTamb','ride']
export function changeSounds(events,song){
  if(song.drum==null&&!song.bass)return events
  for(const event of events){
    if(song.drum!=null){
      const k=song.drum
      if(event.inst==='kick')event.n=k
      if(backbeats.includes(event.inst)||['kitSnare','crowdClap','clap','snare'].includes(event.inst)){
        event.inst=kitBack[k]
        event.n=k<3?k:event.n%2
        if(k===10||k===9)event.gain*=.71
      }else if(tops.includes(event.inst)){
        event.inst=kitTop[k]
        event.n%=3
      }
    }
    if(song.bass&&event.row===2&&event.inst!=='guitar')event.inst=song.bass
  }
  return events
}
