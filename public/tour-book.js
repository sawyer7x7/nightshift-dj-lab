import {el,button,group,$} from './ui.js'
import {rooms,repNeeded} from './engine.js'
import {fee} from './career.js'
import {flyer,venueScene,inks} from './flyers.js'
import {reserved} from './calendar.js'
import {briefBars} from './journal.js'
import {getProperty} from './market.js'
import {byLesson} from './lessons.js'
import {pauseReview} from './review.js'

const coaching=['phase','phrase','bass','stems','half','drift','release','level']
const cap=t=>el('div',t,'caption')
const count=n=>'0'+(n+1)
const status=n=>n>=3?'Resident':n===2?'Regular':n?'Rebooked':'Debut'
export function printPoster(s,id,w=480){
  const canvas=el('canvas')
  canvas.width=w;canvas.height=Math.round(1.375*w)
  flyer(canvas.getContext('2d'),canvas.width,canvas.height,id,s.name,s.shows[id])
  canvas.setAttribute('aria-label',s.name+' live at '+rooms[id].name)
  return canvas
}
function exportPoster(s,id){
  const canvas=printPoster(s,id,1440)
  canvas.toBlob(file=>{
    if(!file)return
    const a=el('a');a.href=URL.createObjectURL(file);a.download='Nightshift '+count(id)+' - '+rooms[id].name+'.png'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2200)
  },'image/png')
}
export function tourBook({s,save,practice,career,ear,refresh}){
  const panel=$('circuit')
  function open(initial=s.unlocked){
    pauseReview()
    const close=button('×',()=>panel.close(),'labClose')
    close.setAttribute('aria-label','Close tour book')
    const claimed=s.shows.filter(n=>n>0).length,complete=s.shows.filter(n=>n>=3).length
    const heading=group('labHeader',group('',cap('Night '+s.night+'  /  '+s.rep+' REP'),el('h2','Tour book')),
      group('stampCount',el('strong',claimed+' / 8 posters'),el('small',complete+' / 8 residencies')),close)
    const rail=group('tourCards'),detail=group('tourFeature')
    for(const [i,r] of rooms.entries()){
      const canvas=el('canvas');canvas.width=438;canvas.height=233
      venueScene(canvas.getContext('2d'),canvas.width,canvas.height,i)
      const b=button('',()=>show(i),'tourTile')
      b.style.setProperty('--tour',inks[i][3])
      const state=i>s.unlocked?'Locked':status(s.shows[i])
      b.append(canvas,group('venueStrip',el('span',count(i)+'  /  '+r.type),el('b',r.name),el('small',state+'  ·  '+(i>s.unlocked?repNeeded[i-1]+' REP':s.shows[i]+(s.shows[i]===1?' win':' wins')))))
      b.dataset.place=i;rail.append(b)
    }
    function show(i){
      const r=rooms[i],earned=s.shows[i],locked=i>s.unlocked,unit=byLesson[coaching[i]]
      ;[...rail.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
      const held=reserved(s)
      const story=group('tourBrief',cap(r.host+'  /  '+r.city),el('h4',r.name),el('p','“'+r.brief+'”'),briefBars(i))
      const unlock='Rebook at '+rooms[Math.max(0,i-1)].name+' and reach '+repNeeded[i-1]+' REP.'
      const note=locked?unlock:r.pass+' points to rebook   ·   '+fee(s,i)+' CR base   ·   Best '+s.best[i]+'/100'
      const upcoming=locked?'You can practice here now.':earned>=3?'Residency · Your base fee here includes a 60 CR premium.':
        earned?(3-earned)+' more rebooking'+(earned===2?'':'s')+' for a residency and +60 CR per return.':'Earn a rebooking for your first poster here.'
      story.append(el('strong',note),el('small',upcoming))
      if(!locked&&held&&held.room!==i)story.append(el('small','Playing here in career releases your date at '+rooms[held.room].name+'.','dateAlert'))
      const go=button(locked?'Gig locked':held?.room===i?'Go to booking ↗':'Play career ↗',()=>{closeAll();career(i)},'primary')
      go.disabled=locked
      const actions=group('tourActions',button('Practice',()=>{closeAll();practice(i)}),button(unit.name,()=>{closeAll();ear(unit.id)}),go)
      story.append(actions)
      const print=group('tourSouvenir')
      if(earned){
        const pinned=s.frames[s.address]===i&&s.look.home.posters===0
        const hang=button(pinned?'✓ Hanging here':'Hang at home',()=>{
          s.frames[s.address]=i;s.look.home.posters=0
          s.homes[s.address]={...s.look.home}
          save();refresh();show(i)
        })
        hang.disabled=pinned
        print.append(printPoster(s,i),group('',el('strong','Gig poster'),el('small','Sets the wall art to Tour flyers at '+getProperty(s).name+'.'),hang,
          button('Save PNG ↓',()=>exportPoster(s,i))))
      }else{
        const preview=printPoster(s,i,320);preview.className='printGhost'
        print.append(preview,group('',el('strong','Poster locked'),el('small','Get rebooked here to hang this print in any of your homes.')))
      }
      detail.replaceChildren(story,print)
      if(panel.open&&innerWidth<=740)detail.scrollIntoView({block:'nearest'})
    }
    function closeAll(){
      for(const id of ['circuit','phone','dates','report','plans'])$(id).close()
    }
    panel.replaceChildren(heading,rail,detail)
    show(initial)
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  return {open}
}
