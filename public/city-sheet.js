import {button,el,group,icon} from './ui.js'
import {regulars} from './regulars.js'
import {rooms} from './engine.js'
import {addresses,blocks} from './city-map.js'
import {sessions,countStamps,contributor,streetBonus} from './city-listening.js'

export function action(id,label,fn,cls='',symbol=''){
  const b=button(label,fn,cls)
  b.id='ct'+id
  if(symbol)b.prepend(icon(symbol))
  return b
}
export function title(kicker,text){
  return group('ctTitle',el('small',kicker),el('h2',text))
}
export function ctMap({host,go,s,here,tape}){
  const box=group('ctPlaces')
  const count=countStamps(s.street.parts)
  host.append(title('Night Line   /   All trains free','City map'),
    el('p','Pick a stop to go straight there. Listen with all eight neighbors for a ticket to display at home and '+streetBonus+' CR. Each part you earn goes on your tape.'))
  host.append(group('ctMapTicket',action('OpenTape','City tape · '+count+' / 8',tape,'','vinyl'),
    el('span',s.name+'   /   '+s.credits+' CR   /   Night '+s.night)))
  for(const [i,block] of blocks.entries()){
    const card=group('ctBlock')
    card.style.setProperty('--ctHue',block.color)
    const label=group('ctLine',el('b',block.route),el('strong',block.name))
    if(i===here)label.append(el('small','HERE'))
    const head=action('Ride'+i,'',()=>go(i),'ctTrainStop')
    head.append(label,el('span',block.vibe))
    const hooks=group('ctPeople')
    const desk=group('ctDoors')
    for(const pt of addresses(i)){
      if(pt.kind==='rail')continue
      const session=contributor[pt.key]
      const pick=action('Visit'+pt.id,'',()=>go(i,pt))
      if(session){
        const mark=1<<session.lane,has=s.street.parts&mark
        pick.append(el('b',pt.name+((s.street.foil&mark)?' ★':has?' ✓':'')),el('span',session.kind))
        hooks.append(pick)
      }else{
        const unlocked=pt.kind==='gig'&&pt.room<=s.unlocked
        pick.className=pt.kind==='gig'?'ctVenueDoor':''
        pick.append(el('b',pt.name),el('span',pt.kind==='gig'?unlocked?'Book · Practice':'Practice':pt.tag))
        desk.append(pick)
      }
    }
    card.append(head,hooks,desk);box.append(card)
  }
  host.append(box)
}
export function ctGig({host,s,back,depart},point){
  const id=point.room,place=rooms[id],open=s.unlocked>=id
  host.append(title(place.city+'  /  '+place.type,place.name),
    el('p','“'+place.brief+'”','ctStory'),
    el('small',place.host+'   /   Promoter'),
    group('ctPassport',el('span','Level 0'+(id+1)+' / 08'),el('span',s.shows[id]+' gigs'),el('span',s.best[id]?'Best '+s.best[id]+' / 100':'First visit'),el('span','Pass '+place.pass)))
  const row=group('ctButtons',action('Practice','Practice here ↗',()=>depart('practice',id),open?'':'primary'))
  if(open){
    row.prepend(action('Booking','Career booking ↗',()=>depart('booking',id),'primary'))
    host.append(el('p',s.intro==='new'?'Taking a career booking skips the bedroom intro. You can return home for the 50 CR lesson any time.':'Choose a short set or a 10, 30 or 60 minute booking in the lobby.'))
  }else host.append(el('p','Free practice is open now. Continue your career from '+rooms[s.unlocked].name+' to reach this booking.'))
  host.append(row,group('ctButtons',action('Stories','Guestbook ↗',()=>depart('story',id)),action('Street','Back outside',back)))
}
export function nextNeighbor(book,after,hard=false){
  const stops=blocks.flatMap((_,i)=>addresses(i).filter(p=>p.kind==='person').map(p=>({i,p})))
  const current=stops.findIndex(({p})=>p.key===after)
  return [...stops.slice(current+1),...stops.slice(0,current)].find(({p})=>!(book[hard?'foil':'parts']&(1<<contributor[p.key].lane)))
}
export function badgeFor(point,book){
  const take=contributor[point.key]
  const bit=1<<take.lane
  return book.foil&bit?'★ ':book.parts&bit?'✓ ':'♪ '
}
export function emptyTape({host,go,s,map}){
  const {i,p}=nextNeighbor(s.street)
  host.append(title('0 / 8 loops   •   120 BPM','City tape'),
    el('p','Build a record with eight friends. Hear two different mixes at a stop and pick the one that matches the question. Earn each part once and arrange the parts in any order.'))
  const samples=group('ctQueue')
  for(const take of sessions){
    const key=take.key,name=regulars[key].name
    const n=blocks.findIndex(d=>d.people.includes(key))
    const meet=addresses(n).find(q=>q.key===key)
    const b=action('Find'+key,'',()=>go(n,meet))
    b.style.setProperty('--ctHue',take.tint)
    b.append(el('small',take.kind),el('strong',name),el('span',blocks[n].name))
    samples.append(b)
  }
  host.append(samples,group('ctButtons',action('Start','Start with '+p.name,()=>go(i,p),'primary'),action('BackMap','City map',map)))
}
