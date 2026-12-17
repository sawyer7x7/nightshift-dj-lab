import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,streetReply} from '../public/career.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {setList,showCells,savedCells,streetSlot,queueChoice,rememberShow,setReview,intensity} from '../public/street-set.js'
import {neighbors} from '../public/street-stories.js'
import {streetParts,assemble,takeWave} from '../public/city-audio.js'

const days=(key,ending)=>{
  const s=newCareer()
  for(let i=0;i<3;i++){s.night=i+1;streetReply(s,key,i,ending)}
  return s
}

test('The 16-count follows the audio timeline and never spills past the ending',()=>{
  for(let beat=0;beat<64;beat++){
    const wanted={phrase:Math.floor(beat/16),beat:1+beat%16}
    assert.deepEqual(streetSlot(beat/2),wanted)
    assert.deepEqual(streetSlot(beat/2+.499),wanted)
  }
  assert.deepEqual(streetSlot(-1),{phrase:0,beat:1})
  assert.deepEqual(streetSlot(32),{phrase:3,beat:16})
  assert.equal(queueChoice(4,3,1),4)
  assert.equal(queueChoice(7,-1,0),7)
  assert.equal(queueChoice(1,1,2),1)
  assert.equal(queueChoice(4,0,1),5)
  assert.equal(queueChoice(7,1,0),5)
})

test('Eight hosts, two openings each and three optional calls give 128 playable arrangements without changing career results',()=>{
  let count=0
  for(const key of Object.keys(neighbors)){
    const mixes=new Set()
    for(const ending of [0,1]){
      const s=days(key,ending),list=setList(key,ending)
      const before=structuredClone(s)
      assert.equal(savedCells(s,key),null)
      assert.equal(setReview(s,key),null)
      for(let mix=0;mix<8;mix++){
        const baseline=showCells(list,mix)
        assert.equal(baseline.length,8)
        assert.deepEqual(baseline.slice(0,4),[0,0,0,0])
        const cells=baseline.slice(4)
        for(const cell of cells){
          assert.ok(Number.isInteger(cell)&&cell>=1&&cell<=255)
          assert.ok(intensity(cell)>0&&intensity(cell)<=1)
        }
        for(let i=0;i<3;i++){
          const choice=(mix>>i)&1,alternate=queueChoice(mix,i,1-choice)
          const changed=showCells(list,alternate)
          assert.deepEqual(changed.map((v,j)=>v===baseline[j]?'':j).filter(Boolean),[i+5])
        }
        mixes.add(cells.join('/'));count++
        assert.ok(rememberShow(s,key,mix))
        const restored=parseSave(exportSave(s))
        assert.deepEqual(savedCells(restored,key),cells)
        assert.deepEqual(setReview(restored,key),list.cues.map((c,i)=>c.options[(mix>>i)&1][0]))
        delete s.bonds[key][2].mix
        assert.deepEqual(s,before)
      }
    }
    assert.equal(mixes.size,16)
  }
  assert.equal(count,128)
})

test('An interrupted or malformed encore cannot overwrite a valid take or invent a flyer',()=>{
  const s=newCareer()
  assert.equal(rememberShow(s,'zig',7),false)
  assert.equal(rememberShow(s,'constructor',2),false)
  streetReply(s,'zig',0,1)
  s.bonds.zig[0].mix=1
  assert.equal(rememberShow(s,'zig',7),false)
  assert.equal(loadCareer(s).bonds.zig[0].mix,undefined)
  const full=days('ara',1)
  assert.ok(rememberShow(full,'ara',0))
  for(const bad of [-1,8,.25,'0',null,{},true]){
    assert.equal(rememberShow(full,'ara',bad),false)
    assert.equal(full.bonds.ara[2].mix,0)
    const other=structuredClone(full)
    other.bonds.ara[2].mix=bad
    assert.equal(savedCells(loadCareer(other),'ara'),null)
  }
})

test('A rendered show has 32 audible seconds, stereo PCM and cue markers at four phrase boundaries',()=>{
  const s=days('ren',0),rate=22050
  rememberShow(s,'ren',5)
  const parts=streetParts(rate)
  const audio=assemble(parts,savedCells(s,'ren'))
  assert.equal(audio.frames,32*rate)
  const wave=takeWave(audio,'Midnight Forecast'),view=new DataView(wave.data)
  assert.equal(view.getUint16(22,true),2)
  assert.equal(view.getUint32(24,true),rate)
  assert.equal(view.getUint32(40,true),4*32*rate)
  const cues=44+audio.frames*4
  assert.equal(view.getUint32(cues+8,true),4)
  for(let i=0;i<4;i++){
    assert.equal(view.getUint32(cues+12+24*i+20,true),i*8*rate)
    for(const channel of [audio.left,audio.right]){
      const section=channel.subarray(rate*8*i,rate*8*(i+1))
      const power=section.reduce((sum,x)=>sum+x*x,0)/section.length
      assert.ok(power>.00001&&power<.5)
    }
  }
})
