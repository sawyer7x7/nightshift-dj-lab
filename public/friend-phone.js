import {el,button,group,icon} from './ui.js'
import {portrait} from './portrait.js'
import {blocks} from './city-map.js'
import {rooms} from './engine.js'
import {nightLabel,nightDetail,visitNote} from './night-out.js'
import {regulars,dances} from './regulars.js'
import {introduction,neighbors} from './street-stories.js'
import {meet,memories,hasStep} from './street-friends.js'
import {bondMeter} from './friend-meter.js'
import {streetPrint} from './street-flyer.js'
import {setReview,savedCells} from './street-set.js'
import {printShow} from './city-deck.js'
import {saveAs,safeName} from './set-tools.js'

export function friendsPage({s,view,people,open,back,street}){
  const all=button('Messages',back,'palSwitch')
  all.prepend(icon('message'))
  all.id='friendMessages'
  const grid=group('palGrid')
  for(const key of people){
    const {actor,invite,ending,last}=meet(s,key)
    const link=button('',()=>open(key),'palCard')
    link.dataset.person=key
    link.style.setProperty('--ctNote',actor.color)
    const label=invite?'New story':ending?'Our flyer':last?'Hang out':'Say hello'
    link.append(portrait(key,s.look.artist,actor.color),group('details',el('b',regulars[key].name),
      bondMeter(s,key),el('span',label,invite?'palReady':'')))
    grid.append(link)
  }
  view.append(group('palHeading',el('h2','Friends'),all),grid)
  const next=introduction(people)
  if(next||!people.length){
    const key=next?.to||'zig',actor=neighbors[key]
    const who=regulars[key].name,station=blocks.find(b=>b.people.includes(key))
    const invite=button('',()=>street(key),'palIntro')
    invite.id='friendIntro'
    invite.append(portrait(key,s.look.artist,actor.color),
      group('details',el('small',next?'From '+regulars[next.from].name:actor.role),
        el('span',next?.line||'Meet the neighbors on East Line.'),
        el('b','Meet '+who+' · '+station.name+' ↗')))
    view.append(invite)
  }
  all.focus({preventScroll:true})
}

function drawer(title,...body){
  const fold=el('details','','friendDrawer')
  fold.append(el('summary',title),...body)
  return fold
}
function printPage({view,s,key,street},back){
  const work=meet(s,key).ending
  const sheet=streetPrint(s,key)
  const filename=safeName(work.title)
  const notice=el('span','','palNotice')
  notice.setAttribute('role','status')
  const download=button('Save flyer',()=>{
    sheet.toBlob(blob=>{
      if(!blob){notice.textContent='Could not save the flyer. Please try again.';return}
      saveAs(filename+'.png',blob)
    },'image/png')
  },'palDownload')
  download.id='friendSave'
  const played=setReview(s,key)
  const stage=button((played?'Replay':'Play')+' street show · 32s',()=>street(key,true),'primary')
  stage.id='friendPlay'
  const bar=group('palPrintBar',button('‹ '+regulars[key].name,back,'palBack'),download)
  view.replaceChildren(bar,sheet,stage,notice)
  if(played){
    const wav=button('Save WAV',async()=>{
      wav.disabled=true;notice.textContent='Rendering your set…'
      try{
        const blob=await printShow(work.title,savedCells(s,key))
        if(wav.isConnected&&wav.closest('dialog')?.open)saveAs(filename+' - 120 BPM Dm.wav',blob)
        notice.textContent=''
      }catch{notice.textContent='Could not render this mix. Please try again.'}
      finally{wav.disabled=false}
    },'palDownload')
    wav.id='friendWav';bar.append(wav)
    view.append(el('p',played.join(' → '),'palReview'))
  }
  view.scrollTop=0
  view.querySelector('.palBack').focus({preventScroll:true})
}
export function friendPhone(ctx,flyer=false){
  const {view,key,s,back,visit,street,save,extras,message}=ctx
  const {actor,ending,ready,last,invite:note}=meet(s,key)
  const name=regulars[key].name,block=blocks.find(b=>b.people.includes(key))
  if(flyer&&ending){printPage(ctx,()=>friendPhone(ctx));return}
  const top=group('friendWho',portrait(key,s.look.artist,actor.color),group('details',el('small',actor.role),el('h2',name)))
  const meta=group('friendNight',bondMeter(s,key),el('b',ending?'Story complete':!last?'Say hello':ready?'New story':'More after a career gig'))
  const walk=button('Meet at '+block.name,()=>street(key),'primary')
  walk.prepend(icon('city'));walk.id='friendMeet'
  const invite=button('Invite over',()=>visit(key),'visitLink')
  invite.prepend(icon('home'))
  const heading=group('palHeading',button(message?'‹ Friends':'‹ Messages',back,'palBack'))
  if(message)heading.append(button('Texts',message,'palSwitch'))
  const intro=group('friendPage',heading,top,meta)
  if(note)intro.append(el('div',note,'bubble'))
  intro.append(walk,invite)
  intro.style.setProperty('--ctNote',actor.color)
  if(ending){
    const print=button('',()=>printPage(ctx,()=>friendPhone(ctx)),'palFlyer')
    print.append(streetPrint(s,key),group('details',el('small','Street show · Our flyer'),el('b',ending.title)),el('i','›'))
    print.id='friendFlyer'
    intro.append(print)
  }
  const history=memories(s,key)
  if(history.length){
    const memoriesList=group('friendLog')
    for(const m of history){
      const entry=group('friendNightLog',el('small','Night '+m.night),el('p',m.prompt),
        el('p',m.answer,'myLine'),el('p',m.response))
      if(m.extra)entry.append(el('p',m.extra[0],'myLine'),el('p',m.extra[1]))
      memoriesList.append(entry)
    }
    intro.append(drawer('Our conversations',memoriesList))
  }
  const nights=s.neighborhood.entries.filter(e=>e.key===key).map(e=>({
    night:e.night,name:nightLabel(e),note:blocks[e.area].name+' · '+nightDetail(e)
  }))
  for(const gig of s.history){
    const visit=gig.friends?.find(p=>p.key===key)
    if(visit)nights.push({night:gig.night,name:rooms[gig.id].name,note:visitNote(visit)})
  }
  if(nights.length){
    const list=group('nightMemories')
    for(const item of nights.sort((a,b)=>b.night-a.night).slice(0,8)){
      list.append(group('nightMemory',el('small','Night '+item.night),group('details',el('b',item.name),el('span',item.note))))
    }
    intro.append(drawer('Nights together',list))
  }
  if(hasStep(s,key)){
    const move=dances[actor.move]
    const step=button('',()=>{
      s.streetStep=s.streetStep===key?'':key
      save();label()
    },'palStep')
    const label=()=>{
      const active=s.streetStep===key
      step.textContent=(active?'Dancing · ':'Use step · ')+move
      step.setAttribute('aria-pressed',String(active))
      step.title=active?'Go back to freestyle':'Use this on the street'
    }
    label()
    intro.append(step)
  }
  if(extras.length)intro.append(drawer('More with '+name,...extras))
  view.replaceChildren(intro);view.scrollTop=0
  intro.querySelector('.palBack').focus({preventScroll:true})
}
