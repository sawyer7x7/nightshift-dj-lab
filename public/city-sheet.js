import {button,el,group,icon} from './ui.js'
import {portrait} from './portrait.js'
import {bondMeter} from './friend-meter.js'
import {meet} from './street-friends.js'
import {tonight} from './night-out.js'
import {regulars} from './regulars.js'
import {rooms} from './engine.js'
import {gateText} from './career.js'
import {addresses,blocks} from './city-map.js'
import {stores} from './store-list.js'
import {placeName} from './city-paint.js'
import {sessions,countStamps,contributor} from './city-listening.js'

export function action(id,label,fn,cls='',symbol=''){
  const b=button(label,fn,cls)
  b.id='ct'+id
  if(symbol)b.prepend(icon(symbol))
  return b
}
export function title(kicker,text){
  return group('ctTitle',el('small',kicker),el('h2',text))
}
export function ctMap({host,go,s,here,tape,flat,openTonight}){
  const rail=group('ctRail'),station=group('ctStation'),list=group('ctDestinations')
  const stops=group('ctStops'),count=countStamps(s.street.parts)
  let index=here,people=true
  rail.setAttribute('role','group');rail.setAttribute('aria-label','Choose a district')
  const intro=group('ctMapTitle',title('Night Line    /    Free travel','City map'),
    action('OpenTape','City tape · '+count+' / 8',tape,'','vinyl'))
  function select(i){
    index=i
    const b=blocks[i]
    for(const [n,button] of [...rail.children].entries())button.setAttribute('aria-pressed',String(n===i))
    host.style.setProperty('--ctNote',b.color)
    station.replaceChildren(group('',el('h3',b.name),el('span',b.vibe)))
    if(!flat)station.append(action('Ride'+i,i===here?'Walk here':'Ride here',()=>go(i),'','city'))
    display()
  }
  for(const [i,block] of blocks.entries()){
    const stop=action('District'+i,'',()=>select(i),'ctStationTab')
    stop.style.setProperty('--stop',block.color)
    stop.append(el('span',block.route),el('b',block.name))
    if(i===here)stop.setAttribute('aria-current','location')
    stop.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return
      e.preventDefault()
      const next=e.key==='Home'?0:e.key==='End'?blocks.length-1:
        (i+(e.key==='ArrowRight'?1:-1)+blocks.length)%blocks.length
      rail.children[next].focus();select(next)
    }
    rail.append(stop)
  }
  const locals=action('People','People',()=>{people=true;display()},'','chat')
  const venues=action('Places','Places',()=>{people=false;display()},'','shop')
  stops.append(locals,venues)
  function display(){
    locals.setAttribute('aria-pressed',String(people));venues.setAttribute('aria-pressed',String(!people))
    list.classList.toggle('isPeople',people)
    list.replaceChildren()
    for(const pt of addresses(index)){
      if(pt.kind==='rail'||(pt.kind==='person')!==people)continue
      const goTo=action('Visit'+pt.id,'',()=>go(index,pt),people?'ctLocal':'ctPlace')
      const label=group('ctStopLabel',el('b',pt.name))
      if(people){
        const {actor,status}=meet(s,pt.key)
        label.append(el('span',actor.role),bondMeter(s,pt.key))
        goTo.style.setProperty('--who',actor.color)
        goTo.append(portrait(pt.key,s.look.artist,actor.color),label,
          el('div',status,'ctApproach'))
      }else{
        const gig=pt.kind==='gig'
        const glyph=gig?'stage':pt.kind==='shop'?stores[pt.key][2]:({den:'home',press:'vinyl',radio:'learn',dates:'date',archive:'history'})[pt.id]
        placeName(label.firstChild,pt)
        const access=s.shows[pt.room]>=3?'Resident · +$60':pt.room<=s.unlocked?'Career & practice':'Practice'
        label.append(el('span',gig?access:pt.tag))
        goTo.append(icon(glyph),label,el('i','›'))
      }
      list.append(goTo)
    }
  }
  host.append(intro,rail)
  const pick=tonight(s,true,true)
  if(pick){
    const plan=action('MapTonight','',()=>openTonight(),'ctMapPlan',pick.party?'vinyl':'heart')
    plan.append(el('span',pick.replay?'Replay':'Tonight'),el('b',pick.title+' · '+pick.place),el('i','›'))
    host.append(plan)
  }
  host.append(station,stops,list)
  select(index)
}
export function ctGig({host,s,back,depart},point){
  const id=point.room,place=rooms[id],open=s.unlocked>=id
  host.append(title(place.city+'  /  '+place.type,place.name),
    el('p','“'+place.brief+'”','ctStory'),
    el('small',place.host+'   /   Promoter'),
    group('ctPassport',el('span','Level '+(id+1)+' / 8'),el('span','Rebook · 5 min · '+place.pass+'+'),
      ...(s.shows[id]?[el('span',s.shows[id]>=3?'Resident · +$60':s.shows[id]+' / 3 for residency')]:[]),
      el('span',s.best[id]?'Best '+s.best[id]+' / 100':'First visit')))
  const row=group('ctButtons',action('Practice','Practice ↗',()=>depart('practice',id),open?'':'primary'))
  if(open){
    row.prepend(action('Booking','Career booking ↗',()=>depart('booking',id),'primary'))
    if(s.intro==='new')host.append(el('p','Booking skips the intro. The $50 bedroom lesson stays available.'))
  }else host.append(el('p','Free to practice. Next booking · '+gateText(s)+' → '+rooms[s.unlocked+1].name))
  host.append(row,group('ctButtons',action('Stories','Guestbook ↗',()=>depart('story',id)),action('BackOutside','Back outside',back)))
}
export function nextNeighbor(book,after,hard=false){
  const stops=blocks.flatMap((_,i)=>addresses(i).filter(p=>p.kind==='person').map(p=>({i,p})))
  const current=stops.findIndex(({p})=>p.key===after)
  return [...stops.slice(current+1),...stops.slice(0,current)].find(({p})=>!(book[hard?'foil':'parts']&(1<<contributor[p.key].lane)))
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
    const b=action('Find'+key,'',()=>go(n,meet,true))
    b.style.setProperty('--ctHue',take.tint)
    b.append(el('small',take.kind),el('strong',name),el('span',blocks[n].name))
    samples.append(b)
  }
  host.append(samples,group('ctButtons',action('Start','Start with '+p.name,()=>go(i,p,true),'primary'),action('BackMap','City map',map)))
}
