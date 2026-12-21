import {products,shoppingGoal,gear,bookingPay,nextRoom,showcasePay} from './career.js'
import {basic,properties,revenue} from './market.js'
import {catalog} from './lineups.js'
import {fields} from './look.js'

// Shop codes point into the live catalog. Shared paints appear only once.
export function unowned(s){
  const stock=[],seen=new Set()
  function add(code){
    const entry=shoppingGoal(s,code)
    if(!entry)return
    const key=entry.look?.sku||entry.code
    if(seen.has(key))return
    seen.add(key)
    stock.push(entry)
  }
  for(const p of products)add('gear.'+p.id)
  for(const p of properties)add('estate.'+p.id)
  for(const i of catalog.keys())add('records.'+i)
  for(const [tab,slots] of Object.entries(basic))for(const id of Object.keys(slots)){
    for(const i of fields[tab][id][1].keys())add(tab+'.'+id+'.'+i)
  }
  return stock.sort((a,b)=>a.cost-b.cost)
}

export function shopPicks(s,affordable=false){
  const stock=unowned(s)
  if(affordable)return stock.filter(p=>p.cost<=s.credits)
  const picks=[]
  const take=predicate=>{
    const entry=stock.find(p=>!picks.includes(p)&&predicate(p))
    if(entry)picks.push(entry)
  }
  // Start with two things to try today and a deck to save for.
  // Rotate the options as the player buys them. Skip gear below their best deck.
  const best=Math.max(0,...products.filter(p=>p.type==='Deck'&&s.owned.includes(p.id)).map(p=>p.deck))
  const within=p=>p.cost<=s.credits&&!p.look?.swatch
  take(p=>p.store==='artist'&&within(p)&&p.section!=='lip'&&p.section!=='liner')
  take(p=>p.store==='home'&&within(p))
  take(p=>p.item?.type==='Deck'&&p.item.deck>best)
  take(p=>p.item?.type==='Business'&&incomeChange(s,p.item)>0)
  take(p=>p.store==='stage'&&(!p.look||!fields.stage[p.section][2])&&p.cost>=95)
  take(p=>p.home)
  for(const category of ['records','equipment','home','artist','stage','business']){
    if(picks.length>=6)break
    take(p=>p.store===category&&p.item?.type!=='Deck')
  }
  for(const entry of stock){
    if(picks.length>=6)break
    if(!picks.includes(entry))picks.push(entry)
  }
  return picks
}

// Only the marginal income matters. Switching decks replaces an endorsement.
export function incomeChange(s,item,room=nextRoom(s)){
  const current=gear(s),after={...current}
  if(item.type==='Deck')after.deck=item.deck
  else after[item.id]=true
  return revenue(after,s.fans,room).cash-revenue(current,s.fans,room).cash
}
export function forecast(s,target,minutes,room=nextRoom(s)){
  if(!target)return null
  const rate=minutes<5?showcasePay(room):bookingPay(s,room,minutes,'club',undefined,0).total
  const short=Math.max(0,target.cost-s.credits)
  return {short,rate,room,gigs:Math.ceil(short/rate)}
}
