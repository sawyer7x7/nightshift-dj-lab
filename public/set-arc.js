// Energy totals for a free take whose length is unknown until it ends.
// Store the measured error for all three targets. Averaging energy before
// measuring error would give a fluctuating performance a different grade.
const blank=()=>Array.from({length:3},()=>({sum:0,time:0}))
const add=(v,b)=>v.map((n,i)=>n+b[i])
export class OpenArc{
  constructor(target){
    this.target=target;this.store=[];this.width=.3
  }
  measure(t,dt,energy){
    if(!(dt>0)||!Number.isFinite(t)||!Number.isFinite(energy))return
    const bins=this.store
    if(t<=(bins.at(-1)?.end??-1))return
    const index=()=>Math.floor(Math.max(0,t-dt*.5)/this.width)
    while(bins.length>=2048&&index()!==bins.at(-1).key){
      this.width*=2
      let n=0
      for(let i=0;i<bins.length;i++){
        const b=bins[i]
        b.key=Math.floor(b.key/2)
        const previous=bins[n-1]
        if(previous?.key===b.key){
          previous.end=b.end;previous.values=add(previous.values,b.values)
        }else bins[n++]=b
      }
      bins.length=n
    }
    let b=bins.at(-1)
    if(!b||b.key!==index()){
      b={key:index(),begin:Math.max(0,t-dt),values:[0,0,0,0,0,0,0]}
      bins.push(b)
    }
    b.end=t
    const a=b.values
    a[0]+=dt;a[1]+=dt*energy
    for(let k=0;k<3;k++)a[2+k]+=dt*Math.max(0,Math.abs(energy-this.target[k])-.1)
    if(energy>this.target[0]+.24)a[5]+=dt
    if(energy<this.target[2]-.2)a[6]+=dt
  }
  scale(duration){
    const result={phases:blank(),targetError:0,early:0,late:0}
    if(!(duration>0))return result
    for(const {begin,end,values:a} of this.store){
      const span=end-begin
      if(!(span>0))continue
      for(let i=0;i<3;i++){
        const share=Math.max(0,Math.min(end,duration*(i+1)/3)-Math.max(begin,duration*i/3))/span
        if(!share)continue
        result.phases[i].time+=share*a[0];result.phases[i].sum+=share*a[1]
        result.targetError+=share*a[i+2]
        if(!i)result.early+=share*a[5]
        if(i===2)result.late+=share*a[6]
      }
    }
    return result
  }
}

const reliable=k=>['OS2L','Deck','Estimated','Tapped'].includes(k)
const tolerance=bpm=>Math.max(2.5,bpm*.023)
const label=x=>Math.round(x)+' BPM'
const nearDouble=(a,b)=>Math.abs(Math.max(a,b)/Math.min(a,b)-2)<.047
export class TempoMap{
  constructor(){
    this.path=[];this.stride=.24;this.next=0;this.moves=[];this.reset()
  }
  reset(){
    this.test=null;this.held=null;this.seen=-100;this.prior=null
  }
  sample(t,bpm,source,signal){
    const ok=signal&&Number.isFinite(bpm)&&bpm>=40&&bpm<=260&&reliable(source)
    if(t-this.seen>5)this.reset()
    if(!ok||t-this.seen>.8)this.test=null
    if(ok){
      this.seen=t
      if(!this.test||Math.abs(this.test.value-bpm)>tolerance(bpm)){
        this.test={value:bpm,at:t,source}
      }else{
        const run=this.test
        run.value+=(bpm-run.value)*.08
        if(t-run.at>=(source==='Estimated'?3.6:2.2)){
          const v=run.value
          const old=this.held
          if(!old||Math.abs(v-old.value)>tolerance(v)){
            const entry={value:v,at:run.at,source}
            if(old&&Math.abs(v-old.value)>=Math.max(6,old.value*.052)&&this.prior&&t-this.prior.at>5&&source!=='Tapped'&&old.source!=='Tapped'){
              const half=nearDouble(v,old.value)
              const tag=half?'Tempo feel':'Tempo change'
              const prefix=source==='Estimated'||old.source==='Estimated'?'Estimate':'Deck timing'
              const what=half?'This could be a half-time feel or an octave error in the count. Tap the pulse and listen across the change.':
                'Count four beats on either side. Did the outgoing phrase make the new pace easy to follow?'
              const move={t:entry.at,from:old.value,to:v,half,tag,copy:prefix+' · '+label(old.value)+' to '+label(v)+'. '+(prefix==='Estimate'?'Listen from a few seconds earlier. ':'')+what}
              if(!this.moves.length||move.t-this.moves.at(-1).t>4){
                this.moves.push(move)
                if(this.moves.length>90)this.moves.shift()
              }
            }
            this.held=entry;this.prior=entry
          }
          this.first??=v;this.last=v
          this.low=Math.min(this.low??v,v)
          this.high=Math.max(this.high??v,v)
        }
      }
    }
    if(t>=this.next){
      if(this.path.length>=1800){
        const compact=[]
        for(let i=0;i<this.path.length;i+=2){
          const a=this.path[i],b=this.path[i+1]
          compact.push(a.bpm&&b.bpm?b:{t:a.t,bpm:0})
        }
        this.stride*=2;this.path=compact
      }
      this.path.push({t,bpm:ok?bpm:0})
      this.next=t+this.stride
    }
  }
  notes(into){
    const selected=[...this.moves].sort((a,b)=>Math.abs(b.from-b.to)-Math.abs(a.from-a.to)).slice(0,3)
    for(const {t,tag,copy} of selected)into.push({t,tag,copy})
  }
  overview(){
    if(!this.first)return ''
    const from=Math.round(this.first),to=Math.round(this.last),low=Math.round(this.low),high=Math.round(this.high)
    return high-low<=2?'Steady pulse near '+label(this.last):
      'Stable readings · '+from+' → '+to+' BPM  /  Range '+low+'–'+high+' BPM'
  }
}
