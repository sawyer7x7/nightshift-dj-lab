import {extraStages,location as gigLocation,printCount} from './side-stages.js'
import {dollars} from './money.js'
import {el,button,group,$} from './ui.js'
import {rooms,repNeeded,venueGate} from './engine.js'
import {bookingPay,gateText,ranks,rank,showcasePay} from './career.js'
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
export function printPoster(s,id,w=480,edition){
  const canvas=el('canvas')
  canvas.width=w;canvas.height=Math.round(1.375*w)
  flyer(canvas.getContext('2d'),canvas.width,canvas.height,id,s.name,s.shows[id],edition)
  canvas.setAttribute('aria-label',s.name+' live at '+gigLocation(rooms,id,edition).name)
  return canvas
}
function exportPoster(s,id,edition){
  const canvas=printPoster(s,id,1440,edition)
  canvas.toBlob(file=>{
    if(!file)return
    const a=el('a');a.href=URL.createObjectURL(file);a.download='Nightshift '+count(id)+' - '+gigLocation(rooms,id,edition).name+'.png'
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2200)
  },'image/png')
}
export function tourBook({s,save,practice,career,ear,refresh}){
  const panel=$('circuit')
  function open(initial=s.unlocked,edition){
    pauseReview()
    const close=button('×',()=>panel.close(),'labClose')
    close.setAttribute('aria-label','Close tour book')
    const complete=s.shows.filter(n=>n>=3).length
    const nextRank=ranks.find(([,n])=>n>s.rep)
    const heading=group('labHeader',group('',cap(rank(s)+'  /  '+s.rep+' REP'+(nextRank?'  →  '+nextRank[0]+' at '+nextRank[1]:'')),el('h2','Career map')),
      group('stampCount',el('strong',printCount(s)),el('small',complete+' / 8 residencies')),close)
    const rail=group('tourCards'),detail=group('tourFeature')
    for(const [i,r] of rooms.entries()){
      const canvas=el('canvas');canvas.width=438;canvas.height=233
      venueScene(canvas.getContext('2d'),canvas.width,canvas.height,i)
      const b=button('',()=>show(i),'tourTile')
      b.style.setProperty('--tour',inks[i][3])
      const state=i===s.unlocked+1?'Next':i>s.unlocked?'Locked':status(s.shows[i])
      b.append(canvas,group('venueStrip',el('span',count(i)+'  /  '+r.type),el('b',r.name),el('small',state+'  ·  '+(i>s.unlocked?repNeeded[i-1]+' REP':s.shows[i]+(s.shows[i]===1?' win':' wins')))))
      b.dataset.place=i;rail.append(b)
    }
    function show(i,key=''){
      const r=gigLocation(rooms,i,key),earned=s.shows[i],locked=i>s.unlocked,unit=byLesson[coaching[i]]
      const other=extraStages.find(p=>p.venue===i),which=r.key||''
      ;[...rail.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
      const held=reserved(s)
      const story=group('tourBrief',cap(r.host+'  /  '+r.city),el('h4',r.name),el('p','“'+r.brief+'”'),briefBars(i))
      if(other){
        const choose=group('tourStages')
        for(const [stage,name] of [['',rooms[i].name],[other.key,other.name]]){
          const b=button(name,()=>{show(i,stage);detail.querySelector('.tourStages [aria-pressed=true]').focus({preventScroll:true})})
          b.setAttribute('aria-pressed',String(which===stage))
          choose.append(b)
        }
        story.prepend(choose)
      }
      const gate=venueGate(s,locked?i-1:i)
      const note=locked?'Unlock · '+gateText(s,i-1):'5 min · '+r.pass+'+ to rebook  ·  Best '+s.best[i]+'/100'
      const upcoming=locked?'Practice here for free. Earn REP at any open venue.':earned>=3?'Resident · $60 extra included.':
        (earned||0)+' / 3 rebookings for residency · +$60 on future gigs'
      story.append(el('strong',note),el('small',upcoming))
      if(!locked&&gate&&i===s.unlocked)story.append(el('div',gateText(s,i)+' → '+rooms[gate.next].name,'tourUnlock'))
      const rates=group('tourRates')
      rates.setAttribute('aria-label','Standard successful gig, including equipment and promoter bonuses')
      for(const n of [0,10,30,60]){
        const rate=n?bookingPay(s,i,n,'club',r.pass,0).total:showcasePay(i)
        rates.append(group('',el('small',n?n+' min':'Pads'),el('b',dollars(rate))))
      }
      story.append(rates)
      if(!locked&&held&&held.room!==i)story.append(el('small','Playing here in career releases your date at '+rooms[held.room].name+'.','dateAlert'))
      const go=button(locked?'Gig locked':held?.room===i?'Go to booking ↗':'Play career ↗',()=>{closeAll();career(i,which)},'primary')
      go.disabled=locked
      const actions=group('tourActions',button('Practice',()=>{closeAll();practice(i,which)}),button(unit.name,()=>{closeAll();ear(unit.id)}),go)
      story.append(actions)
      const print=group('tourSouvenir')
      if(earned&&(!which||s.stagePrints.includes(which))){
        const pinned=s.frames[s.address]===i&&(s.frameEditions[s.address]||'')===which&&s.look.home.posters===0
        const hang=button(pinned?'✓ Hanging here':'Hang at home',()=>{
          s.frames[s.address]=i;s.look.home.posters=0
          if(which)s.frameEditions[s.address]=which
          else delete s.frameEditions[s.address]
          s.homes[s.address]={...s.look.home}
          save();refresh();show(i,which)
        })
        hang.disabled=pinned
        print.append(printPoster(s,i,480,which),group('',el('strong',which?r.name+' print':'Gig poster'),el('small','Sets the wall art to Tour flyers at '+getProperty(s).name+'.'),hang,
          button('Save PNG ↓',()=>exportPoster(s,i,which))))
      }else{
        const preview=printPoster(s,i,320,which);preview.className='printGhost'
        print.append(preview,group('',el('strong','Poster locked'),el('small','Get rebooked at '+r.name+' to hang this print at home.')))
      }
      detail.replaceChildren(story,print)
      if(panel.open&&innerWidth<=740)detail.scrollIntoView({block:'nearest'})
    }
    function closeAll(){
      for(const id of ['circuit','phone','dates','report','plans'])$(id).close()
    }
    panel.replaceChildren(heading,el('p','Your score adds REP. Rebook at the newest venue and reach the REP target to open the next one.','tourExplain'),rail,detail)
    show(initial,edition)
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  return {open}
}
