// A supervised listening exercise for the supplied pairs at their original
// tempos. Correlate the actual musical transients against a copy of each WAV.
// Common leading silence and capture latency cancel in the relative offset.
export const hz=4000

// Stream a short moving average before reducing the sample rate. Preserve
// fractional positions so 44.1 and 48 kHz feeds can be compared on one clock.
export function reduce(left,right,rate){
  const n=Math.floor(left.length*hz/rate)
  const low=new Float32Array(n),upper=new Float32Array(n),sound=new Float32Array(n)
  const span=rate/hz
  const a=1-Math.exp(-2*Math.PI*1720/rate)
  let l=0,m=0,r=0,lp=0,lp2=0,prev=0,j=0,next=span
  for(let i=0;i<left.length&&j<n;i++){
    const v=right?(left[i]+right[i])*.5:left[i]
    l+=a*(v-l);m+=a*(l-m);r+=a*(m-r)
    if(i+1>=next){
      const s=r+(prev-r)*(i+1-next)
      lp+=.201*(s-lp);lp2+=.201*(lp-lp2)
      low[j]=lp2;sound[j]=s
      upper[j]=s-(j?sound[j-1]:0)
      j++;next=(j+1)*span
    }
    prev=r
  }
  return {low,upper,sound}
}

export function fft(r,i,back){
  const n=r.length
  for(let a=1,b=0;a<n;a++){
    let bit=n>>1
    for(;b&bit;bit>>=1)b^=bit
    b|=bit
    if(a<b){
      const u=r[a],v=i[a]
      r[a]=r[b];i[a]=i[b];r[b]=u;i[b]=v
    }
  }
  for(let size=2;size<=n;size*=2){
    const half=size/2,d=(back?2:-2)*Math.PI/size,c=Math.cos(d),s=Math.sin(d)
    for(let k=0;k<n;k+=size){
      let x=1,y=0
      for(let u=k;u<k+half;u++){
        const v=u+half,real=x*r[v]-y*i[v],imag=y*r[v]+x*i[v]
        r[v]=r[u]-real;i[v]=i[u]-imag
        r[u]+=real;i[u]+=imag
        const tmp=x*c-y*s;y=y*c+x*s;x=tmp
      }
    }
  }
}

const energy=arr=>{
  let sum=0
  for(let i=0;i<arr.length;i++)sum+=arr[i]*arr[i]
  return sum
}

export function positions(heard,refs){
  const n=2**Math.ceil(Math.log2(heard.length+Math.max(...refs.map(v=>v.length))))
  const x=new Float32Array(n),y=new Float32Array(n)
  const power=energy(heard)
  x.set(heard);fft(x,y,false)
  const r=new Float32Array(n),i=new Float32Array(n)
  return refs.map(ref=>{
    r.fill(0);i.fill(0);r.set(ref);fft(r,i,false)
    for(let j=0;j<n;j++){
      const a=r[j],b=i[j]
      r[j]=x[j]*a+y[j]*b;i[j]=y[j]*a-x[j]*b
    }
    fft(r,i,true)
    const norm=Math.sqrt(energy(ref)*power)*n||1
    const winners=[]
    for(let k=0;k<9;k++){
      let top=0,index=0
      for(let j=0;j<n;j++)if(Math.abs(r[j])>top){top=Math.abs(r[j]);index=j}
      if(top<=.012*norm)break
      const pos=index>=heard.length?index-n:index
      winners.push({pos,ratio:r[index]/norm})
      for(let j=index-128;j<=index+128;j++)r[j&(n-1)]=0
    }
    return winners
  })
}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const median=v=>{
  if(!v.length)return null
  v.sort((a,b)=>a-b)
  return (v[(v.length-1)>>1]+v[v.length>>1])*.5
}

// Score a short interval. Only samples shared by the recording and reference
// enter the normalization. The signed coefficient distinguishes a weak match
// from hearing the opposite deck's similar percussion.
function fit(x,y,left,right,lag,stride=1){
  const start=Math.max(0,left,lag),end=Math.min(right,x.length,y.length+lag)
  if(end-start<(right-left)*.35)return 0
  let a=0,b=0,c=0
  for(let i=start;i<end;i+=stride){
    const u=x[i],v=y[i-lag]
    a+=u*u;b+=u*v;c+=v*v
  }
  return a>1e-10&&c>1e-10?b/Math.sqrt(a*c):0
}

function locate(heard,ref,left,right,center,range,stride){
  let lag=center,r=0
  for(let i=center-range;i<=center+range;i++){
    const hit=fit(heard.upper,ref.upper,left,right,i,stride)
    if(Math.abs(hit)>Math.abs(r)){r=hit;lag=i}
  }
  return {lag,r}
}

// Repeated riffs produce multiple peaks a phrase apart. Compare the details
// across many short windows, including each variation, before choosing one.
// Small discrepancies between audio device clocks are allowed.
function candidate(heard,ref,pos,beat){
  const points=[]
  let score=0
  for(let j=0;j<160;j+=2){
    const left=pos+Math.round(j*beat),right=pos+Math.round((j+2)*beat)
    if(right<=0||left>=heard.sound.length)continue
    const {lag,r}=locate(heard,ref,left,right,pos,37,7)
    if(Math.abs(r)<.2)continue
    const strength=fit(heard.upper,ref.upper,left,right,lag,2)
    const body=fit(heard.sound,ref.sound,left,right,lag,3)
    const value=.6*Math.abs(strength)+.4*Math.sign(strength)*body
    score+=Math.max(0,value-.27)**2
    if(value>.5)points.push({k:(j+1)*beat,lag,strength})
  }
  const slopes=[]
  for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
    const a=points[i],b=points[j]
    if(b.k-a.k>beat*12)slopes.push((b.lag-a.lag)/(b.k-a.k))
  }
  const skew=clamp(median(slopes)||0,-.00064,.00064)
  const offset=median(points.map(p=>p.lag-p.k*skew))??pos
  const sure=points.filter(p=>Math.abs(p.lag-offset-p.k*skew)<2.5).length
  return {offset,skew,score,sure,polarity:Math.sign(median(points.map(p=>p.strength))||1)}
}

function search(heard,refs,bpm){
  const beat=hz*60/bpm
  const peaks=positions(heard.upper,refs.map(q=>q.upper))
  return peaks.map((choices,id)=>{
    const top=choices[0]&&Math.abs(choices[0].ratio)
    const tested=choices.filter(q=>Math.abs(q.ratio)>=Math.max(.042,top*.56)).slice(0,7)
      .map(q=>candidate(heard,refs[id],q.pos,beat)).sort((a,b)=>b.score-a.score)
    const best=tested[0]
    if(!best||best.score<1.25||best.sure<5)return null
    best.margin=1-(tested[1]?.score||0)/best.score
    return best
  })
}
// If a device clock smeared the match, recheck on a corrected clock. A
// repeated hook can otherwise look like an entrance a full phrase earlier.
// Project both fitted models back to recording time for playback and graphs.
export function matchPair(heard,refs,bpm){
  const first=search(heard,refs,bpm)
  const good=first.filter(q=>q&&q.sure>=7)
  if(!good.length)return first
  const skew=median(good.map(q=>q.skew))
  if(good.some(q=>Math.abs(q.skew)>.00031))return first.map(q=>Math.abs(q?.skew||0)>.00031?null:q)
  if(Math.abs(skew)<.000082||good.some(q=>Math.abs(q.skew-skew)>.000042))return first
  const ratio=1+skew
  const resample=x=>{
    const y=new Float32Array(Math.floor((x.length-1)/ratio))
    for(let j=0;j<y.length;j++){
      const k=j*ratio,i=Math.floor(k)
      y[j]=x[i]+(x[i+1]-x[i])*(k-i)
    }
    return y
  }
  const next=search({upper:resample(heard.upper),sound:resample(heard.sound)},refs,bpm)
  return next.map(q=>{
    if(!q||Math.abs(q.skew)>.000105)return null
    return {...q,offset:q.offset*ratio,skew:(1+q.skew)*ratio-1}
  })
}

// Estimate the two source levels together. A solo reference shouldn't
// receive credit for the other record when they share the same drum hit.
function separate(x,a,b,left,right,u,v,pa,pb){
  let aa=0,ab=0,bb=0,ax=0,bx=0,xx=0
  for(let i=left;i<right;i++){
    const A=i<u||i-u>=a.length?0:a[i-u]*pa
    const B=i<v||i-v>=b.length?0:b[i-v]*pb
    const X=x[i]
    aa+=A*A;ab+=A*B;bb+=B*B;ax+=A*X;bx+=B*X;xx+=X*X
  }
  aa+=1e-9;bb+=1e-9
  const den=aa*bb-ab*ab
  let da=(ax*bb-bx*ab)/den,db=(bx*aa-ax*ab)/den
  if(da<0){da=0;db=Math.max(0,bx/bb)}
  if(db<0){db=0;da=Math.max(0,ax/aa)}
  const fit=clamp((da*ax+db*bx)/(xx+1e-10))
  const conf=(n,d)=>Math.sqrt(clamp(1-(xx*(1-fit)+1e-9)/(xx-Math.max(0,n)**2/d+1e-9)))
  return {gain:[da,db],confidence:[conf(bx,bb),conf(ax,aa)],fit,power:xx/(right-left)}
}

function local(heard,refs,models,left,right,beat){
  const mid=.5*(left+right)
  const centers=models.map(m=>Math.round(m.offset+(mid-m.offset)*m.skew))
  const [p,q]=models.map(m=>m.polarity)
  const rough=separate(heard.upper,refs[0].upper,refs[1].upper,left,right,...centers,p,q)
  const options=centers.map((lag,i)=>{
    // Look for a small jog away from the main match. Subtract the other
    // source first so a louder, aligned clap can't hide a quieter entrance.
    const o=[lag],k=1-i
    if(rough.confidence[i]>.55)return o
    const residue=new Float32Array(right-left),ref=refs[k].upper,gain=rough.gain[k]*models[k].polarity
    for(let t=left;t<right;t++){
      const j=t-centers[k]
      residue[t-left]=heard.upper[t]-(j>=0&&j<ref.length?gain*ref[j]:0)
    }
    const v=locate({upper:residue},refs[i],0,right-left,lag-left,425,6)
    const moved=v.lag+left
    if(v.r*models[i].polarity>.16&&moved!==lag)o.push(moved)
    return o
  })
  let best=null
  for(const u of options[0])for(const v of options[1]){
    const upper=separate(heard.upper,refs[0].upper,refs[1].upper,left,right,u,v,p,q)
    const changed=Number(Math.abs(u-centers[0])>2)+Number(Math.abs(v-centers[1])>2)
    const value=upper.fit-.006*changed
    if(best&&best.value>=value)continue
    const low=separate(heard.low,refs[0].low,refs[1].low,left,right,u,v,p,q)
    best={lag:[u,v],upper,low,value,t:mid/hz,beat}
  }
  return best
}
const useful=(band,k)=>band.confidence[k]>.25&&band.gain[k]>0

function baseline(windows,k,band){
  const levels=windows.filter(w=>useful(w[band],k)).map(w=>w[band].gain[k]).sort((a,b)=>b-a)
  return median(levels.slice(0,Math.max(2,Math.ceil(levels.length*.27))))
}

export function mapOverlap(heard,refs,models,bpm){
  const [a,b]=models
  if(!a||!b)return null
  const nominal=hz*60/bpm,beat=nominal*(1+a.skew),entry=(b.offset-a.offset)/beat
  const windows=[]
  // One reading per two A beats. Include solo music either side for context.
  for(let j=-16;j<=176-entry;j+=2){
    const left=Math.max(0,Math.round(b.offset+j*beat))
    const right=Math.min(heard.upper.length,Math.round(b.offset+(j+2)*beat))
    if(right-left<beat)continue
    const row=local(heard,refs,models,left,right,j+1)
    windows.push(row)
  }
  const gain=[0,1].map(k=>baseline(windows,k,'upper'))
  const bass=[0,1].map(k=>baseline(windows,k,'low'))
  if(gain.includes(null)||bass.includes(null))return {entry,windows:[],bAt:b.offset/hz}
  for(const w of windows){
    w.level=[0,1].map(k=>useful(w.upper,k)?clamp(w.upper.gain[k]/gain[k],0,1.25):0)
    w.bottom=[0,1].map(k=>useful(w.low,k)?clamp(w.low.gain[k]/bass[k],0,1.25):0)
    // The two local lag values are measured at the same recording time.
    // Their difference is in reference samples, before the clock correction.
    w.offset=(w.lag[1]-w.lag[0])/nominal
  }
  return {entry,bAt:b.offset/hz,beat:beat/hz,windows,gain,bass}
}
