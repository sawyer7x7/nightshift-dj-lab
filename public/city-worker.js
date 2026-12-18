import {streetParts,takeArchive,assemble,takeWave} from './city-audio.js'
import {partyMusic} from './party-audio.js'
import {cutRecord} from './club-press.js'

self.onmessage=({data})=>{
  try{
    if(data.action==='record'){
      const track=cutRecord(data.id,24000,{stems:false})
      self.postMessage({rows:[track]},[track.left.buffer,track.right.buffer])
      return
    }
    const rows=data.action==='party'?partyMusic(data.area,data.tier):streetParts()
    if(data.action==='stems'||data.action==='party'){
      self.postMessage({rows},rows.flatMap(r=>[r.left.buffer,r.right.buffer]))
    }else if(data.action==='save'){
      const book=data.ticket
      const blob=data.pack?takeArchive(rows,book):new Blob([takeWave(assemble(rows,book.cells),data.title).data],{type:'audio/wav'})
      self.postMessage({blob})
    }
  }catch{self.postMessage({failed:true})}
}
