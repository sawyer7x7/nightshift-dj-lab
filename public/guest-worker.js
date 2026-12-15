import {press} from './press.js'
import {starts} from './lineups.js'
import {GuestFinder,signature} from './guest-finder.js'

let finder
self.onmessage=({data})=>{
  if(data.key){
    const master=press(data.key,data.short)
    const landmarks=signature(master.left,master.right,master.rate)
    finder=new GuestFinder(landmarks,master.bpm,data.short?starts[2]:0)
    postMessage({ready:true})
  }else if(data.features&&finder){
    const hit=finder.follow(data.features,data.time,data.onset)
    data.features.fill(0)
    postMessage({hit})
  }
}
