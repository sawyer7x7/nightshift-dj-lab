import test from 'node:test'
import assert from 'node:assert/strict'
import {exportSave,parseSave,installSave} from '../public/savefile.js'
import {newCareer,respond,settle,snapshot,loadCareer,storeKey,equipment} from '../public/career.js'
import {saveOutfit,basket} from '../public/market.js'
import {collections,applyCollection} from '../public/look.js'
test('wardrobe presets keep body and face, room presets keep the cat',()=>{
  const c=newCareer()
  c.look.artist.hair=11;c.look.artist.face=3;c.look.home.companion=2
  for(const i of collections.keys())for(const section of ['artist','home','stage']){
    const before=structuredClone(c.look)
    assert.ok(applyCollection(c.look,section,i))
    assert.equal(c.look.artist.hair,11)
    assert.equal(c.look.artist.face,3)
    assert.equal(c.look.home.companion,2)
    for(const k of Object.keys(before))if(k!==section)assert.deepEqual(before[k],c.look[k])
    // Fund this checkout exactly, independent of the number of presets.
    const bill=basket(c,c.look).total
    c.credits=bill
    assert.ok(saveOutfit(c,c,bill));assert.equal(c.credits,0)
    assert.deepEqual(c.look,loadCareer(c).look)
  }
})
test('local save transfers a career, retains a recovery point and leaves the current career alone on failure',()=>{
  const a=newCareer(),b=newCareer()
  b.name='Astra';b.look.artist.hair=4;respond(b,b.messages[0].id,0);snapshot(b,1)
  b.credits=180
  assert.ok(equipment(b,'crate',true))
  settle(b,{id:0,kind:'arcade',played:true,score:88,eligible:true,metrics:[88,81,100,90],freestyle:true})
  const current=JSON.stringify(a)
  const db=new Map([[storeKey,current]])
  const storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
  assert.throws(()=>installSave({...storage,setItem(k,v){if(k===storeKey)throw Error('Quota');db.set(k,v)}},a,b))
  assert.equal(JSON.stringify(a),current)
  assert.equal(db.size,1)
  installSave(storage,a,parseSave(exportSave(b)))
  assert.equal(a.name,b.name)
  assert.equal(a.presets[1].look.artist.hair,4)
  assert.equal(a.owned.includes('crate'),true)
  assert.equal(a.history[0].kind,'freestyle')
  assert.equal(parseSave(db.get(storeKey+'.beforeImport')).name,'DJ SOY')
  assert.deepEqual(JSON.parse(db.get(storeKey)),JSON.parse(exportSave(b)).career)
})
test('unrelated files are rejected and invalid history notes cannot break the phone',()=>{
  for(const raw of ['{}','[]','foo',null,JSON.stringify(newCareer()),'x'.repeat(1024*1024+1)])assert.throws(()=>parseSave(raw))
  const input=JSON.parse(exportSave(newCareer()))
  input.career.history=[{id:0,metrics:[],best:{kind:'no'},perks:{},other:'nothing'}]
  input.career.drafts=[{room:0,id:'x',cue:'zzz'}]
  input.career.support=['zig']
  const safe=parseSave(JSON.stringify(input))
  assert.equal(safe.history[0].best,null)
  assert.equal(safe.history[0].other,undefined)
  assert.equal(safe.drafts[0].cue,undefined)
  assert.equal(safe.support,'')
})
