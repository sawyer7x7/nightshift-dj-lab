import {scanFile} from './scan-audio.js'
import {ScanMeter} from './scan-meter.js'
self.onmessage=async({data:file})=>{
  try{
    let meter,last=-1
    const format=await scanFile(file,(rate,l,r)=>{
      meter??=new ScanMeter(rate)
      if(rate!==meter.rate)throw Error('The sample rate changes during this recording. Try a WAV export.')
      meter.push(l,r)
    },n=>{
      const percent=Math.floor(n*100)
      if(percent>last){self.postMessage({percent});last=percent}
    })
    if(!meter)throw Error('No audio frames decoded. Try another mix.')
    const result={...meter.finish(),format}
    const buffers=Object.values(result).filter(v=>v instanceof Float32Array).map(v=>v.buffer)
    self.postMessage({result},buffers)
  }catch(e){self.postMessage({error:e.message||'Choose a PCM WAV or MP3 file.'})}
}
