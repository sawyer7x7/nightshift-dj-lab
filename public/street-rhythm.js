// Four bars of calls and four bars of replies, with one bar to settle in
// and one to dance together. The low bit is always the first beat.
const patterns=[
  [5,10,9,13], [10,9,5,11], [5,3,10,7], [9,10,6,13]
]
export const partyBeats=40
export const pulseIn=(mask,index)=>!!(mask&(1<<index))
export function replyPattern(area,tier){
  const original=patterns[area]
  return original.map((m,i)=>{
    if(!tier)return m
    if(tier===1)return i===0?m:i===1?original[3]:i===2?11:14
    return [7,13,14,11][(i+area)%4]
  })
}
export function cueCount(area,tier){
  return replyPattern(area,tier).reduce((n,mask)=>n+[0,1,2,3].filter(k=>pulseIn(mask,k)).length,0)
}
export function partyClock(pattern,beat){
  const n=Math.max(0,Math.min(partyBeats-1,Math.floor(beat))),bar=Math.floor(n/4)
  const phase=bar===0?'count':bar===9?'finish':bar%2?'listen':'echo'
  const round=Math.max(0,Math.min(3,Math.floor((bar-1)/2)))
  const mask=phase==='count'?0:phase==='finish'?15:pattern[round]
  return {phase,round,mask,index:n%4,bar,beat:n,hit:pulseIn(mask,n%4)}
}

// One strip per round. The demonstration and the player's copy stay in
// fixed positions. A dot reaches the center of each pad on the exact beat.
export function echoGuide(pattern,beat,heard,window){
  const now=partyClock(pattern,beat)
  const start=4+now.round*8,local=beat-start,mask=pattern[now.round]
  const position=Math.min(1,Math.max(0,(local+.5)/8))
  let next=-1
  if(now.phase!=='finish'){
    for(let i=4;i<8;i++){
      if(pulseIn(mask,i-4)&&local<=i+window&&!heard.has(start+i)){next=i;break}
    }
  }
  return {...now,start,position,mask,next,remaining:next<0?0:next-local,
    current:local<0||local>=8?-1:Math.floor(local)}
}

// Use audio time for input as well as rendering. Slow frames never consume
// or duplicate a tap. This practice game has no connection to the DJ grade.
export function echoGame(area,tier,bpm){
  const beat=60/bpm,pattern=replyPattern(area,tier)
  const window=Math.min(.207-.024*tier,.42*beat)
  const target=[]
  for(const [i,mask] of pattern.entries()){
    for(let n=0;n<4;n++)if(pulseIn(mask,n))target.push(8+i*8+n)
  }
  const heard=new Set(),attempted=new Set()
  let previous=-1,early=0,late=0,extra=0
  function tap(at){
    if(!Number.isFinite(at)||at<0||at-previous<.09)return null
    previous=at
    const b=at/beat,n=Math.round(b),offset=at-n*beat
    if(n<8||n>=36||partyClock(pattern,n).phase!=='echo')return null
    if(attempted.has(n))return null
    attempted.add(n)
    const close=Math.abs(offset)<=window
    const good=target.includes(n)&&close
    if(good)heard.add(n)
    else if(!target.includes(n))extra++
    else if(offset<0)early++
    else late++
    const feedback=good?'Together!':!target.includes(n)?'Try the lit beats':offset<0?'A little early':'A little late'
    return {good,n,feedback,offset}
  }
  return {pattern,tap,heard,clock:at=>partyClock(pattern,at/beat),
    guide:at=>echoGuide(pattern,at/beat,heard,window/beat),
    result:()=>({hits:heard.size,total:target.length,taps:attempted.size,early,late,extra})}
}
