import {dollars} from './money.js'
import {action,title,nextNeighbor} from './city-sheet.js'
import {contributor,countStamps} from './city-listening.js'
import {collectLoop} from './career.js'
import {chapters} from './guestbook.js'
import {regulars} from './regulars.js'
import {byMentor} from './workshops.js'
import {el,group} from './ui.js'

const letters=['A','B']
function barGraph(){
  const meters=group('ctMeter')
  for(let i=0;i<16;i++)meters.append(el('i'))
  meters.setAttribute('aria-hidden','true')
  return meters
}
export function ctListen(ctx,point,hard){
  const {host,s,go,deck,talk,depart,tape,save,again}=ctx
  const who=point.key,take=contributor[who],artist=regulars[who]
  const bit=1<<take.lane
  const held=!!(s.street.parts&bit),foil=!!(s.street.foil&bit)
  hard=held&&(hard??!foil)
  const right=Math.random()<.5?0:1
  let answered=false,assist=false,playing=-1,heard=0
  const labels=['Play A','Play B']
  const rule=hard?'Close call · subtle edit':'Street session'
  host.style.setProperty('--ctNote',take.tint)
  const h=title(rule+'   /   '+artist.role,artist.name)
  const reward=group('ctLoop',el('b',take.kind),el('span',take.loop+'   /   '+(foil?'Foil earned':held?'In your tape':'Earn this loop')))
  const figure=group('ctPeopleHead',h,reward)
  const question=el('div',take.ask,'ctAsk')
  const vibe=el('p','“'+take.story+'”','ctStory')
  const status=el('p','Play both eight-second takes before choosing.','ctStatus')
  status.id='ctListenStatus';status.setAttribute('role','status')
  const meters=[barGraph(),barGraph()]
  const listen=group('ctAB')
  const feedback=group('ctOutcome');feedback.hidden=true
  const picks=group('ctButtons ctPicks')
  const actions=group('ctButtons ctFooter')
  const help=el('p',take.hint,'ctHint')
  const assistText=el('p','','ctHint')
  help.hidden=assistText.hidden=true
  function selection(n){return Number(right===n)}
  function explain(){
    return letters.map((l,i)=>l+' · '+take.cues[selection(i)]).join('  ')
  }
  const tabs=[]
  const answers=[]
  function drawMarks(){
    for(let i=0;i<2;i++){
      const done=heard&1<<i
      tabs[i].querySelector('span').textContent=(done?'✓ ':'')+(i===playing?'Stop '+letters[i]:labels[i])
      tabs[i].classList.toggle('playing',i===playing)
      tabs[i].classList.toggle('heard',!!done)
      tabs[i].setAttribute('aria-pressed',String(i===playing))
      answers[i].disabled=heard!==3||answered
    }
    both.textContent=playing>=0?'Stop ■':'Play A then B'
    if(!answered)status.textContent=assist?'Reading mode · choose from the notes.':heard===3?'Choose the take that matches the question.':heard?'Listen through the other take.':'Play both eight-second takes before choosing.'
  }
  function tick(state){
    if(state?.loading){status.textContent='Getting the records ready…';return}
    let turn=state?.mode==='sample'?state.index:state?.mode==='pair'?+(state.at>=8):-1
    if(state?.mode==='pair'&&turn===1)heard|=1
    if(playing!==turn){playing=turn;drawMarks()}
    const phase=state?.fraction||0
    for(let i=0;i<2;i++){
      const bars=meters[i].children
      const lit=playing===i?Math.floor(phase*16)+1:heard&1<<i?16:0
      if(meters[i].dataset.lit===String(lit))continue
      meters[i].dataset.lit=lit
      for(let k=0;k<16;k++)bars[k].classList.toggle('lit',k<lit)
    }
  }
  function play(i){
    if(i===playing||i===2&&playing>=0){deck.stop();return}
    const pair=i===2
    deck.start(pair?'pair':'sample',{who,hard,index:pair?0:i,variant:selection(pair?0:i),done:()=>{
      heard|=pair?3:1<<i;drawMarks()
    }})
  }
  for(let i=0;i<2;i++){
    const tab=action('Listen'+letters[i],'',()=>play(i))
    tab.append(el('span',labels[i]),meters[i])
    const answer=action('Choose'+letters[i],'Choose '+letters[i],()=>choose(i))
    tabs.push(tab);answers.push(answer)
    listen.append(tab);picks.append(answer)
  }
  const both=action('Pair','Play A then B',()=>play(2))
  const hint=action('Hint','Hint',()=>{
    help.hidden=!help.hidden;hint.textContent=help.hidden?'Hint':'Hide hint'
  })
  const transcript=action('Text','Read both',()=>{
    assistText.hidden=!assistText.hidden;transcript.textContent=assistText.hidden?'Read both':'Hide notes'
    if(!assistText.hidden){
      assist=true;assistText.textContent=explain()
      heard=3;drawMarks();status.textContent='Reading mode · choose from the notes.'
    }
  })
  const extras=el('details','','ctStudy')
  const options=group('ctButtons')
  extras.append(el('summary','More options'),options)
  const chat=action('Back','Chat with '+artist.name,()=>talk(point),'','chat')
  const more=action('Mentor',byMentor[who].name+' workshop ↗',()=>depart('mentor',take.skill))
  const story=action('Story','Guestbook ↗',()=>depart('story',chapters.findIndex(c=>c.person===who)))
  actions.append(chat)
  options.append(more,story)
  if(held){
    options.append(action('Difficulty',hard?'Standard round':'Try close call',()=>again(point,!hard)))
    actions.append(action('OpenTape','City tape',tape))
  }
  host.append(figure,vibe,question,listen,group('ctButtons ctMore',both,hint,transcript),help,assistText,status,picks,feedback,actions,extras)
  drawMarks()
  function choose(i){
    if(answered||heard!==3)return
    answered=true
    deck.stop()
    const matched=i===right
    const prize=matched?collectLoop(s,who,hard):null
    if(prize)save()
    let headline=matched?'You got it':'It was '+letters[right]
    if(prize){
      headline=hard?'Foil ticket · '+take.kind:'Added '+take.kind.toLowerCase()+' to City tape'
      reward.lastChild.textContent=take.loop+'   /   '+(hard?'Foil earned':'In your tape')
      if(prize.bonus)headline+='  /  +'+dollars(prize.bonus)
    }
    for(const [j,tab] of tabs.entries()){
      tab.classList.toggle('correct',j===right)
      tab.classList.toggle('wrong',j===i&&i!==right)
    }
    feedback.append(el('strong',headline),el('p',explain()),el('p',take.tip))
    if(prize?.bonus)feedback.append(el('p','You finished the '+(hard?'foil':'first')+' edition. Look for the Night Line ticket on your desk at home.'))
    feedback.hidden=false
    feedback.setAttribute('role','status')
    hint.hidden=true;transcript.hidden=true;assistText.hidden=help.hidden=true
    vibe.hidden=picks.hidden=status.hidden=true
    actions.replaceChildren();options.replaceChildren(more,story);extras.open=false
    const next=nextNeighbor(s.street,who,hard)
    if(!matched)actions.append(action('Retry','Try again',()=>again(point,hard),'primary'))
    if(matched&&next)actions.append(action('NextNeighbor','Listen with '+next.p.name+' →',()=>go(next.i,next.p,true),'primary'))
    if(matched&&!hard)options.append(action('Hard','Try close call',()=>again(point,true)))
    else if(matched&&hard)options.append(action('Standard','Standard round',()=>again(point,false)))
    const visit=action('OpenTape','City tape · '+countStamps(s.street.parts)+' / 8',tape,!next&&matched?'primary':'')
    actions.append(visit,chat)
    actions.firstChild.focus({preventScroll:true})
    feedback.scrollIntoView({block:'nearest'})
    drawMarks()
  }
  return tick
}
