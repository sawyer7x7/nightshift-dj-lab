import {dollars} from './money.js'
import {rooms,stamp} from './engine.js'
import {chapters} from './storylines.js'
import {regulars} from './regulars.js'
import {Technique,supportsTrial,trials} from './trials.js'
export {chapters}
export const guestMode=(src,pattern)=>src==='arcade'?(pattern==='free'?'free':'guided'):'audio'
export const gradeNames={
  guided:['Timing','Streak','Cue matches','Variety'],
  free:['Arc','Phrases','Timing','Variety'],
  audio:['Energy arc','Flow','Groove','Changes']
}
const coaching={
  guided:['Trigger just before each marker reaches the line.','Repeat the first four prompts in a row before speeding up.','Use Warm-up and follow one lit pad at a time.','Try catching one of each different prompt.'],
  free:['Compare the opening and closing energy to the brief.','Try a deliberate move in each of the eight phrases.','Count four beats before pressing the pad. Leave room between moves.','Try a blend, bass change, vocal, break and return in different phrases.'],
  audio:['Check the room’s opening and closing targets. Keep a bigger tune in reserve.','Listen across the handoff for gaps and level jumps.','Count eight steady bars. Check the kicks again at the end.','Let a change breathe for a phrase before introducing another one.']
}
const newPage=(at,score)=>({at,score,pick:-1,steps:[],last:null,ends:[]})
const index=n=>Number.isInteger(n)&&!!rooms[n]
const bit=x=>x===1||x===0
const validNight=(v,n)=>Number.isInteger(v)&&v>0&&v<n
const grade=v=>Number.isFinite(v)?Math.max(0,Math.min(100,Math.round(v))):0
const mark=v=>Number.isFinite(v)&&v>=0?Math.min(60*60,Math.round(v*10)/10):null
const proof=v=>({night:v.night,pick:v.pick,mode:['free','guided','audio'].includes(v.mode)?v.mode:'audio',
  score:grade(v.score),value:grade(v.value),when:mark(v.when)})
export const guestbook=()=>({pages:{},pins:{}})
export function restoreGuestbook(s,raw){
  const book=guestbook()
  for(let i=0;i<=s.unlocked;i++){
    const page=raw?.pages?.[i]
    const oldest=s.history?.findLast(g=>g.id===i&&validNight(g.night,s.night))
    if(!oldest&&!s.shows[i]&&!validNight(page?.at,s.night))continue
    const at=validNight(page?.at,s.night)?page.at:oldest?.night??Math.max(1,s.night-1)
    const out=book.pages[i]=newPage(at,grade(page?.score??oldest?.score??s.best[i]))
    if(!page)continue
    const validStep=(v,after)=>bit(v?.pick)&&validNight(v?.night,s.night)&&v.night>after
    const readRoute=steps=>{
      const pair=[]
      for(const step of (Array.isArray(steps)?steps:[]).slice(0,2)){
        if(!validStep(step,pair.at(-1)?.night||at))break
        pair.push(proof(step))
      }
      return pair
    }
    out.steps=readRoute(page.steps)
    for(const e of (Array.isArray(page.ends)?page.ends:[]).slice(0,4)){
      const steps=readRoute(e?.steps)
      if(steps.length!==2)continue
      const code=ending(steps)
      if(out.ends.some(m=>m.code===code))continue
      out.ends.push({code,steps})
    }
    if(out.steps.length===2&&!out.ends.some(m=>m.code===ending(out.steps)))out.ends.push({code:ending(out.steps),steps:out.steps.map(proof)})
    if(out.steps.length<2){
      if(bit(page.pick))out.pick=page.pick
      if(validStep(page.last,out.steps.at(-1)?.night||at))out.last=proof(page.last)
    }
  }
  for(const home of Object.keys(s.homes)){
    const pin=raw?.pins?.[home]
    if(index(pin?.room)&&book.pages[pin.room]?.ends.some(e=>e.code===pin.code))book.pins[home]={room:pin.room,code:pin.code}
  }
  return book
}
export const ending=steps=>steps[0].pick*2+steps[1].pick
export const pages=s=>Object.keys(s.guestbook.pages).map(Number)
export const keepsakes=s=>pages(s).filter(i=>s.guestbook.pages[i].ends.length)
export const storyPage=(s,i)=>index(i)&&s.guestbook.pages[i]
export const pendingStory=(s,i)=>{
  const p=storyPage(s,i)
  return !!p&&p.steps.length<2&&bit(p.pick)?chapters[i].choices[p.steps.length][p.pick]:null
}
export const pinnedCard=(s,home=s.address)=>{
  const pin=s.guestbook?.pins?.[home]
  const e=pin&&storyPage(s,pin.room)?.ends.find(e=>e.code===pin.code)
  return e?{room:pin.room,...e}:null
}
export function pinCard(s,i,code){
  if(!storyPage(s,i)?.ends.some(e=>e.code===code))return false
  const pin=s.guestbook.pins[s.address]
  if(pin?.room===i&&pin.code===code)delete s.guestbook.pins[s.address]
  else s.guestbook.pins[s.address]={room:i,code}
  return true
}
export function rewindStory(s,i){
  const p=storyPage(s,i)
  if(!p||p.steps.length!==2||!p.ends.length)return false
  p.steps=[];p.last=null;p.pick=-1
  return true
}
export function chooseStory(s,i,k){
  const p=storyPage(s,i)
  if(!p||p.steps.length>=2||k===p.pick||(!bit(k)&&k!==-1))return null
  p.pick=k
  return {from:chapters[i].person,words:k===-1?'Let’s come back to this another night.':pendingStory(s,i).say}
}
export const supportedStory=(goal,src)=>!goal.key||supportsTrial(goal.key,src)
export function storyTarget(i,stage,goal,mode='audio',pattern='guide'){
  const {stat,target,key}=goal
  const count=pattern==='rush'?24:pattern==='club'?16:8
  const hits=Math.ceil((target-.5)*count/100)
  let main=key?trials[key].name:stat==='pass'?'Rebook at '+rooms[i].pass+'+':stat==='score'?'Score '+target+'+':gradeNames[mode][stat]+' '+target+'+ / 100'
  if(mode==='guided'&&stat===2)main='Hit '+hits+' of '+count+' cues'
  if(mode==='guided'&&stat===1)main='Match '+hits+' in a row'
  if(mode==='free'&&stat===1)main='Play across '+Math.ceil((target-.5)*8/100)+' of 8 phrases'
  return stage&&stat!=='pass'&&stat!=='score'?main+' · Rebook at '+rooms[i].pass+'+':main
}
export function storyTip(goal,mode,src=''){
  if(goal.key){
    const why=trials[goal.key]
    return why.tip+(mode==='audio'?(why.requires==='deck'?' Needs audible deck readings.':why.requires==='stems'?' Needs on-air readings and stem positions or FLX10 presses.':''):goal.key==='lift'?'':(' '+({release:'D, wait four beats, then F.',bass:'Q, then W.',handoff:'Q, then R.',layered:'A, then S.'})[goal.key]))
  }
  if(typeof goal.stat==='number')return coaching[mode][goal.stat]
  return mode==='audio'?'Follow the room’s brief. Protect the groove through the change.':mode==='free'?'Vary the moves and spread them over the eight phrases.':'Keep a streak. Try the eight-cue Warm-up pattern first.'
}
export function storyBonus(stage,pick){
  if(stage===0)return {cash:15,fans:5}
  return pick===0?{cash:35,fans:8}:{cash:15,fans:24}
}
export function expectedProof(i,stage,e){
  const {goal}=chapters[i].choices[stage][e.pick]
  if(goal.key)return e.when!=null?trials[goal.key].name+' at '+stamp(e.when):'Move unconfirmed'
  return (typeof goal.stat==='string'?'Score':gradeNames[e.mode][goal.stat])+ ' '+e.value+(e.mode==='guided'&&(goal.stat===1||goal.stat===2)?'%':'')
}

// A selected technical request can reserve two slots in a guided pattern.
// It changes which moves are prompted, never their timing or point values.
const moves={release:['break','return'],bass:['blend','swap'],handoff:['blend','transition'],layered:['vocal','mashup']}
export function guestCue(s,i,src,game){
  const pick=pendingStory(s,i)
  if(!pick||!supportedStory(pick.goal,src))return null
  const key=pick.goal.key,steps=key&&moves[key]
  if(steps&&src==='arcade'&&game&&!game.free&&game.targets.length>=8){
    const plan=game.targets
    // Reuse a pair in the pattern when there is one, or give the
    // requested move the middle of a phrase away from another break.
    if(!plan.some((v,n)=>v.id===steps[0]&&plan[n+1]?.id===steps[1])){
      const center=Math.floor(plan.length/2)
      let start=center
      for(const k of [center,center-1,center-2,center+1,1,0]){
        if(k<0||k+1>=plan.length||plan[k-1]?.id==='break'||plan[k+1]?.id==='break')continue
        if(plan[k-1]?.id===steps[0]||plan[k+2]?.id===steps[1])continue
        start=k;break
      }
      for(const [offset,id] of steps.entries())plan[start+offset].id=id
    }
  }
  return new Technique(key||'',src)
}

// Only call for a settled career performance. A bonus is paid once for a
// chapter. Replaying an ending can fill a postcard slot, never farm money.
export function returnNight(s,i,{kind,freestyle,score,metrics,storyCue},passed){
  const story=chapters[i],person=story.person,who=regulars[person].name
  let page=storyPage(s,i)
  const out={room:i,from:person,cash:0,fans:0,perks:[],text:'',pulse:'',when:null}
  if(!page){
    s.guestbook.pages[i]=newPage(s.night,score)
    out.invite=true
    out.text=(passed?'I saw '+rooms[i].host+' put your name back on the board. ':'Looks like a tough night. There’s always another set. ')+story.opening
    out.perks.push(who+' · New story in Guestbook')
    return out
  }
  const entry=pendingStory(s,i)
  if(!entry)return null
  const stage=page.steps.length,mode=guestMode(kind,freestyle?'free':'')
  const {key,stat,target}=entry.goal
  const take={night:s.night,pick:page.pick,mode,score,value:0,when:null}
  let met=false
  if(key){
    if(!supportedStory(entry.goal,kind)||storyCue?.key!==key||storyCue.gap){
      out.wait=true
      out.review=storyCue?.gap||'This source cannot confirm the request. Try guided pads or a live set with deck readings.'
      out.perks.push(who+' · Request on hold for compatible inputs')
      return out
    }
    met=!!storyCue.done&&mark(storyCue.when)!=null
    if(met)take.when=out.when=mark(storyCue.when)
  }else{
    take.value=typeof stat==='string'?score:grade(metrics?.[stat])
    met=stat==='pass'?passed:take.value>=target
  }
  const feedback=expectedProof(i,stage,take)
  if(!met||stage===1&&!passed){
    page.last=take
    const tip=met?'The promoter still needs '+rooms[i].pass+' to rebook.':storyTip(entry.goal,mode)
    out.retry=true
    out.text=(met?'We got our moment. ':key?'I’m keeping our plan open. ':feedback+'. Let’s give it another go. ')+tip+' Try me again at '+rooms[i].name+'.'
    out.perks.push(who+' · '+feedback+' · Try again')
    out.review=feedback+'. '+tip
    return out
  }
  const fresh=!page.ends.length
  if(fresh){
    Object.assign(out,storyBonus(stage,page.pick))
    s.hearts[person]=Math.min(5,(s.hearts[person]||0)+1)
  }
  out.review=feedback+'. '+entry.reply
  out.perks.push(who+' · '+feedback+(fresh?' · +'+dollars(out.cash)+' / +'+out.fans+' fans':' · Replay'))
  page.steps.push(take);page.last=null;page.pick=-1
  if(!stage){
    out.next=true
    out.text=entry.reply+' '+story.turn
    return out
  }
  out.complete=true;out.code=ending(page.steps)
  const collected=page.ends.some(e=>e.code===out.code)
  if(!collected)page.ends.push({code:out.code,steps:page.steps.map(proof)})
  out.text=entry.reply+' '+story.close[page.steps[0].pick]
  out.pulse=story.close[page.steps[0].pick]+' '+story.sign[take.pick]+' · '+s.name+' at '+rooms[i].name+'.'
  out.perks.push((collected?'Postcard replay':'Postcard earned')+' · '+story.sign[take.pick])
  return out
}
