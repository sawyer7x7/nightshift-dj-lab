import {streetParts,takeArchive,assemble,takeWave} from './city-audio.js'

self.onmessage=({data})=>{
  try{
    const rows=streetParts()
    if(data.action==='stems'){
      self.postMessage({rows},rows.flatMap(r=>[r.left.buffer,r.right.buffer]))
    }else if(data.action==='save'){
      const book=data.ticket
      const blob=data.pack?takeArchive(rows,book):new Blob([takeWave(assemble(rows,book.cells),data.title).data],{type:'audio/wav'})
      self.postMessage({blob})
    }
  }catch{self.postMessage({failed:true})}
}
