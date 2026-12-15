import {printSouvenir} from './souvenir.js'
self.onmessage=({data})=>{
  try{
    const result=printSouvenir(data)
    self.postMessage(result,[result.data])
  }catch(e){self.postMessage({error:e.message})}
}
