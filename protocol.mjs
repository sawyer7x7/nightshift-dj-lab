// Only these read operations can leave the app. No arbitrary scripts or MIDI output.
export const fields=['get_title','get_artist','get_bpm','get_beatpos','is_audible','volume','eq_low','get_level']
export const parts=Object.freeze({stemReady:'has_stems/ready',stemVoice:'stem/Vocal',stemInstru:'stem/Instru',stemKick:'stem/Kick',stemHats:'stem/HiHat',stemBass:'stem/Bass'})
const byAddress=new Map(Object.entries(parts).map(([key,address])=>[address.toLowerCase(),key]))
export function query(deck,field) {
  if(![1,2,3,4].includes(deck)||(!fields.includes(field)&&!Object.hasOwn(parts,field))) throw Error('Unknown field')
  const s='/vdj/query/deck/'+deck+'/'+(parts[field]||field)
  const b=Buffer.alloc((s.length+4 & ~3)+4)
  b.write(s); b.write(',',b.length-4)
  return b
}
export function decode(b) {
  let i=0
  function read(){
    const j=b.indexOf(0,i)
    if(j<0) throw Error('Invalid OSC')
    const s=b.toString('utf8',i,j); i=(j+4)&~3;return s
  }
  try{
    const m=read().match(/^\/vdj\/(?:query\/)?(?:\((?:bool|text)\)\/)?deck\/([1-4])\/(\w+(?:\/\w+)?)$/)
    if(!m)return
    const field=fields.includes(m[2])?m[2]:byAddress.get(m[2].toLowerCase())
    if(!field)return
    const type=read()[1]
    const v=type==='s'?read().slice(0,140):type==='T'?1:type==='F'?0:type==='i'?b.readInt32BE(i):type==='f'?b.readFloatBE(i):type==='d'?b.readDoubleBE(i):null
    if(typeof v==='string'||Number.isFinite(v))return {deck:+m[1],field,value:v}
  }catch{}
}
// OS2L JSON objects can be split across buffers or sent back-to-back.
export function parser(onBeat){
  let current='', depth=0, quoted=false, escaped=false
  return chunk=>{
    for(const c of chunk){
      if(!depth&&c!=='{')continue
      current+=c
      if(current.length>32768)throw Error('Frame too large')
      if(escaped){escaped=false;continue}
      if(c==='\\'&&quoted){escaped=true;continue}
      if(c==='"') quoted=!quoted
      if(quoted)continue
      if(c==='{')depth++
      if(c==='}'&&!--depth){
        const o=JSON.parse(current);current=''
        if(o.evt==='beat'&&Number.isFinite(o.bpm)&&o.bpm>=40&&o.bpm<=260&&Number.isFinite(o.pos)) onBeat({bpm:o.bpm,pos:o.pos})
      }
    }
  }
}
