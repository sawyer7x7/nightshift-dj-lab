import test from 'node:test'
import assert from 'node:assert/strict'
import {fields,normalizeLook,collections,applyCollection} from '../public/look.js'
import {newCareer,loadCareer,settle,equipment,products,gear,snapshot,finishBedroom} from '../public/career.js'
import {basic,basket,costOf,saveOutfit,move,properties,recordOwned,addRecord,cratePrice,revenue} from '../public/market.js'
import {book,offers,reserved} from '../public/calendar.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {Performance} from '../public/arcade.js'

const complete={eligible:true,id:0,kind:'arcade',score:88,played:true,metrics:[88,91,90,80]}
test('Fresh careers have at most two choices per cosmetic slot, with physical features free',()=>{
  const s=newCareer()
  assert.equal(basket(s,s.look).total,0)
  assert.equal(s.credits,40)
  for(const [part,slots] of Object.entries(basic))for(const id of Object.keys(slots)){
    const free=fields[part][id][1].filter((item,i)=>!costOf(s,part,id,i)).length
    assert.ok(free>=1&&free<=2,part+'.'+id)
  }
  for(const id of ['skin','face','height','hair','beard','build','performance'])for(const i of fields.artist[id][1].keys())assert.equal(costOf(s,'artist',id,i),0)
})
test('Checkout is explicit, affordable and atomic. Paint is shared across rooms and outfits',()=>{
  const s=newCareer(),draft={name:'Lumen',look:normalizeLook()}
  draft.look.artist.shirt=draft.look.home.linen=4;draft.look.artist.outfit=2
  const {items,total}=basket(s,draft.look)
  assert.equal(items.length,2);assert.equal(total,125)
  assert.equal(saveOutfit(s,draft),false)
  assert.equal(saveOutfit(s,draft,126),false)
  assert.equal(s.closet.length,0)
  assert.equal(saveOutfit(s,draft,125),false);assert.equal(s.credits,40)
  s.credits=180
  assert.ok(saveOutfit(s,draft,125));assert.equal(s.credits,55)
  assert.equal(costOf(s,'home','walls',4),0)
  assert.equal(saveOutfit(s,draft,125),false)
  assert.ok(saveOutfit(s,draft));assert.equal(s.credits,55)
  draft.look.home.corner=2
  assert.equal(saveOutfit(s,draft,basket(s,draft.look).total),false)
  assert.equal(s.look.home.corner,0);assert.equal(s.ledger.length,1)
})
test('Old equipped and saved looks migrate. New careers cannot bypass prices with presets or invalid values',()=>{
  const old=newCareer()
  old.version=2;old.credits=180;old.look.home.walls=9;old.look.artist.hat=3;snapshot(old,1);old.look.artist.hat=4
  const a=loadCareer(old)
  assert.equal(a.version,3);assert.equal(a.look.artist.hat,4);assert.equal(a.presets[1].look.artist.hat,3)
  assert.equal(costOf(a,'artist','hat',3),0);assert.equal(a.credits,180)
  const s=newCareer()
  s.look.home.sign=5;s.look.artist.outfit=8
  assert.equal(snapshot(s,0),false)
  s.presets[1]={name:'No',look:s.look};s.arrangement=5
  const b=loadCareer(s)
  assert.equal(b.look.artist.outfit,1);assert.equal(b.look.home.sign,0);assert.equal(b.presets[1].look.home.sign,0);assert.equal(b.arrangement,0)
})
test('Moving never repurchases a home or changes the previous decoration',()=>{
  const s=newCareer()
  assert.equal(move(s,'orbit',true),false)
  s.credits=12000;s.look.home.linen=1
  for(const p of properties.slice(1)){
    assert.equal(move(s,p.id),false)
    assert.equal(move(s,p.id,true),true)
    assert.equal(move(s,p.id,true),false)
    assert.equal(basket(s,s.look).total,0)
  }
  const b=parseSave(exportSave(s))
  assert.equal(Object.keys(b.homes).length,6);assert.equal(b.address,'atrium')
  const money=b.credits
  assert.ok(move(b,'room'));assert.equal(b.look.home.linen,1)
  assert.ok(move(b,'pines'));assert.equal(b.look.home.view,2)
  assert.ok(move(b,'orbit'));assert.equal(b.credits,money)
  assert.equal(move(b,'__proto__'),false)
})
test('Singles count toward a bundle, a loan expires, owned vinyl stays',()=>{
  const s=newCareer()
  assert.equal(addRecord(s,1),false);s.credits=180
  assert.equal(addRecord(s,0),false);assert.equal(addRecord(s,1),true)
  assert.equal(addRecord(s,1),false);assert.equal(cratePrice(s),95)
  assert.ok(equipment(s,'crate',true));assert.equal(s.credits,10);assert.equal(recordOwned(s,3),true)
  equipment(s,'crate')
  assert.equal(recordOwned(s,1),true);assert.equal(recordOwned(s,2),false)
  assert.equal(addRecord(s,2),false)
  const a=newCareer();a.hearts.vinyl=2;a.support='vinyl'
  assert.equal(recordOwned(a,2,gear(a,true).crate),true)
  a.arrangement=2;settle(a,complete);assert.equal(recordOwned(a,2),false);assert.equal(a.arrangement,0)
  assert.equal(addRecord(a,5),true);assert.equal(loadCareer(a).arrangement,5)
})
test('All equipment and real estate leave identical performance grades, notes, REP and booking thresholds',()=>{
  const a=newCareer(),b=newCareer()
  b.credits=24000;b.fans=5000
  for(const p of products)if(p.price)equipment(b,p.id,true)
  move(b,'orbit',true)
  const play=gearId=>{
    const q=new Performance(0,{deck:gearId})
    for(const m of q.targets)q.tap(m.id,m.at*60/q.bpm)
    return q.report()
  }
  assert.deepEqual(play(gear(a).deck),play(gear(b).deck))
  const x=settle(a,complete),y=settle(b,complete)
  for(const k of ['passed','score','next'])assert.equal(x[k],y[k])
  assert.deepEqual(x.metrics,y.metrics);assert.equal(a.rep,b.rep)
  assert.equal(y.cash-x.cash,453)
  assert.equal(revenue(gear(b),999999,7).cash,537)
  const balance=b.credits
  assert.equal(settle(b,{...complete,eligible:false}),null);assert.equal(b.credits,balance)
})
test('Book one opportunity at a time. Completed B2B grants one signed souvenir, no credit on abort',()=>{
  const s=newCareer(),date=offers(s)[1]
  assert.ok(book(s,date.id));assert.equal(book(s,offers(s,2)[0].id),false)
  assert.equal(reserved(loadCareer(s)).partner,date.partner)
  const nothing=settle(s,{...complete,eligible:false,partner:date.partner})
  assert.equal(nothing,null);assert.equal(reserved(s).id,date.id)
  assert.equal(s.souvenirs.length,0)
  const r=settle(s,{...complete,id:date.room,partner:date.partner})
  assert.equal(s.diary.completed,1);assert.ok(r.perks.some(x=>x.includes('Calendar')))
  assert.deepEqual(s.souvenirs,[date.partner]);assert.equal(reserved(s),undefined)
  settle(s,{...complete,partner:date.partner});assert.equal(s.souvenirs.length,1)
})
test('Wrong gig releases held date, rain check lasts one night, streak pays only once on third date',()=>{
  const s=newCareer()
  book(s,offers(s)[1].id);settle(s,complete)
  assert.equal(s.diary.completed,0);assert.equal(offers(s)[0].encore,true)
  for(let i=0;i<4;i++){
    const o=offers(s)[0];book(s,o.id)
    const g=settle(s,{...complete,id:o.room})
    assert.equal(g.perks.some(p=>p.includes('Three kept')),i===2)
  }
  assert.equal(s.diary.run,4)
  book(s,offers(s)[2].id);settle(s,{...complete,id:s.unlocked,score:50})
  assert.equal(s.diary.run,0);assert.equal(s.diary.completed,4)
})
test('Kept bookings at base rate reach a first move in 4–6 nights, orbit by 25 and the Glasshouse by 32',()=>{
  for(const score of [79,90,100]){
    let s=newCareer(),milestones=[]
    for(let i=1;i<=40;i++){
      const date=offers(s)[2];book(s,date.id)
      settle(s,{...complete,id:s.unlocked,score})
      const p=properties.find(p=>!s.homes[p.id])
      if(p&&move(s,p.id,true))milestones.push(i)
      s=loadCareer(s);assert.ok(s.credits>=0)
      if(milestones.length===5)break
    }
    assert.equal(milestones.length,5);assert.ok(milestones[0]>=4&&milestones[0]<=6);assert.ok(milestones[3]>=16&&milestones[3]<=25)
    assert.ok(milestones[4]>=28&&milestones[4]<=32)
  }
})
test('Print and makeup purchases survive backup and the free collection is available on a legacy save',()=>{
  const old=newCareer()
  old.credits=180
  for(const key of ['lip','liner','fabric'])delete old.look.artist[key]
  const state=loadCareer(JSON.parse(JSON.stringify(old)))
  const look=normalizeLook(state.look)
  for(const key of ['lip','liner','fabric'])assert.equal(look.artist[key],0)
  Object.assign(look.artist,{lip:4,liner:4,fabric:8})
  assert.equal(basket(state,look).total,113)
  assert.equal(saveOutfit(state,{name:state.name,look},113),true)
  const save=loadCareer(state)
  assert.equal(save.credits,67)
  assert.equal(basket(save,look).total,0)
  for(const key of ['lip','liner','fabric'])assert.equal(save.look.artist[key],look.artist[key])
  const basic=collections.findIndex(c=>c[0].includes('starter'))
  for(const tab of ['artist','stage','home'])applyCollection(look,tab,basic)
  assert.equal(basket(newCareer(),look).total,0)
  for(const [i] of collections.entries()){
    const d=normalizeLook()
    for(const tab of ['artist','stage','home'])applyCollection(d,tab,i)
    assert.deepEqual(d,normalizeLook(d))
    assert.equal(d.artist.skin,state.look.artist.skin)
  }
})
