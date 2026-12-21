import {playedRoom} from './side-stages.js'
import {dollars,signedDollars} from './money.js'
import {$,button,el,group} from './ui.js'
import {rooms} from './engine.js'
import {contacts,line} from './career.js'
import {tapeCard,printTape,tape} from './tape.js'
import {acts} from './lineups.js'
import {pauseReview} from './review.js'
import {reserved} from './calendar.js'
import {venueScene} from './flyers.js'
import {campaigns,progress,budgets,seriesLock,beginSeries,receipts,victory,currentStop,eligibleStops} from './series.js'

const active=(b,on)=>b.setAttribute('aria-pressed',String(on))
const cap=t=>el('div',t,'caption')
const link=(id,t,f,cls='')=>{const b=button(t,f,cls);b.id=id;return b}
const tiny=t=>el('small',t)
const row=(...items)=>group('runRow',...items)
const number=i=>'0'+(i+1)
function venue(i,edition){
  const v=el('canvas')
  v.width=360;v.height=136
  venueScene(v.getContext('2d'),v.width,v.height,i,edition)
  return v
}
function nextCopy(s){
  const run=s.series.active
  return run?run.name+'  ·  Stop '+(run.shows.length+1)+' of 3':'Book a tour'
}
export function routeUI({s,save,film,openGig,ear,refresh}){
  const panel=$('itinerary')
  const close=button('×',()=>panel.close(),'labClose')
  close.setAttribute('aria-label','Close my tours')
  let draft,screen='book'
  function open(mode='book'){
    pauseReview()
    draft={code:0,budget:0,name:campaigns[0].title,stops:[]}
    draw(mode)
    if(!panel.open)panel.showModal()
    panel.scrollTop=0
  }
  function draw(mode=screen){
    screen=mode
    const count=s.series.tapes.filter(Boolean).length
    const head=group('labHeader',group('',cap('Night '+s.night+'  /  '+dollars(s.credits)+'  /  '+count+' of 4 tapes'),el('h2','My tours')),close)
    const tabs=group('runTabs')
    for(const [k,t] of [['book',s.series.active?'On tour':'Book a tour'],['case','Cassette shelf'],['past','Past tours']]){
      const tab=button(t,()=>draw(k));tab.dataset.runPage=k;active(tab,k===mode)
      tabs.append(tab)
    }
    panel.replaceChildren(head,tabs)
    if(screen==='past'||screen==='case')return library(screen==='case')
    if(s.series.active)return following()
    design()
  }
  function closeAll(){
    panel.close()
    for(const name of ['report','dates','phone','circuit','plans'])$(name).close()
  }
  function design(){
    const eligible=eligibleStops(s)
    const concept=campaigns[draft.code]
    const locked=seriesLock(s,draft.code)
    const goal=el('p',locked||'Choose three venues where you’ve been rebooked. Finish them in order. Other gigs can happen in between.','runIntro')
    const choices=group('runChoices')
    for(const [i,c] of campaigns.entries()){
      const lock=seriesLock(s,i)
      const b=button('',()=>{
        if(draft.name===campaigns[draft.code].title)draft.name=c.title
        draft.code=i
        if(i===3)draft.stops=draft.stops.filter(k=>k!==7).slice(0,2)
        draw()
      })
      b.style.setProperty('--run',c.color)
      b.dataset.runCode=i;active(b,i===draft.code);b.disabled=!!lock
      b.append(el('strong',c.name+(s.series.tapes[i]?' ✓':'')),tiny(lock&&eligible.length>=3?lock:c.brief),el('b','+'+dollars(c.prize)))
      choices.append(b)
    }
    panel.append(goal,choices)
    if(locked){
      const map=group('routePicker')
      for(const [id,room] of rooms.entries())map.append(group('routePlace',venue(id),el('b',room.name),tiny(s.shows[id]?'✓ Poster earned':id>s.unlocked?'Locked':'Rebook at '+room.pass)))
      panel.append(group('runLock',el('strong',eligible.length+' / 3 venues'),el('p','Every tour can be booked for free. Finish the challenge to collect a signed tape and an extra fee.')),map)
      return
    }
    const left=group('routeEditor')
    const right=group('routeBudget')
    const name=el('input')
    name.id='runName';name.maxLength=24;name.placeholder='Tour title';name.autocomplete='off';name.value=draft.name
    const title=el('label','Tour title');title.append(name)
    const places=group('routePicker')
    const maps=[]
    const stopLine=el('strong','','runStops')
    const fixed=draft.code===3,limit=fixed?2:3
    const route=()=>fixed?[...draft.stops,7]:[...draft.stops]
    const preview=tapeCard({code:draft.code,artist:s.name,number:s.series.count+1,stops:route(),name:draft.name,shows:[]})
    function pick(i){
      if(draft.stops.includes(i))draft.stops=draft.stops.filter(x=>x!==i)
      else if(draft.stops.length<limit)draft.stops.push(i)
      select()
    }
    for(const id of eligible){
      const b=button('',()=>pick(id),'routePlace')
      b.dataset.stop=id
      b.append(venue(id),el('b',rooms[id].name),tiny(''))
      places.append(b);maps.push([id,b])
    }
    const clear=button('Clear stops',()=>{draft.stops=[];select()})
    left.append(title,row(el('b','Set the order'),clear),places,stopLine)
    const moneyList=group('costChoices')
    const message=el('small','','runMessage')
    const confirm=link('runStart','',()=>{
      if(confirm.disabled)return
      const amount=budgets[draft.budget].cost
      const start=()=>{
        if(!beginSeries(s,{...draft,stops:route()},amount))return
        line(s,concept.sponsor,concept.pitch+' First stop is '+rooms[currentStop(s)].name+'. Find the route in Calendar.')
        save();refresh();draw('book');panel.scrollTop=0
      }
      if(!amount){start();return}
      const area=group('runConfirm',el('p','Pay '+dollars(amount)+' now? Production costs are final. You can play other gigs between stops.'),row(button('Back',()=>draw()),link('runPay','Pay '+dollars(amount),start,'primary')))
      confirm.disabled=true
      right.replaceChildren(preview,area)
    },'primary')
    const spends=budgets.map((v,i)=>{
      const b=button('',()=>{draft.budget=i;select()})
      b.dataset.budget=i
      b.append(row(el('b',v.name),el('b',v.cost?dollars(v.cost):'Free')),tiny(i?dollars(v.sale)+' per rebooking · '+v.fans+' fans per stop':'Regular gig pay and tour prize only'))
      moneyList.append(b);return b
    })
    right.append(preview,moneyList,message,confirm)
    left.append(group('routeQuote',el('strong',contacts[concept.sponsor].name+'   /   '+concept.name),el('p','“'+concept.pitch+'”')))
    panel.append(group('routeColumns',left,right))
    name.oninput=()=>{draft.name=name.value;select()}
    function select(){
      const all=route()
      for(const [id,b] of maps){
        const n=all.indexOf(id)
        const last=fixed&&id===7
        active(b,n>=0)
        b.disabled=last||n<0&&draft.stops.length>=limit
        b.lastChild.textContent=last?'03 · Finale':n>=0?number(n)+' · Remove':'Add stop'
      }
      const slots=[...draft.stops]
      if(fixed)slots[2]=7
      stopLine.textContent=[0,1,2].map(i=>rooms[slots[i]]?.name||'Stop '+(i+1)).join('  →  ')
      clear.disabled=!draft.stops.length
      const cost=budgets[draft.budget].cost
      const short=Math.max(0,cost-s.credits)
      message.textContent=short?'Earn '+dollars(short)+' more or choose DIY.':'No effect on feedback or points. '+(cost?'Paid up front.':'No up-front cost.')
      confirm.disabled=!!short||!draft.name.trim()||all.length!==3
      confirm.textContent=all.length!==3?'Choose '+(3-all.length)+' more':cost?'Review '+dollars(cost)+' ↗':'Book free tour ↗'
      spends.forEach((b,i)=>active(b,i===draft.budget))
      const ctx=preview.getContext('2d')
      ctx.clearRect(0,0,preview.width,preview.height)
      tape(ctx,preview.width,preview.height,{code:draft.code,artist:s.name,number:s.series.count+1,stops:[slots[0],slots[1],slots[2]],name:draft.name||'Untitled',shows:[]})
    }
    select()
  }
  function routeCard(r){
    const production=budgets[r.budget],v=receipts(r)
    const out=group('routeAccounts',el('b',production.name+'   /   '+signedDollars(v.net)+' net  ·  +'+v.fans+' fans'))
    out.append(tiny((v.outlay?'Paid '+dollars(v.outlay)+' · '+dollars(v.revenue)+' sales · ':'')+dollars(v.bonus)+' prize. Gig fees separate.'))
    return out
  }
  function following(){
    const run=s.series.active,code=run.code,contract=campaigns[code],id=currentStop(s)
    const area=group('routeEditor',cap(nextCopy(s)),el('strong',contract.brief),tiny(progress(run)))
    area.style.setProperty('--run',contract.color)
    const cover=group('routeBudget',tapeCard(run),routeCard(run))
    for(const [i,index] of run.stops.entries()){
      const g=run.shows[i],r=g?playedRoom(rooms,g):rooms[index],here=id===index
      const info=g?'Night '+g.night+' / '+g.score+' pts · '+((g.passed??g.score>=r.pass)?'Rebooked':'Missed')+(g.partner?' · '+acts[g.partner].name:''):
        (here?'Next':'Later')+'  ·  '+r.pass+' to rebook'
      area.append(group('routeShow'+(here?' current':''),venue(index,g?.sideKey),group('',tiny(info),el('b',number(i)+' / '+r.name),el('p',r.brief))))
    }
    const offer=reserved(s)
    if(offer)area.append(tiny(offer.room!==id?'Finishing this stop releases your calendar date at '+rooms[offer.room].name+'. Return to Calendar to play that first.':'You have a calendar offer here too. '+offer.condition+'.'))
    const go=link('routePlay','Play '+rooms[id].name+' ↗',()=>{closeAll();openGig(id,false)},'primary')
    const b2b=link('routePair','Choose a guest ↗',()=>{closeAll();openGig(id,true)})
    const lesson=link('routeLesson','Practice ↗',()=>{closeAll();ear(contract.practice)})
    const change=row(b2b,lesson,go)
    area.append(change)
    const cancel=button('End tour early',()=>{
      const cost=budgets[run.budget].cost
      const no=button('Keep tour',()=>draw())
      const yes=button('End tour',()=>{
        if(s.series.active!==run)return
        s.series.active=null;save();refresh();draft.stops=[];draw()
      })
      cancel.replaceWith(group('runConfirm',el('p','Leave this tour? You keep the gigs and their earnings.'+(cost?' The '+dollars(cost)+' production cost stays spent.':'')+' No tape or tour prize.'),row(no,yes)))
    })
    cover.append(el('p','Only a completed career gig at the next stop advances the tour. Practice, missed attempts and other venues won’t move it forward.'),cancel)
    panel.append(group('routeColumns activeRoute',area,cover))
  }
  function library(tapes){
    const entries=tapes?s.series.tapes:s.series.archive
    const list=group('runShelf')
    const title=tapes?'Win each challenge once. The first signed edition of each tape stays on the shelf in all your homes. Play an original remix in your three venues and save the film or WAV. Your live audio stays out.':'Your last eight completed tours. Select a new route on the booking tab.'
    panel.append(el('p',title,'runIntro'),list)
    for(const [i,run] of entries.entries()){
      const c=campaigns[run?.code??i]
      if(!run){
        const ghost=tapeCard({code:i,artist:s.name,number:0,stops:[],name:c.name,shows:[]},372)
        ghost.className='tapeLocked'
        list.append(group('tapeItem',ghost,group('',cap(c.name),el('p',c.brief),tiny('No tape earned yet'))))
        continue
      }
      const detail=group('',cap(c.name+' / '+(victory(run)?'Complete':'Missed')),el('strong',run.name))
      for(const g of run.shows)detail.append(tiny(playedRoom(rooms,g).name+'  /  '+g.score+' pts'+(g.partner?' · '+acts[g.partner].name:'')))
      const item=group('tapeItem',tapeCard(run),detail,routeCard(run))
      if(victory(run)){
        const download=button('Save tape art ↓',()=>printTape(run))
        download.dataset.seriesPrint=run.number
        const watch=button('Play tour film ↗',()=>film(run),'routeInvite')
        watch.dataset.film=run.number;detail.append(watch,download)
      }
      list.append(item)
    }
    if(!entries.length)list.append(el('p','Your first three-stop tour will appear here.'))
  }
  return {open}
}
