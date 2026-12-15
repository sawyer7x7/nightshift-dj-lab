import {fps} from './booth-tape.js'
const {min,max,floor,round,abs,log10,sqrt}=Math
const valid=Number.isFinite
const short=reason=>({ok:false,reason})
// Only a row of level estimates is retained. Audio buffers can be released
// as soon as the decoder hands us the next small block.
export class RecordShape{
  constructor(rate){
    this.rate=rate;this.n=0;this.power=0;this.start=0;this.rows=[]
  }
  push(l,r=l){
    let next=round((this.rows.length+1)*this.rate/fps)
    for(let i=0;i<l.length;i++){
      const m=(l[i]+r[i])*.5
      this.power+=m*m
      if(++this.n>=next){
        this.rows.push(max(-72,10*log10(max(1e-9,this.power/(this.n-this.start)))))
        this.power=0;this.start=this.n
        next=round((this.rows.length+1)*this.rate/fps)
      }
    }
  }
  finish(){return Float32Array.from(this.rows)}
}
// Local contrast is robust to changes in the absolute recording gain.
function features(v){
  const out=new Float32Array(v.length).fill(NaN)
  let total=0,n=0
  const add=(i,w)=>{const z=v[i];if(valid(z)){total+=max(-58,z)*w;n+=w}}
  const window=40
  for(let i=0;i<window&&i<v.length;i++)add(i,1)
  for(let i=0;i<v.length;i++){
    if(i>window)add(i-window-1,-1)
    if(i+window<v.length)add(i+window,1)
    if(valid(v[i])&&n>8)out[i]=min(10,max(-10,max(-58,v[i])-total/n))
  }
  return out
}
function landmarks(n){
  const span=min(n,448),points=new Int32Array(span)
  for(let i=0;i<span;i++){
    const wobble=(i*.618033988749895)%1
    points[i]=min(n-1,floor((i+wobble)*n/span))
  }
  return points
}
function correlate(a,b,shift,idx,required){
  let ab=0,aa=0,bb=0,s=0
  const lo=idx?0:max(0,-shift),hi=idx?idx.length:min(a.length,b.length-shift)
  for(let k=lo;k<hi;k++){
    const i=idx?idx[k]:k,j=i+shift
    if(j<0||j>=b.length)continue
    const x=a[i],y=b[j]
    if(!valid(x)||!valid(y))continue
    ab+=x*y;aa+=x*x;bb+=y*y;s++
  }
  if(s<required||aa<s*.12||bb<s*.12)return -2
  return ab/sqrt(aa*bb)
}
export function matchStart(replay,recording){
  if(!replay?.length||!recording?.length)return short('The selected run has no level history.')
  const flip=replay.length>recording.length
  const a=features(flip?recording:replay),b=features(flip?replay:recording)
  const n=a.length,m=b.length
  if(n<fps*12)return short('Use at least 12 seconds of the same music, or align it by ear.')
  const need=max(10*fps,round(n*.57)),marks=landmarks(n),enough=max(40,floor(need/n*marks.length*.89))
  const lo=need-n,hi=m-need
  // First pass uses a few hundred irregularly spaced readings per offset.
  // The best separated peaks are then checked against every measurement.
  const scores=new Float32Array(hi-lo+1)
  for(let i=lo;i<=hi;i++)scores[i-lo]=correlate(a,b,i,marks,enough)
  const best=[]
  for(let pass=0;pass<18;pass++){
    let selected=0,value=-1
    for(let j=0;j<scores.length;j++)if(scores[j]>value){selected=j;value=scores[j]}
    if(value<.07)break
    const index=selected+lo
    scores.fill(-2,max(0,selected-2),min(scores.length,selected+3))
    for(let j=index-1;j<=index+1;j++)best.push({shift:j,score:correlate(a,b,j,null,need)})
  }
  best.sort((l,r)=>r.score-l.score)
  const top=best[0]
  if(!top||top.score<.49)return short('No clear match. Check the file, then set a time by ear.')
  const other=best.find(o=>abs(top.shift-o.shift)>3)
  if(other&&top.score-other.score<.062)return short('Several sections sound alike. Set a time by ear and verify it near the end.')
  const before=correlate(a,b,top.shift-1,null,need),after=correlate(a,b,top.shift+1,null,need)
  const denom=2*(2*top.score-before-after)
  const fine=denom>0&&min(before,after)>-1?max(-.5,min(.5,(after-before)/denom)):0
  return {ok:true,seconds:round(1000*(flip?-1:1)*(top.shift+fine)/fps)/1000,
    score:top.score,coverage:min(n,m-top.shift)+min(0,top.shift)}
}
