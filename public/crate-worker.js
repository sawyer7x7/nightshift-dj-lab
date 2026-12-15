import {practiceMaster,pairFromMessage} from './pair-music.js'
import {reduce} from './crate-match.js'
import {diagnose} from './crate-read.js'
import {examples,renderBlend} from './crate-example.js'

self.onmessage=({data:{id,song,take,rate,demo}})=>{
  try{
    const pair=pairFromMessage({id,song})
    const masters=[0,1].map(k=>{
      postMessage({progress:'Matching '+pair.names[k]+'…'})
      return practiceMaster(pair,k)
    })
    const refs=masters.map(q=>reduce(q.left,q.right,q.rate))
    const samples=demo?renderBlend(pair,masters,examples[demo]):take
    postMessage({progress:'Checking the shared beats and low end…'})
    const result=diagnose(reduce(samples,null,rate),refs,pair)
    const output={result,samples,rate},buffers=[samples.buffer]
    if(result.status==='matched'){
      const beat=60/pair.bpm
      output.refAt=beat*20
      const clean=renderBlend(pair,masters,{lead:-76*beat})
      output.ref=clean.slice(0,Math.floor(120*beat*44100));buffers.push(output.ref.buffer)
    }
    postMessage(output,buffers)
  }catch{postMessage({error:'I couldn’t read this mix. Try the two original WAVs at their native tempos.'})}
}
