import {el,group,icon} from './ui.js'
import {portrait} from './portrait.js'
import {regulars,dances} from './regulars.js'
import {acts} from './lineups.js'
import {streetReply,helpers,invite,available,contacts,plans} from './career.js'
import {contributor} from './city-listening.js'
import {meet,askMore,learnStep,hasStep} from './street-friends.js'
import {neighbors} from './street-stories.js'
import {bondMeter} from './friend-meter.js'
import {action} from './city-sheet.js'

export function conversation(ctx,point,opening='',returnLine='',hangOut=false){
  const {s,host,save,back,again,depart,pairUp,playShow,flat,panel}=ctx
  const key=point.key,name=regulars[key].name,actor=neighbors[key],loop=contributor[key]
  host.style.setProperty('--ctNote',actor.color)
  const card=group('friendCard')
  const face=portrait(key,s.look.artist,actor.color)
  const status=el('div','','friendResult')
  status.setAttribute('role','status')
  const mine=el('p','','friendSaid')
  const spoken=el('p','','friendLine')
  spoken.setAttribute('aria-live','polite')
  const choices=group('friendChoices'),foot=group('friendFoot')
  const who=group('friendWho',face,group('',el('small',actor.role),el('h2',name)))
  card.append(who,mine,spoken,status,choices,foot)
  host.append(card)
  // Keep just the most recent exchange on screen, including when returning
  // from Hang out. The full history is optional on the friend's phone page.
  let said='',answer=returnLine,askedFollowUp=false
  function render(line,feedback='',player=''){
    choices.replaceChildren();foot.replaceChildren()
    who.querySelector('.friendHearts')?.remove()
    who.append(bondMeter(s,key))
    mine.textContent=player
    status.textContent=feedback;spoken.textContent=line
    panel.scrollTop=0
    spoken.tabIndex=-1;spoken.focus({preventScroll:true})
  }
  function choice(id,label,fn,symbol='chat',note=''){
    const b=action(id,'',fn,'friendChoice')
    const text=group('',el('b',label))
    if(note)text.append(el('span',note))
    b.append(symbol==='1'||symbol==='2'?el('span',symbol,'friendNum'):icon(symbol),text,el('i','›'))
    choices.append(b)
    return b
  }
  const done=()=>foot.append(action('Leave','See you',back))
  const listen=()=>action('Session',s.street.parts&(1<<loop.lane)?'Listen again':'Listen together',()=>again(point),'','learn')
  function support(){
    const remove=s.support===key,other=s.support&&!remove?contacts[s.support].name:''
    render(helpers[key].note,other?'Currently helping you · '+other:'')
    choice('ConfirmHelper',remove?'Cancel my request':other?'Replace '+other+' with '+name:'Ask '+name+' to help',()=>{
      if(invite(s,key)){save();activities(remove?'Support canceled':name+' will help at your next gig.')}
      else activities()
    },'heart')
    foot.append(action('CancelHelper','Go back',()=>activities()))
  }
  function activities(note=''){
    const ready=available(s,key),asked=s.support===key
    render('What’s the plan?',note)
    if(!flat)choice('DanceWith','Dance together',()=>pairUp(point),'play',dances[actor.move]+' · 16 sec')
    choice('InviteHome','Invite over',()=>depart('visit',key),'home','Talk or play a 32-second mix')
    if(Object.hasOwn(acts,key))choice('B2B','Play a B2B',()=>depart('duo',key),'deck',acts[key].style+' · '+acts[key].bpm+' BPM')
    if(ready||asked)choice('Support',asked?'Helping next gig ✓':'Ask for gig support',support,'heart',helpers[key].label)
    else if(!note)status.textContent=plans[s.plan]?.need===key?'Already on the bill tonight':'Two hearts unlock gig support'
    foot.append(action('Resume','‹ Chat',()=>chat()),listen())
    done()
  }
  function chat(feedback=''){
    const {scene,ready,index,line,last,ending,follow}=meet(s,key)
    // Let a finished dance or set end naturally. If the player went
    // straight to dancing, they can still start tonight’s chat.
    const wrappingUp=answer&&!said
    render(answer||line,feedback,said)
    if(ready&&wrappingUp)choice('CatchUp','Catch up',()=>{answer='';chat()})
    else if(ready)scene.replies.forEach(({answer:label},i)=>{
      choice('Reply'+i,label,()=>{
        const result=streetReply(s,key,index,i)
        if(!result)return
        save()
        said=label
        answer=result.response
        chat()
      },String(i+1))
    })
    else{
      if(!wrappingUp&&!askedFollowUp&&follow)choice('Ask',follow.ask,()=>{
        if(askMore(s,key,index))save()
        said=follow.ask
        answer=follow.aside
        askedFollowUp=true
        chat()
      })
      if(ending&&!flat){
        choice('Show',(last.mix===undefined?'Play ':'Replay ')+ending.title,()=>playShow(point),'deck','Street show · 32 sec')
      }
    }
    if(last)foot.append(action('Together','Hang out',()=>activities(),'','heart'))
    if(ending)foot.append(action('Flyer','Our flyer',()=>depart('friend',key),'','vinyl'))
    else foot.append(listen())
    done()
  }
  if(hangOut)activities()
  else chat(opening)
}

// The duet is eight bars of the city's own stems. The second phrase brings
// in the neighbor's instrument. The audio clock also leads both skeletons.
export function danceWith(ctx,point,scene){
  const {s,host,deck,save,talk}=ctx
  const key=point.key,actor=neighbors[key],name=regulars[key].name
  const move=dances[actor.move],lead=1<<contributor[key].lane
  const bar=el('span','Getting ready…','duetCount')
  const beats=group('duetBeats',...Array.from({length:8},()=>el('i')))
  const follow=action('Follow','Freestyle',()=>{
    scene.copy=!scene.copy
    follow.textContent=scene.copy?'Freestyle':'Follow '+name
  })
  const finish=action('EndDance','Back to chat',()=>talk(point))
  const label=group('duetTitle',el('small',name+' + '+s.name),el('b',move))
  const area=group('duetStrip',label,group('duetProgress',bar,beats),group('duetActions',follow,finish))
  host.append(area)
  area.tabIndex=-1;area.focus({preventScroll:true})
  deck.start('tape',{index:6,cells:[0,0,0,0,0,0,31&~lead,95|lead],done:()=>{
    const known=hasStep(s,key)
    if(learnStep(s,key))save()
    talk(point,(known?'':'Step learned · ')+move,'That was fun. Thanks for dancing with me.')
  }})
  return state=>{
    if(state?.mode!=='tape')return
    const n=Math.min(8,Math.floor(state.at/2)+1)
    if(scene.bar===n)return
    scene.bar=n
    bar.textContent='Bar '+n+' / 8'
    for(const [i,v] of [...beats.children].entries())v.classList.toggle('lit',i<n)
  }
}
