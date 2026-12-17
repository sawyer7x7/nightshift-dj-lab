import test from 'node:test'
import assert from 'node:assert/strict'
import {sections} from '../public/designer.js'
import {fields,categoryNames} from '../public/look.js'
import {newCareer} from '../public/career.js'
import {costOf} from '../public/market.js'

test('Every customization has one home and a starter choice for section shuffle and shop try-on',()=>{
  const s=newCareer()
  assert.deepEqual(Object.keys(sections),Object.keys(categoryNames))
  for(const [tab,groups] of Object.entries(sections)){
    const keys=groups.flatMap(part=>part.keys)
    assert.deepEqual(keys.sort(),Object.keys(fields[tab]).sort())
    assert.ok(groups.length<=6)
    for(const {title,symbol,keys} of groups){
      assert.ok(title&&symbol&&keys.length>=1&&keys.length<=7)
      for(const key of keys){
        const [label,values]=fields[tab][key]
        assert.ok(label&&values[s.look[tab][key]],key)
        assert.ok(values.some((_,i)=>!costOf(s,tab,key,i)),key)
      }
    }
  }
})
