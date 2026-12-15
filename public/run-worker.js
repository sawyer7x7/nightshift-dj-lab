import {byPair,practiceMaster} from './pair-music.js'
import {printTrack} from './single-print.js'
import {makeCut} from './set-model.js'
import {sketch,transferBuffers} from './run-wave.js'
self.onmessage=({data})=>{
  try{
    const t=makeCut(data.meta),rate=data.rate
    let sound=data.sound
    if(!sound)sound=t.song?printTrack(t.song,0,rate,true):practiceMaster(byPair[t.pair],t.side,rate,true)
    if(!sound?.left||!sound?.right)throw Error('No audio for this track.')
    const shape=sketch(sound)
    self.postMessage({sound,shape},[...transferBuffers(sound),shape.buffer])
  }catch(e){self.postMessage({error:e.message})}
}
