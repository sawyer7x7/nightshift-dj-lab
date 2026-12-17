import {dollars} from './money.js'
import {$,el,button,group,icon} from './ui.js'
import {rooms} from './engine.js'
import {keepsakes} from './guestbook.js'
import {fee} from './career.js'
import {book,offers,reserved,dateFor} from './calendar.js'
import {sleeve} from './vinyl.js'

export function calendarUI({s,save,launch,booklet,route,guestbook}){
  const panel=$('dates')
  let ahead=0
  function open(offset=0){
    ahead=offset
    const date=s.night+ahead,current=reserved(s),d=s.diary
    const heading=group('rowTitle',group('',el('div','Booking calendar  /  '+dateFor(date),'caption'),
      el('h2',ahead?'Coming up':'Tonight')),button('×',()=>panel.close(),'x'))
    heading.lastChild.setAttribute('aria-label','Close calendar')
    const bookButton=button('Tour book ↗',booklet,'tourLink')
    heading.insertBefore(bookButton,heading.lastChild)
    const friends=button('Guestbook · '+keepsakes(s).length+'/8 ↗',()=>guestbook(),'bookPeople')
    friends.id='myGuestbook'
    heading.insertBefore(friends,bookButton)
    const strip=group('dateStrip',...Array.from({length:7},(_,i)=>{
      const day=s.night+i
      const b=button('',()=>{open(i);$('dates').querySelector('.dateStrip [aria-pressed=true]').focus({preventScroll:true})})
      b.setAttribute('aria-pressed',offset===i);b.append(el('small',i?dateFor(day).split('·')[1].trim():'Tonight'),el('b',String(day).padStart(2,'0')))
      return b
    }))
    const options=group('contracts')
    for(const o of offers(s,date)){
      const venue=rooms[o.room],held=current?.id===o.id
      const image=o.partner?sleeve(o.partner,210):icon(o.path==='local'?'home':'stage')
      const choice=button(held?'Go to gig ↗':ahead?'Preview only':current?'Switch booking':'Book this gig',()=>{
        if(ahead||!book(s,o.id))return
        save();panel.close();launch(o)
      },held?'primary':'')
      choice.disabled=!!ahead
      const cover=group('contractArt',image,el('b',o.time))
      const tile=group('contract '+o.path,cover,
        el('div',venue.name+'  /  '+venue.host,'mono'),el('h4',o.name),el('p',o.description),
        group('contractPay',el('small',dollars(fee(s,o.room))+' base · '+venue.pass+' to rebook'),el('b','+'+dollars(o.fee)+'  /  +'+o.fans+' fans'),el('small',o.condition)),
        choice)
      if(held)tile.classList.add('held')
      options.append(tile)
    }
    const copy=ahead?'Preview of possible dates. New venues, relationships, and rain checks can change the offers.':
      current?current.name+' held. Finish a different booking and this offer becomes a rain check.':'Pick one offer for this night. You can switch until you finish a career gig. Free play and short attempts keep your date.'
    const footer=group('dateFooter',group('',el('b',d.completed+' dates kept  ·  '+d.run%3+' / 3 toward $35'),el('p',copy)))
    if(!ahead&&current)footer.append(button('Release date',()=>{book(s,'');save();open()}))
    const run=s.series.active
    const link=button(run?'My tours · '+run.shows.length+'/3 ↗':'My tours ↗',route,'routeInvite')
    link.id='myTours';footer.append(link)
    panel.replaceChildren(heading,strip,options,footer)
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  $('datesLink').onclick=()=>open()
  return {open}
}
