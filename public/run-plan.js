import {schedule,onClock,moveName} from './set-route.js'
import {generated,playable,makeCut,span} from './set-model.js'
import {rooms} from './engine.js'
export const monitorModes=['Master','Cue both','Next only']
export const startModes=['Match & cue','Start by hand','By ear']
export const names=['A','B']
export const tempoOf=c=>c.bpm||0
export const goalOf=r=>r.method==='cut'?'Cut on one':r.method==='stem'?'Pass the hook':r.method==='trade'?'Trade the bass':'Long blend'
export const captureLimit=905
export const timeLabel=onClock
export function available(plan,i=0){
  const cuts=i?plan.tracks.slice(i-1,i+1):plan.tracks
  if(cuts.length<2)return 'Choose two or more records to play a set.'
  for(const t of cuts){
    if(!playable(t))return 'Attach local audio for '+t.title+' or use a Nightshift record.'
    if(!generated(t)&&(t.file.size>160*1024**2||t.length>720))return t.title+' needs a file up to 160 MB and 12 minutes per record.'
    if(!t.length||span(t)<2)return 'Leave at least two seconds of music in '+t.title+'.'
  }
  return ''
}
// Convert planning times to a compact score for the mixer. Only this array
// of plain numbers crosses the transport thread. File objects stay outside.
export function runPlan(plan,{change=0,method=0,tape=false,paid=false}={}){
  if(!Number.isInteger(change)||change<0||change>=plan.tracks.length)throw Error('Choose a change in this plan.')
  const problem=available(plan,change)
  if(problem)throw Error(problem)
  const scheduled=schedule(plan),all=scheduled.steps
  const pick=change?all.slice(change-1,change+1):all
  const use=change?pick[1]:null
  const from=change?Math.max(pick[0].at,use.at-16*60/(pick[0].cut.bpm||120)):0
  const until=change?Math.min(pick[1].until,pick[0].until+16*60/(use.cut.bpm||120)):scheduled.duration
  const slot=plan.minutes*60
  if(paid&&(change||slot>until+.1||!rooms[plan.room]||!pick[1]||pick[1].at+Math.max(2,pick[1].move.seconds)>slot+.01))throw Error('A booking needs at least two records and music for the entire slot.')
  const duration=paid?Math.min(until,slot):until-from
  const deckSteps=pick.filter(s=>s.at<from+duration).map(({cut:t,i,at,until,focus,move},j)=>{
    const {speed=1,seconds=0,used=0,rampSource=0,ramp=0,method='drift',bars=0,f=1}=move||{}
    return {j,i,at:at-from,mid:focus-from,end:Math.min(duration,until-from),seconds,speed,used,rampSource,ramp,method,bars,f,
      cue:t.cue,stop:t.end||t.length,bpm:tempoOf(t),original:generated(t),name:moveName(move)}
  })
  if(![0,1,2].includes(method))throw Error('Choose a launch style.')
  const steps=deckSteps.map(s=>({...s,cut:plan.tracks[s.i]}))
  const script={duration,method,paid,tape:!!tape&&duration<=captureLimit,steps:deckSteps}
  return {name:plan.name,room:plan.room,change,steps,script,duration,from,paid,minutes:plan.minutes}
}
export const canFinish=(s,duration)=>s.at+Math.max(.38,s.seconds||0)<=duration+.01
export const cleanHandoff=q=>q.clean!=null&&q.levelSet&&q.lowSet
export function bookingOption(plan,unlocked){
  if(plan.room>unlocked)return 'Unlock this venue in Career first.'
  const r=schedule(plan)
  if(r.duration+.1<plan.minutes*60)return 'Add '+onClock(plan.minutes*60-r.duration)+' of music for a paid slot.'
  if(!r.steps[1]||r.steps[1].at+Math.max(2,r.steps[1].move.seconds)>plan.minutes*60+.01)return 'Finish your first handoff before the slot ends.'
  return ''
}
export function practiceDemo(){
  const song=(title,bpm,genre,key)=>({song:{title,bpm,genre,key,artist:'Nightshift'}})
  const track=(cut,bars,note)=>makeCut({...cut,cue:32*60/cut.song.bpm,end:(32+bars*4)*60/cut.song.bpm,note,bars:8})
  return {name:'Three in a row',minutes:10,room:0,tracks:[
    track({...song('Coral Room',120,1,7),energy:4},20,'Count four bars into the groove.'),
    track({...song('Saturday Sun',122,0,0),method:'trade',energy:6},24,'Bring the hats in first. Exchange lows on bar five.'),
    track({...song('Orchid',124,2,5),method:'stem',energy:8},16,'Try a looped hook before the bass exchange.')
  ]}
}
export function notesForRow(r,steps){
  const src=steps[r.j-1],dest=steps[r.j],target=dest.at
  const pulse=60/(src.bpm||120),offset=(r.start-target)/pulse
  const copy=[]
  if(r.start==null)copy.push('The new record never started. Count from four before its cue.')
  else if(Math.abs(offset)>.23)copy.push('Launch '+Math.abs(offset).toFixed(2)+' beats '+(offset>0?'late.':'early.')+' Listen to the first two kicks.')
  if(r.on==null)copy.push('No audible handoff reached the master. Check the fader, low end and cue monitor.')
  else{
    if(dest.method==='cut'){
      const lag=(r.on-target)/pulse
      copy.push(Math.abs(lag)<.22?'The cut reached the master on the target beat.':'The cut reached the master '+Math.abs(lag).toFixed(2)+' beats '+(lag<0?'early.':'late.'))
    }
    if(dest.seconds&&r.dual>.01)copy.push(r.dual.toFixed(1)+' s with both decks on air.')
    if(dest.seconds&&r.phase>.21)copy.push('The grids moved more than a fifth of a beat apart. Listen for a double kick.')
    if(r.stack>.86)copy.push('Both low controls stayed open for '+r.stack.toFixed(1)+' s in the blend. Check for buildup.')
    else if(r.thin>1.36)copy.push('Both low controls stayed down for '+r.thin.toFixed(1)+' s. Was the space deliberate?')
    else if(dest.seconds&&r.trade!=null){
      const lag=(r.trade-dest.mid)/pulse
      copy.push(Math.abs(lag)<.28?'Bass traded on the planned beat.':'Bass traded '+Math.abs(lag).toFixed(1)+' beats '+(lag<0?'before':'after')+' the planned midpoint.')
    }else if(dest.method==='trade')copy.push('Try the low trade on bar '+(dest.bars/2+1)+'.')
    if(dest.method==='stem'&&src.original&&dest.original)copy.push(r.loop>.2?'You carried the outgoing hook for '+r.loop.toFixed(1)+' s. Check how its last note lands.':'Try carrying four bars of the old hook over the new backing.')
    if(r.clean==null)copy.push('Hold the new channel open with its bass restored until the old record ends.')
    else if(!cleanHandoff(r))copy.push('Finish the fader and bass moves yourself. Recover keeps the music playing.')
    else if(r.nudges||r.match)copy.push([r.nudges?r.nudges+' nudge'+(r.nudges===1?'':'s'):'',r.match?'Sync × '+r.match:''].filter(Boolean).join(' · ')+'.')
    else if(!copy.length)copy.push('The next deck reached full level. Listen for a change in weight.')
  }
  const t=r.trade??r.on??target
  return {tag:'Deck '+names[r.j%2]+' · '+dest.cut.title,copy:copy.join(' '),t:Math.max(0,t),j:r.j}
}
