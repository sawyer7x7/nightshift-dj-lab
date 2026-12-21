import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,crates} from '../public/club-crate.js'
import {score,backingChord} from '../public/club-score.js'
import {cutRecord} from '../public/club-press.js'
import {arrangements} from '../public/club-cuts.js'
import {jazzByRef} from '../public/jazz-charts.js'
import {rotation} from '../public/street-radio.js'

const song=ref=>tracks.find(t=>t.ref===ref)
const part=(ref,lane)=>score(song(ref).id).filter(e=>e.lane===lane)

test('Solar Flare introduces its broken beat and bass in bar one, then reprises both on the drop',()=>{
  const t=song('F03'),notes=score(t.id)
  assert.equal(t.title,'Solar Flare')
  for(const at of [0,t.cues[3],t.cues[6]]){
    const bar=notes.filter(e=>e.at>=at&&e.at<at+4)
    const kicks=bar.filter(e=>e.name==='kick').map(e=>e.at-at)
    assert.deepEqual(kicks.map(n=>Math.round(n*4)),[0,7,10])
    assert.ok(Math.abs(kicks[1]-1.75-crates[t.group].swing)<1e-8)
    assert.deepEqual(bar.filter(e=>e.name==='kitSnare').map(e=>Math.floor(e.at-at)),[1,3])
    assert.ok(bar.some(e=>e.name==='growl'&&e.at===at&&e.lane===1))
    assert.ok(!bar.some(e=>['saw','strings','zither','kalimba'].includes(e.name)))
  }
  assert.equal(arrangements.F05.bass,'growl')
  assert.ok(part('F05',1).some(e=>e.at===0&&e.name==='growl'))
  const opening=part('C04',2).filter(e=>e.at<4)
  assert.equal(opening.filter(e=>e.name==='vibes').length,6)
  assert.deepEqual(opening.map(e=>Math.floor(e.at)),[0,0,0,2,2,2])
})

test('the singer leaves room for the band and the two featured vocals keep distinct phrasing',()=>{
  const cuts=part('D03',3)
  const intro=cuts.filter(e=>e.at<8)
  assert.equal(intro.length,8)
  assert.deepEqual(new Set(intro.map(e=>e.name)),new Set(['breathVox','answerVox']))
  assert.ok(new Set(intro.map(e=>e.len)).size>=4)
  assert.ok(cuts.some(e=>e.at>=96&&e.at<96.1),'mashup drill can solo the first chop at cue four')
  const chorus=part('B02',3).filter(e=>e.at<.2)
  assert.equal(chorus.length,3)
  assert.ok(chorus[0].level>chorus[1].level&&chorus[1].level>chorus[2].level)
  assert.ok(chorus[0].midi!==chorus[1].midi&&chorus[0].pan*chorus[1].pan<0)
  for(const t of tracks.filter(t=>!t.instrumental)){
    const lane=part(t.ref,3)
    assert.ok(lane.length>0)
    assert.ok(lane.every(e=>e.level<.15&&!e.name.startsWith('vowel')),t.ref)
    assert.ok(lane.every(e=>e.at<t.cues.at(-1)),t.ref)
    if(!['A04','B02','D03','E03'].includes(t.ref))assert.ok(lane.length<=25,t.ref)
  }
})

test('each jazz house record has an instrumental solo and eight bars of working harmony',()=>{
  const instrumental=tracks.filter(t=>t.instrumental)
  assert.equal(instrumental.length,15)
  assert.deepEqual(instrumental.map(s=>s.ref),Object.keys(jazzByRef))
  const sung=/vocal|vox|choir|whisper|chop|vowel|sung|voice/i
  for(const t of instrumental){
    const chart=jazzByRef[t.ref],notes=score(t.id)
    assert.equal(t.genre,crates[t.group].genre)
    assert.ok(t.genre.includes('jazz house'))
    assert.equal(chart.progression.length,8)
    assert.ok(new Set(chart.progression.map(c=>c[0])).size>=3,t.ref)
    assert.ok(notes.every(n=>!sung.test(n.name)),t.ref)
    assert.ok(notes.some(n=>n.lane===3&&n.name===chart.solo&&n.at>=96&&n.at<128),t.ref)
    const kicks=notes.filter(n=>n.at<4&&n.name==='kick')
    assert.deepEqual(kicks.map(n=>n.at),[0,1,2,3])
    assert.equal(notes.filter(e=>e.at>=t.beats-16&&e.lane>0).length,0)
    for(let bar=0;bar<8;bar++){
      const {note,chord}=backingChord(t,bar)
      assert.equal(note%12,(t.root+chart.progression[bar][0])%12)
      assert.ok(chord.includes(0)&&chord.length===4)
    }
  }
})

test('mixable jazz previews leave all four stems audible, with space above the peaks',()=>{
  for(const ref of ['G03','H02','I03']){
    const m=cutRecord(song(ref).id,12000,{preview:'hook'})
    assert.ok(m.peak>0&&m.peak<.94&&m.rms>.09)
    assert.ok(m.parts.every(p=>p.some(x=>Math.abs(x)>450)))
    assert.ok(m.parts.every(p=>p.every(x=>Math.abs(x)<32767)))
  }
})

test('the city rotation folds the new house tracks into the tempo climb',()=>{
  const station=rotation.slice(1)
  const jump=station.filter((t,i)=>i&&t.bpm<station[i-1].bpm)
  assert.deepEqual(jump.map(t=>t.ref),['A01'])
  assert.ok(station.some(t=>t.genre==='Latin jazz house'))
})
