import test from 'node:test'
import assert from 'node:assert/strict'
import {exampleBeats,walk,stepOf,showExample,questions} from '../public/mix-example.js'
import {BlendSession,studioReward} from '../public/blend-session.js'
import {pairs} from '../public/pair-music.js'

test('Example chapters are replayable at every tempo and cannot earn a practice badge',()=>{
  for(const pair of pairs){
    const m=new BlendSession(pair,'example'),career={pairBadges:[],credits:180}
    assert.ok(questions[pair.id])
    for(const [i,[pos]] of walk.entries()){
      const c=showExample(m,pos*m.step+.000001)
      assert.equal(stepOf(c.a),i)
      assert.equal(m.monitor,pos<16?'both':'master')
      assert.equal(c.locked,pos>=8)
      assert.equal(m.speed,pos<4?m.target+1.8:m.target)
      assert.equal(m.gates[1][1],pos>=32)
      assert.equal(m.gates[0][1],pos<32)
      assert.equal(m.gates[0][3],pos<36)
      assert.equal(m.gates[1][3],pos>=40)
      assert.ok(m.x>=0&&m.x<=1)
      assert.equal(m.done,false)
    }
    showExample(m,0)
    assert.equal(m.x,0)
    assert.deepEqual(m.drain(),[])
    showExample(m,exampleBeats*m.step,0)
    assert.deepEqual(m.drain().map(x=>x.kind),['blend','swap','vocal','transition'])
    assert.equal(m.done,false)
    m.done=true
    assert.equal(studioReward(career,m),0)
    assert.deepEqual(career,{pairBadges:[],credits:180})
  }
})
