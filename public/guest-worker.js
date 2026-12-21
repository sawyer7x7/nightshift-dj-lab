import {press} from './press.js'
import {starts} from './lineups.js'
import {GuestFinder,signature} from './guest-finder.js'

// Either print can start a B2B. Prefer the last locked mix and only
// run a second search when its beat can no longer be confirmed.
function template(key,short,classic){
  const m=press(key,short,44100,{classic})
  return new GuestFinder(signature(m.left,m.right,m.rate),m.bpm,short?starts[2]:0)
}
let finder,other
self.onmessage=({data})=>{
  if(data.key){
    finder=template(data.key,data.short,false)
    postMessage({ready:true})
    other=template(data.key,data.short,true)
  }else if(data.features&&finder){
    const check=f=>f.follow(data.features,data.time,data.onset)
    let hit=check(finder)
    if(!hit){
      hit=check(other)
      if(hit)[finder,other]=[other,finder]
    }
    data.features.fill(0)
    postMessage({hit})
  }
}
