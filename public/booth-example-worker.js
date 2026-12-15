import {exampleShow} from './booth-example.js'
self.onmessage=()=>{
  try{
    const example=exampleShow(32000,label=>self.postMessage({label}))
    self.postMessage(example,[example.q.data.buffer])
  }catch(e){self.postMessage({error:e.message||'Could not build the example.'})}
}
