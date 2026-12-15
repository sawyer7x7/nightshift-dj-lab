import {drill,goal,byLesson,syllabus,initialAdjustment,limitSkill} from './lessons.js'

// Here the player gets a single unidentified version. The correct move can
// be to leave it alone. These choices never determine money or gig scores.
export const prompts={
  phase:['The rim should land on the kick. Where do you hear it?',['Early','Together','Late']],
  drift:['The rim starts with the kick. What happens by the end?',['Falls behind','Stays together','Pulls ahead']],
  phrase:['When does the brass hook land relative to the one after the fill?',['Early','On the one','Late']],
  bass:['After the switch on beat 5, how does the old bass sit?',['Still prominent','Faded way down']],
  level:['Listen to the overall groove after beat 4. How does the new part sit?',['Quieter','About the same','Louder']],
  stems:['Listen for the first voice as the high answer arrives. Where is it?',['Still prominent','Faded way down']],
  release:['Follow the shaker and rim during the middle four beats. What do you hear?',['Faint or absent','A clear pulse']],
  half:['Compare the deep groove with every other fast click. What happens?',['Falls behind','Stays together','Pulls ahead']]
}
export function checkQuestion(id,level,seed,draw=Math.random()){
  const q=drill(id,level,seed)
  const [question,options]=prompts[q.unit.id]
  const clean=draw<1/options.length
  const answer=clean?1:q.unit.target!=null||q.error<0?0:2
  return {q,question,options,clean,answer,setting:clean?goal(q):initialAdjustment(q)}
}
export function savedChecks(raw){
  const rounds=[]
  if(!Array.isArray(raw))return rounds
  for(const round of raw.slice(0,16)){
    if(!Array.isArray(round?.checks)||round.checks.length!==4||new Set(round.checks.map(x=>x?.id)).size!==4)continue
    if(!round.checks.every(x=>x&&typeof x.id==='string'&&Object.hasOwn(byLesson,x.id)&&typeof x.correct==='boolean'))continue
    rounds.push({take:Number.isInteger(round.take)&&round.take>=0&&round.take<=1e8?round.take:0,
      checks:round.checks.map(x=>({id:x.id,correct:x.correct,level:limitSkill(x.level)}))})
  }
  return rounds
}
export function planCheck(s){
  const history=s.listening||[],take=s.journal?.[0]
  // Revisit a new mix note first. Blend in work the player has missed or
  // hasn't heard recently, without repeating the exact same four each run.
  const fresh=take&&history[0]?.take!==take.num
  const ratings=syllabus.map((u,n)=>{
    const id=u.id,work=s.ears.units[id]
    const recent=history.flatMap((r,i)=>r.checks.filter(x=>x.id===id).map(x=>({...x,i})))
    const last=recent[0],miss=last&&!last.correct
    const wait=last?.i??5
    const repeat=last&&last.i===0
    const issue=fresh&&id===take.focus
    const prior=work.tries>=2&&work.correct/work.tries<.6
    let level=work.fixed&4?2:work.fixed&2?1:s.ears.level
    if(last){
      const up=last.correct&&recent[1]?.correct&&last.level===recent[1].level
      level=Math.min(2,Math.max(0,last.level+(miss?-1:up?1:0)))
    }
    const rank=(issue?200:0)+(miss?24:0)+(prior?4:0)+Math.min(wait,6)*5+(repeat?-8:0)-n*.01
    const why=issue?'Take #'+take.num:miss?'Retry':prior?'Ear practice':!last?'New check':level>last.level?'Level up':'Recall'
    return {id,why,rank,level}
  })
  ratings.sort((a,b)=>b.rank-a.rank)
  const next=ratings.slice(0,4)
  if(!fresh&&history.length&&next.every(q=>history[0].checks.some(x=>x.id===q.id)))next[3]=ratings[4]
  return next
}
export function saveRound(s,checks){
  const row=savedChecks([{take:s.journal?.[0]?.num||0,checks}])[0]
  if(!row)return false
  s.listening=[row,...(s.listening||[])].slice(0,16)
  return true
}
export const correctCount=round=>round.checks.filter(x=>x.correct).length
