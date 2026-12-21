import {match,tracks} from './club-crate.js'
import {onAir} from './club-notes.js'

// Keep Sync's choice of straight, half or double time. Prefer a small pitch
// adjustment and neighboring keys, then favor a manageable energy change.
// A different energy direction can break a close tie.
export function nextTracks(from,tempo,occupied=[]){
  const lead=tracks[from]
  if(!lead)return []
  const bpm=Number.isFinite(tempo)&&tempo>0?tempo:lead.bpm
  // Keep alternate mixes in the library for deliberate A/B comparisons.
  // The three automatic suggestions should offer different songs.
  const backing=song=>song?.personal?.origin||song?.ref
  const style=song=>song.genre.endsWith('jazz house')?'Jazz house':song.genre
  const skip=new Set([from,...occupied].map(id=>backing(tracks[id])))
  const pool=[]
  for(const song of tracks){
    if(skip.has(backing(song)))continue
    const fit=match(lead,song,bpm)
    const energy=song.energy-lead.energy
    const familiar=!fit.close||!fit.related?0:song.genre===lead.genre?1.35:style(song)===style(lead)?.55:0
    const cost=fit.cost+Math.abs(energy)*.75+Math.max(0,Math.abs(fit.shift)-.08)*32-familiar
    pool.push({song,fit,energy,cost})
  }
  // Keep a way to stay in the same sound. Three equally compatible
  // records from the same family shouldn't crowd out other directions.
  const picks=[],directions=new Set(),chosenStyles=new Set()
  const rank=p=>p.cost+(directions.has(Math.sign(p.energy))?2.35:0)+(chosenStyles.has(style(p.song))?2:0)
  while(picks.length<3&&pool.length){
    pool.sort((a,b)=>rank(a)-rank(b)||a.song.id-b.song.id)
    const pick=pool.shift()
    if(skip.has(backing(pick.song)))continue
    skip.add(backing(pick.song))
    directions.add(Math.sign(pick.energy))
    chosenStyles.add(style(pick.song))
    picks.push(pick)
  }
  return picks
}

export function available(d,status=[]){
  return !!d&&!d.playing&&!d.waiting&&!d.jog&&!status[d.id]
}

// Listen to the master even when a different pair of layers is in focus.
// A quick load is only offered on a visible, stationary deck. An explicit
// library request always matches against a deck other than the target.
export function selection(state,slots,status=[],requested){
  const {decks}=state
  const loaded=d=>d&&d.id!==requested&&d.cut>=0&&!status[d.id]
  const pair=slots.map(i=>decks[i])
  const lead=onAir(state).find(loaded)||decks.find(d=>loaded(d)&&d.playing)||
    pair.find(loaded)||decks.find(loaded)
  const target=requested??pair.find(d=>d.id!==lead?.id&&available(d,status))?.id
  const occupied=decks.flatMap(d=>[d.cut,status[d.id]?.song?.id]).filter(id=>id>=0)
  return {from:lead?.cut,tempo:lead?.tempo,target,occupied}
}
