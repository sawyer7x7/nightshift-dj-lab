import {el,group} from './ui.js'
import {action} from './city-sheet.js'
import {neighbors} from './street-stories.js'
import {meet} from './street-friends.js'

// A passing remark stays in the world. Never steal focus, lock walking,
// pause the radio, or reassign the E action at a nearby door.
export function helloBubble(s,visits,talk,canvas){
  const speaker=el('b'),quote=el('p'),choices=group('helloChoices')
  const hover=matchMedia('(hover: hover)')
  const close=action('Wave','×',dismiss)
  close.setAttribute('aria-label','Wave goodbye')
  close.title='Wave goodbye · Esc'
  const card=group('ctHello',group('helloHead',speaker,close),quote,choices)
  card.hidden=true
  card.setAttribute('role','group')
  quote.setAttribute('aria-live','polite')
  let phase=''
  function hide(){
    if(card.contains(document.activeElement))canvas.focus({preventScroll:true})
    card.hidden=true;phase=''
  }
  function dismiss(){
    visits.dismiss()
    hide()
  }
  function reply(i){
    const guest=visits.current()
    if(!guest||card.hidden||guest.phase!=='hello')return
    const focused=choices.querySelector(':focus-visible')
    visits.respond(i);display(guest)
    if(focused)choices.lastChild.focus({preventScroll:true})
  }
  function display(guest){
    phase=guest.phase
    const {point,key,line,replies}=guest
    speaker.textContent=point.name
    card.setAttribute('aria-label',point.name+' says hello')
    card.style.setProperty('--who',neighbors[key].color)
    card.hidden=false
    quote.textContent=line
    choices.replaceChildren()
    if(phase==='hello'){
      replies.forEach(([label],i)=>{
        const b=action('Hello'+i,label,()=>reply(i))
        b.prepend(el('kbd',i+1))
        choices.append(b)
      })
    }else{
      const ready=meet(s,key).ready
      choices.append(action('MoreChat',ready?'Keep talking':'Hang out',()=>talk(point,'','',!ready)),
        action('Bye','See you',dismiss))
    }
  }
  function draw(guest,view){
    if(!guest||!['hello','answer'].includes(guest.phase)){
      if(!card.hidden)hide()
      return
    }
    if(phase!==guest.phase)display(guest)
    const p=view.project(guest.body,2.06)
    const w=card.offsetWidth,h=card.offsetHeight
    const x=Math.round(Math.max(10,Math.min(innerWidth-10-w,p.x-w/2)))
    const y=Math.round(Math.max(innerHeight<480?53:76,p.y-h-12))
    card.style.transform='translate('+x+'px,'+y+'px)'
    card.style.setProperty('--tip',Math.max(16,Math.min(w-16,p.x-x))+'px')
  }
  return {card,hide,dismiss,reply,draw,hold:()=>!card.hidden&&
    (!!card.querySelector(':focus-visible')||hover.matches&&card.matches(':hover'))}
}
