import {logCredits} from './market.js'

// An exercise is a controlled A/B comparison. Only one musical variable
// differs. Measurements refer to these generated examples, never a claim
// that all good transitions must sound like the reference.
export const syllabus=[
  {id:'phase',name:'Catch the kick',tag:'Beatmatching',icon:'sync',
   ask:'Which incoming rim click lands right on the kick?',
   listen:'The first two kicks are your reference. Listen for a second attack at the edge of the kick.',
   reason:'A steady gap between attacks is a phase offset. A short nudge can fix it without changing tempo.',
   transfer:'Match the two tempos first. Bring the second kick into your headphones and nudge until the double hit disappears.',
   range:[-140,140,1],errors:[96,58,28],tolerance:[18,12,7],unit:'ms',control:'Nudge incoming deck',beats:8,
   pads:['drums','transition','drums','transition']},
  {id:'drift',name:'Hold the tempo',tag:'Long blends',icon:'drift',
   ask:'Which pair stays together through the last four kicks?',
   listen:'Both decks start together. Follow the bright incoming rim against the low kick as time passes.',
   reason:'A widening gap usually means one tempo is different. Correct the rate first, then align the attacks again.',
   transfer:'In a long house blend, compare the attacks now and again eight bars later. Correct a growing gap with pitch, a fixed gap with a nudge.',
   range:[-4,4,.1],errors:[2.8,1.6,.7],tolerance:[.5,.3,.15],unit:'BPM',control:'Adjust incoming tempo',beats:16,
   pads:['blend','drums','swap','transition']},
  {id:'phrase',name:'Find the one',tag:'Phrasing',icon:'bar',
   ask:'Which new hook lands on the downbeat immediately after the fill?',
   listen:'Count two short four-beat bars. The snare roll tells you when the first idea is about to end.',
   reason:'Matching beats and matching phrases are different. Here the fill resolves onto beat 9, where the new hook can take over.',
   transfer:'Set cue points on phrase starts. Count 8, 16 or 32 bars in your own music, then try lining up a new intro with the old outro.',
   range:[-5,5,.5],errors:[3,2,1],tolerance:[.01,.01,.01],unit:'beats',control:'Shift hook entrance',beats:16,
   pads:['blend','drums','break','return']},
  {id:'bass',name:'Trade the lows',tag:'Bass swap',icon:'bass',
   ask:'Which handoff leaves just one bass phrase after the switch?',
   listen:'On beat 5 the incoming bass starts. Listen below the chords for two different bass rhythms competing.',
   reason:'Trading the low end on one beat leaves room for the new rhythm. Overlapping bass can be intentional, but this exercise asks for one line.',
   transfer:'Cue B with its lows down. Bring its midrange into A, trade the lows on the one, then check the weight on the master.',
   range:[-30,0,1],errors:[0,-3,-6],tolerance:[5,3,1],unit:'dB',control:'Outgoing bass after the switch',beats:12,target:-30,
   pads:['blend','swap','blend','swap']},
  {id:'level',name:'Keep it level',tag:'Gain matching',icon:'level',
   ask:'Which mix keeps a consistent level when the new track takes over?',
   listen:'The sound changes on beat 5. Listen for a jump or dip in the whole groove, including the hats.',
   reason:'Check the level before bringing a track on air. A loud entrance can make the previous record feel small and leave little headroom.',
   transfer:'Compare the loudest sections in cue. Match by ear with trim and check your meters before using the faders for the transition.',
   range:[-9,9,.5],errors:[7,4,2],tolerance:[1.5,1,.5],unit:'dB',control:'Trim the incoming track',beats:12,
   pads:['blend','transition','blend','transition']},
  {id:'stems',name:'Clear the hook',tag:'Stems & mashups',icon:'stems',
   ask:'Which version lets the incoming lead sing alone in the second half?',
   listen:'Follow the lower voice. Does it get out of the way when the higher answer begins on beat 9?',
   reason:'Leaving rhythmic material in place while pulling a competing vocal creates space for the next lead.',
   transfer:'Try removing A’s vocal stem at a phrase boundary. Keep the backing steady, then bring in the hook from B.',
   range:[-30,0,1],errors:[0,-3,-6],tolerance:[6,4,2],unit:'dB',control:'Outgoing voice under the answer',beats:16,target:-30,
   pads:['vocal','mashup','blend','transition']},
  {id:'release',name:'Keep a pulse',tag:'Tension & release',icon:'break',
   ask:'Which breakdown keeps a quiet drum pulse while the bass is out?',
   listen:'The kick disappears for the middle bar. Listen for a little shaker and rim keeping time under the chords.',
   reason:'Dancers can follow a quiet rhythmic cue during a breakdown. Silence is also a creative option when you want them to stop.',
   transfer:'Take the bass out for one phrase. Retain a hat or another rhythmic stem and compare the crowd when the kick returns.',
   range:[0,100,5],errors:[0,15,30],tolerance:[18,12,6],unit:'%',control:'Guide rhythm during the break',beats:12,target:100,
   pads:['drums','break','drums','return']},
  {id:'half',name:'Change gears',tag:'Open format',icon:'tempo',
   ask:'Which slow groove keeps landing on every other fast kick?',
   listen:'The higher clicks run at 160 BPM. Follow the deeper second groove and check that its kick stays on every second click.',
   reason:'A 160 BPM pulse and an 80 BPM pulse share downbeats when their grids are aligned. Their phrasing can still feel different.',
   transfer:'Try moving between a fast breakbeat and a slower hip-hop groove. Count twice as many fast beats and line up the phrase starts.',
   range:[-6,6,.25],errors:[4,2,1],tolerance:[.5,.25,.1],unit:'BPM',control:'Adjust the slower pulse',beats:20,
   pads:['drums','transition','break','return']}
]
export const byLesson=Object.fromEntries(syllabus.map(t=>[t.id,t]))
export const degrees=['Clear','Club','Fine detail']
export const limitSkill=v=>[0,1,2].includes(v)?v:0
export function drill(id,level=0,seed=Math.floor(Math.random()*2147483647)){
  const unit=Object.hasOwn(byLesson,id)?byLesson[id]:syllabus[0],difficulty=limitSkill(level)
  let n=(seed>>>0)||1
  const roll=()=>{n=Math.imul(1664525,n)+1013904223>>>0;return n/4294967296}
  const high=roll()>.5?1:-1,correct=roll()>.5?1:0
  const bpm=unit.id==='half'?160:[116,120,124,128][Math.floor(roll()*4)]
  const root=[33,36,38,31][Math.floor(roll()*4)]
  const error=unit.errors[difficulty]*(unit.target==null?high:1)
  return {unit,difficulty,bpm,root,correct,error,seed}
}
export const initialAdjustment=q=>q.unit.target==null?0:q.error
export const goal=q=>q.unit.target??-q.error
export const accepted=(q,value)=>Number.isFinite(value)&&value>=q.unit.range[0]&&value<=q.unit.range[1]&&Math.abs(value-goal(q))<=q.unit.tolerance[q.difficulty]+1e-6
const num=v=>Number(v.toFixed(2))
export function format(q,v){
  return (v>0&&q.unit.target==null?'+':'')+num(v)+(q.unit.unit==='%'?'':' ')+q.unit.unit
}
export function describeError(q){
  const {unit:u,error:n}=q,f=n>0
  switch(u.id){
    case 'phase':return Math.abs(n)+' ms '+(f?'late':'early')
    case 'half':case 'drift':return Math.abs(n)+' BPM '+(f?'fast':'slow')
    case 'phrase':return Math.abs(n)+' '+(Math.abs(n)===1?'beat':'beats')+' '+(f?'late':'early')
    case 'level':return Math.abs(n)+' dB too '+(f?'loud':'quiet')
    case 'bass':return 'the old bass left at '+format(q,n)
    case 'stems':return 'the first voice left at '+format(q,n)
    case 'release':return 'the shaker at '+format(q,n)
  }
}
export function feedback(q,v){
  if(accepted(q,v))return 'That works. Your setting was '+format(q,v)+'. Reference setting '+format(q,goal(q))+'.'
  const d=v-goal(q),sign=d>0
  const clue=({phase:sign?'Still late. Nudge earlier.':'Still early. Nudge later.',drift:sign?'The incoming track still runs fast.':'The incoming track still runs slow.',
    half:sign?'Slow the low groove down.':'Speed the low groove up.',phrase:sign?'Start the hook earlier.':'Move the hook later.',
    bass:'The old bass still competes. Pull the outgoing lows down further.',stems:'The original voice is still too strong. Lower it further.',
    level:sign?'The entrance still jumps. Reduce the trim.':'The entrance dips. Add a little trim.',release:'Bring up the rhythm that marks the missing beats.'})[q.unit.id]
  return clue+' About '+format(q,Math.abs(d)).replace(/^\+/,'')+' from the reference.'
}
export function progress(raw){
  const units={}
  for(const u of syllabus){
    const p=raw?.units?.[u.id]
    const clean=n=>Number.isInteger(n)?Math.min(100000,Math.max(0,n)):0
    const tries=clean(p?.tries)
    units[u.id]={tries,correct:Math.min(tries,clean(p?.correct)),fixed:Math.min(7,clean(p?.fixed))}
  }
  return {units,level:limitSkill(raw?.level)}
}
export function answer(state,q,pick){
  if(q.answer!=null||![0,1].includes(pick))return false
  const item=state.units[q.unit.id]
  q.answer=pick;item.tries++;item.correct+=Number(q.correct===pick)
  return true
}
export function repair(state,q,v){
  if(q.answer==null||q.fixed||!accepted(q,v))return null
  const item=state.units[q.unit.id],first=!item.fixed
  item.fixed|=1<<q.difficulty
  q.fixed=true
  return {first,stars:syllabus.filter(u=>state.units[u.id].fixed).length}
}
export function completeSkill(s,q,v){
  const result=repair(s.ears,q,v)
  if(!result)return null
  if(result.first){
    s.credits+=10
    logCredits(s,'Cue Lab · '+q.unit.name,10)
  }
  return result
}
export function recommend(notes,metrics,game){
  const tags=notes.map(x=>x.tag)
  if(tags.includes('Grid'))return 'drift'
  if(tags.includes('Gap')||tags.includes('Silence')||tags.includes('Check'))return 'level'
  if(tags.some(x=>/stem|Vocal|mashup/i.test(x)))return 'stems'
  if(tags.includes('Blend')||tags.includes('Layers'))return 'phrase'
  if(tags.includes('Swap')||tags.includes('Bass swap'))return 'bass'
  if(game)return metrics[0]<78?'phase':metrics[1]<82?'phrase':'half'
  if(tags.includes('Longest blend'))return 'phrase'
  return metrics[0]<76?'release':metrics[1]<80?'level':'phrase'
}
