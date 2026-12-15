import {scanFile} from './scan-audio.js'
import {matchStart,RecordShape} from './booth-match.js'
self.onmessage=async({data:{file,levels}})=>{
  try{
    let shape,percent=-1
    await scanFile(file,(rate,l,r)=>{
      shape??=new RecordShape(rate)
      if(shape.rate!==rate)throw Error('The sample rate changed. Try a PCM WAV recording.')
      shape.push(l,r)
    },x=>{
      const p=Math.floor(90*x)
      if(p!==percent){self.postMessage({p});percent=p}
    })
    if(!shape)throw Error('No audio decoded.')
    self.postMessage({p:93})
    self.postMessage({result:matchStart(levels,shape.finish())})
  }catch(e){self.postMessage({error:e.message||'Try a PCM WAV or MP3 recording.'})}
}
