import {soundtrack} from './film-sound.js'
self.onmessage=({data})=>{
  try{
    const a=soundtrack(data.song,data.edit)
    self.postMessage(a,[a.left.buffer,a.right.buffer,a.rows.buffer])
  }catch(e){self.postMessage({error:e.message})}
}
