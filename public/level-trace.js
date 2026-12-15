// Short-time power on the master bus and in the FFT bins below 155 Hz.
// Only weighted power totals survive a frame. No reconstructable audio here.
const {floor,log10,min,max,abs}=Math
const size=32768
export class LevelTrace{
  constructor(){
    this.main=new Float32Array(size);this.low=new Float32Array(size)
    this.time=new Float32Array(size);this.width=.125;this.seen=0
  }
  shrink(){
    for(const a of [this.main,this.low,this.time]){
      for(let i=0;i<size/2;i++)a[i]=a[i*2]+a[i*2+1]
      a.fill(0,size/2)
    }
    this.width*=2
  }
  sample(t,dt,s){
    if(!Number.isFinite(t)||t<=0||t>86400*7||!(dt>0&&dt<=.34)||s.lost||
       !Number.isFinite(s.lowPower)||s.lowPower<0||!Number.isFinite(s.level)||s.level<0)return
    while(t>=this.width*size)this.shrink()
    const start=max(0,t-dt),w=this.width
    this.seen+=dt
    for(let i=floor(start/w);i<=floor(t/w);i++){
      const delta=min(t,(i+1)*w)-max(i*w,start)
      this.main[i]+=s.level*s.level*delta
      this.low[i]+=s.lowPower*delta
      this.time[i]+=delta
    }
  }
  span(a,b){
    let main=0,low=0,time=0
    const w=this.width
    for(let i=max(0,floor(a/w));i<=min(size-1,floor(b/w));i++){
      const split=(min(b,(i+1)*w)-max(a,i*w))/w
      time+=this.time[i]*split
      main+=this.main[i]*split
      low+=this.low[i]*split
    }
    return time>=(b-a)*.74?{main:main/time,low:low/time}:null
  }
  inspect(t){
    const pre=this.span(t-2.5,t-.5),mid=this.span(t-.5,t+.5),post=this.span(t+.5,t+2.5)
    const ratio=(part,k)=>!part||!pre||pre[k]<1e-10?null:10*log10(max(part[k]/pre[k],.0001))
    const point=p=>({low:ratio(p,'low'),main:ratio(p,'main')})
    const center=point(mid),after=point(post)
    const bars=[]
    const step=max(this.width,.25)
    for(let i=-16;i<16;i++)bars.push(point(this.span(t+i*step,t+(i+1)*step)))
    const detail={bars,center,after,t,step}
    detail.tip=explainLevels(detail)
    return detail
  }
}
export function dbText(v){
  if(!Number.isFinite(v))return '—'
  if(v<=-40)return '≤−40 dB'
  return (v>=.05?'+':'')+(abs(v)<.05?'0.0':v.toFixed(1))+' dB'
}
export function explainLevels({center,after}){
  if([center.main,center.low,after.low,after.main].some(v=>!Number.isFinite(v))){
    return 'Choose a point with 2½ seconds of audible music on both sides. Dashes mark unavailable comparisons.'
  }
  const high=max(0,after.low),low=min(0,after.low)
  if(center.low>high+3.5&&center.low-center.main>2.5)return 'The low end swelled at the center. Listen for overlap between kick or bass parts. Try trading them on one beat.'
  if(center.low<low-4&&center.low-center.main<-2.5)return 'The low end thinned out at the center. Did you want that space? Compare a swap with the incoming bass one beat earlier.'
  if(abs(after.main)>=3)return 'The master changed level across the marker. Compare similar sections of each track in cue before touching the trims.'
  if(abs(after.low-after.main)>=3.5)return 'The balance of lows changed more than the master. Listen for a new bass sound or a change in kick weight.'
  return 'Listen for the shape of the low end as one phrase gives way to the next. A steady meter can still hide two competing notes.'
}
export function traceText(trace,t){
  const d=trace.inspect(t)
  if([d.after.main,d.after.low,d.center.low,d.center.main].some(x=>x==null))return ''
  return 'Master at center / after · '+dbText(d.center.main)+' / '+dbText(d.after.main)+
    '   Low end · '+dbText(d.center.low)+' / '+dbText(d.after.low)
}
