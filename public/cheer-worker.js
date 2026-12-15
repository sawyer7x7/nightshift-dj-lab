import {renderCheers} from './cheers.js'
self.onmessage=({data})=>{
  const {size,seed}=data
  for(let i=0;i<6;i++){
    const [left,right]=renderCheers(seed+i*197,size,i%2===1)
    self.postMessage({left,right,clap:i%2===1},[left.buffer,right.buffer])
  }
  self.close()
}
