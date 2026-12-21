import {fields,defaults,normalizeLook,identity,paint} from './look.js'
import {catalog} from './lineups.js'

// Physical traits, expression, readable branding and motion settings are
// always editable. The list below specifies starter items in paid categories.
export const basic={
  artist:{art:[0,1],liner:[0,1],lip:[0,1],fabric:[0,1],piercing:[0],accessory:[0,1],hat:[0,1],ears:[0,3],phones:[0,2],outfit:[0,1],shirt:[0,1],trim:[5,1],
    pants:[0,4],trouser:[13,0],shoe:[0,1],shoeType:[0],wrist:[0,1],logo:[0,1]},
  stage:{palette:[0,1],mural:[0,1],frame:[0],beams:[0,4],booth:[0],font:[0,1],mark:[0,1],floor:[0,3]},
  home:{walls:[13,0],linen:[8,1],accent:[10,5],wood:[1,0],rug:[0,4],view:[0],posters:[0,4],
    shelf:[0],layout:[0,1],lights:[0,3],console:[0],seat:[0],lamp:[0,1],plant:[0,1],sign:[0],
    overhead:[0],curtains:[0],plush:[0,1],sidecar:[0],corner:[0],display:[0,1]}
}
const prices={
  artist:{art:35,liner:28,lip:25,fabric:40,piercing:42,accessory:55,hat:65,ears:45,phones:48,outfit:100,pants:80,shoeType:75,wrist:42,logo:38},
  stage:{palette:65,mural:125,frame:155,beams:110,booth:100,font:40,mark:48,floor:88},
  home:{wood:55,rug:45,view:180,posters:45,shelf:75,layout:120,lights:35,console:125,seat:170,
    lamp:55,plant:40,sign:90,overhead:95,curtains:68,plush:42,sidecar:95,corner:170,display:72}
}
export const properties=[
  {id:'room',name:'Bedroom studio',area:'East Line',cost:0,color:'#c8abff',description:'Your original bedroom, complete with its own late-night skyline.',base:{}},
  {id:'loft',name:'Canal loft',area:'Factory Row',cost:620,color:'#ff946e',description:'Exposed brick, steel beams, a city view and a reel-to-reel deck.',base:{walls:14,wood:2,seat:1,console:2,corner:3,curtains:1,lights:1,display:1,accent:3}},
  {id:'cove',name:'Sunset bungalow',area:'Coral Point',cost:1150,color:'#6ae2d5',description:'A private beach studio with a pitched timber roof, palms and a velvet sofa.',base:{walls:1,wood:0,view:1,seat:2,plant:2,overhead:2,linen:6,curtains:3,accent:3,sidecar:2}},
  {id:'pines',name:'Pine lodge',area:'Moonlake',cost:1800,color:'#caef85',description:'A timber hideaway with a stone hearth, a guitar and moonlit trees.',base:{walls:12,wood:1,view:2,lights:1,corner:1,plant:5,seat:3,console:4,sidecar:4,lamp:3,linen:14}},
  {id:'orbit',name:'Orbital studio',area:'Station 09',cost:2950,color:'#fa89d5',description:'A floating synth suite with a panoramic porthole, satellite dishes and a glowing island desk.',base:{walls:0,view:3,wood:4,sign:2,console:3,layout:2,seat:4,overhead:4,display:2,corner:5,plant:4,lamp:5,curtains:4,accent:6}},
  {id:'atrium',name:'The Glasshouse',area:'Midnight Gardens',cost:4800,color:'#73ffbe',description:'A rooftop garden above the city with brass arches, hanging orchids and a glass DJ desk.',base:{walls:12,linen:4,wood:0,view:0,lights:1,shelf:2,seat:2,console:1,plant:5,lamp:3,rug:1,layout:2,display:3,sidecar:3,corner:1,accent:10}}
]
export const getProperty=s=>properties.find(p=>p.id===s.address)||properties[0]
export function initialInventory(){
  return {closet:[],records:[0],address:'room',homes:{room:{...defaults.home}},ledger:[],souvenirs:[],savingFor:''}
}
export function logCredits(s,name,amount,night=s.night){
  if(!amount)return
  s.ledger.unshift({name,amount,night,balance:s.credits})
  s.ledger.length=Math.min(64,s.ledger.length)
}
export function pay(s,name,cost){
  if(!Number.isSafeInteger(cost)||cost<0||cost>s.credits)return false
  s.credits-=cost
  logCredits(s,name,-cost)
  return true
}
export function product(tab,id,i){
  const slot=fields[tab]?.[id]
  if(!slot||!Number.isInteger(i)||!slot[1][i])return null
  const [category,names,colors]=slot
  const basicList=basic[tab][id],standard=!basicList||basicList.includes(i)
  const swatch=colors===paint
  const cost=standard?0:swatch?25:prices[tab][id]+(i>2?5*Math.ceil((i-2)*.33):0)
  const sku=swatch?'color.'+i:tab+'.'+id+'.'+i
  return {sku,cost,tab,id,i,name:names[i],category:swatch?'Paint & fabric':category,swatch,standard}
}
export const unlocked=(s,item)=>!!item&&(item.standard||s.closet.includes(item.sku))
export const costOf=(s,tab,id,i)=>{
  const item=product(tab,id,i)
  return !item||unlocked(s,item)?0:item.cost
}
const inventory=new Set()
for(const [tab,slots] of Object.entries(basic))for(const id of Object.keys(slots)){
  fields[tab][id][1].forEach((_,i)=>{
    const item=product(tab,id,i);if(item&&!item.standard)inventory.add(item.sku)
  })
}
export function basket(s,draft){
  const unique=new Map(),look=normalizeLook(draft)
  for(const [tab,slots] of Object.entries(look))for(const [id,i] of Object.entries(slots)){
    const item=product(tab,id,i)
    if(item&&!unlocked(s,item))unique.set(item.sku,item)
  }
  const items=[...unique.values()]
  return {items,total:items.reduce((sum,item)=>sum+item.cost,0)}
}
function grant(s,look){
  for(const item of basket(s,look).items)s.closet.push(item.sku)
}
export function ownedOnly(s,draft){
  const look=normalizeLook(draft)
  for(const [tab,slots] of Object.entries(look))for(const [id,i] of Object.entries(slots)){
    if(costOf(s,tab,id,i))slots[id]=defaults[tab][id]
  }
  return look
}
export function saveOutfit(s,draft,agreed=0){
  const look=normalizeLook(draft.look),{items,total}=basket(s,look)
  if(agreed!==total||total>s.credits)return false
  const reason=items.length>1?items.length+' style items':items[0]?.name||'Wardrobe'
  if(!pay(s,reason,total))return false
  grant(s,look)
  s.name=identity(draft.name);s.look=look
  s.homes[s.address]={...look.home}
  return true
}
export function recordOwned(s,id,loan=false){
  return Number.isInteger(id)&&!!catalog[id]&&(id===0||s.records.includes(id)||id<4&&(loan||s.active.includes('crate')))
}
export function addRecord(s,id){
  if(!Number.isInteger(id)||!catalog[id]||recordOwned(s,id)||id<4&&s.owned.includes('crate'))return false
  const lp=catalog[id]
  if(!pay(s,lp.name,lp.fee))return false
  s.records.push(id);s.arrangement=id
  return true
}
export function cratePrice(s){
  const already=s.records.filter(i=>i>0&&i<4).length
  return Math.max(0,((s.hearts.vinyl||0)>=2?125:170)-already*75)
}
// Resolve a goal against today's stock. Never accept prices, titles or
// ownership flags from a save file. Different paint slots can share a SKU.
export const gearStore={Deck:'equipment',Studio:'equipment',Stage:'stage',Home:'home',Business:'business',Social:'business',Records:'records'}
export function resolveGoal(s,code,products,price){
  if(typeof code!=='string'||!code||code.length>60)return null
  const [kind,key,n]=code.split('.')
  if(kind==='gear'){
    const item=products.find(p=>p.id===key)
    if(!item||code!=='gear.'+key||s.owned.includes(key))return null
    return {code,name:item.name,cost:price(s,item),store:gearStore[item.type],section:'',item}
  }
  if(kind==='estate'){
    const home=properties.find(p=>p.id===key)
    if(!home||code!=='estate.'+key||s.homes[key])return null
    return {code,name:home.name,cost:home.cost,store:kind,section:'',home}
  }
  if(kind==='records'){
    const lp=catalog[+key]
    if(!lp||code!=='records.'+Number(key)||recordOwned(s,+key)||+key<4&&s.owned.includes('crate'))return null
    return {code,name:lp.name,cost:lp.fee,store:kind,section:'',record:+key}
  }
  if(!Object.hasOwn(basic,kind)||!Object.hasOwn(basic[kind],key)||code!==kind+'.'+key+'.'+Number(n))return null
  const item=product(kind,key,+n)
  if(!item||unlocked(s,item))return null
  return {code,name:item.name,cost:item.cost,store:kind,section:key,look:item}
}
export function move(s,id,buy=false){
  const entry=properties.find(p=>p.id===id)
  if(!entry||id===s.address||!!s.homes[id]===buy)return false
  if(buy){
    if(!pay(s,entry.name,entry.cost))return false
    const home={...defaults.home,...entry.base,companion:s.look.home.companion}
    grant(s,{home})
    s.homes[id]=home
  }
  s.homes[s.address]={...s.look.home}
  s.look.home={...s.homes[id]};s.address=id
  return true
}
export function readInventory(s,raw){
  const list=(key)=>Array.isArray(raw[key])?raw[key]:[]
  s.closet=[...new Set(list('closet').filter(id=>inventory.has(id)))]
  s.records=[...new Set([0,...list('records').filter(i=>Number.isInteger(i)&&!!catalog[i])])]
  s.souvenirs=['zig','ren','vinyl'].filter(k=>list('souvenirs').includes(k))
  if(raw.version===2){
    // A prior artist never loses an equipped item or one saved in a preset.
    grant(s,s.look)
    for(const slot of s.presets)if(slot)grant(s,slot.look)
  }
  s.look=ownedOnly(s,s.look)
  for(const slot of s.presets)if(slot)slot.look=ownedOnly(s,slot.look)
  for(const p of properties)if(raw.homes?.[p.id]&&typeof raw.homes[p.id]==='object'){
    s.homes[p.id]=ownedOnly(s,{home:raw.homes[p.id]}).home
  }
  s.address=typeof raw.address==='string'&&Object.hasOwn(s.homes,raw.address)?raw.address:'room'
  s.homes[s.address]={...s.look.home}
  s.ledger=list('ledger').filter(t=>t&&typeof t.name==='string'&&['balance','amount','night'].every(k=>Number.isSafeInteger(t[k]))).slice(0,64)
    .map(t=>({balance:Math.max(0,t.balance),amount:t.amount,name:t.name.slice(0,64),night:Math.max(1,t.night)}))
}
// Each stream has its own limit. A late purchase must still add income.
export function revenue(kit,fans,venue){
  const rows=[]
  const add=(name,cash)=>{if(cash>0)rows.push({name,cash})}
  add('Deck endorsement',[0,6,12,18][kit.deck])
  if(kit.merch)add('Merch table',Math.min(72,24+venue*3+Math.floor(fans/35)))
  if(kit.passes)add('Transit pass',18+3*venue)
  if(kit.press)add('Limited vinyl',36)
  if(kit.broadcast)add('Radio syndication',29)
  if(kit.screenprint)add('Print stand',Math.min(95,35+venue*4+Math.floor(fans/20)))
  if(kit.agency)add('Booking desk',Math.min(120,42+venue*7+Math.floor(fans/25)))
  if(kit.flightcase)add('Touring rig',65+venue*9)
  const cash=rows.reduce((n,x)=>n+x.cash,0)
  return {rows,cash}
}
