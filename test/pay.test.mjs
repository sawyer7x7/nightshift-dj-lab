import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,finishBedroom,settle,fee,equipment,products,price} from '../public/career.js'
import {properties,move,product} from '../public/market.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {lengthPay} from '../public/logbook.js'

const set=(s,minutes=0,score=80)=>settle(s,{eligible:true,played:true,id:s.unlocked,kind:minutes?'club':'arcade',score,minutes})
test('A first short set funds a small accessory. The lesson is optional and pays only once',()=>{
  const s=newCareer()
  assert.equal(s.credits,40)
  const pocket=s.credits
  assert.equal(set(s).cash,125)
  assert.ok(product('artist','hat',2).cost<=s.credits-pocket)
  assert.ok(s.credits>=120&&s.credits<295)
  assert.equal(finishBedroom(s,true),50)
  assert.equal(finishBedroom(s,true),0)
  assert.equal(s.credits,215)
  assert.equal(s.ledger.reduce((sum,x)=>sum+x.amount,pocket),s.credits)
  for(const n of [0,1,180,230,7420]){
    const old={...newCareer(),credits:n,owned:['mini','pro'],active:['pro']}
    const fresh=parseSave(exportSave(old))
    assert.equal(fresh.credits,n);assert.deepEqual(fresh.owned,old.owned)
  }
})
test('Each venue and booking length has a consistent full fee. Risk is proportional and limited',()=>{
  for(let room=0;room<8;room++)for(const repeat of [0,3]){
    for(const minutes of [0,10,30,60]){
      const s=newCareer();s.unlocked=room;s.shows[room]=repeat
      const total=95+30*room+(repeat?60:0)
      assert.equal(fee(s,room),total)
      const reward=({0:0,10:115+8*room,30:350+30*room,60:740+65*room})[minutes]
      for(const src of ['live','window','file','decks','club'])assert.equal(lengthPay(minutes,src,room),reward)
      const risk=loadCareer(s);risk.plan=2
      risk.unlocked=room
      const plain=set(s,minutes,92),bold=set(risk,minutes,92)
      assert.equal(plain.cash,total+reward+(minutes?3*minutes+5*room:0))
      assert.equal(bold.cash-plain.cash,Math.min(90,Math.round(total/2)))
      assert.equal(s.rep,risk.rep)
    }
  }
  for(const plan of [0,1,2]){
    const s=newCareer();s.plan=plan
    assert.equal(set(s,0,42).cash,[81,46,41][plan])
  }
})
test('Steady 80 point nights at the newest room reach a first upgrade before the first property',()=>{
  for(const [minutes,upgrade,loft,orbit,all] of [[0,2,4,21,33],[10,1,2,13,21],[30,1,1,8,13],[60,1,1,5,8]]){
    let s=newCareer(),controllerAt=0,nights=[]
    finishBedroom(s,true)
    for(let n=1;n<=45;n++){
      set(s,minutes)
      if(!controllerAt&&s.credits>=295)controllerAt=n
      const next=properties.find(p=>!s.homes[p.id])
      if(next&&move(s,next.id,true))nights.push(n)
      s=loadCareer(s)
      if(nights.length===5)break
    }
    assert.equal(controllerAt,upgrade);assert.equal(nights[0],loft);assert.equal(nights[3],orbit);assert.equal(nights[4],all)
  }
})
test('Only the best owned lower deck contributes 40% toward an upgrade. There is no sale loop',()=>{
  let s=newCareer()
  const cost=id=>price(s,products.find(x=>x.id===id))
  s.credits=295
  assert.equal(cost('pro'),710)
  assert.ok(equipment(s,'link',true));assert.equal(s.credits,0)
  assert.equal(cost('pro'),592)
  assert.equal(cost('gold'),1132)
  assert.ok(equipment(s,'mini'))
  assert.equal(cost('pro'),592)
  s.credits=591
  assert.equal(equipment(s,'pro',true),false);assert.equal(s.credits,591)
  s.credits=592
  assert.ok(equipment(s,'pro',true));assert.equal(s.ledger[0].amount,-592)
  s=loadCareer(s)
  assert.equal(cost('gold'),966)
  s.credits=966
  assert.ok(equipment(s,'gold',true))
  assert.equal(equipment(s,'gold',true),false)
  for(const unit of ['mini','pro','link','gold'])assert.ok(equipment(s,unit))
  assert.equal(s.credits,0)
  assert.deepEqual(s.owned,['mini','link','pro','gold'])
  const t=newCareer();t.credits=1250
  assert.ok(equipment(t,'gold',true));assert.equal(price(t,products.find(p=>p.id==='link')),295)
})
