import {blocks,makeTrack,stepValue,labelText,lane,bandmates} from './composition.js'
export const shapes=['Wide 16∶9','Vertical 9∶16','Square 1∶1']
export const captions=['Opening titles','Music channel','Sleeve cut','Clean']
export const casting=['mila','ren','solis','zig','ara','ellis','nate','vinyl']
export const movieCams=['Director','Big stage','DJ portrait','Decks','From the booth','Footwork','Crane','Front row','Face cam','Side stage']
export const homeCams=['Director','Wide room','DJ portrait','Bed & lights','Record wall']
export const templates=[
  {name:'Bedroom to headline',venues:[8,0,1,2,6,7,7,8],cameras:[0,0,0,0,0,0,0,0]},
  {name:'Jetty at sunset',venues:[3,3,4,4,1,3,3,1],cameras:[1,2,5,0,8,0,9,6]},
  {name:'Warehouse night',venues:[0,5,5,2,2,5,2,0],cameras:[2,4,0,7,3,6,0,5]},
  {name:'One night in orbit',venues:[6,6,6,6,7,7,7,7],cameras:[1,9,2,0,8,6,5,1]},
  {name:'Live from home',venues:Array(8).fill(8),cameras:[1,2,0,2,3,0,2,4]}
]
export const scenePlan=(preset=0)=>{
  const t=templates[stepValue(preset,0,templates.length-1,0)]
  return t.venues.map((venue,i)=>({venue,cam:t.cameras[i],guest:i}))
}
export function planVideo(raw){
  const preset=stepValue(raw?.preset,0,templates.length-1,0),list=scenePlan(preset)
  const from=stepValue(raw?.from,0,7,0)
  const length=Math.min(8-from,stepValue(raw?.length,1,8,3))
  const scenes=list.map((d,i)=>{
    const v=raw?.scenes?.[i]
    const venue=stepValue(v?.venue,0,8,d.venue)
    return {venue,cam:stepValue(v?.cam,0,(venue===8?homeCams:movieCams).length-1,venue===d.venue?d.cam:0),guest:stepValue(v?.guest,0,7,d.guest)}
  })
  return {preset,scenes,from,length,shape:stepValue(raw?.shape,0,2,0),titles:stepValue(raw?.titles,0,3,0),sleeve:raw?.sleeve!==false}
}

export function matchVideo(raw,plan){
  const song=makeTrack(raw),edit=planVideo(plan)
  song.artist=labelText(raw?.artist,22)||'Nightshift'
  song.spins=Array.isArray(raw?.spins)?raw.spins.slice(0,8):[]
  const artist=song.artist+(song.guest?' × '+bandmates[song.guest].label:'')
  const at=edit.from*32,end=at+edit.length*32
  const duration=(end-at)*60/song.bpm
  return {song,edit,artist,at,end,duration}
}
export function filmSize(shape,short=720){
  if(shape===2)return [short,short]
  const long=2*Math.round(short*8/9)
  return shape===1?[short,long]:[long,short]
}
export function framesAt(duration,rate=30){
  return Math.max(1,Math.ceil(rate*duration-1e-6))
}
const roomSequence=[
  [1,2,4,5],[1,7,8,3],[9,5,4,2],[2,6,8,7],
  [9,8,2,3],[6,4,5,1],[7,2,8,9],[1,5,4,6]
]
const bedroomSequence=[[1,2],[2,3],[1,4],[2,1],[3,4],[1,2],[2,4],[2,1]]
const unit=t=>Math.min(1,Math.max(0,t))
export function shotAt(film,t,still=false){
  const {at,end,song,edit}=film
  const beat=Math.max(at,Math.min(end-1e-6,at+t*song.bpm/60+1e-9))
  const block=Math.floor(beat/32),pos=beat-block*32
  const scene=edit.scenes[block],home=scene.venue===8
  const sequence=home?bedroomSequence[block]:roomSequence[block]
  const count=scene.cam||still?1:sequence.length
  const part=Math.min(count-1,Math.floor(pos*count/32))
  const cam=scene.cam||sequence[part]
  return {beat,block,pos,scene,home,part,cam,
    fraction:still?.5:unit(pos*count/32-part),key:block*4+part,name:blocks[block]}
}

// These cues come from the arranger, never an estimate from an audio file.
export function musicCues(song){
  const cues=[]
  const push=(beat,kind,strength=.95)=>cues.push({beat,t:beat*60/song.bpm,kind,strength})
  const hook=['voice','chop','sung','choir','reverseVox','phoneVox'].includes(song.voice)?'vocal':'melody'
  const active=(mask,n)=>lane(mask,n)&&(n!==5||song.guest)&&(n!==4||song.riff.some(x=>x>=0))
  for(let i=0;i<8;i++){
    const m=song.parts[i],last=song.parts[i-1]||0,at=32*i
    const arrives=n=>active(m,n)&&!active(last,n)
    if(i>0&&(last&5)&&!(m&5))push(at,'break')
    else if(i>0&&!(last&5)&&(m&5))push(at,'return')
    else if(arrives(2))push(at,'peak',.87)
    if(arrives(5))push(at+3,'mashup')
    if(active(m,1))push(at+(arrives(1)?4:12),'drums',arrives(1)?.88:.67)
    if(active(m,4))push(at+(arrives(4)?8:16),hook)
    else if(active(m,3))push(at+16,'melody',.7)
    if(active(m,2)&&active(m,4)&&active(m,1))push(at+24,'peak',.72)
  }
  return cues.sort((a,b)=>a.beat-b.beat)
}
