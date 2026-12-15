export const waveHz=20
export const transferBuffers=q=>Array.from(new Set([q.left.buffer,q.right.buffer,...(q.hook||[]).map(x=>x.buffer)]))
// One peak and two band traces per 50 ms. Paint from the tiny preview after
// moving the PCM into the worklet, with no copies of full songs in the UI.
export function sketch({left,right,rate}){
  const frames=Math.ceil(left.length*waveHz/rate),v=new Uint8Array(frames*3)
  const alpha=1-Math.exp(-2*Math.PI*204/rate)
  let low=0
  for(let j=0;j<frames;j++){
    let peak=0,bass=0,high=0
    const end=Math.min(left.length,Math.floor((j+1)*rate/waveHz))
    for(let i=Math.floor(j*rate/waveHz);i<end;i+=2){
      const level=.5*(left[i]+right[i])
      low+=(1-(1-alpha)**2)*(level-low)
      peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
      bass=Math.max(bass,Math.abs(low))
      high=Math.max(high,Math.abs(level-low))
    }
    v[3*j]=Math.min(255,Math.round(255*peak))
    v[3*j+1]=Math.min(255,Math.round(255*bass))
    v[3*j+2]=Math.min(255,Math.round(255*high))
  }
  return v
}
export function waveFile(parts,rate,name){
  const n=parts.reduce((s,v)=>s+(v.byteLength??v.size),0)
  if(!n||!Number.isFinite(rate)||rate<8000)return null
  const header=new ArrayBuffer(44),d=new DataView(header)
  const word=(k,s)=>{for(let i=0;i<s.length;i++)d.setUint8(k+i,s.charCodeAt(i))}
  const u32=(k,v)=>d.setUint32(k,v,true),u16=(k,v)=>d.setUint16(k,v,true)
  word(0,'RIFF');u32(4,36+n);word(8,'WAVE');word(12,'fmt ');u32(16,16)
  u16(20,1);u16(22,2);u32(24,rate);u32(28,rate*4);u16(32,4);u16(34,16)
  word(36,'data');u32(40,n)
  return new File([header,...parts],name,{type:'audio/wav'})
}
