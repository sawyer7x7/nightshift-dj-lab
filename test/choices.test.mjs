import {test} from 'node:test'
import assert from 'node:assert/strict'
import {choices,choiceBook,matches,credit,order} from '../public/floor-choices.js'
import {scoreLines,mixAt,printChoice,printReply,contrast,compareBars} from '../public/choice-music.js'
import {byPair} from '../public/pair-music.js'
import {cues} from '../public/audience.js'
import {regulars} from '../public/regulars.js'
import {byLesson} from '../public/lessons.js'
import {newCareer,loadCareer} from '../public/career.js'

test('Eight room invitations, one correct arrangement per request, no career or appearance advantage',()=>{
  assert.equal(choices.length,8)
  assert.equal(new Set(choices.map(r=>r.key)).size,8)
  const s=newCareer(),baseline=structuredClone(s)
  delete baseline.choices
  delete s.choices
  const old=loadCareer(s)
  assert.deepEqual(old.choices,choiceBook())
  s.choices=choiceBook()
  for(const [i,r] of choices.entries()){
    assert.equal(r.room,i)
    assert.ok(regulars[r.key]&&byPair[r.pair]&&byLesson[r.skill])
    assert.equal(r.takes.length,3)
    for(const t of r.takes)for(const [on,kind] of t.cues)assert.ok(cues[kind]&&on>=8&&on<=28)
    if(i%2)credit(s,r,2)
    assert.equal(matches(s),i)
    credit(s,r,0);credit(s,r,1)
    assert.equal(matches(s),i+1)
    assert.equal(s.choices[r.key].first,!(i%2))
  }
  for(let n=0;n<16;n++)assert.deepEqual(order(()=>n/16).sort(),[0,1,2])
  const save=loadCareer(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(save.choices,s.choices)
  assert.equal(matches(save),8)
  delete s.choices
  assert.deepEqual(s,baseline)
  const bad=choiceBook({mila:{plays:0,first:true,heard:1},zig:{plays:1,heard:-1},unknown:{plays:100,heard:7}})
  assert.equal(matches({choices:bad}),0)
  assert.equal(bad.unknown,undefined)
})

test('The written briefs and bar diagrams correspond to the actual stem gains',()=>{
  const parts=(id,i,at)=>{
    const r=choices[id]
    return mixAt(scoreLines(r,r.takes[i]),at)
  }
  const count=(id,i,at,stem)=>{const g=parts(id,i,at);return g[stem]+g[stem+4]}
  const low=(id,i,at)=>count(id,i,at,1)
  const lead=(id,i,at)=>count(id,i,at,3)
  for(let b=0;b<32;b+=.25){
    assert.equal(low(0,0,b),1)
    assert.equal(lead(0,0,b),Number(b>=24))
    assert.equal(lead(1,0,b),1)
    assert.equal(low(2,0,b),1)
    assert.equal(low(2,1,b),1+Number(b>=16&&b<24))
    assert.equal(low(2,2,b),1-Number(b>=16&&b<24))
    assert.equal(low(3,0,b),1-Number(b>=8&&b<16))
    assert.equal(count(3,0,b,0),1)
    assert.equal(low(5,0,b),1-Number(b>=8&&b<12))
    if(b>=8&&b<12)assert.deepEqual(parts(6,0,b),[0,0,0,0,0,0,0,1])
    if(b>=12&&b<16)assert.deepEqual(parts(6,0,b),[1,1,0,0,0,0,0,1])
    assert.equal(low(7,0,b),1-Number(b>=8&&b<24))
    assert.equal(parts(7,0,b)[7],Number(b>=24))
  }
  assert.ok(parts(0,0,9)[6]<parts(0,0,14)[6]&&parts(0,0,14)[6]<parts(0,0,20)[6])
  assert.equal(choices[4].takes[1].delay,1)
  assert.deepEqual(parts(4,0,16),[0,0,0,0,1,1,1,1])
  assert.deepEqual(parts(4,1,16),[1,1,1,1,0,0,0,0])
  assert.equal(parts(4,2,16)[0],1)
})

test('All 24 mixes have identical lead-ins within the scene, distinct changes, finite stereo audio and truthful WAV metadata',()=>{
  const rate=16000
  for(const r of choices){
    const wave=printChoice(r,rate),{frames,bpm,versions}=wave
    assert.equal(frames,Math.round(32*60*rate/bpm))
    assert.equal(versions.length,4)
    const intro=Math.floor(frames/4)-Math.ceil(.009*rate)
    for(const [i,[left,right]] of versions.entries()){
      assert.equal(left.length,frames);assert.equal(right.length,frames)
      for(const side of [0,1])assert.deepEqual(versions[i][side].subarray(0,intro),versions[3][side].subarray(0,intro))
      if(i===3)continue
      for(let j=0;j<i;j++){
        // Some versions differ for just a bar. Compare RMS at the
        // musical change, not a mean averaged across identical sections.
        let difference=0
        for(let bar=2;bar<8;bar++){
          let diff=0
          for(let k=Math.round(bar*frames/8);k<Math.round((bar+1)*frames/8);k++)diff+=(left[k]-versions[j][0][k])**2
          difference=Math.max(difference,Math.sqrt(diff*8/frames))
        }
        assert.ok(difference>.018,r.key+' audible difference '+difference)
      }
      let peak=0,sum=0
      for(let k=0;k<frames;k++){
        peak=Math.max(peak,Math.abs(left[k]),Math.abs(right[k]));sum+=left[k]*left[k]
      }
      assert.ok(peak<.881&&peak>.21&&Math.sqrt(sum/frames)>.035)
      assert.equal(Math.abs(left[frames-1]),0)
      const other=i===0?1:0,bar=contrast(r,i,other)
      assert.ok(bar>=2&&bar<=6)
      const window=compareBars(wave,i,other,bar),half=window[0].length/2
      for(const ch of [0,1]){
        const from=Math.round((bar-1)*frames/8),t=Math.floor(half*.61)
        assert.equal(Math.abs(window[ch][0]),0)
        assert.equal(Math.abs(window[ch][half-1]),0)
        assert.equal(window[ch][t],versions[i][ch][from+t])
        assert.equal(window[ch][half+t],versions[other][ch][from+t])
      }
      const {data,file}=printReply(r,i,wave),v=new DataView(data)
      assert.ok(file.endsWith(bpm+' BPM.wav'))
      assert.equal(v.getUint32(4,true)+8,data.byteLength)
      assert.equal(v.getUint32(24,true),rate)
      assert.equal(v.getUint32(40,true),frames*4)
      const start=44+frames*4
      assert.equal(v.getUint32(start+8,true),r.takes[i].cues.length+1)
      for(const [n,[at]] of r.takes[i].cues.entries()){
        assert.equal(v.getUint32(start+32+(n+1)*24,true),Math.round(at*rate*60/bpm))
      }
    }
  }
})
