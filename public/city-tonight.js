import {el,group,icon} from './ui.js'
import {action} from './city-sheet.js'
import {portrait} from './portrait.js'
import {bondMeter} from './friend-meter.js'
import {walkLine} from './street-walk.js'
import {later} from './night-out.js'
import {echoGame,partyBeats,pulseIn} from './street-rhythm.js'

export function invitation({s,host,back,startOuting,save},pick,notice){
  const {name,key,title,place,party,show,replay}=pick
  host.style.setProperty('--ctNote',pick.color)
  const who=group('friendWho',portrait(key,s.look.artist,pick.color),
    group('details',el('small',place),el('h2',name)),bondMeter(s,key))
  const offer=action('Reply0','',()=>startOuting(pick),'friendChoice')
  const seconds=party?Math.round(partyBeats*60/show.bpm):0
  const start=(replay?'Replay ':'Join ')+title
  const walk=pick.walk!=null
  const sub=walk?'Meet at the door':party?show.flavor+' · Echo the claps · '+seconds+'s':'Pick a pose together'
  offer.append(el('span','1','friendNum'),group('',el('b',walk?title:party?start:replay?'Retake photo':'Take a photo'),el('span',sub)),el('i','›'))
  const skip=action('Reply1','',()=>{
    if(later(s,pick))save()
    back()
  },'friendChoice')
  skip.append(el('span','2','friendNum'),group('',el('b',replay||pick.later?'Back outside':'Maybe later')))
  const line=el('p',replay?(walk?'Take the same route together?':party?'Want another go at the rhythm?':'Want to try a different pose?'):pick.line,'friendLine')
  line.tabIndex=-1
  host.append(group('friendCard',who,line,el('div',notice||'','friendResult'),group('friendChoices',offer,skip)))
  line.focus({preventScroll:true})
}

export function walkToGig({host,s,flat,finishOuting,depart},scene,still){
  const {pick,trip}=scene
  host.style.setProperty('--ctNote',pick.color)
  const label=el('b',pick.name),line=el('span',walkLine(s,pick.key))
  const skip=action('SkipWalk','Skip walk ›',()=>tick(true))
  const rig=group('walkTalk',portrait(pick.key,s.look.artist,pick.color),group('details',label,line),skip)
  rig.tabIndex=-1
  line.setAttribute('role','status')
  if(flat)host.append(group('snapFlat',portrait(pick.key,s.look.artist,pick.color),portrait('me',s.look.artist)))
  host.append(rig)
  rig.focus({preventScroll:true})
  let last=performance.now()
  function tick(skipAhead=false){
    const now=performance.now(),dt=Math.min(.18,(now-last)/1000)
    last=now
    if(!trip.update(dt,skipAhead||flat||still)||scene.arrived)return
    scene.arrived=true
    const memory=finishOuting(scene,{door:pick.walk})
    label.textContent=pick.name+(memory?.earned?'   ·   +1 ♥':'')
    line.textContent=still||flat?walkLine(s,pick.key):memory?.line||'Here we are again.'
    const door=action('WalkGig','Set up gig ↗',()=>depart('booking',pick.walk),'primary')
    skip.replaceWith(door)
    // Keep focus on the card so a second spacebar tap never books by accident.
    if(document.activeElement===document.body)rig.focus({preventScroll:true})
  }
  return ()=>tick()
}

export function photoWalk({host,s,flat,finishOuting,snap},scene){
  const pick=scene.pick
  let pressing=false,changed=performance.now()
  const modes=['Side by side','Freestyle']
  const lead=el('b',pick.name+' + '+s.name,'snapTitle')
  const poses=modes.map((label,i)=>{
    const b=action('Pose'+i,label,()=>{
      if(pressing)return
      scene.pose=i
      changed=performance.now();mark()
    })
    b.prepend(el('kbd',i+1));return b
  })
  const mark=()=>poses.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===scene.pose)))
  const shoot=action('Shutter','Take photo',()=>{
    pressing=true;shoot.disabled=true;shoot.textContent='Hold it…'
    poses.forEach(b=>b.disabled=true)
  },'primary')
  shoot.prepend(icon('performance'))
  const bar=group('snapControls',group('poseToggle',...poses),shoot)
  if(flat)host.append(group('snapFlat',portrait(pick.key,s.look.artist,pick.color),portrait('me',s.look.artist)))
  host.append(lead,bar);mark()
  shoot.focus({preventScroll:true})
  return ()=>{
    if(!pressing||performance.now()-changed<470)return
    pressing=false
    finishOuting(scene,{pose:scene.pose},snap())
  }
}

export function streetParty({host,s,deck,flat,snap,finishOuting},scene){
  const {pick}=scene
  const {name,key,area,tier,show}=pick
  const game=echoGame(area,tier,show.bpm),color=show.tone
  host.style.setProperty('--ctNote',color)
  const line=el('b','Setting up…'),round=el('span',show.name)
  const face=portrait(key,s.look.artist,pick.color)
  const intro=group('partyAction',face,group('details',round,line))
  const prompts=group('echoLights',...[1,2,3,4].map(n=>el('span',n)))
  prompts.setAttribute('aria-hidden','true')
  const status=el('span','Echo the lit beats','echoStatus')
  status.setAttribute('role','status')
  let at=-1,last=-1,card=null,strike=-5,feedback=-5
  const tap=action('Clap','Clap',()=>{
    const state=deck.state()
    if(state?.mode!=='party')return
    const result=game.tap(state.at)
    if(!result)return
    strike=state.at;feedback=strike
    deck.clap(result.good)
    status.textContent=result.feedback
    if(result.good)prompts.children[result.n%4].classList.add('echoed')
  })
  tap.append(el('kbd','Space'))
  tap.disabled=true
  const rig=group('partyRig',intro,group('echoMeter',prompts,status),tap)
  rig.tabIndex=-1
  if(flat)host.append(group('snapFlat',portrait(key,s.look.artist,pick.color),portrait('me',s.look.artist)))
  host.append(rig)
  rig.focus({preventScroll:true})
  deck.start('party',{area,tier,done:()=>finishOuting(scene,game.result(),card||snap())})
  return state=>{
    if(state?.mode!=='party')return
    const t=state.at,b=t*show.bpm/60,now=game.clock(t)
    const {phase,hit,index,mask,beat,bar}=now
    scene.finish=phase==='finish';scene.reply=phase==='echo'
    const hostHit=hit&&phase==='listen'
    scene.call=hostHit?Math.max(0,1-(b-beat)*1.42):0
    scene.pulse=Math.max(0,1-(t-strike)*3.36)
    if(beat===at)return
    at=beat
    if(phase==='finish'&&!card&&beat>=37)card=snap()
    const beats=[1,2,3,4].filter(n=>pulseIn(mask,n-1))
    if(last!==bar){
      last=bar
      round.textContent=bar===0?show.name:scene.finish?'Last bar':'Round '+(now.round+1)+' / 4'
      line.textContent=({count:'Get ready',listen:'Listen to '+name,echo:'Your turn',finish:'Together!'})[phase]
      rig.dataset.phase=phase
      for(const light of prompts.children)light.classList.remove('echoed')
      feedback=-5
    }
    if(t-feedback>.61){
      status.textContent=phase==='count'?'Listen, then copy':phase==='finish'?'One last dance':(scene.reply?'Clap on ':'Listen for ')+beats.join('  ·  ')
    }
    tap.disabled=phase==='count'||scene.finish
    for(const [k,light] of [...prompts.children].entries()){
      light.classList.toggle('marked',pulseIn(mask,k))
      light.classList.toggle('now',k===index)
      light.classList.toggle('echoed',scene.reply&&game.heard.has(8+now.round*8+k))
    }
  }
}
