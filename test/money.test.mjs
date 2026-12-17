import test from 'node:test'
import assert from 'node:assert/strict'
import {dollars,dollarRange,signedDollars} from '../public/money.js'
import {newCareer,loadCareer,finishBedroom,payRange,settle,equipment} from '../public/career.js'
import {exportSave,parseSave} from '../public/savefile.js'

test('game cash uses dollars, grouped digits, unambiguous signs and price ranges',()=>{
  assert.equal(dollars(0),'$0')
  assert.equal(dollars(4800),'$4,800')
  assert.equal(signedDollars(65),'+$65')
  assert.equal(signedDollars(-295),'−$295')
  assert.equal(signedDollars(0),'$0')
  assert.equal(dollarRange(120,120),'$120')
  assert.equal(dollarRange(925,1025),'$925–$1,025')
})

test('existing careers keep every dollar, purchase, original caption and outgoing text',()=>{
  const s=newCareer()
  finishBedroom(s,true)
  s.credits=608
  assert.ok(equipment(s,'link',true))
  s.messages.at(-1).body='I left 50 CR for your first upgrade.'
  s.messages.push({...s.messages[0],id:'my-line',mine:true,body:'On repeat · 9 CR'})
  s.feed[0].body='9 CR'
  s.feed[0].from='me'
  s.history.push({night:1,id:0,passed:true,score:90,cash:160,fans:20,metrics:[],perks:['Bedroom · +50 CR','Flyers · −35 CR, +24 fans']})
  const game=loadCareer(s)
  assert.equal(game.credits,313)
  assert.ok(game.owned.includes('link'))
  assert.deepEqual(game.ledger,s.ledger)
  assert.equal(game.messages.at(-2).body,'I left $50 for your first upgrade.')
  assert.equal(game.messages.at(-1).body,'On repeat · 9 CR')
  assert.equal(game.feed[0].body,'9 CR')
  assert.deepEqual(game.history[0].perks,['Bedroom · +$50','Flyers · −$35, +24 fans'])
  assert.equal(loadCareer(game).messages.at(-2).body,game.messages.at(-2).body)
  assert.equal(parseSave(exportSave(game)).credits,313)
})

test('booking quotes and real receipts agree, with payouts deposited once',()=>{
  const s=newCareer()
  assert.equal(payRange(s,0,10,'live'),'$140')
  finishBedroom(s,false)
  s.plan=1
  const before=s.credits
  const {cash,perks}=settle(s,{eligible:true,id:0,score:90,minutes:10,kind:'live',played:true})
  assert.equal(cash,105)
  assert.equal(s.credits,before+cash)
  assert.ok(perks.some(x=>x.includes('−$35')))
  assert.ok(perks.every(x=>!x.includes(' CR')))
})
test('import converts only the payment when a player has used the old currency in a title',()=>{
  const s=newCareer()
  s.messages[0].body='Just listened to 50 CR and I can’t sit still.'
  s.messages[1].body='I’ve added 16 CR to a rain check.'
  s.history=[{id:0,metrics:[],perks:['Release · 50 CR · +45 CR, +12 fans','Ren scored 70 · won 110 CR and 27 fans','Nate helped out, +30 CR']}]
  const game=backup(s)
  function backup(current){return parseSave(exportSave(current))}
  assert.equal(game.messages[0].body,s.messages[0].body)
  assert.equal(game.messages[1].body,'I’ve added $16 to a rain check.')
  assert.deepEqual(game.history[0].perks,['Release · 50 CR · +$45, +12 fans','Ren scored 70 · won $110 and 27 fans','Nate helped out, +$30'])
  assert.deepEqual(backup(game).history,game.history)
})
