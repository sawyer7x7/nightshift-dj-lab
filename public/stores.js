import {dollars,signedDollars} from './money.js'
import {previewCard} from './stock-art.js'
import {fields,hex,palettes} from './look.js'
import {gear,price,products,equipment,shoppingGoal,nextRoom} from './career.js'
import {rooms} from './engine.js'
import {defaultTime} from './set-times.js'
import {shopPicks,forecast,incomeChange} from './shop-guide.js'
import {getProperty,properties,move,product,unlocked,recordOwned,addRecord,revenue} from './market.js'
import {catalog} from './lineups.js'
import {sleeve} from './vinyl.js'
import {groove} from './groove.js'
import {checkout} from './register.js'
import {icon,$,el,button,group} from './ui.js'
import {estateCard} from './estates.js'

import {stores as district} from './store-list.js'
import {placeName} from './city-paint.js'
const stores={picks:['Picks','Shop','shop','#dbff59'],...district}
const departments=[
  ['Picks','shop',['picks']],['Booth','deck',['equipment','records','stage']],
  ['Fashion','artist',['artist']],['Home','home',['home','estate']],['Money','feed',['business','book']]
]
const perks={
  mini:'Starter decks',link:'Echo · +$6 / gig',pro:'Cue preview · +$12 / gig',gold:'Voice chops · +$18 / gig',
  monitor:'Three-band meter',crate:'Three records',pads:'Sampler & keys',rack:'Studio meters',
  stream:'+50% recap fans',merch:'+$24–$72 / gig',passes:'+$18–$39 / gig',press:'+$36 / gig',broadcast:'+$29 / gig',
  screenprint:'+$35–$95 / gig',agency:'+$42–$120 / gig',flightcase:'+$65–$128 / gig',
  mirror:'Disco reflections',marbles:'Moving planets',prism:'Animated lights',halo:'Bass-reactive rings',confetti:'Confetti bursts'
}
const equipmentFilters={equipment:['Deck','Studio'],stage:['Stage'],home:['Home'],business:['Business','Social'],records:['Records']}
const groups={artist:['outfit','fabric','pants','hat','accessory','art','liner','lip','piercing','ears','phones','shoeType','wrist','logo','shirt','trim','trouser','shoe'],
  stage:['palette','mural','frame','beams','booth','font','mark','floor'],
  home:['console','seat','lamp','plant','sign','sidecar','corner','overhead','curtains','plush','display','wood','rug','view','posters','shelf','layout','lights','walls','linen','accent']}

export function shopping({s,save,goHome,edit,gigLength=()=>defaultTime(true)}){
  let store='picks',page=0,filter='',context,preview,timeout,limit='all',minutes=defaultTime(true)
  const dialog=$('shop'),items=$('stock'),tools=$('storeTools')
  const hint=t=>$('shopHint').textContent=t
  function stop(){
    clearTimeout(timeout)
    if(preview){preview.textContent='Listen';preview.setAttribute('aria-pressed','false')}
    if(context)context.close().catch(()=>{})
    preview=null;context=null
  }
  async function audition(i,b){
    const again=preview===b
    stop()
    if(again)return
    try{
      const ac=context=new AudioContext(),out=ac.createGain()
      preview=b;b.textContent='Stop ■';b.setAttribute('aria-pressed','true')
      await ac.resume()
      if(context!==ac)return
      const amp=Number($('volume').value)/100,dur=16*60/catalog[i].bpm
      out.connect(ac.destination)
      out.gain.setValueAtTime(amp**1.5,ac.currentTime);out.gain.setTargetAtTime(0,ac.currentTime+dur-.18,.064)
      groove(ac,out,ac.currentTime+.07,{record:i,bpm:catalog[i].bpm,deck:0,events:[]})(ac.currentTime+dur)
      if(!amp)hint('Playback is muted. Adjust Sound on the home screen to hear previews.')
      timeout=setTimeout(()=>{if(context===ac)stop()},dur*1000+170)
    }catch{stop();hint('Preview unavailable. Try again in Chrome or Edge.')}
  }
  function accept(name,cost,category,perform,note){
    stop()
    checkout(s,name,[{name,cost,category}],()=>{
      if(!perform())return false
      saved(name+' · '+dollars(cost)+' spent.');return true
    },note)
  }
  function saved(msg){
    if(!shoppingGoal(s))s.savingFor=''
    const y=items.scrollTop;save();view();items.scrollTop=y;hint(msg)
  }
  function locate(target){
    store=target.store;filter=target.section;limit='all'
    view()
    const row=[...items.children].find(v=>v.dataset.goal===target.code)
    if(!row)return
    row.classList.add('targetItem')
    row.scrollIntoView({block:'nearest'})
    row.querySelector('button:enabled')?.focus({preventScroll:true})
  }
  function trackItem(row,code){
    const entry=shoppingGoal(s,code)
    if(!entry)return
    row.dataset.goal=code
    const on=entry.code===s.savingFor
    const pin=button('',()=>{
      s.savingFor=on?'':code
      saved(on?'Goal cleared.':'')
      const active=[...items.children].find(v=>v.dataset.goal===code)
      active?.querySelector('.savePin')?.focus({preventScroll:true})
    },'savePin')
    pin.title=(on?'Unpin ':'Save for ')+entry.name
    pin.setAttribute('aria-label',pin.title)
    pin.setAttribute('aria-pressed',String(on))
    pin.append(icon('pin'))
    row.append(pin)
    if(entry.cost>s.credits)row.append(el('span',dollars(entry.cost-s.credits)+' short','gapBadge'))
  }
  function drawGoal(){
    const panel=$('savingGoal'),target=shoppingGoal(s)
    panel.hidden=!target;panel.replaceChildren()
    if(!target)return
    const {short,gigs,rate,room}=forecast(s,target,minutes)
    const gauge=el('meter')
    gauge.min=0;gauge.max=target.cost||1;gauge.value=short?s.credits:gauge.max
    gauge.setAttribute('aria-label','Savings toward '+target.name)
    const clear=button('×',()=>{s.savingFor='';saved('Goal cleared.')},'goalClear')
    clear.setAttribute('aria-label','Clear savings goal')
    const jump=button(short?'View ↗':'Ready ↗',()=>locate(target),'goalGo')
    if(!short)jump.classList.add('primary')
    const details=group('goalInfo',group('',el('b',target.name),
      el('small',short?dollars(short)+' to go':dollars(target.cost)+' · affordable')),gauge)
    panel.append(details)
    if(short){
      const duration=el('select');duration.setAttribute('aria-label','Estimate by gig length')
      for(const n of [0,10,30,60])duration.add(new Option(n?n+' min':'Pads',n))
      duration.value=minutes
      duration.onchange=()=>{minutes=+duration.value;drawGoal();panel.querySelector('select')?.focus()}
      const estimate=group('goalEstimate',duration,group('',el('b','≈ '+gigs+(gigs===1?' gig':' gigs')),
        el('small',rooms[room].name+' · '+dollars(rate))))
      estimate.title='Estimate for successful standard bookings at today’s rate. Includes equipped gear. Excludes plans and optional rewards.'
      panel.append(estimate)
    }
    panel.append(jump,clear)
  }
  function action(name,cost,fn){
    const b=button(name,fn,'purchase')
    if(cost>s.credits){b.disabled=true;b.title='Earn '+dollars(cost-s.credits)+' more.'}
    return b
  }
  function matches(owned,cost){return limit==='all'||(limit==='owned'?owned:!owned&&cost<=s.credits)}
  function card(art,name,label,button,cost,description,key){
    const info=group('itemDetails',el('b',name),el('small',label))
    const crop=store==='picks'&&limit==='all'&&art.classList.contains('productShot')
    const row=group('marketRow productCard',crop?group('pickCrop',art):art,info,button)
    row.dataset.sku=key
    row.title=description
    button.setAttribute('aria-label',name+' · '+button.textContent)
    if(cost>s.credits){
      const meter=el('span','','saveLine')
      meter.setAttribute('role','meter')
      meter.setAttribute('aria-label','Cash saved toward '+name)
      meter.setAttribute('aria-valuemin','0')
      meter.setAttribute('aria-valuemax',cost)
      meter.setAttribute('aria-valuenow',s.credits)
      meter.style.setProperty('--saved',s.credits/cost*100+'%')
      const shortfall=dollars(cost-s.credits)+' short'
      row.title=shortfall+' · '+description
      meter.title=shortfall
      row.append(meter)
      row.classList.add('saving')
    }
    items.append(row)
    return row
  }
  function merch(item){
    const {id,name,type}=item,cost=price(s,item),owned=s.owned.includes(id),on=s.active.includes(id)
    if(!matches(owned,cost))return
    const saves=item.price-cost
    const tip=!owned&&saves>0?(type==='Deck'?'Upgrade':'Bundle')+' discount · '+dollars(saves)+'. ':''
    const delta=incomeChange(s,item)
    const income=!owned&&type==='Business'
    const returnTime=income&&delta?' · '+Math.ceil(cost/delta)+' gigs to pay off':''
    const label=income?delta?'+'+dollars(delta)+' / gig'+returnTime:'Income cap reached':perks[id]
    const b=owned?button(on?(type==='Deck'?'Equipped':'Put away'):'Equip',()=>{
      if(equipment(s,id))saved(name+(s.active.includes(id)?' equipped.':' stored.'))
    }):action(cost?dollars(cost):'Claim',cost,()=>accept(name,cost,type,()=>cost===price(s,item)&&equipment(s,id,true),tip+item.what+
      (income||type==='Deck'?' Change at '+rooms[nextRoom(s)].name+'  '+signedDollars(delta)+' per gig.':'')))
    b.disabled||=type==='Deck'&&on
    const pic=previewCard(id)
    if(tip)pic.append(el('span','−'+dollars(saves),'storeDeal'))
    const row=card(pic,name,label,b,owned?0:cost,tip+item.what,id)
    if(!owned)trackItem(row,'gear.'+id)
    row.classList.add('gearItem')
    row.classList.toggle('inUse',on)
  }
  function records(){
    for(const [i,v] of catalog.entries()){
      const bundled=i>0&&i<4&&s.owned.includes('crate')
      const got=recordOwned(s,i)||bundled
      if(!matches(got,v.fee))continue
      const listen=button('Listen',()=>audition(i,listen))
      listen.setAttribute('aria-label','Preview '+v.name)
      const extra=bundled&&!s.active.includes('crate')?' · in storage':''
      const b=got?button(i===s.arrangement?'Selected':'Select',()=>{
        if(!recordOwned(s,i)&&bundled)equipment(s,'crate')
        s.arrangement=i;saved(v.name+' ready on the playable decks.')
      }):action(dollars(v.fee),v.fee,()=>accept(v.name,v.fee,'Record',()=>addRecord(s,i),'Collect the sleeve and select this record on your playable decks.'))
      b.disabled||=i===s.arrangement&&got
      const row=group('marketRow recordItem',sleeve(i,200),group('itemDetails',
        el('small',v.style+(got?' · owned':'')),el('b',v.name),el('p',v.bpm+' BPM'+extra)),
        group('recordActions',listen,b))
      if(!got)trackItem(row,'records.'+i)
      items.append(row)
    }
  }
  function changeLook(part,id,i){
    stop()
    const y=items.scrollTop
    dialog.close('fitting')
    edit(part,{id,i},()=>{open(store,false);items.scrollTop=y})
  }
  function fashion(part,slot,only){
    const [,names,colors]=fields[part][slot]
    for(const i of only==null?names.keys():[only]){
      const v=product(part,slot,i),owned=unlocked(s,v),on=s.look[part][slot]===i
      if(!matches(owned,v.cost))continue
      const art=colors?el('div','','productShot paintSample'):previewCard(v.sku)
      if(colors)art.style.background=slot==='palette'?'linear-gradient(120deg,'+palettes[i][1].map(hex).join(',')+')':hex(colors[i][1])
      const label=on?'Equipped':owned?'Owned':dollars(v.cost)
      const b=button(on?'In use':owned?'Use':part==='artist'?'Try on':'Preview',()=>changeLook(part,slot,i))
      b.disabled=on
      const description=v.swatch?'This swatch works on clothes and in every home.':fields[part][slot][0]+' · '+v.name
      const row=card(art,v.name,label,b,owned?0:v.cost,description,v.sku)
      if(!owned)trackItem(row,part+'.'+slot+'.'+i)
      row.classList.add('fashionItem');row.classList.toggle('inUse',on)
    }
  }
  function residences(){
    for(const p of properties){
      const got=!!s.homes[p.id],on=p.id===s.address
      if(!matches(got,p.cost))continue
      const actionButton=got?button(on?'Current home':'Move here',()=>{
        if(move(s,p.id))saved('Moved to '+p.name+'. Your previous address stays furnished.')
      }):action(dollars(p.cost),p.cost,()=>accept(p.name,p.cost,'Property',()=>move(s,p.id,true),'Includes the furniture shown in the description. Move here now and change homes for free.'))
      actionButton.disabled||=on
      const info=group('itemDetails',el('small',p.area+(got?' · owned':'')),el('b',p.name),el('p',p.description))
      const pic=estateCard(p)
      const b=button(got?'Visit':'Tour',()=>{dialog.close('tour');tour(p)})
      const row=group('marketRow estateItem',pic,info,group('recordActions',b,actionButton))
      if(!got)trackItem(row,'estate.'+p.id)
      items.append(row)
    }
  }
  function recommendations(){
    const picks=shopPicks(s,limit==='afford')
    const paged=limit==='all'&&picks.length>3
    if(!paged)page=0
    if(paged){
      const cycle=button(page?'‹ First picks':'More picks ›',()=>{
        page=1-page
        view()
        $('nextPicks').focus({preventScroll:true})
      })
      cycle.id='nextPicks'
      cycle.setAttribute('aria-controls','stock')
      tools.prepend(cycle)
    }
    const shown=paged?picks.slice(page*3,page*3+3):picks
    for(const target of shown){
      const {item,look,home,record,name,code,cost}=target
      if(item){merch(item);continue}
      if(look){fashion(look.tab,look.id,look.i);continue}
      const art=group('pickArt',home?estateCard(home):sleeve(record,200))
      const label=home?'Home':catalog[record].style+' record'
      const row=card(art,name,dollars(cost),button('View',()=>locate(target)),cost,label,code)
      trackItem(row,code)
    }
  }
  let tour=()=>{}
  const blur=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',blur)
  function view(){
    stop()
    const [,name,,accent]=stores[store],kit=gear(s)
    dialog.style.setProperty('--inkShop',accent)
    placeName($('storeName'),{id:store,name})
    $('balance').textContent=dollars(s.credits)
    drawGoal()
    const tabs=$('shopTabs'),aisles=$('shopAisles')
    tabs.replaceChildren();aisles.replaceChildren()
    for(const [name,glyph,ids] of departments){
      const active=ids.includes(store)
      const b=button('',()=>{
        if(active)return
        open(ids[0]);tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true})
      })
      b.append(icon(glyph),el('span',name))
      b.setAttribute('aria-pressed',String(active))
      b.title=ids.map(id=>stores[id][0]).join(' · ')
      if(ids.length===1)b.dataset.store=ids[0]
      else b.dataset.department=ids[0]
      tabs.append(b)
      if(!active)continue
      aisles.hidden=ids.length===1
      if(aisles.hidden)continue
      for(const id of ids){
        const item=button(stores[id][0],()=>{
          if(id===store)return
          open(id);aisles.querySelector('[aria-pressed=true]').focus({preventScroll:true})
        })
        item.prepend(icon(stores[id][2]));item.dataset.store=id
        item.setAttribute('aria-pressed',String(id===store));aisles.append(item)
      }
    }
    const blurb=({picks:limit==='afford'?'Lowest prices first':'',equipment:'Gear never changes your score',artist:'Try on before buying',home:getProperty(s).name,
      estate:'Move between owned homes for free',records:'16-beat previews',
      business:rooms[nextRoom(s)].name+' · +'+dollars(revenue(kit,s.fans,nextRoom(s)).cash)+' per full gig',
      stage:'Preview on stage',book:'Recent transactions'})[store]
    tools.replaceChildren()
    if(blurb)tools.append(el('p',blurb))
    if(groups[store]){
      const picker=el('select');picker.setAttribute('aria-label','Category');picker.id='storeSection'
      picker.add(new Option(store==='artist'?'Outfit':store==='home'?'Room upgrades':'Light rigs',store==='artist'?'outfit':'gear'))
      for(const field of groups[store])if(!(store==='artist'&&field==='outfit'))picker.add(new Option(fields[store][field][0],field))
      if(!filter)filter=picker.value
      picker.value=filter
      picker.onchange=()=>{filter=picker.value;view();$('storeSection').focus({preventScroll:true})}
      tools.append(picker)
    }
    if(store!=='book'){
      const show=el('select');show.id='shopFilter';show.setAttribute('aria-label','Show items')
      const choices=store==='picks'?[['all','For you'],['afford','Can afford']]:[['all','All items'],['afford','Can afford'],['owned','Owned']]
      for(const [v,label] of choices)show.add(new Option(label,v))
      show.value=limit;show.onchange=()=>{limit=show.value;view();$('shopFilter').focus({preventScroll:true})}
      tools.append(show)
    }
    dialog.classList.toggle('shortList',store==='picks'&&limit==='all')
    items.replaceChildren();items.className=store
    if(store==='picks')recommendations()
    if(store==='estate')residences()
    if(!filter||filter==='gear'){
      const types=equipmentFilters[store]||[]
      for(const type of types)for(const p of products)if(p.type===type)merch(p)
    }
    if(store==='records')records()
    if(groups[store]&&filter!=='gear')fashion(store,filter)
    if(store==='book'){
      for(const tx of s.ledger){
        items.append(group('costLine',group('',el('small','Night '+tx.night),el('strong',tx.name)),
          group('tx',el('b',signedDollars(tx.amount),tx.amount>0?'incoming':''),el('small',dollars(tx.balance)+' left'))))
      }
      if(!s.ledger.length)items.append(el('p','Your first completed booking or purchase will appear here.'))
    }
    if(!items.childElementCount)items.append(el('p',store==='picks'?limit==='afford'?'No new items in budget. Play a career gig to earn cash.':'You own the entire collection.':'Nothing in this filter yet. Try All items.'))
    items.scrollTop=0
    hint(store==='business'?'Payback estimates use your current fans and venue.':store==='records'?'Singles count toward the Rare grooves bundle.':'')
  }
  function open(id=store,reset=true){
    store=id
    if(!dialog.open&&reset)minutes=gigLength()
    if(reset){filter='';limit='all';page=0}
    view()
    if(!dialog.open){dialog.returnValue='';dialog.showModal()}
  }
  dialog.onclose=()=>{
    stop()
    if(dialog.returnValue!=='fitting'&&dialog.returnValue!=='tour')goHome()
  }
  $('shopLink').onclick=()=>open('picks')
  return {open,setTour:fn=>tour=fn}
}
