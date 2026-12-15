import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/vendor/three.module.min.js'
import {dancers,random} from '../public/dancers.js'
import {fields,defaults,collections,normalizeLook,applyCollection} from '../public/look.js'
import {saveOutfit,basket,product,basic} from '../public/market.js'
import {loadCareer,newCareer} from '../public/career.js'
import {auditions,signatures} from '../public/runway.js'
import {kneeUnderHem,skirtPose,fold} from '../public/pleats.js'
test('Each new fashion item costs credits while hairstyles and signature motion remain available',()=>{
  for(const [id,start] of Object.entries({outfit:13,hat:10,accessory:8,pants:8,shoeType:5})){
    assert.ok(fields.artist[id][1].length>start)
    assert.ok(basic.artist[id].length<=2)
    for(let i=start;i<fields.artist[id][1].length;i++){
      const p=product('artist',id,i)
      assert.ok(!p.standard&&p.cost>0&&p.cost<=160)
      const state=newCareer(),draft=normalizeLook()
      state.credits=180
      Object.assign(draft.artist,{[id]:i,hair:24,performance:7})
      assert.equal(basket(state,draft).total,p.cost)
      assert.ok(saveOutfit(state,{name:state.name,look:draft},p.cost))
      assert.equal(state.credits,180-p.cost)
      assert.deepEqual(loadCareer(state).look,draft)
    }
  }
  assert.equal(signatures.length,fields.artist.performance[1].length)
  assert.ok(collections.length>=12)
  for(const idx of [9,10,11]){
    const s=newCareer(),look=normalizeLook()
    applyCollection(look,'artist',idx)
    const price=basket(s,look).total
    assert.ok(price>s.credits)
    assert.equal(saveOutfit(s,{name:s.name,look},price),false)
    assert.equal(s.credits,40)
  }
})
test('Twelve outfit collections and every audition fit the home viewer without malformed matrices',()=>{
  for(let i=0;i<collections.length;i++)for(let j=0;j<auditions.length;j++){
    const s=new T.Scene(),look=normalizeLook()
    applyCollection(look,'artist',i)
    Object.assign(look.artist,{build:i%8,performance:j%8,height:j%6,hair:21+(j%4)})
    const crowd=dancers(s,8,{look,runway:j,section:'artist'})
    for(let frame=0;frame<4;frame++){
      const stats=crowd.update(1,.81,.3,.21,120,null,[],'artist')
      assert.equal(stats.total,0);assert.equal(crowd.report().calls,null)
      for(const obj of s.children){
        assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
        assert.ok(obj.count<=obj.instanceMatrix.count)
        for(const a of Object.values(obj.geometry.attributes))if(a.isInstancedBufferAttribute)assert.ok(a.array.every(Number.isFinite))
      }
    }
  }
})
test('Layered clothing, jewelry, hats and hairstyles can combine without exhausting the single artist batches',()=>{
  const r=random(38589)
  for(let i=0;i<390;i++){
    const s=new T.Scene(),look=structuredClone(defaults)
    for(const [id,[,choices]] of Object.entries(fields.artist))look.artist[id]=Math.floor(r()*choices.length)
    const pick=a=>a[Math.floor(r()*a.length)]
    Object.assign(look.artist,{
      hat:pick([0,8,10,11,12]),hair:pick([5,13,15,17,18,20,21,22,24]),accessory:pick([5,7,8,10]),
      pants:pick([8,9,10,11,5]),outfit:pick([9,11,13,14,15,16]),ears:pick([5,6,7]),
      shoeType:pick([5,6,2]),logo:pick([2,4]),art:pick([4,6]),wrist:pick([2,3,4])
    })
    const crowd=dancers(s,8,{look,runway:i%auditions.length})
    assert.doesNotThrow(()=>crowd.update(0,.62,.1,.21,120,null,[],'artist'),JSON.stringify(look.artist))
  }
})
test('Skirt panels lift toward the moving thigh and settle behind a waist turn',()=>{
  const p={hip:.16,size:1,thick:1},q={x:0,y:.92,z:0,waistTwist:0,hipRoll:0}
  const a=kneeUnderHem({},p,q,{x:-.08,y:.72,z:-.35})
  const b=kneeUnderHem({},p,q,{x:.08,y:.49,z:0})
  const m=skirtPose(p,q,0)
  const front=fold({},p,a,b,m,0,16),back=fold({},p,a,b,m,8,16)
  assert.ok(front.hemY>back.hemY+.05&&front.flare>back.flare)
  q.waistTwist=.55
  skirtPose(p,q,.017);assert.ok(m.turn<-.22)
  for(let i=2;i<100;i++)skirtPose(p,q,i*.017)
  assert.ok(Math.abs(m.turn)<.0001)
})
