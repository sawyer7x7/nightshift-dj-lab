// A short drill must never shorten a booking. Durations are device settings,
// separate from career progress and from a saved set plan's own length.
export const times=[2,10,30,60]
export const defaultTime=(paid,drill)=>paid?30:drill?2:10
const pref='nightshift.times.v1'
export function setTimes(storage){
  const values={}
  const key=(paid,drill)=>paid?'gig':drill?'drill':'mix'
  const valid=(paid,n)=>times.includes(n)&&(!paid||n>=10)
  try{
    const raw=JSON.parse(storage?.getItem(pref)||'null')
    for(const mode of ['gig','drill','mix'])if(valid(mode==='gig',raw?.[mode]))values[mode]=raw[mode]
  }catch{}
  return {
    get:(paid,drill)=>values[key(paid,drill)]??defaultTime(paid,drill),
    set(paid,drill,value){
      if(!valid(paid,value))return false
      values[key(paid,drill)]=value
      try{storage?.setItem(pref,JSON.stringify(values))}catch{}
      return true
    }
  }
}
export function rememberedTimes(){
  try{return setTimes(localStorage)}catch{return setTimes()}
}
