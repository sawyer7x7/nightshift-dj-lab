import {choices} from './floor-choices.js'
import {printChoice} from './choice-music.js'
self.onmessage=({data})=>{
  try{
    const wave=printChoice(choices.find(r=>r.key===data))
    self.postMessage(wave,wave.versions.flat().map(a=>a.buffer))
  }catch(e){
    self.postMessage({error:e.message})
  }
}
