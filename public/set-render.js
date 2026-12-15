import {byPair,practiceMaster,practiceWave} from './pair-music.js'
import {printFile,printTrack} from './single-print.js'
import {encodeStereo} from './press.js'
import {Archive} from './zip-store.js'
import {leafOf,generated,saveSet,span} from './set-model.js'
import {playlistString} from './set-import.js'
import {schedule,cueSheet} from './set-route.js'

export const maxPreview=15*60
export const maxPack=22*60
const {round,floor,min,max,abs}=Math
const fade=n=>min(1,max(0,n))
const curve=x=>x*x*(3-2*x)
const value=(data,j,k)=>data[j]+((data[j+1]??0)-data[j])*k
export function recordFile(cut){
  if(cut.pair)return practiceWave(byPair[cut.pair],cut.side)
  if(cut.song)return printFile(cut.song)
  throw Error('Choose a Nightshift record.')
}
export function playPosition(move,t){
  if(!move)return t
  if(t<=move.seconds)return t*move.speed
  const r=t-move.seconds
  if(r>=move.ramp)return move.used+move.rampSource+(r-move.ramp)
  return move.used+r*(move.speed+.5*r*(1-move.speed)/move.ramp)
}
// One source at a time. The clock and linear rate ramp are identical to the
// printed cues. Peak normalization is shared by both channels after all sums.
function addTrack(out,step,next,sound){
  const {rate,left,right,hook,hookAt}=sound
  const {cut,at,until,move}=step
  const outgoing=next?.move,release=outgoing?.seconds||0,entry=move?.seconds||0
  const first=round(at*rate),last=min(out.frames,round(until*rate)),length=until-at
  const outAt=length-release
  const alpha=1-Math.exp(-2*Math.PI*166/rate)
  const phrase=round(16*60*rate/cut.bpm)
  let lowL=0,lowR=0
  for(let i=first;i<last;i++){
    const t=(i-first)/rate
    const pos=(cut.cue+playPosition(move,t))*rate,j=min(left.length-1,floor(pos)),f=pos-j
    const isIn=t<entry,isOut=t>outAt&&release>0
    const m=isIn?move:isOut?outgoing:null
    let a=value(left,j,f),b=value(right,j,f)
    let high=1,bottom=1
    if(m){
      const u=isIn?t:t-outAt,p=fade(u/m.seconds)
      const distance=isIn?u:m.seconds-u
      high=Math.sin(Math.PI*.5*curve(fade(distance/m.seconds)))
      const swap=curve(fade((u-m.seconds*.5+.034)/.042))
      bottom=m.method==='drift'?high:isIn?swap:1-swap
      if(hook&&m.method==='stem'){
        const take=isIn?1-swap:fade(u/.018)*fade((m.seconds-u)/.018)
        a-=value(hook[0],j,f)*take;b-=value(hook[1],j,f)*take
        if(isOut&&swap<1){
          // Loop an isolated four-bar hook rather than replaying the drums.
          const slot=round(u*rate)%phrase
          const tail=min(1,slot/(rate*.007),(phrase-slot)/(rate*.012))
          const k=hookAt+slot
          const gain=.85*(1-swap)*tail
          a+=(hook[0][k]||0)*gain;b+=(hook[1][k]||0)*gain
        }
      }
    }
    lowL+=alpha*(a-lowL);lowR+=alpha*(b-lowR)
    const envelope=min(1,t/.0035,max(0,length-t)/.008)
    out.left[i]+=(high*a+(bottom-high)*lowL)*envelope
    out.right[i]+=(high*b+(bottom-high)*lowR)*envelope
  }
}
export function renderSet(plan,rate=32000,progress=()=>{}){
  const {steps,duration}=schedule(plan)
  if(!steps.length||!steps.every(v=>generated(v.cut)))throw Error('The full reference mix needs Nightshift records.')
  if(!Number.isFinite(duration)||duration>maxPreview+.01||steps.some(v=>span(v.cut)<.99))throw Error('Choose up to 15 minutes of Nightshift music.')
  if(!Number.isInteger(rate)||rate<8000||rate>44100)throw Error('Choose a supported sample rate.')
  const frames=round(duration*rate),left=new Float32Array(frames),right=new Float32Array(frames)
  const out={left,right,rate,frames,bpm:60,cues:steps.map(s=>s.at)}
  for(const step of steps){
    progress?.((step.i+1)+' / '+steps.length+'  ·  '+step.cut.title)
    const c=step.cut,next=steps[step.i+1]
    const split=step.move?.method==='stem'||next?.move?.method==='stem'
    const sound=c.song?printTrack(c.song,0,rate,split):practiceMaster(byPair[c.pair],c.side,rate,split)
    addTrack(out,step,next,sound)
  }
  let peak=.0001
  for(let i=0;i<frames;i++)peak=max(peak,abs(left[i]),abs(right[i]))
  if(!Number.isFinite(peak)||peak<.001)throw Error('Choose a section with audible music.')
  const scale=min(1.26,.90/peak)
  for(let i=0;i<frames;i++){left[i]*=scale;right[i]*=scale}
  return out
}
export function setWave(plan,progress,rate=32000){
  const out=renderSet(plan,rate,progress)
  progress?.('Packing stereo audio')
  const label=plan.name.replace(/[^\x20-\x7E]/g,'?')
  return encodeStereo(out,'Nightshift - Reference.wav',[['INAM',label+' - Reference mix'],['IART','Nightshift Lab'],['IPRD','Set builder']],out.cues)
}
export const packLength=plan=>plan.tracks.reduce((s,t)=>s+(t.length||0),0)
export function packSet(plan,progress=()=>{}){
  if(!plan.tracks.length||!plan.tracks.every(generated))throw Error('Only Nightshift music can go into a practice pack.')
  if(packLength(plan)>maxPack)throw Error('Choose up to 22 minutes of untrimmed records for one practice pack.')
  const zip=new Archive()
  const list=playlistString(plan)
  const files=new Set()
  for(const [i,t] of plan.tracks.entries()){
    if(files.has(leafOf(t)))continue
    progress?.((i+1)+' / '+plan.tracks.length+'  ·  '+t.title)
    const {data,file}=recordFile(t)
    zip.add(file,data);files.add(file)
  }
  zip.add('Nightshift.m3u8',list)
  zip.add('Cue sheet.txt',cueSheet(plan))
  zip.add('Nightshift.nightshift-set.json',saveSet(plan))
  zip.add('Read me.txt',[
    'NIGHTSHIFT  /  '+plan.name,'',
    'Extract all files together before playing. The playlist uses local filenames.',
    'Open the playlist in your DJ software or add the individual WAVs in cue sheet order.',
    'Check the beat grid and the first downbeat on each deck. Cues are printed as elapsed times.',
    'A playlist carries the order, not the mix moves. The source records have their original tempo.',
    'Rehearse the blend with your EQs and cue mix. Start quietly. These tracks include no audience FX.',
    'In Nightshift, open Set builder and load the JSON to hear the reference or change the plan.',
    'No files need to be copied into the VirtualDJ program directory.'
  ].join('\r\n'))
  return zip.finish()
}
