// Estimate one constant beat grid for a short record. The anchor is an
// attack near the pulse. It cannot identify which beat is a phrase start.
const hz=160,tau=Math.PI*2
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function summarize(data,rate){
  const k=1-Math.exp(-tau*155/rate),h=1-Math.exp(-tau*1800/rate)
  const n=Math.ceil(data.length*hz/rate)
  let low=0,body=0,ll=0,mm=0,hh=0,p=0,top=0,sum=0
  const movement=new Float32Array(n)
  const wave=new Float32Array(n),bass=new Float32Array(n)
  let lo=0,hi=0,mid=0
  for(let i=0;i<n;i++){
    let l=0,m=0,s=0,e=0
    const end=Math.min(data.length,Math.round((i+1)*rate/hz)),start=p
    while(p<end){
      const x=data[p++]
      low+=(x-low)*k;body+=(x-body)*h
      l+=low*low;m+=(body-low)**2;s+=(x-body)**2;e+=x*x
    }
    const count=Math.max(1,end-start)
    sum+=e;wave[i]=Math.sqrt(e/count);top=Math.max(wave[i],top)
    bass[i]=Math.sqrt(l/count)
    ll=Math.log(.008+bass[i]);mm=Math.log(.006+Math.sqrt(m/count));hh=Math.log(.003+Math.sqrt(s/count))
    if(i===0){lo=hi=mid=-5.6}
    movement[i]=.56*Math.max(0,ll-lo)+.23*Math.max(0,mm-mid)+.21*Math.max(0,hh-hi)
    lo+=.18*(ll-lo);mid+=.18*(mm-mid);hi+=.18*(hh-hi)
  }
  return {movement,wave,bass,rms:Math.sqrt(sum/data.length),peak:top}
}
function attacks(motion){
  const result=[]
  for(let i=0;i<motion.length;i++){
    const v=motion[i]
    if(v<.11||i&&motion[i-1]>v||motion[i+1]>=v)continue
    const last=result.at(-1)
    if(last&&i-last.i<10){
      if(v<=last.v)continue
      result.pop()
    }
    result.push({i,v:Math.min(3,v)})
  }
  return result
}
function initialTempo(motion,hits){
  if(hits.length<8)return 0
  const values=new Float64Array(603)
  // Limit cost on long recordings to one attack out of every few.
  const every=Math.max(1,Math.floor(hits.length/3000))
  for(let j=0;j<hits.length;j+=every){
    const {i,v}=hits[j]
    for(let lag=43;lag<values.length&&i+lag+1<motion.length;lag++){
      const n=i+lag
      values[lag]+=v*(motion[n]*.5+(motion[n-1]+motion[n+1])*.25)
    }
  }
  function at(k){
    const i=k|0
    return values[i]+(values[i+1]-values[i])*(k-i)
  }
  let best=0,top=-1
  for(let q=68*5;q<=190*5;q++){
    const period=hz*300/q
    const score=(.42*at(period)+.24*at(2*period)+.1*at(3*period)+.24*at(4*period))*(q>475&&q<770?1.021:1)
    if(score>top){best=q/5;top=score}
  }
  return best
}
function refineTempo(n,hits,guess){
  // Accumulate phase at the fundamental, the half-beat and the quarter
  // beat. Short windows make this less brittle when the drummer drifts.
  const window=Math.min(n,90*hz)
  let best=guess,top=0
  const total=hits.reduce((a,h)=>a+h.v,0)
  const trial=bpm=>{
    const k=tau*bpm/(60*hz)
    let edge=window,sum=0,u=0,v=0,u2=0,v2=0,u4=0,v4=0
    function score(){
      sum+=Math.sqrt(u*u+v*v)+.67*Math.sqrt(u2*u2+v2*v2)+.27*Math.sqrt(u4*u4+v4*v4)
      u=v=u2=v2=u4=v4=0
    }
    for(const {i,v:w} of hits){
      if(i>=edge){score();edge+=window}
      const a=i*k,s=Math.sin(a),c=Math.cos(a),sc=2*s*c,cc=c*c-s*s
      u+=w*c;v+=w*s;u2+=w*cc;v2+=w*sc;u4+=w*(cc*cc-sc*sc);v4+=w*2*cc*sc
    }
    score()
    if(sum>top){top=sum;best=bpm}
  }
  for(let j=-40;j<=40;j++)trial(guess+j*.04)
  const mid=best
  for(let j=-9;j<=9;j++)trial(mid+j*.005)
  const bpm=Math.abs(Math.round(best)-best)<.035?Math.round(best):Math.round(best*100)/100
  return {bpm,strength:top/(total*1.94)}
}
export function nearBeat(point,anchor,bpm){
  return anchor+Math.round((point-anchor)*bpm/60)*60/bpm
}
export function anchorAt(hits,bpm,target,seconds){
  const period=60/bpm
  const size=96,grid=new Float32Array(size)
  const center=clamp(target,Math.min(16,seconds*.5),Math.max(seconds-16,seconds*.5))
  let total=0
  for(const h of hits){
    const t=h.i/hz
    if(Math.abs(t-center)>24)continue
    const k=Math.round(size*(t/period%1))
    const w=h.v*h.v
    for(let i=-5;i<=5;i++)grid[(k+i+size)%size]+=w*(1-Math.abs(i)/6)
    total+=w
  }
  if(!total)return {first:target,fit:0}
  let p=0
  for(let i=1;i<grid.length;i++)if(grid[i]>grid[p])p=i
  const phase=p/size*period
  let first=nearBeat(target,phase,bpm)
  if(first<-.022)first+=period
  if(first>seconds)first-=period
  return {first:clamp(first,0,seconds),fit:grid[p]/total}
}
export function analyseRecord(data,rate){
  if(!(rate>0&&data?.length/rate>=5))throw Error('Use a track at least five seconds long.')
  const {movement,wave,bass,peak,rms}=summarize(data,rate)
  if(!Number.isFinite(rms)||rms<.00008||!Number.isFinite(peak)||peak>8)throw Error('No usable pulse in this file. Try a different record.')
  const hits=attacks(movement)
  const coarse=initialTempo(movement,hits)
  const guess=coarse?refineTempo(wave.length,hits,coarse):{bpm:120,strength:0}
  const start=wave.findIndex(x=>x>Math.max(peak*.09,.0001))/hz
  const end=wave.findLastIndex(x=>x>peak*.055)/hz
  const length=data.length/rate
  const {first,fit}=anchorAt(hits,guess.bpm,start,length)
  const anchor=fit>.3||fit>.13&&Math.abs(first-start)<.08?first:start
  return {wave,bass,hz,anchor,fit,start,end,peak,rms,length,hits,...guess}
}
