import {analyseRecord} from './prep-beats.js'
self.onmessage=({data:{data,rate}})=>{
  try{
    const result=analyseRecord(data,rate)
    self.postMessage(result,[result.wave.buffer,result.bass.buffer])
  }catch(e){self.postMessage({error:e.message})}
}
