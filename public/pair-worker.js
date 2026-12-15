import {pairFromMessage,stems,practiceWave} from './pair-music.js'

self.onmessage=({data})=>{
  const pair=pairFromMessage(data)
  try{
    if(data.side===0||data.side===1){
      const cut=practiceWave(pair,data.side)
      self.postMessage(cut,[cut.data])
    }else{
      const decks=[stems(pair,0),stems(pair,1)]
      const buffers=decks.flatMap(deck=>deck.lanes.flat().map(c=>c.buffer))
      self.postMessage({decks},buffers)
    }
  }catch(e){self.postMessage({error:e.message})}
}
