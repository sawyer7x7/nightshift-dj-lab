// NSA1 packets are little-endian, one channel, up to 1024 frames. A single
// network read can be any fraction of a packet or contain several.
export class Packets {
  constructor(send){this.send=send;this.partial=new Uint8Array(0)}
  push(chunk){
    let data=chunk
    if(this.partial.length){
      data=new Uint8Array(this.partial.length+chunk.length)
      data.set(this.partial);data.set(chunk,this.partial.length)
    }
    const view=new DataView(data.buffer,data.byteOffset,data.byteLength)
    let at=0
    while(at+16<=data.length){
      const magic=view.getUint32(at,true),hz=view.getUint32(at+4,true)
      const count=view.getUint32(at+8,true),first=view.getUint32(at+12,true)
      if(magic!==0x3141534e||hz<8000||hz>192000||count<1||count>1024)throw Error('Invalid master data')
      if(at+16+count*2>data.length)break
      const mono=new Float32Array(count)
      for(let j=0;j<count;j++)mono[j]=view.getInt16(at+16+2*j,true)/32768
      this.send({hz,first,mono})
      at+=16+2*count
    }
    this.partial=data.slice(at)
  }
}

// A short elastic queue absorbs USB and Windows scheduling jitter. Discard
// stale data on pauses, sample-rate changes and discontinuities. All audio
// stays upstream of the muted destination.
export class MasterBuffer {
  constructor(rate){
    this.rate=rate;this.ring=new Float32Array(65536);this.reset()
  }
  reset(){this.head=0;this.tail=0;this.hz=0;this.next=0;this.on=false;this.step=1}
  put({hz,first,mono}){
    if(this.hz!==hz||first!==this.next)this.reset()
    this.hz=hz;this.next=(first+mono.length)>>>0
    for(let i=0;i<mono.length;i++)this.ring[this.tail++&65535]=mono[i]
    if(this.tail-this.head>hz*.18+1024){this.head=this.tail-Math.ceil(hz*.06);this.on=false}
  }
  read(out){
    if(!this.hz||(!this.on&&this.tail-this.head<this.hz*.054)){
      out.fill(0);return false
    }
    if(!this.on)this.step=this.hz/this.rate
    this.on=true
    const depth=(this.tail-this.head)/this.hz
    const trim=Math.min(.002,Math.max(-.002,(depth-.06)*.065))
    this.step+=.005*(this.hz/this.rate*(1+trim)-this.step)
    for(let i=0;i<out.length;i++){
      const k=Math.floor(this.head)
      if(k+1>=this.tail){this.on=false;out.fill(0,i);return false}
      const a=this.ring[k&65535],b=this.ring[(k+1)&65535]
      out[i]=a+(b-a)*(this.head-k)
      this.head+=this.step
    }
    return true
  }
}
