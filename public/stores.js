import {fields,hex} from './look.js'
import {gear,price,products,equipment} from './career.js'
import {getProperty,properties,move,product,unlocked,recordOwned,addRecord,revenue} from './market.js'
import {catalog} from './lineups.js'
import {sleeve} from './vinyl.js'
import {groove} from './groove.js'
import {checkout} from './register.js'
import {icon,$,el,button,group} from './ui.js'
import {estateCard} from './estates.js'

const stores={
  equipment:['Decks','Signal Lab','deck','#b2e5ff'],
  records:['Records','Second Spin','vinyl','#ffa7d8'],
  artist:['Fashion','Side A','artist','#ffb892'],
  stage:['Stage','Prism Works','stage','#c2acff'],
  home:['Decor','Soft Goods','sofa','#8ee9d3'],
  estate:['Homes','Night Keys','home','#ffda78'],
  business:['Business','On Tour','feed','#c9f98b'],
  book:['Ledger','Wallet','history','#98eee0']
}
const equipmentFilters={equipment:['Deck','Studio'],stage:['Stage'],home:['Home'],business:['Business','Social'],records:['Records']}
const groups={artist:['outfit','fabric','pants','hat','accessory','art','liner','lip','piercing','ears','phones','shoeType','wrist','logo','shirt','trim','trouser','shoe'],
  stage:['palette','mural','frame','beams','booth','font','mark','floor'],
  home:['console','seat','lamp','plant','sign','sidecar','corner','overhead','curtains','plush','display','wood','rug','view','posters','shelf','layout','lights','walls','linen','accent']}

export function shopping({s,save,goHome,edit}){
  let store='equipment',filter='',context,preview,timeout,limit='all'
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
      saved(name+' · '+cost+' CR spent.');return true
    },note)
  }
  function saved(msg){
    const y=items.scrollTop;save();view();items.scrollTop=y;hint(msg)
  }
  function action(name,cost,fn){
    const b=button(name,fn,'purchase')
    if(cost>s.credits){b.disabled=true;b.title='Earn '+(cost-s.credits)+' more CR.'}
    return b
  }
  function matches(owned,cost){return limit==='all'||(limit==='owned'?owned:!owned&&cost<=s.credits)}
  function merch(item){
    const {id,name,type}=item,cost=price(s,item),owned=s.owned.includes(id),on=s.active.includes(id)
    if(!matches(owned,cost))return
    const pic=group('tileArt',icon(type==='Deck'?'deck':({monitor:'monitor',stream:'phone',mirror:'mirror',prism:'stage',halo:'stage',marbles:'mirror',crate:'vinyl',pads:'deck',rack:'monitor',passes:'history',merch:'artist',press:'vinyl',broadcast:'feed'})[id]||'stage'))
    const b=owned?button(on?(type==='Deck'?'Equipped':'Store'):'Equip',()=>{
      if(equipment(s,id))saved(name+(s.active.includes(id)?' equipped.':' stored.'))
    }):action(cost+' CR',cost,()=>accept(name,cost,type,()=>cost===price(s,item)&&equipment(s,id,true),'Equips now. Store and equip again here for free.'))
    b.disabled||=type==='Deck'&&on
    const tag=type+(on?' / Equipped':owned?' / Owned':item.price>cost?' / Deal':'')
    const info=group('itemDetails',el('small',tag),el('b',name),el('p',item.what))
    if(cost>s.credits&&!owned)info.append(el('small',(cost-s.credits)+' more CR needed','short'))
    items.append(group('marketRow gearItem',pic,info,b))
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
      }):action(v.fee+' CR',v.fee,()=>accept(v.name,v.fee,'Record',()=>addRecord(s,i),'Collect the sleeve and select this record on your playable decks.'))
      b.disabled||=i===s.arrangement&&got
      items.append(group('marketRow recordItem',sleeve(i,200),group('itemDetails',
        el('small',v.style+(got?' · owned':'')),el('b',v.name),el('p',v.bpm+' BPM'+extra)),
        group('recordActions',listen,b)))
    }
  }
  function changeLook(part,id,i){
    stop()
    const y=items.scrollTop
    dialog.close('fitting')
    edit(part,{id,i},()=>{open(store,false);items.scrollTop=y})
  }
  function fashion(part,slot){
    const [,names,colors]=fields[part][slot]
    for(const [i] of names.entries()){
      const v=product(part,slot,i),owned=unlocked(s,v),on=s.look[part][slot]===i
      if(!matches(owned,v.cost))continue
      const art=group('tileArt',icon(stores[part][2]))
      if(colors){
        art.classList.add('paintSample')
        art.style.background=hex(colors[i][1])
        art.replaceChildren()
      }
      const category=fields[part][slot][0]
      const info=group('itemDetails',el('small',category+'  /  '+(on?'Wearing':owned?'Owned':v.cost+' CR')),el('b',v.name))
      if(on)info.firstChild.textContent=category+'  /  In use'
      if(v.swatch&&!owned)info.append(el('p','Unlock this color for your room and clothes.'))
      if(v.cost>s.credits&&!owned)info.append(el('small',(v.cost-s.credits)+' more CR needed','short'))
      const b=button(on?'In use':owned?'Use':'Try on',()=>changeLook(part,slot,i))
      if(!owned&&part!=='artist')b.textContent='Preview'
      b.disabled=on
      items.append(group('marketRow fashionItem',art,info,b))
    }
  }
  function residences(){
    for(const p of properties){
      const got=!!s.homes[p.id],on=p.id===s.address
      if(!matches(got,p.cost))continue
      const actionButton=got?button(on?'Current home':'Move here',()=>{
        if(move(s,p.id))saved('Moved to '+p.name+'. Your previous address stays furnished.')
      }):action(p.cost+' CR',p.cost,()=>accept(p.name,p.cost,'Property',()=>move(s,p.id,true),'Includes the furniture shown in the description. Move here now and change homes for free.'))
      actionButton.disabled||=on
      const info=group('itemDetails',el('small',p.area+(got?' · owned':'')),el('b',p.name),el('p',p.description))
      if(!got&&p.cost>s.credits)info.append(el('small',(p.cost-s.credits)+' more CR needed','short'))
      const pic=estateCard(p)
      const b=button(got?'Visit':'Tour',()=>{dialog.close('tour');tour(p)})
      items.append(group('marketRow estateItem',pic,info,group('recordActions',b,actionButton)))
    }
  }
  let tour=()=>{}
  const blur=()=>{if(document.hidden)stop()}
  document.addEventListener('visibilitychange',blur)
  function view(){
    stop()
    const [,name,,accent]=stores[store],kit=gear(s)
    dialog.style.setProperty('--inkShop',accent);$('storeName').textContent=name
    $('balance').textContent=s.credits+' CR'
    $('shopTabs').replaceChildren(...Object.entries(stores).map(([id,[short,,glyph]])=>{
      const b=button('',()=>open(id))
      b.append(icon(glyph),el('span',short));b.setAttribute('aria-pressed',store===id)
      return b
    }))
    const blurb=({equipment:'Gear changes your setup and perks. Promoter grades stay independent.',artist:'Try everything in 3D. Confirm the price in Customize.',home:'Furnish '+getProperty(s).name+'. Decor stays with each home.',
      estate:'Keep every property. Switch homes at no charge.',records:'Preview 16 beats. Collect sleeves for your room.',
      business:'Current extras  /  +'+revenue(kit,s.fans,s.unlocked).cash+' CR per gig at your highest venue. Maximum 95 CR.',
      stage:'Build a signature light show. Preview it in any venue.',book:'Your last 64 payments and purchases.'})[store]
    const heading=el('p',blurb);tools.replaceChildren(heading)
    if(groups[store]){
      const picker=el('select');picker.setAttribute('aria-label','Category');picker.id='storeSection'
      picker.add(new Option(store==='artist'?'Outfit':store==='home'?'Room upgrades':'Light rigs',store==='artist'?'outfit':'gear'))
      for(const field of groups[store])if(!(store==='artist'&&field==='outfit'))picker.add(new Option(fields[store][field][0],field))
      if(!filter)filter=picker.value
      picker.value=filter
      picker.onchange=()=>{filter=picker.value;view()}
      tools.append(picker)
    }
    if(store!=='book'){
      const show=el('select');show.id='shopFilter';show.setAttribute('aria-label','Show items')
      for(const [v,label] of [['all','All items'],['afford','Can afford'],['owned','Owned']])show.add(new Option(label,v))
      show.value=limit;show.onchange=()=>{limit=show.value;view()}
      tools.append(show)
    }
    items.replaceChildren();items.className=store
    if(store==='estate')residences()
    if(!filter||filter==='gear')for(const p of products)if(equipmentFilters[store]?.includes(p.type))merch(p)
    if(store==='records')records()
    if(groups[store]&&filter!=='gear')fashion(store,filter)
    if(store==='book'){
      for(const tx of s.ledger){
        items.append(group('costLine',group('',el('small','Night '+tx.night),el('strong',tx.name)),
          group('tx',el('b',(tx.amount>0?'+':'')+tx.amount+' CR',tx.amount>0?'incoming':''),el('small',tx.balance+' CR left'))))
      }
      if(!s.ledger.length)items.append(el('p','Your first completed booking or purchase will appear here.'))
    }
    if(!items.childElementCount)items.append(el('p','Nothing in this filter yet. Try All items.'))
    items.scrollTop=0
    hint(store==='book'?'Credits are earned in the game.':store==='records'?'The Rare grooves bundle credits past single purchases.':'Career gigs pay credits. Free play is for practice.')
  }
  function open(id=store,reset=true){
    store=id
    if(reset){filter='';limit='all'}
    view()
    if(!dialog.open){dialog.returnValue='';dialog.showModal()}
  }
  dialog.onclose=()=>{
    stop()
    if(dialog.returnValue!=='fitting'&&dialog.returnValue!=='tour')goHome()
  }
  $('shopLink').onclick=()=>open()
  return {open,setTour:fn=>tour=fn}
}
