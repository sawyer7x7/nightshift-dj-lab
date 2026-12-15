import test from 'node:test'
import assert from 'node:assert/strict'
import {analyseRecord,nearBeat} from '../public/prep-beats.js'
import {planMix,parsePosition,position,writeCard,cross,beginAt,reminder,evaluatePlan} from '../public/prep-plan.js'
function pulses(tempo,start=.139){
  const hz=11025
  const data=new Float32Array(hz*40)
  for(let i=0;i<data.length;i++){
    const t=i/hz-start
    if(t<0)continue
    const dt=t%(60/tempo)
    data[i]=.6*Math.exp(-dt*19)*Math.sin(2*Math.PI*87*dt)+.12*Math.exp(-dt*47)*Math.cos(2*Math.PI*2400*dt)
  }
  return analyseRecord(data,hz)
}
test('constant-grid prep estimates rate and pulse phase on steady records and rejects silence',()=>{
  for(const tempo of [98,116,122.5,126,130,150]){
    const track=pulses(tempo)
    assert.ok(Math.abs(track.bpm-tempo)<.11,track.bpm+' vs '+tempo)
    assert.ok(Math.abs(track.anchor-.139)<.016,track.anchor)
  }
  assert.throws(()=>analyseRecord(new Float32Array(60000),11025),/pulse/)
  assert.equal(nearBeat(4.876,.075,120),5.075)
})
test('input positions use source time to the nearest millisecond',()=>{
  assert.equal(position(59.99992),'01:00.000')
  assert.equal(parsePosition('1:25.42'),85.42)
  assert.equal(parsePosition('0,55'),.55)
  for(const invalid of ['',':30','hello','12:62','5.2237','4:2:8','-6','NaN'])assert.equal(parsePosition(invalid),null)
})
const d=(name,bpm,cue=0,level=.25)=>({name,bpm,cue,hz:1,wave:Array(90).fill(level),anchor:0,length:90,end:90})
const prefs={style:'trade',bars:16,trade:8,sync:true,match:true}
test('practice cue card references both records at source speed and warns of truncated passages',()=>{
  const p=planMix([d('A',120,12),d('B',125,20,.5)],prefs)
  assert.equal(p.speed,.96)
  assert.deepEqual(p.switchCues,[28,35.36])
  assert.deepEqual(p.level,[1,.5])
  assert.match(writeCard(p),/00:35.360/)
  assert.equal(p.fail,'')
  assert.equal(p.lead,2)
  assert.equal(cross(p,16),.5)
  assert.equal(cross(p,34),1)
  assert.match(planMix([d('A',120,65),d('B',125)],prefs).fail,/Move A back/)
  assert.match(planMix([d('A',120),d('B',125,75)],prefs).fail,/Move B back/)
  assert.equal(beginAt(d('A',120),0,8),64)
})
test('tempo matching respects half and double counts and never makes a large pitch shift',()=>{
  const a=planMix([d('A',160),d('B',80)],prefs)
  assert.equal(a.speed,1);assert.equal(a.f,2);assert.equal(a.slip,0)
  const b=planMix([d('A',105),d('B',137)],prefs)
  assert.ok(b.blocked);assert.equal(b.speed,1)
  const c=planMix([d('A',120),d('B',126)],{...prefs,sync:false,style:'cut'})
  assert.equal(c.speed,1);assert.equal(c.slip,3.2)
  assert.equal(cross(c,15),0);assert.equal(cross(c,17),1)
})
test('practice prompts use a player anchor and an observed handoff instead of guessing success',()=>{
  const p=planMix([d('A',120),d('B',121)],prefs)
  assert.match(reminder(p,null),/Press B/)
  assert.match(reminder(p,{round:1,bar:9,beat:1}),/Swap bass now/)
  const rows=[{start:26,t:58.2,trades:[42]}]
  assert.match(evaluatePlan(p,26,rows).copy,/Close to your chosen/)
  assert.match(evaluatePlan(p,26,rows).copy,/near bar 9/)
  assert.match(evaluatePlan(p,20,rows).copy,/No matching deck change/)
  assert.match(evaluatePlan(p,null,rows).copy,/No matching deck change/)
})
