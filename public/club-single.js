import {printTrack} from './single-print.js'
import {makeTrack,cutId,wheel,demoError} from './composition.js'
import {previewSection} from './draft-tools.js'

// Print the same four buses as the Studio ZIP in one pass. Leave headroom
// before the shared mastering gain is known. PCM goes to the audio worklet
// while the small per-stem peak traces stay on the display thread.
export function studioCut(id,raw,rate=32000,{preview=false,progress}={}){
  const song=makeTrack(raw)
  if(!Number.isInteger(id)||rate<8000||rate>96000||!Number.isInteger(rate)||raw.id!==cutId(song)||demoError(song))throw Error('Invalid shelf record.')
  if(preview){
    const result=printTrack(song,0,rate,false,{startBar:preview==='intro'?0:previewSection(song)*8,bars:6})
    for(let i=0;i<Math.round(.24*rate);i++){
      const k=result.frames-i-1,fade=i/(.24*rate)
      result.left[k]*=fade;result.right[k]*=fade
    }
    return result
  }
  const parts=[],traces=[],bins=256*24
  const unit=8191
  const quantize=x=>Math.max(-32767,Math.min(32767,Math.round(x*unit)))
  const stem=(k,frames)=>{
    const pcm=new Int16Array(2*frames),trace=new Uint8Array(bins)
    parts.push(pcm);traces.push(trace)
    progress?.(.04+.23*k)
    let amp=0,bin=0,next=Math.round(frames/bins)
    return (i,x,y)=>{
      const fade=Math.min(1,(frames-i-1)/(.009*rate))
      pcm[i*2]=quantize(x*fade);pcm[i*2+1]=quantize(y*fade)
      amp=Math.max(amp,Math.abs(x),Math.abs(y))
      if(i+1>=next){
        trace[bin++]=Math.min(255,Math.round(amp*385))
        amp=0;next=Math.round((bin+1)*frames/bins)
      }
    }
  }
  const {frames,bpm,gain}=printTrack(song,0,rate,false,{stem})
  const descriptor={id,bpm,beats:256,code:wheel[song.key]+'A',cues:Array.from({length:8},(_,i)=>i*32)}
  progress?.(.98)
  return {id,rate,bpm,frames,parts,traces,descriptor,gain:gain*32767/unit}
}
