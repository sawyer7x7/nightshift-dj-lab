import {cutRecord,clubWave} from './club-press.js'
self.onmessage=({data:{id,wav,preview}})=>{
  try{
    const progress=value=>postMessage({progress:value})
    if(preview){
      const sample=cutRecord(id,24000,{stems:false,preview:true,progress})
      postMessage({sound:sample},[sample.left.buffer,sample.right.buffer])
    }else if(wav){
      const result=clubWave(id,44100,progress)
      postMessage(result,[result.data])
    }else{
      const sound=cutRecord(id,undefined,{progress})
      postMessage({sound},[...sound.parts,...sound.traces].map(p=>p.buffer))
    }
  }catch(e){postMessage({error:e.message})}
}
