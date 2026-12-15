import {packSet,recordFile,setWave} from './set-render.js'
import {readSet} from './set-model.js'

self.onmessage=({data})=>{
  const progress=line=>self.postMessage({progress:line})
  try{
    const plan=readSet(data.set)
    if(data.mode==='pack'){self.postMessage({blob:packSet(plan,progress)});return}
    if(data.mode==='side'){
      const result=recordFile(plan.tracks[0])
      self.postMessage(result,[result.data])
      return
    }
    const result=setWave(plan,progress)
    self.postMessage(result,[result.data])
  }catch(e){self.postMessage({error:e.message||'Try a shorter set.'})}
}
