import {samples,sourceRate} from './vendor/session-kit.js'

// A worker, a live Web Audio voice and the offline printer can all request
// the same attack synchronously. Decode only the takes a song actually uses.
const decoded=new WeakMap()
const amplitudes=new Float32Array(256)
for(let i=0;i<256;i++)amplitudes[i]=Math.sign(i-128)*(256**(Math.abs(i-128)/127)-1)/255
function pcm(take){
  if(!decoded.has(take)){
    const bytes=atob(take[1]),wave=new Float32Array(bytes.length)
    for(let i=0;i<wave.length;i++)wave[i]=amplitudes[bytes.charCodeAt(i)]
    decoded.set(take,wave)
  }
  return decoded.get(take)
}
const {min,max,round,abs,ceil}=Math
export function playTake(rate,name,n,length){
  const reverse=name==='reverseVox',phone=name==='phoneVox'
  const options=samples[reverse||phone?'chop':name]
  if(!options)return null
  const pitched=options[0][0]!==0
  let take=options[0]
  if(pitched){
    for(const row of options)if(abs(n-row[0])<abs(n-take[0]))take=row
  }else take=options[abs(round(n))%options.length]
  const src=pcm(take)
  const step=sourceRate/rate*(pitched?2**((n-take[0])/12):1)
  const total=ceil((src.length-1)/step)
  const frames=pitched&&length?min(total,ceil(rate*length)):total
  const wave=new Float32Array(frames)
  const tail=min(frames*.28,rate*(pitched?.044:.009))
  let lp=0
  // Filter the short takes when transposing high or rendering a low-rate
  // preview. The interpolation uses one common clock for both channels.
  const alpha=min(1,1.4/step)
  for(let i=0;i<frames;i++){
    const p=i*step,k=Math.floor(p),x=src[k]+(p-k)*(src[k+1]-src[k])
    lp+=alpha*(x-lp)
    wave[i]=lp*min(1,max(0,(frames-1-i)/tail))
  }
  if(reverse){
    wave.reverse()
    // A swell into the next beat. Leave a short release at the
    // reversed consonant even on sustained or transposed takes.
    for(let i=0;i<frames;i++)wave[i]*=min(1,(frames-i-1)/(rate*.009),i/(rate*.012))
  }else if(phone){
    // Limit the vocal to the midrange, then saturate the transient.
    const low=1-Math.exp(-2*Math.PI*2580/rate),high=1-Math.exp(-2*Math.PI*660/rate)
    let a=0,b=0
    for(let i=0;i<frames;i++){
      a+=low*(wave[i]-a);b+=high*(a-b)
      wave[i]=Math.tanh((a-b)*2.05)*.94*min(1,(frames-i-1)/(rate*.008))
    }
  }
  return wave
}
