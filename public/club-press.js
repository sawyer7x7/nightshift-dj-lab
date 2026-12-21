import {tracks,songName} from './club-crate.js'
import {clubVoices} from './club-voices.js'
import {score} from './club-score.js'
import {encodeStereo} from './press.js'

const {PI,round,floor,ceil,min,max,sqrt,abs,exp}=Math
export const clubRate=32000
// A snare and kick may sum above unity on an unmastered drum bus. Reserve
// headroom before packing the stems, undo that scale once in the deck trim.
const pack=.625
const limit16=x=>max(-32767,min(32767,round(32767*pack*x)))
// Render one lane at a time into the same scratch buffers. The audio thread
// receives only signed 16-bit stereo planes. No synthesis runs on the UI thread.
export function cutRecord(id,rate=clubRate,{stems=true,progress=null,preview=false}={}){
  const song=tracks[id]
  if(!song||rate<8000||rate>96000)throw Error('Invalid record or sample rate')
  const startBeat=preview&&preview!=='intro'?song.cues[3]:0
  const beats=preview?24:song.beats
  const chart=score(id).filter(e=>e.at>=startBeat&&e.at<startBeat+beats),voice=clubVoices(rate)
  for(const e of chart)e.at-=startBeat
  const spb=60*rate/song.bpm,frames=round(spb*beats)
  const left=new Float32Array(frames),right=new Float32Array(frames)
  const l=new Float32Array(frames),r=new Float32Array(frames),fx=new Float32Array(frames)
  const parts=[],traces=[],bins=beats*24
  const duck=new Float32Array(frames)
  const curve=[.19,.34,.43,.47,.29,.23,.305,.36,.28][song.group]
  duck.fill(1)
  for(const ev of chart)if(ev.name==='kick'){
    const from=round(ev.at*spb)
    const length=min(floor(spb*.74),frames-from)
    for(let i=0;i<length;i++){
      const a=i/length
      duck[from+i]=min(duck[from+i],1-curve*(1-a)**3)
    }
  }
  let peak=0,squares=0
  const echoBeats=[.75,.5,.75,.75,.5,.75,.75,.5,.75][song.group]
  for(let lane=0;lane<4;lane++){
    l.fill(0);r.fill(0);fx.fill(0)
    const pcm=stems?new Int16Array(frames*2):null
    const trace=new Uint8Array(bins)
    for(const e of chart){
      if(e.lane!==lane)continue
      const start=round(spb*e.at)
      const wave=voice(e.name,e.midi,e.len)
      const len=min(frames-start,wave.length)
      const gainL=e.level*sqrt(1-e.pan),gainR=e.level*sqrt(1+e.pan),send=e.level*e.send
      for(let i=max(0,-start);i<len;i++){
        const j=start+i,s=wave[i]
        l[j]+=s*gainL;r[j]+=s*gainR
        fx[j]+=s*send
      }
    }
    const tap=round(spb*echoBeats),room=round(rate*.043)
    const buffer=new Float32Array(tap*2),alpha=1-exp(-2*PI*3900/rate),dc=1-2*PI*20/rate
    let lp=0,lastL=0,lastR=0,a=0,b=0,idx=0,bin=0,next=round(spb/24),amp=0
    for(let i=0;i<frames;i++){
      const e1=buffer[idx],e2=buffer[idx<tap?idx+tap:idx-tap]
      lp+=alpha*(fx[i]+e2*.31-lp)
      buffer[idx]=lp
      if(++idx===tap*2)idx=0
      const early=i>=room?fx[i-room]*.33:0
      const gain=(lane?duck[i]:1)*min(1,(frames-1-i)/((preview?.35:.029)*rate))
      const x=l[i]+e1*.46+e2*.8+early,y=r[i]+e1*.84+e2*.38+early
      a=dc*a+x-lastL;b=dc*b+y-lastR;lastL=x;lastR=y
      const u=gain*a,v=gain*b
      if(stems){pcm[i*2]=limit16(u);pcm[i*2+1]=limit16(v)}
      left[i]+=u;right[i]+=v
      amp=max(amp,abs(u),abs(v))
      if(i+1>=next||i===frames-1){
        trace[bin++]=min(255,round(amp*385));amp=0;next=round((bin+1)*spb/24)
      }
      if(lane===3){
        peak=max(peak,abs(left[i]),abs(right[i]))
        squares+=left[i]*left[i]+right[i]*right[i]
      }
    }
    if(stems){parts.push(pcm);traces.push(trace)}
    progress?.((lane+1)*.24)
  }
  const rms=sqrt(squares/(frames*2))
  const gain=min(.931/max(.01,peak),.159/max(.01,rms))
  const meta={id,rate,bpm:song.bpm,frames,gain,peak:peak*gain,rms:rms*gain}
  if(stems)return {...meta,parts,traces,gain:gain/pack}
  for(let i=0;i<frames;i++){left[i]*=gain;right[i]*=gain}
  return {...meta,left,right}
}
export function clubWave(id,rate=44100,progress){
  const song=tracks[id]
  const print=cutRecord(id,rate,{stems:false,progress})
  const info=[['INAM',song.title],['IART',song.artist],['IPRD','Nightshift Originals'],
    ['IGNR',song.genre],['ICMT',song.bpm+' BPM / '+song.key+' / '+song.code+' / '+song.ref]]
  return encodeStereo(print,songName(song),info,song.cues)
}
