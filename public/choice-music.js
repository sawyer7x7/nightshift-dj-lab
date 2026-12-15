import {stems,byPair} from './pair-music.js'
import {encodeStereo} from './press.js'

const lanes=[0,1,2,3,4,5,6,7]
const read=mask=>mask.replace(' ','').split('').map(Number)
const {min,max,round,PI,cos,sin}=Math
const between=(a,b,t)=>a+(b-a)*t
const unit=n=>max(0,min(1,n))

// Each side contains hats / kick and bass / harmony / lead. One schedule
// drives the samples, the booth and the debrief. Instant cuts have a short
// pre-roll so a kick transient on the new downbeat comes through in full.
export function scoreLines(r,take){
  const first=read(r.start),paths=lanes.map(i=>[[0,first[i],0]])
  for(const [at,mask,length=0,affected=lanes] of take?.points||[]){
    const end=read(mask)
    for(const i of affected){
      const path=paths[i],v=end[i]
      if(path[path.length-1][1]!==v)path.push([at,v,length])
    }
  }
  return paths
}
function gain(path,beat,fade,power){
  let from=path[0][1]
  for(let j=1;j<path.length;j++){
    const [at,to,length]=path[j]
    const start=length?at:at-fade
    if(beat<start)break
    if(beat<at+length){
      const t=unit((beat-start)/(length||fade))
      if(length&&power)return to?sin(t*PI*.5):cos(t*PI*.5)
      return between(from,to,t*t*(3-2*t))
    }
    from=to
  }
  return from
}
export const mixAt=(paths,b)=>paths.map(p=>gain(p,b,0,true))

export function printChoice(r,rate=32000){
  const pair=byPair[r.pair],a=stems(pair,0,rate),b=stems(pair,1,rate)
  const {frames}=a,step=frames/32
  const parts=a.lanes.concat(b.lanes)
  // Match the same musical role across decks before comparing the takes.
  // A short brass stab can otherwise hide under the sung part. Never
  // normalize individual bars or undo the intentional low-end changes.
  const targets=[.026,.093,.032,.035]
  const trim=parts.map(([left,right],i)=>{
    let energy=0
    for(let j=0;j<frames;j+=3)energy+=left[j]**2+right[j]**2
    return min(2.8,targets[i%4]/Math.sqrt(max(1e-9,energy*1.5/frames)))
  })
  const delayFade=.008*rate/step
  let peak=0
  const versions=[...r.takes,null].map(take=>{
    const paths=scoreLines(r,take)
    const left=new Float32Array(frames),right=new Float32Array(frames)
    const delay=round((take?.delay||0)*step)
    for(let i=0;i<frames;i++){
      const beat=i/step
      let l=0,h=0
      for(let k=0;k<8;k++){
        const g=trim[k]*gain(paths[k],beat,delayFade,true)
        if(!g)continue
        const offset=k>=4?(i-delay+frames)%frames:i
        l+=g*parts[k][0][offset];h+=g*parts[k][1][offset]
      }
      const fade=take?unit((frames-1-i)/(.038*rate)):1
      left[i]=l*fade;right[i]=h*fade
      peak=max(peak,Math.abs(l),Math.abs(h))
    }
    return [left,right]
  })
  // The same gain for all three choices, so identical lead-ins remain
  // identical. Keep changes in bass weight and dynamics intact.
  const scalar=min(1.25,.88/max(.001,peak))
  for(const channels of versions)for(const output of channels)for(let i=0;i<frames;i++)output[i]*=scalar
  return {versions,frames,rate,bpm:pair.bpm}
}
export function printReply(r,index,wave){
  const {frames,rate,bpm,versions}=wave,[left,right]=versions[index],take=r.takes[index]
  const title=r.title+' - '+take.title
  const info=[['INAM',title],['IART','Nightshift Lab'],['IPRD','Floor reads'],['ICMT',bpm+' BPM / '+byPair[r.pair].key]]
  return encodeStereo({frames,rate,left,right,bpm},'Nightshift - '+title+' - '+bpm+' BPM.wav',info,[0,...take.cues.map(q=>q[0])])
}
export function contrast(r,i,j){
  const a=scoreLines(r,r.takes[i]),b=scoreLines(r,r.takes[j])
  for(let n=0;n<8;n++)for(let k=0;k<16;k++){
    const beat=n*4+k*.25
    const x=mixAt(a,beat),y=mixAt(b,beat)
    if(x.some((g,index)=>Math.abs(g-y[index])>.025))return Math.max(1,n)
  }
  return 3
}
export function compareBars(wave,i,j,bar){
  const at=n=>Math.round(wave.frames*n/8)
  const size=at(2),start=at(bar-1),out=[new Float32Array(2*size),new Float32Array(2*size)]
  for(let pass=0;pass<2;pass++){
    const version=wave.versions[pass?j:i]
    for(let k=0;k<size;k++){
      const amp=Math.min(1,k/(.001*wave.rate),(size-1-k)/(.008*wave.rate))
      const index=Math.min(wave.frames-1,start+k)
      for(let c=0;c<2;c++)out[c][pass*size+k]=amp*version[c][index]
    }
  }
  return out
}
