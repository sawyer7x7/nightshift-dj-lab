import {tracks,originals,crates} from './club-crate.js'
import {makeTrack,cutId,genres,blocks,wheel,songKeys,palettes,demoError,labelText,sourceTrack} from './composition.js'
import {nextTracks} from './club-suggest.js'

// Deck indices are session-local. Use the music fingerprint for preferences
// and hot cues, since a new pressing moves every existing shelf slot down.
export function mountShelf(items){
  tracks.length=originals
  for(const r of items){
    const song=makeTrack(r),ref=cutId(song)
    if(ref!==r.id||demoError(song)||tracks.some(t=>t.ref===ref))continue
    const {bpm,title,genre,key}=song,artist=labelText(r.artist,22)||'Nightshift'
    const density=song.parts.reduce((n,m)=>n+Number(!!(m&1))+Number(!!(m&4))+Number(!!(m&16)),0)/24
    const energy=Math.max(1,Math.min(5,Math.round((bpm-90)/32+density*3)))
    tracks.push({id:tracks.length,ref,title,artist,bpm,energy,key:songKeys[key]+'m',code:wheel[key]+'A',
      group:crates.length,genre:sourceTrack(song)?.genre||genres[genre].name,color:palettes[song.palette][3],bars:64,beats:256,
      seconds:256*60/bpm,labels:blocks,cues:blocks.map((_,i)=>i*32),
      personal:{...song,id:ref,artist,spins:r.spins?.slice(0,3)||[]}})
  }
}
export function fromShelf(code){
  const song=tracks.find(t=>t.personal&&t.ref===code)
  if(!song)return null
  return [song.id,nextTracks(song.id,song.bpm)[0].song.id]
}
export const rememberPair=pair=>pair.map(id=>tracks[id]?.personal?.id??id)
export function recallPair(saved){
  const pair=Array.isArray(saved)&&saved.length===2?saved.map(key=>
    typeof key==='string'?tracks.find(t=>t.personal&&t.ref===key)?.id:
    Number.isInteger(key)&&key>=0&&key<originals?key:null):[]
  return pair.length===2&&pair.every(id=>Number.isInteger(id))?pair:[12,13]
}
