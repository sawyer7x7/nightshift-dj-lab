import {group,el,button} from './ui.js'
import {targets,answer,trialWindow,inspectMoment} from './booth-lesson.js'
// Keep the cursor, progress and markers hidden until the listener responds.
export function listenOnly(q,player,root,{visible,inspect}){
  let showing=false,rolling=false,revealed=false,items=[],which=-1,lastKey='',test
  function ready(){
    const key=player.duration+'/'+player.offset
    if(lastKey!==key){
      lastKey=key
      items=player.duration?targets(q,player.duration,player.offset):[]
    }
    return items.length>0
  }
  const label=el('small','','deskEyebrow'),title=el('strong'),message=el('p')
  message.setAttribute('role','status')
  const dots=group('blindDeck',el('i'),el('i'))
  dots.setAttribute('aria-hidden','true')
  const press=(name,text,run,cls='')=>{const n=button(text,run,cls);n.id='booth'+name;return n}
  const hear=press('AudioQuiz','Hear it',start,'primary')
  const tap=press('Answer','I hear it · Space',respond,'primary')
  const reveal=press('Reveal','Show controls ↗',()=>leave(true),'boothFocus')
  const next=press('Another','Next change',advance)
  const back=press('LeaveQuiz','Back to replay',()=>leave(false))
  const note=el('small','Practice only. Your grade and bookings stay the same.','deskNote')
  root.append(label,dots,title,message,group('boothRow',hear,tap,reveal,next,back),note)
  function show(){
    label.textContent='Listen first  /  '+(which+1)+' of '+items.length
    title.textContent=test.question
    hear.hidden=rolling;hear.textContent=revealed?'Try again':'Hear it'
    reveal.hidden=!revealed
    next.hidden=rolling||items.length<2
    tap.hidden=!rolling
    dots.classList.toggle('spinning',rolling)
  }
  function advance(){
    which=(which+1)%items.length;test=items[which];rolling=revealed=false
    show()
    message.textContent='The lead-in changes each time. Listen without watching the decks.'
  }
  function open(selected){
    if(!ready())return
    player.pause();player.loop(null);player.speed(1)
    document.getElementById('boothSpeed').value=1
    const i=items.findIndex(m=>m.t===selected?.t&&m.kind===selected?.kind)
    const first=items.findIndex(m=>m.kind==='swap')
    which=(i>=0?i:first>=0?first:0)-1
    advance();showing=true;visible(true);hear.focus()
    if(+document.getElementById('boothVolume').value===0)message.textContent='Playback is muted. Use Back to replay and raise the replay volume to hear this passage.'
  }
  function leave(jump){
    rolling=false;player.pause();player.loop(null);showing=false;visible(false)
    if(jump)inspect(q.events.find(m=>m.kind===test.kind&&m.t===test.t)||test)
    else player.seek(player.t)
    document.getElementById('boothListen').focus({preventScroll:true})
  }
  function start(){
    if(rolling||!showing)return
    rolling=true;revealed=false;show()
    const w=trialWindow(q,test,Math.random(),player.offset,player.duration)
    player.loop({...w,once:()=>finish(null)})
    player.seek(w.a)
    message.textContent='Listen…'
    tap.focus()
    player.play()
  }
  function finish(t){
    if(!rolling)return
    rolling=false;revealed=true
    player.pause();player.loop(null);show()
    message.textContent=answer(test,t)+' '+inspectMoment(q,test)
  }
  function respond(){if(player.active)finish(player.heard())}
  function frame(t,active,why){
    if(rolling&&['failed','invalid','pending','outside'].includes(why)){
      rolling=false;revealed=false;show();message.textContent='Check the playback file and offset and try again.'
    }
  }
  function key(e){
    if(e.code!=='Space'||!rolling)return
    e.preventDefault()
    if(!e.repeat)respond()
  }
  return {active:()=>showing,open,ready,key,frame}
}
