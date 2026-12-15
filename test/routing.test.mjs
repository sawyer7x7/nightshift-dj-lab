import test from 'node:test'
import assert from 'node:assert/strict'
import {measureFeed,routingReport} from '../public/routing.js'

const frames=(level,peak=level*2,n=72)=>Array.from({length:n},()=>({level,peak}))
const music=measureFeed(frames(.17)),quiet=measureFeed(frames(0))

test('clean passages need an audible reference and quiet cue and mic checks',()=>{
  assert.ok(routingReport([music,quiet,quiet]).ok)
  assert.equal(routingReport([music,quiet,null]).ok,false)
  assert.equal(routingReport([quiet,quiet,quiet]).ok,false)
  assert.equal(routingReport([measureFeed(frames(.12,1)),quiet,quiet]).ok,false)
  const interrupted=measureFeed([...frames(.22,.56,42),...Array(10).fill({lost:true})])
  assert.equal(interrupted.lost,true)
  assert.equal(routingReport([music,interrupted,quiet]).ok,false)
})
test('a short transient, sustained quiet bleed, or a loud mic are reasons to retest',()=>{
  const spike=measureFeed([...frames(0),...frames(.13,.2,2)])
  for(const v of [spike,measureFeed(frames(.0021)),music]){
    const report=routingReport([music,quiet,v])
    assert.equal(report.ok,false)
    assert.equal(report.results[2].state,'leak')
    assert.equal(routingReport([music,v,quiet]).results[1].state,'leak')
  }
})
