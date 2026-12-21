import {genres,makeTrack,changeGenre,cutId,labelText,partTemplates,sourceTrack,voices,bassSounds,drumSounds} from './composition.js'
import {boothEdit} from './record-source.js'
import {planVideo} from './video-plan.js'

const titles=[
  ['Second Sun','Solar Drift','Floating Point','Orbital Garden'],
  ['Pink Sands','Beach Radio','Tidal Crush','Afterglow'],
  ['Last Train','In Transit','Window Seat','Night Signal'],
  ['Soft Focus','Dim The Lights','Sleepless','Blue Hour'],
  ['Tailspin','Burning Sky','Free Fall','Meteor Shower'],
  ['Low Orbit','Orange Haze','Slow Current','Palm Reader']
]
export function nextTitle(song,items){
  const names=titles[song.genre],used=new Set(items.map(r=>r.title))
  const start=names.indexOf(song.title)+1
  for(let i=0;i<names.length;i++){
    const name=names[(start+i)%names.length]
    if(name!==song.title&&!used.has(name))return name
  }
  for(let i=2;;i++){
    const name=names[0]+' '+i
    if(name!==song.title&&!used.has(name))return name
  }
}

// Choose an audible eight-bar section with a lead and rhythm. Different
// arrangements introduce the hook at different times, including custom ones.
export function previewSection(song){
  const score=mask=>(mask&16?8:0)+(mask&1?4:0)+(mask&4?2:0)+(mask&2?1:0)
  return song.parts.reduce((best,mask,i)=>score(mask)>score(song.parts[best])?i:best,0)
}
export function chooseGroove(draft,genre){
  if(sourceTrack(draft))return makeTrack({genre,title:titles[genre][0]})
  if(draft.genre===genre)return makeTrack(draft)
  const next=changeGenre(draft,genre)
  if(draft.title===titles[draft.genre][0])next.title=titles[genre][0]
  // Untouched sleeves follow the new style. Deliberate cover choices stay.
  if(draft.shape===draft.genre&&draft.palette===draft.genre)next.shape=next.palette=genre
  return next
}
export const originalEdit=song=>boothEdit(sourceTrack(song))||makeTrack({genre:song.genre})

// Compare like with like on the current groove's clock. A title, cover or
// tempo change alone has nothing to audition at the matched tempo.
export function comparisonBase(song){
  const base=originalEdit(song)
  base.bpm=song.bpm
  return cutId(song)===cutId(base)?null:base
}

// A version changes only the arrangement. A sound changes only the band.
// Pick a useful preview phrase for each edit, including drum-only mixes.
export function quickVersions(song){
  const original=originalEdit(song)
  const options=[{name:'Base',parts:original.parts},...partTemplates,
    {name:'Dub',parts:[7,7,15,7,8,31,7,3]}]
  const targets=[previewSection(original),1,1,2,3]
  return options.map(({name,parts},i)=>{
    const copy=parts.slice()
    if(song.guest&&!copy.some(m=>m&32))copy[5]|=32
    const first=bit=>1+copy.findIndex(m=>m&bit)*8
    const hint='Bass at bar '+first(4)+' · Hook at bar '+first(16)
    return {name,hint,section:targets[i],active:copy.every((m,k)=>song.parts[k]===m),song:makeTrack({...song,parts:copy})}
  })
}
// A reversible shortcut. Keep the selected recording, tempo, personal
// title, hook, sleeve and guests. Both preset rows stay editable afterward.
export function surpriseEdit(song,random=Math.random){
  const pick=options=>{
    const choices=options.filter((o,i)=>i!==0&&!o.active)
    return choices[Math.floor(random()*choices.length)]
  }
  const mix=pick(quickVersions(song)),tone=pick(quickSounds(mix.song))
  return {...tone,section:mix.section,hint:mix.name+' · '+tone.name+' · Undo to restore'}
}
export function quickSounds(song){
  const styles=[
    ['Base',originalEdit(song).voice],['Warm','felt',3,'upright'],['Deep','vibes',5,'sub'],
    ['Disco','sax',4,'picked'],['Acid','acid',10,'growl']]
  return styles.map(([name,voice,drum,bass])=>({
    name,active:song.voice===voice&&song.drum===drum&&song.bass===bass,
    hint:voices[voice]+' · '+(drumSounds[drum]||'Original')+' kit · '+(bassSounds[bass]||'Original')+' bass',
    song:makeTrack({...song,voice,drum,bass}),section:previewSection(song)
  }))
}
export function freshSong(draft,items){
  // Prefer a complete unused starter. Once all six exist, move the key
  // around the circle of fifths to produce another playable arrangement.
  const used=new Set(items.map(r=>r.id))
  used.add(cutId(draft))
  for(let i=1;i<=genres.length*12;i++){
    const genre=(draft.genre+i)%genres.length
    const key=(genres[genre].key+7*Math.floor((i-1)/genres.length))%12
    const song=makeTrack({genre,key,title:''})
    // Only new drafts get these entrances. Existing arrangements and
    // legacy starter IDs keep their original saved masks.
    song.parts[0]=[11,7,3,11,19,7][genre]
    if(!used.has(cutId(song))){
      song.title=nextTitle(song,[draft,...items])
      return song
    }
  }
}
// Only fill missing parts, after an explicit request. Never replace other
// sections or notes when repairing a muted arrangement.
export function fillMissing(draft,items){
  const song=makeTrack(draft),g=originalEdit(song)
  if(!labelText(song.title))song.title=nextTitle(song,items)
  if(!song.riff.some(n=>n>=0))song.riff=g.riff.slice()
  song.parts=song.parts.map((mask,i)=>mask||g.parts[i])
  if(!song.parts.some(m=>m&3))song.parts[0]|=3
  if(!song.parts.some(m=>m&16))song.parts[2]|=16
  if(song.guest&&!song.parts.some(m=>m&32))song.parts[3]|=32
  return song
}

// Include the small camera plan in a snapshot. Trying another source can
// then be undone without carrying the last track's video into a new song.
export function editHistory(draft,shots){
  const past=[],future=[]
  const copy=(song,video)=>({draft:makeTrack(song),shots:video?planVideo(video):null})
  let current=copy(draft,shots)
  return {
    get canUndo(){return past.length>0},
    get canRedo(){return future.length>0},
    remember(song,video){
      const next=copy(song,video)
      if(JSON.stringify(next)===JSON.stringify(current))return
      past.push(current)
      if(past.length>32)past.shift()
      current=next;future.length=0
    },
    step(redo=false){
      const from=redo?future:past,to=redo?past:future
      if(!from.length)return null
      to.push(current)
      current=from.pop()
      return copy(current.draft,current.shots)
    }
  }
}
