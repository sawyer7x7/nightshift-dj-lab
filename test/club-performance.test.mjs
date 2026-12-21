import test from 'node:test'
import assert from 'node:assert/strict'
import {match,tracks} from '../public/club-crate.js'
import {trackDefaults} from '../public/club-deck.js'
import {mixerDefaults} from '../public/club-mixer.js'
import {nextTracks,selection,available} from '../public/club-suggest.js'
import {preferences} from '../public/club-pins.js'
import {swapBass,canSwap} from '../public/club-channels.js'
import {mixing} from '../public/club-view.js'

const state=()=>({...mixerDefaults(),decks:[0,1,2,3].map(id=>({
  ...trackDefaults(id),cut:id+12,tempo:tracks[id+12].bpm
}))})
const ids=picks=>picks.map(p=>p.song.id)

test('three reproducible choices for every record at normal and shifted tempos, excluding all four layers',()=>{
  for(const {id,bpm} of tracks){
    const occupied=[0,1,2,3].map(n=>(id+n)%tracks.length)
    for(const ratio of [.5,.92,1,1.08,1.5]){
      const tempo=bpm*ratio
      const picks=nextTracks(id,tempo,occupied)
      assert.equal(picks.length,3)
      assert.equal(new Set(ids(picks)).size,3)
      assert.deepEqual(ids(nextTracks(id,tempo,[...occupied].reverse())),ids(picks))
      for(const {song,fit,energy} of picks){
        assert.ok(!occupied.includes(song.id))
        assert.deepEqual(fit,match(tracks[id],song,tempo))
        assert.equal(energy,song.energy-tracks[id].energy)
      }
    }
  }
})

test('key neighbors, tempo and energy inform different paths out of the same record',()=>{
  const picks=nextTracks(12,122,[13])
  // Corner Pocket has an exact tempo, key and energy match. Keep a
  // melodic continuation and a lift into tech house in the other two slots.
  assert.deepEqual(picks.map(p=>p.song.ref),['H02','C02','D02'])
  assert.deepEqual(picks.map(p=>p.energy),[0,-1,1])
  assert.ok(picks.every(p=>p.fit.close&&p.fit.related))
  assert.ok(picks[0].fit.same)
  assert.equal(nextTracks(12,128,[13])[0].song.id,16)
  assert.deepEqual(nextTracks(12,NaN,[13]),picks)
  assert.equal(nextTracks(0,86,[1])[0].fit.factor,2)
  assert.ok(nextTracks(29,174,[28]).some(p=>p.fit.factor===.5))
  assert.deepEqual(nextTracks(-1),[])
  assert.deepEqual(nextTracks(2,94,tracks.map(t=>t.id)),[])
})

test('the lead follows the live master across hidden layers and falls back to the focused pair',()=>{
  const s=state()
  let ref=selection(s,[2,3])
  assert.equal(ref.from,14)
  assert.equal(ref.target,3)
  Object.assign(s.decks[1],{playing:true,tempo:129.4,air:.63})
  Object.assign(s.decks[2],{playing:true,air:.7})
  s.headline=1
  ref=selection(s,[2,3])
  assert.equal(ref.from,13)
  assert.equal(ref.tempo,129.4)
  assert.equal(ref.target,3)
  assert.deepEqual(ref.occupied,[12,13,14,15])
  s.headline=2
  assert.equal(selection(s,[0,1]).from,14)
  assert.equal(selection(s,[0,1]).target,0)
  // Browsing an explicit paused deck must not use itself as a reference.
  s.decks[1].playing=s.decks[2].playing=false
  assert.equal(selection(s,[2,3],[],2).from,15)
  s.decks.forEach(d=>d.cut=-1)
  assert.equal(selection(s,[0,1]).from,undefined)
})

test('a quick load never jumps to a hidden, moving, queued or rendering deck',()=>{
  const s=state()
  s.decks[0].playing=true
  for(const k of ['playing','jog','waiting']){
    s.decks[1][k]=true
    assert.equal(selection(s,[0,1]).target,undefined)
    assert.equal(available(s.decks[1],[]),false)
    s.decks[1][k]=false
  }
  const progress=[null,{song:tracks[9]}]
  const ref=selection(s,[0,1],progress)
  assert.equal(ref.target,undefined)
  assert.ok(ref.occupied.includes(9))
  assert.ok(!ids(nextTracks(ref.from,ref.tempo,ref.occupied)).includes(9))
  assert.equal(available(s.decks[1],progress),false)
  assert.equal(available(undefined,[]),false)
  assert.equal(selection(s,[0,1]).target,1)
})

test('toolbar timeout runs only during active playback, even with the lead on deck 4',()=>{
  const s=state()
  assert.equal(mixing(s),false)
  s.started=true
  assert.equal(mixing(s),false)
  s.decks[3].playing=true
  assert.equal(mixing(s),true)
  s.decks[3].waiting=true
  assert.equal(mixing(s),false)
  s.decks[0].playing=true
  assert.equal(mixing(s),true)
  s.hold=true
  assert.equal(mixing(s),false)
  s.hold=false;s.ended=true
  assert.equal(mixing(s),false)
})

test('pin settings are opt-in, deduplicated and limited to real actions',()=>{
  assert.deepEqual(preferences(),{autoHide:true,pins:[]})
  assert.deepEqual(preferences({pins:'stem0',autoHide:'off'}),{autoHide:true,pins:[]})
  const messy={pins:['swap',null,'stem3','stem3','stem4','__proto__','loop','stem1'],autoHide:false,credits:1000}
  assert.deepEqual(preferences(messy),{autoHide:false,pins:['stem1','stem3','loop','swap']})
  assert.equal(messy.pins.length,8)
})

test('W and the pinned swap protect a live bassline from an empty or loading partner',()=>{
  const ctx={bus:{state:state(),status:[],send:(...args)=>sent.push(args)},slots:[2,1],info:()=>{}}
  const sent=[]
  const {decks}=ctx.bus.state
  decks[1].cut=-1
  assert.equal(canSwap(ctx),false)
  swapBass(ctx)
  decks[1].cut=12
  ctx.bus.status[1]={song:tracks[16]}
  swapBass(ctx)
  assert.deepEqual(sent,[])
  ctx.bus.status[1]=null
  assert.equal(canSwap(ctx),true)
  swapBass(ctx)
  assert.deepEqual(sent,[['low',2,0],['low',1,.5]])
})
