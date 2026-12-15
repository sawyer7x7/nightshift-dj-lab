// The user isolates each source. Only levels are compared. No attempt
// is made to identify speech, recognize a song or alter a device setting.
export const routing=[
  {title:'Master music',action:'Play a steady, loud section through your master. Leave headphone cue and speech out of this pass.'},
  {title:'Headphone cue',action:'Make the master silent while a track is playing only in your headphones. Keep that cue playing for the test.'},
  {title:'Microphone',action:'Leave master music and cue silent. Speak at your usual level. Skip this check if you won’t be using a microphone.'}
]
const db=v=>20*Math.log10(Math.max(.00001,v))
export function measureFeed(frames){
  const levels=frames.filter(f=>!f.lost&&Number.isFinite(f.level)).map(f=>db(f.level)).sort((a,b)=>a-b)
  if(levels.length<32||levels.length<frames.length*.93)return {lost:true}
  const at=p=>levels[Math.floor((levels.length-1)*p)]
  return {median:at(.5),loud:at(.95),max:levels.at(-1),peak:db(Math.max(0,...frames.map(f=>f.peak||0))),hot:frames.filter(f=>f.peak>.988).length}
}
export const readDb=v=>v<=-85?'Below −85 dBFS':Math.round(v)+' dBFS'
export function routingReport(out){
  const [master,cue,mic]=out
  const levelOk=master&&!master.lost&&master.median>=-46&&master.loud>=-41
  const limit=levelOk?Math.min(-56,master.median-24):-56
  const results=out.map((m,i)=>{
    if(!m)return {state:'skipped',label:'Skipped',copy:'Repeat if you use the mic later.'}
    if(m.lost)return {state:'retry',label:'Input interrupted',copy:'Check sharing and repeat this pass.'}
    if(!i){
      if(!levelOk)return {state:'retry',label:'Master too quiet',copy:'Check that the chosen feed carries the master. If the ASIO output is missing, try a different recording input.'}
      if(m.hot>2)return {state:'caution',label:'Peaks near full scale',copy:'Check the master and input gain, then retest for headroom.'}
      return {state:'clear',label:'Music present',copy:'The master was clearly above the game’s input threshold.'}
    }
    if(!levelOk)return {state:'retry',label:'No reference',copy:'Test the master again first.'}
    if(m.loud>limit||m.max>limit+10)return {state:'leak',label:'Signal picked up',copy:(i===1?'Cue or other sound':'Speech or other sound')+' reached the feed. Try a master-only output, then repeat.'}
    return {state:'clear',label:'Quiet sample',copy:'No clear signal during this check.'}
  })
  const ok=results.length===3&&results.every(x=>x.state==='clear')
  const quiet=results.length===3&&results.slice(0,2).every(x=>x.state==='clear')&&results[2].state==='skipped'
  return {results,ok,heading:ok?'Master came through alone':quiet?'Master and cue checked':'Check the feed again',
    note:ok?'Both private passes stayed quiet. Repeat if your routing changes.':quiet?'The mic wasn’t tested. Check it before playing with a live mic.':'Check the flagged passes. These level comparisons can’t tell you what produced the sound.'}
}
