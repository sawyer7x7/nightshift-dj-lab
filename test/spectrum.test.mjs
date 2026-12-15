import test from 'node:test'
import assert from 'node:assert/strict'
import {Spectrum} from '../public/spectrum.js'
test('LED panels distinguish bass, midrange and high hats, then decay during silence',()=>{
  for(const sampleRate of [22050,44100,48000,96000]){
    const bins=new Float32Array(1024).fill(-Infinity)
    for(const [frequency,min,max] of [[85,0,5],[650,8,14],[7800,19,23]]){
      const analyzer=new Spectrum(sampleRate,bins.length)
      bins[Math.round(frequency*2048/sampleRate)]=-20
      const bands=analyzer.read(bins,.05)
      const peak=bands.indexOf(Math.max(...bands))
      assert.ok(peak>=min&&peak<=max)
      assert.ok(Math.max(...bands)>.85)
      bins.fill(-Infinity)
      assert.ok(Math.max(...analyzer.read(bins,.8))<.01)
    }
  }
})
