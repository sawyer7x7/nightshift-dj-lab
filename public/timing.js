// Timestamp-aware comparison of two reported VirtualDJ beat grids.
// These are estimates from reported deck status. Neither phase nor latency is measured at
// the loudspeakers. A close grid may support separate flair when the master
// also holds a pulse. This readout never enters the musical grade.
const real=v=>Number.isFinite(v)
const valid=d=>real(d?.get_bpm)&&d.get_bpm>=40&&d.get_bpm<=260
export function gridDifference(decks,now){
  if(decks.length!==2||!decks.every(valid))return null
  const [a,b]=decks,A=a.get_bpm,B=b.get_bpm,ratio=Math.max(A,B)/Math.min(A,B)
  const half=Math.abs(ratio-2)<.07
  const ma=half&&A<B?2:1,mb=half&&B<A?2:1
  const diff=Math.abs(A*ma-B*mb)
  const result={half,diff,beats:null,ms:null}
  if(diff>3||!real(a.get_beatpos)||!real(b.get_beatpos))return result
  const ta=a.at,tb=b.at
  // Direct imports and tests may supply both positions from a single
  // synchronous observation. Reject a timestamp on only one deck.
  if(real(ta)!==real(tb)||Math.abs(ta-tb)>.34)return result
  const stamp=now??Math.max(ta??0,tb??0)
  if(real(ta)&&[ta,tb].some(t=>stamp-t>.75||stamp-t<-.03))return result
  const position=(d,m)=>m*(d.get_beatpos+(stamp-(d.at??stamp))*d.get_bpm/60)
  const phase=position(a,ma)-position(b,mb)
  const signed=phase-Math.round(phase)
  result.beats=Math.abs(signed)
  if(result.beats>.025&&result.beats<.45&&a.id&&b.id)result.ahead=signed>0?a.id:b.id
  result.ms=result.beats*120000/(A*ma+B*mb)
  return result
}

export function timingNote(targets,bpm){
  const played=targets.filter(c=>c.points>0&&real(c.error))
  if(played.length<2)return null
  const sorted=played.map(c=>c.error*60000/bpm).sort((a,b)=>a-b),n=played.length
  const median=Math.round((sorted[(n-1)>>1]+sorted[n>>1])/2)
  const ms=Math.abs(median)<5?'on the beat':Math.abs(median)+' ms '+(median<0?'before':'after')+' the beat'
  const scatter=Math.round(sorted.at(-1)-sorted[0])
  const advice=scatter>345?'Keep a steady count through the whole phrase.':median>115?'Try pressing a little before the beat so the move can start on it.':median<-255?'Wait for the last count to finish.':'Try landing the same way with a different groove.'
  return {tag:'Pad timing',t:null,copy:'Your median press on matched cues was '+ms+'. The earliest and latest were '+scatter+' ms apart. '+advice}
}
