// Four samples per beat. Only these compact control/level summaries reach the
// results screen. The tape itself remains optional.
const {min,max,abs,round,log10}=Math
export const traceStride=5
export const present=64,lowA=1,lowB=2,onA=4,onB=8,hook=16
export const live=d=>!!d?.onAir
export function makeTrace(src,dst,duration){
  const unit=60/(src.bpm||120),tick=unit/4
  const cue=dst.at,mid=dst.mid,end=cue+dst.seconds
  const from=max(0,cue-unit*8),to=min(duration,end+8*unit)
  const columns=Math.ceil((to-from)/tick)+1
  return {from,to,cue,mid,end,tick,columns,next:0,points:new Uint8Array(columns*traceStride)}
}
function db(power){
  return round(max(0,min(255,(10*log10(power+1e-10)+54)*255/54)))
}
export function takeTrace(p,t,fade,a,b,loop,phase){
  if(t<p.from||t>p.to||p.next>=p.columns)return
  const index=round((t-p.from)/p.tick)
  if(index<p.next||index>=p.columns)return
  const lane=index*traceStride,data=p.points
  data[lane]=present|(a?.low>.52?lowA:0)|(b.low>.52?lowB:0)|(live(a)?onA:0)|(live(b)?onB:0)|(loop?hook:0)
  data[lane+1]=round(255*abs(fade-(b.side?0:1)))
  data[lane+2]=phase==null?255:round((phase+.5)*254)
  data[lane+3]=a?db(a.power):0
  data[lane+4]=db(b.power)
  p.next=index+1
}
export const atColumn=(p,at)=>max(0,min(p.columns-1,round((at-p.from)/p.tick)))
export function readColumn(p,index){
  if(index<0||index>=p.columns)return null
  const i=index*traceStride,s=p.points,flags=s[i]
  if(!(flags&present))return null
  const old=!!(flags&onA),next=!!(flags&onB)
  return {t:p.from+index*p.tick,out:old,incoming:next,oldLow:old&&!!(flags&lowA),newLow:next&&!!(flags&lowB),
    hook:!!(flags&hook),x:s[i+1]/255,phase:s[i+2]===255?null:s[i+2]/254-.5,outLevel:s[i+3]/255,inLevel:s[i+4]/255}
}
export function inspectTrace(p){
  let off=0,overlap=0,first=null,fixed=null,dueling=0,trade=null,release=null,strong=0
  let worst=0,worstAt=null,firstBad=null,firstStack=null
  for(let i=0;i<p.next;i++){
    const q=readColumn(p,i)
    if(!q)continue
    if(q.out&&q.incoming){
      overlap+=p.tick
      if(q.oldLow&&q.newLow){
        if(firstStack==null)firstStack=q.t
        dueling+=p.tick
      }
      if(!q.oldLow&&q.newLow&&trade==null)trade=q.t
    }
    if(q.phase!=null){
      const gap=abs(q.phase)
      if(gap>worst){worst=gap;worstAt=q.t}
      if(gap>.16){
        if(firstBad==null)firstBad=q.t
        off+=p.tick;strong=0;fixed=null
      }else if(gap<=.08){
        strong+=p.tick
        if(firstBad!=null&&fixed==null&&strong>=p.tick*8)fixed=q.t-strong+p.tick
      }else strong=0
    }
    if(q.incoming&&first==null)first=q.t
    if(q.hook)release=q.t+p.tick
  }
  return {off,overlap,first,fixed,worst,worstAt,dueling,firstStack,firstBad,trade,release}
}
