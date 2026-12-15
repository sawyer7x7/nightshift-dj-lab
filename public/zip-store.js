// Single-disk ZIP32 with stored entries. Inputs are generated files only.
// Blob parts let the browser release earlier PCM buffers between passes.
const utf8=new TextEncoder()
const table=Uint32Array.from({length:256},(_,i)=>{
  for(let k=0;k<8;k++)i=(i&1)?(i>>>1)^0xedb88320:i>>>1
  return i
})
export function checksum(bytes){
  let crc=0xffffffff
  for(let i=0;i<bytes.length;i++)crc=table[(crc^bytes[i])&255]^(crc>>>8)
  return (crc^0xffffffff)>>>0
}
function header(size){
  const array=new Uint8Array(size),v=new DataView(array.buffer)
  let pos=0
  return {array,n(x){v.setUint32(pos,x,true);pos+=4},w(x){v.setUint16(pos,x,true);pos+=2}}
}
export class Archive{
  constructor(){this.parts=[];this.directory=[];this.size=0;this.total=0;this.names=new Set()}
  add(name,data){
    if(!name||/[\\:*?"<>|\x00-\x1f]/.test(name)||name.split('/').some(n=>!n||n==='.'||n==='..')||this.names.has(name))throw Error('Unexpected name in the studio pack.')
    const file=utf8.encode(name)
    const bytes=typeof data==='string'?utf8.encode(data):data instanceof Uint8Array?data:new Uint8Array(data)
    const length=bytes.byteLength,crc=checksum(bytes)
    const offset=this.size
    if(this.names.size>=65534||file.length>65535||this.size+length+2*file.length+this.total+112>=0xffffffff)throw Error('This recording is too large for a studio pack.')
    this.names.add(name)
    for(const central of [false,true]){
      const {array,w,n}=header(central?46:30)
      n(central?0x02014b50:0x04034b50)
      if(central)w(20)
      w(20);w(0x800);w(0);w(0);w(33)
      n(crc);n(length);n(length)
      w(file.length);w(0)
      if(central){
        w(0);w(0);w(0);n(0);n(offset)
        this.directory.push(array,file);this.total+=array.length+file.length
      }else{
        this.parts.push(array,file,new Blob([bytes]));this.size+=array.length+file.length+length
      }
    }
  }
  finish(){
    const {array,w,n}=header(22)
    n(0x06054b50);w(0);w(0);w(this.names.size);w(this.names.size)
    n(this.total);n(this.size);w(0)
    return new Blob([...this.parts,...this.directory,array],{type:'application/zip'})
  }
}
