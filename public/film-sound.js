import {printTrack} from './single-print.js'
import {fft} from './crate-match.js'
import {Analysis} from './engine.js'
import {Spectrum} from './spectrum.js'
import {Density} from './density.js'
import {matchVideo,musicCues} from './video-plan.js'

const {round,cos,PI,min,max,sqrt,log10}=Math
export const samplesPerSecond=60
// A compact, linear sequence of measurements in the same units as the live
// stage. Sampling is independent of how long the computer takes to draw.
const keys=['energy','thump','shimmer','melody','bass','level','peak','pulse']
export const frameSize=keys.length+24
export function analysePrint(a,b,rate){
  const size=2048,half=size>>1,count=1+Math.ceil(a.length*samplesPerSecond/rate)
  const rows=new Float32Array(count*frameSize)
  const spectrum=new Spectrum(rate,half),analysis=new Analysis(),density=new Density()
  const x=new Float32Array(size),y=new Float32Array(size),bins=new Float32Array(half)
  const window=Float32Array.from({length:size},(_,n)=>.42-.5*cos(2*PI*n/size)+.08*cos(4*PI*n/size))
  for(let j=0,pos=0;j<count;j++,pos+=frameSize){
    const time=j/samplesPerSecond,dt=1/samplesPerSecond
    const start=round(time*rate)-half
    let sum=0,peak=0
    for(let i=0;i<size;i++){
      const k=start+i,amp=k<0||k>=a.length?0:.5*(a[k]+b[k])
      x[i]=amp*window[i]
      sum+=amp*amp
      peak=max(peak,Math.abs(amp))
    }
    y.fill(0);fft(x,y,false)
    let low=0,mid=0,high=0
    for(let i=1;i<half;i++){
      const power=(x[i]**2+y[i]**2)/(size*size),hz=i*rate/size
      bins[i]=10*log10(power+1e-14)
      if(hz<155)low+=power
      else if(hz<1900)mid+=power
      else if(hz<11000)high+=power
    }
    const s=analysis.sample(time,dt,sqrt(sum/size),sqrt(low),sqrt(high),sqrt(mid))
    s.energy=density.adjust(s,dt,sqrt(mid),sqrt(high))
    s.thump=min(1,sqrt(low)/max(.025,analysis.bottom*2.2))
    s.shimmer=min(1,sqrt(high)/max(.004,analysis.high*1.7))
    s.peak=peak
    for(let k=0;k<keys.length;k++)rows[pos+k]=+s[keys[k]]
    rows.set(spectrum.read(bins,dt),pos+keys.length)
  }
  return rows
}

export function dataAt(sound,t){
  const pos=min(sound.rows.length/frameSize-1,max(0,round(t*samplesPerSecond)))*frameSize
  const v={bpm:sound.bpm,bands:sound.rows.subarray(pos+keys.length,pos+frameSize)}
  for(let i=0;i<keys.length;i++)v[keys[i]]=sound.rows[pos+i]
  v.pulse=!!v.pulse
  return v
}

export function soundtrack(raw,edit,rate=48000){
  const film=matchVideo(raw,edit),{song,at,end}=film
  const print=printTrack(song,0,rate)
  const first=round(at*60*rate/song.bpm),n=min(print.frames-first,round(film.duration*rate))
  const left=print.left.slice(first,first+n),right=print.right.slice(first,first+n)
  if(left.length<n||right.length<n)throw Error('Incomplete soundtrack')
  const fadeIn=at?rate*.004:0,fadeOut=end<256?rate*.17:0
  for(let i=0;i<fadeIn;i++){
    const fade=i/fadeIn
    left[i]*=fade;right[i]*=fade
  }
  for(let i=0;i<fadeOut;i++){
    const fade=.5-.5*cos(PI*i/fadeOut)
    left[n-1-i]*=fade;right[n-1-i]*=fade
  }
  let peak=0
  for(let i=0;i<n;i++)peak=max(peak,Math.abs(left[i]),Math.abs(right[i]))
  if(peak<.001)throw Error('That section is silent. Add an instrument or choose another part of the song.')
  const events=musicCues(song).filter(v=>v.beat>=at&&v.beat<end).map(v=>({...v,t:(v.beat-at)*60/song.bpm}))
  return {left,right,rate,rows:analysePrint(left,right,rate),bpm:song.bpm,events}
}
