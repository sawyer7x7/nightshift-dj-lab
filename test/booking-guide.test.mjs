import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,settle,bookingPay,payRange,objective,nextRoom,gateText,products,equipment,shoppingGoal} from '../public/career.js'
import {venueGate,rooms,award} from '../public/engine.js'
import {shopPicks,unowned,forecast,incomeChange} from '../public/shop-guide.js'
import {addRecord,move,saveOutfit} from '../public/market.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {setTimes,rememberedTimes} from '../public/set-times.js'

test('Paid, free and drill timers persist independently and reject unsupported or blocked storage',()=>{
  let pref=''
  const local={getItem:()=>pref,setItem:(key,value)=>{assert.equal(key,'nightshift.times.v1');pref=value}}
  const read=p=>[p.get(true),p.get(false),p.get(false,'bass')]
  const p=setTimes(local)
  assert.deepEqual(read(p),[30,10,2])
  assert.equal(p.set(true,'bass',2),false)
  assert.equal(p.set(false,false,90),false)
  assert.ok(p.set(true,false,60))
  assert.ok(p.set(false,null,2))
  assert.ok(p.set(false,'phase',30))
  assert.deepEqual(read(setTimes(local)),[60,2,30])
  assert.equal(setTimes(local).get(true,'bass'),60)
  pref='{"gig":2,"mix":60,"drill":"30"}'
  assert.deepEqual(read(setTimes(local)),[30,60,2])
  pref='broken'
  assert.deepEqual(read(setTimes(local)),[30,10,2])
  const locked=setTimes({getItem(){throw Error()},setItem(){throw Error()}})
  assert.ok(locked.set(true,false,10))
  assert.deepEqual(read(locked),[10,10,2])
  assert.deepEqual(read(rememberedTimes()),[30,10,2])
})

test('Every available plan quotes the actual successful and missed booking fee, including gear and promoter trust',()=>{
  for(const [id,room] of rooms.entries())for(const minutes of [0,10,30,60]){
    for(const plan of [0,1,2,3,4,5])for(const score of [42,room.pass,85,100]){
      const s=newCareer(),kind=minutes?'club':'arcade'
      s.unlocked=id;s.shows[id]=id%2?3:0;s.plan=plan;s.rep=800
      s.hearts={zig:3,ren:3,['host'+id]:4}
      s.credits=5000
      for(const k of ['link','merch','passes'])assert.ok(equipment(s,k,true))
      const before=JSON.stringify(s)
      const quote=bookingPay(s,id,minutes,kind,score)
      assert.equal(plan,quote.plan);assert.equal(quote.host,25)
      const range=payRange(s,id,minutes,kind)
      assert.equal(JSON.stringify(s),before)
      if(score===room.pass||score===100)assert.ok(range.includes('$'+quote.total.toLocaleString('en-US')))
      const balance=s.credits
      const result=settle(s,{eligible:true,id,score,minutes,kind,played:true})
      assert.equal(result.cash,quote.total,[id,minutes,plan,score,result.perks].join(' / '))
      assert.equal(s.credits,balance+quote.total)
      assert.equal(s.rep,800+score)
    }
  }
})

test('A canceled booking and a sound check do not pay out. Purchases cannot unlock a gig or improve REP',()=>{
  const s=newCareer()
  s.credits=100000
  for(const item of products)if(!s.owned.includes(item.id))assert.ok(equipment(s,item.id,true))
  assert.ok(move(s,'atrium',true))
  const before=JSON.stringify(s)
  for(const [eligible,kind] of [[false,'live'],[true,'demo'],[false,'club'],[true,'lesson']]){
    assert.equal(settle(s,{eligible,id:0,kind,minutes:60,score:97}),null)
  }
  assert.equal(JSON.stringify(s),before)
  assert.equal(s.rep,0);assert.equal(s.unlocked,1)
  const goal=bookingPay(s,0,30,'club')
  const win=settle(s,{eligible:true,kind:'club',id:0,minutes:30,score:60})
  assert.equal(win.passed,false)
  assert.equal(s.rep,60);assert.equal(s.unlocked,1)
  assert.ok(win.cash<goal.total)
})

test('The map and progression use the same gate, then point to the closest unclaimed residency',()=>{
  const s=newCareer()
  s.intro='skipped'
  assert.match(gateText(s),/0 \/ 70 REP/)
  Object.assign(s,award(s,0,69))
  Object.assign(s,award(s,1,69))
  assert.equal(s.unlocked,1)
  assert.equal(venueGate(s).left,0)
  assert.equal(venueGate(s).rebooked,false)
  Object.assign(s,award(s,0,70))
  assert.equal(s.unlocked,2)
  s.rep=72;s.shows[2]=1
  assert.match(gateText(s),/Rebooked/)
  assert.match(objective(s),/68 more REP/)
  Object.assign(s,award(s,0,68))
  assert.equal(s.unlocked,3)
  s.rep=810;s.unlocked=7;s.shows=[3,1,2,1,3,3,3,0]
  assert.equal(venueGate(s),null);assert.equal(nextRoom(s),7)
  s.shows[7]=1
  assert.equal(nextRoom(s),2)
  assert.match(gateText(s,2),/2 \/ 3 rebookings/)
  assert.ok(objective(s).includes(rooms[2].name))
  s.shows.fill(3)
  assert.match(objective(s),/Eight residencies/)
  assert.match(gateText(s,0),/\$60/)
  assert.equal(nextRoom(s),7)
})

test('Every store goal resolves against current stock. Shared swatches and purchased items appear only once',()=>{
  const s=newCareer(),stock=unowned(s),starter=shopPicks(s)
  assert.ok(stock.length>200);assert.equal(starter.length,6)
  assert.ok(starter.some(p=>p.store==='home'&&p.cost<=s.credits))
  assert.ok(starter.some(p=>p.store==='artist'&&p.cost<=s.credits))
  assert.equal(new Set(stock.map(p=>p.look?.sku||p.code)).size,stock.length)
  assert.deepEqual(shopPicks(s,true),stock.filter(p=>p.cost<=40))
  for(const p of stock){
    assert.ok(Number.isSafeInteger(p.cost)&&p.cost>=0)
    assert.deepEqual(p,shoppingGoal(s,p.code))
    const state=newCareer()
    state.savingFor=p.code
    assert.equal(loadCareer(state).savingFor,p.code)
    state.credits=p.cost
    if(p.item)assert.ok(equipment(state,p.item.id,true))
    else if(p.home)assert.ok(move(state,p.home.id,true))
    else if(p.look){
      const look=structuredClone(state.look)
      look[p.store][p.section]=p.look.i
      assert.ok(saveOutfit(state,{name:state.name,look},p.cost))
    }else assert.ok(addRecord(state,p.record))
    assert.equal(state.credits,0)
    assert.equal(shoppingGoal(state),null)
    assert.equal(loadCareer(state).savingFor,'')
  }
  for(const code of ['__proto__.x.4','gear.__proto__','constructor','records.01','records.0','home.console.900','home.console.0','gear.pro.0',{},null]){
    assert.equal(shoppingGoal(s,code),null)
    assert.equal(loadCareer({...s,savingFor:code}).savingFor,'')
  }
})

test('Pinned purchase estimates refresh after discounts, income and changes of venue',()=>{
  let s=newCareer()
  s.savingFor='gear.pro'
  assert.equal(forecast(s,shoppingGoal(s),30).gigs,2)
  s=parseSave(exportSave(s))
  assert.equal(s.savingFor,'gear.pro')
  s.credits=410
  assert.ok(equipment(s,'link',true))
  const target=shoppingGoal(s)
  assert.equal(target.cost,592)
  assert.deepEqual(forecast(s,target,30),{short:477,rate:541,room:0,gigs:1})
  assert.deepEqual(forecast(s,target,0),{short:477,rate:35,room:0,gigs:14})
  assert.equal(forecast(s,target,60).gigs,1)
  s.unlocked=7
  assert.equal(forecast(s,target,30).rate,996)
  s.credits=592
  assert.equal(forecast(s,target,10).gigs,0)
  assert.ok(equipment(s,'pro',true))
  assert.equal(shoppingGoal(s),null)
  assert.equal(forecast(s,null,30),null)
  s.credits=9000;s.fans=20000
  for(const id of ['merch','press','passes','broadcast','agency','flightcase','screenprint']){
    const item=products.find(x=>x.id===id)
    const delta=incomeChange(s,item),prior=bookingPay(s,7,30,'club')
    assert.ok(equipment(s,id,true))
    assert.ok(delta>0)
    assert.equal(bookingPay(s,7,30,'club').total-prior.total,delta)
  }
  assert.equal(bookingPay(s,7,30,'club').earnings.cash,531)
  assert.equal(incomeChange(s,products.find(x=>x.id==='gold')),6)
})
