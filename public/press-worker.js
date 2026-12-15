import {press,encodeWave} from './press.js'
self.onmessage=({data:{key,short,file}})=>{
  try{
    const rendered=press(key,short)
    if(file){
      const output=encodeWave(rendered)
      self.postMessage(output,[output.data])
    }else self.postMessage(rendered,[rendered.left.buffer,rendered.right.buffer])
  }catch(error){self.postMessage({error:error.message})}
}
