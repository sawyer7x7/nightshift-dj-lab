import {dollars} from './money.js'
import {feedKind} from './virtual-dj.js'
import {button,el,group,$} from './ui.js'
import {chapters,keepsakes,storyPage,guestMode,storyTarget,storyTip,storyBonus,supportedStory,
  pendingStory,pinCard,pinnedCard,rewindStory,expectedProof,ending} from './guestbook.js'
import {replyToStory} from './career.js'
import {portrait} from './portrait.js'
import {rooms} from './engine.js'
import {regulars} from './regulars.js'
import {makePostcard} from './postcard.js'
import {reserved} from './calendar.js'
import {choices} from './floor-choices.js'
import {deliver} from './record-shelf.js'

const sources=[['guided','Guided pads'],['free','Freestyle'],['window','VirtualDJ window'],['live','Live input'],['file','Local recording']]
const small=copy=>el('small',copy)
const title=copy=>el('h3',copy)
const say=copy=>el('p',copy)
const btn=(id,copy,fn,cls='')=>{const a=button(copy,fn,cls);a.id=id;return a}
const cardID=n=>'ABCD'[n]
const status=(s,i)=>{
  const page=storyPage(s,i)
  return !page?'Play here':page.steps.length===2?page.ends.length+' / 4 endings':pendingStory(s,i)?page.last?'Retry':'On the bill':page.steps.length?'Finale':'Reply'
}

export function storyDesk({s,save,refresh,launch,practice}){
  const desk=$('guestbook')
  let i=0,view='guided',showCard=null,changed=false
  const source=()=>['guided','free'].includes(view)?'arcade':view
  function leave(){
    for(const dialog of [desk,$('phone'),$('report'),$('dates')])if(dialog.open)dialog.close()
  }
  function update(focus){
    changed=true;save();draw(focus)
  }
  const draw=focus=>{
    const chapter=chapters[i],who=chapter.person,guest=regulars[who],room=rooms[i]
    const page=storyPage(s,i),stage=page?.steps.length||0,done=stage===2
    const pick=pendingStory(s,i),mode=guestMode(source(),view)
    const top=group('gbTop',el('h2','Guestbook'),small(keepsakes(s).length+' / 8 postcards'),btn('gbClose','×',()=>desk.close()))
    top.lastChild.setAttribute('aria-label','Close Guestbook')
    const rail=group('gbRail')
    for(const [k,story] of chapters.entries()){
      const person=regulars[story.person],locked=k>s.unlocked
      const b=button('',()=>{i=k;showCard=null;draw('gbTab'+k)})
      b.id='gbTab'+k;b.setAttribute('aria-pressed',String(i===k))
      b.title=rooms[k].name
      const state=locked?'Locked':status(s,k)
      b.append(portrait(story.person,null,story.color),group('gbTabName',el('b',person.name),small(state)))
      b.classList.toggle('future',locked)
      rail.append(b)
    }
    const main=group('gbMain')
    const print=page?.ends.find(v=>v.code===showCard)||(done?page.ends.find(e=>e.code===ending(page.steps)):null)
    const left=group('gbLeft',makePostcard(i,s.name,print))
    const right=group('gbRight')
    const place=el('div','0'+(i+1)+'   /   '+room.name+'   ·   '+guest.name,'gbEyebrow')
    right.append(place,el('h3',chapter.title,'gbTitle'))
    const chooseSource=()=>{
      const list=el('select');list.id='gbSource'
      for(const [k,text] of sources)list.append(new Option(text,k))
      list.value=view
      list.onchange=()=>{view=list.value;draw('gbSource')}
      const menu=el('label','Check goal for','gbSource')
      menu.append(list)
      left.append(menu)
    }
    function bookingButton(){
      const held=reserved(s),match=held?.room===i
      const unsupported=!!pick&&!supportedStory(pick.goal,source())||match&&held.partner&&source()==='file'
      const label=match?'Open booked gig ↗':'Set up this gig ↗'
      const act=btn('gbLaunch',label,()=>{leave();launch(i,view)},'primary')
      act.disabled=!!unsupported
      const node=group('gbBook',act)
      if(unsupported)node.append(say('A recording can’t confirm this deck request or host a guest handoff. Change the source or choose another reply.'))
      else if(held&&!match)node.append(say('Finishing here will release '+held.name+' at '+rooms[held.room].name+'.'))
      else node.append(say('You can review the booking before you play.'))
      return node
    }
    const setup=()=>{
      const request=choices.find(r=>r.room===i)
      const read=btn('gbRehearse','Rehearse with '+guest.name+' ↗',()=>{leave();practice(request)})
      const practiceText=s.choices?.[who]?.heard&1?'Matched in Cue Lab. Try another take.':'Hear three versions in Cue Lab. No booking spent.'
      left.append(group('gbLab',read,small(request.title+' · '+practiceText)))
    }
    if(!page){
      const locked=i>s.unlocked
      right.append(say(locked?'Make it to '+room.name+' to hear from '+guest.name+'.':'Finish your first paid set here and check your phone. Even a night below the rebooking score can start a story.'))
      right.append(group('gbWelcome',title('Two return dates'),say('Choose a reply before each date. Try the request on a completed career set at this venue. You can play other rooms in between.'),say('The second date also needs a rebooking. Finish both to get a signed postcard. You can replay the story for three more endings.')))
      setup()
      if(!locked){chooseSource();right.append(bookingButton())}
      else right.append(small('Finish bookings and earn REP to open more rooms. Rehearsals are always open.'))
    }else if(print){
      const {code,steps}=print
      const a=chapter.choices[0][steps[0].pick],b=chapter.choices[1][steps[1].pick]
      const current=pinnedCard(s)
      const pinned=current?.room===i&&current?.code===code
      const pin=btn('gbPin',pinned?'Unpin from home':'Pin at home',()=>{if(pinCard(s,i,code))update('gbPin')})
      const send=btn('gbSave','Save PNG ↓',()=>{
        makePostcard(i,s.name,print,1920).toBlob(blob=>{
          if(blob)deliver(blob,'Nightshift - '+room.name+' - '+cardID(code)+'.png')
        },'image/png')
      })
      left.append(group('gbTools',pin,send),small((pinned?'Clipped to the booth here. ':'Pin one favorite at each property. ')+'Saved pictures include your current artist name.'))
      const album=group('gbAlbum')
      for(let k=0;k<4;k++){
        const e=page.ends.find(v=>v.code===k)
        const slot=btn('gbEnd'+k,cardID(k)+(e?' · N'+e.steps[1].night:' · —'),()=>{showCard=k;draw('gbEnd'+k)})
        slot.disabled=!e;slot.setAttribute('aria-pressed',String(code===k));album.append(slot)
      }
      left.append(album)
      right.append(el('div',chapter.thing+' · Ending '+cardID(code),'gbChapter'))
      const recap=group('gbRecap')
      for(const [n,e] of steps.entries()){
        const entry=n?b:a
        recap.append(group('gbMemory',small('Night '+e.night+' · '+entry.short+' · '+expectedProof(i,n,e)),say(entry.reply)))
      }
      right.append(recap,say(chapter.close[steps[0].pick]+' — '+guest.name))
      if(done){
        const replay=btn('gbAgain','Try a different ending ↗',()=>{
          if(rewindStory(s,i)){showCard=null;update('gbReply0')}
        })
        right.append(group('gbReplay',replay,small('Your postcards stay. Story bonuses are paid once per chapter.')))
      }else right.append(btn('gbResume','Back to this invitation',()=>{showCard=null;draw()}))
    }else{
      const step=page.steps[0],last=page.last
      const called=stage?chapter.choices[0][step.pick].reply+' '+chapter.turn:chapter.opening
      right.append(el('div',(stage?'02 / Finale':'01 / First return')+' · '+chapter.scene[stage],'gbChapter'),say(called))
      chooseSource()
      if(stage)left.append(small('First return · Night '+step.night+' · '+expectedProof(i,0,step)))
      if(last){
        const review=chapter.choices[stage][last.pick]
        left.append(group('gbTry',small('Night '+last.night+' · '+expectedProof(i,stage,last)+' · Score '+last.score),
          say(stage&&last.score<room.pass?'The finale also needs a rebooking at '+room.pass+'. Try again when you’re ready.':storyTip(review.goal,last.mode))))
      }
      const responses=group('gbReplies')
      for(const [k,reply] of chapter.choices[stage].entries()){
        const active=k===page.pick,bonus=storyBonus(stage,k)
        const supported=supportedStory(reply.goal,source())
        const b=btn('gbReply'+k,'',()=>{
          if(replyToStory(s,i,active?-1:k))update('gbReply'+k)
        })
        const pay=page.ends.length?'Replay':('+'+dollars(bonus.cash)+'  /  +'+bonus.fans+' fans')
        b.append(group('gbPay',el('b',active?'✓ '+reply.short:reply.short),small(pay)),el('span',reply.say),
          el('span',supported?storyTarget(i,stage,reply.goal,mode,s.pattern):'Switch to playable decks or live input','gbNeed'))
        b.setAttribute('aria-pressed',String(active))
        b.disabled=!supported&&!active
        responses.append(b)
      }
      right.append(responses)
      setup()
      if(pick){
        let note=storyTip(pick.goal,mode)
        if(mode==='guided'&&pick.goal.key&&pick.goal.key!=='lift')note+=' Your guided pattern includes these two cues.'
        right.append(say(note),bookingButton())
        left.append(small('Tap your reply again to pause this request. Your promoter grade is separate.'))
      }else right.append(small('Choose a reply to take the request. It stays open until you finish it or change your mind.'))
      if(page.ends.length)left.append(btn('gbView','View postcards ↗',()=>{showCard=page.ends.at(-1).code;draw()}))
    }
    main.append(left,right)
    desk.style.setProperty('--friend',chapter.color)
    desk.replaceChildren(top,rail,main)
    if(!desk.open){desk.showModal();desk.scrollTop=0}
    if(focus){
      const control=$(focus)
      control?.focus({preventScroll:true})
      if(rail.contains(control))control.scrollIntoView({inline:'nearest',block:'nearest'})
      else if(control)control.scrollIntoView({block:'nearest'})
    }
  }
  desk.addEventListener('close',()=>{
    if(changed){changed=false;refresh()}
  })
  function open(id=null){
    i=chapters[id]?id:chapters.findIndex((_,n)=>pendingStory(s,n))
    if(i<0)i=chapters.findIndex((_,n)=>storyPage(s,n)?.steps.length<2)
    if(i<0)i=s.unlocked
    const src=feedKind($('source').value)
    view=src==='demo'||src==='arcade'?guestMode('arcade',$('pattern').value):src
    showCard=null
    draw()
    const current=$('gbTab'+i)
    if(current)current.scrollIntoView({inline:'nearest',block:'nearest'})
    desk.scrollTop=0
  }
  return {open}
}
