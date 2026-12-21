// These are alternate locations for existing promoters. Dates, audience briefs,
// score, rewards and saved eight-stop tours stay keyed to the original booking.
export const extraStages=[
  {key:'cellar',venue:2,stage:1,name:'Cellar 04',type:'Renegade basement',city:'Essex Cut',art:8},
  {key:'pier',venue:5,stage:6,name:'Pier 19',type:'Waterfront warehouse',city:'Hudson slips',art:9}
]
export function venueChoices(rooms){
  return [...rooms.map(({name,type,city},venue)=>({key:'',venue,name,type,city,art:venue})),...extraStages]
}
export const sideStage=(venue,key)=>extraStages.find(v=>v.venue===venue&&v.key===key)
// Remember the room as played without changing the venue ID used by the
// eight booking contracts. Ignore a stale key or a key for another room.
export const stageTag=(venue,sideKey)=>sideStage(venue,sideKey)?{sideKey}:{}
export function printCount(s){
  const earned=s.shows.filter(n=>n>0).length+s.stagePrints.length
  return earned+' / '+(s.shows.length+extraStages.length)+' prints'
}
export const playedRoom=(rooms,entry)=>location(rooms,entry?.room??entry?.id,entry?.sideKey)
export function location(rooms,venue,key){
  const base=rooms[venue],spot=sideStage(venue,key)
  return spot?{...base,...spot}:base
}
export function stageChoice(stage,key){
  return extraStages.find(v=>v.stage===stage&&v.key===key)?.key||''
}
