import {cutRecord,clubWave} from './club-press.js'
import {studioCut} from './club-single.js'
import {printFile} from './single-print.js'
self.onmessage=({data:{id,wav,preview,personal}})=>{
  try{
    const progress=value=>postMessage({progress:value})
    if(preview){
      const sample=personal?studioCut(id,personal,24000,{preview:true}):cutRecord(id,24000,{stems:false,preview:true,progress})
      postMessage({sound:sample},[sample.left.buffer,sample.right.buffer])
    }else if(wav){
      const result=personal?printFile(personal):clubWave(id,44100,progress)
      postMessage(result,[result.data])
    }else{
      const sound=personal?studioCut(id,personal,undefined,{progress}):cutRecord(id,undefined,{progress})
      postMessage({sound},[...sound.parts,...sound.traces].map(p=>p.buffer))
    }
  }catch(e){postMessage({error:e.message})}
}
