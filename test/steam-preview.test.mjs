import test from 'node:test'
import assert from 'node:assert/strict'
import {previewScript} from '../steam-preview.mjs'

test('Steam preview accepts a local Windows package and generates a manifest-only script',()=>{
  const folder='Nightshift-0.15.0-win-x64-12345678ab'
  const v=previewScript('200001','200002',folder)
  assert.match(v,/"Preview" "1"/)
  assert.ok(v.includes('..\\'+folder))
  assert.doesNotMatch(v,/SetLive|password|login|SteamCMD/i)
  assert.match(v,/"Recursive" "1"/)
  for(const id of ['','0','-1','7000000000','200002','1"\n"SetLive"','user']){
    assert.throws(()=>previewScript(id,'200002',folder))
  }
  assert.throws(()=>previewScript('200001','200002','..\\'+folder))
})
