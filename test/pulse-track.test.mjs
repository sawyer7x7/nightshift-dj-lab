import test from 'node:test'
import assert from 'node:assert/strict'
import {PulseTrack,recentKick} from '../public/pulse-track.js'
import {needsSample} from '../public/analysis-clock.js'

function regular(bpm,t,amount=1){
  const beat=t*bpm/60
  return [
    amount*(.007+.21*Math.exp(-11*(beat%1))),
    amount*(.015+.09*Math.exp(-7*(beat%2))),
    amount*(.003+.12*Math.exp(-20*((beat+.5)%1)))
  ]
}
test('repeating bands find the groove through irregular render timing and gain differences',()=>{
  for(const [bpm,hz,gain] of [[84,54,.75],[101,42,.15],[118,19,.4],[124.3,50,1],[137,35,.9],[152,28,.1],[175,48,.6]]){
    const clock=new PulseTrack()
    for(let i=0;i<hz*14;i++){
      const t=(i+.21*Math.sin(i*9.676))/hz
      clock.add(t,...regular(bpm,t,gain))
    }
    assert.ok(Math.abs(clock.bpm-bpm)<1.2,bpm+' estimated '+clock.bpm)
  }
})
test('a syncopated bass line with claps and offbeat percussion keeps the slower backbeat',()=>{
  for(const bpm of [117,126,131]){
    const clock=new PulseTrack()
    for(let i=0;i<774;i++){
      const t=i/52,b=t*bpm/60
      let low=0
      for(const k of [0,.75,1.75,2.5,3.5])low+=.14*Math.exp(-11*((b+4-k)%4))
      clock.add(t,low+.008,.02+.04*Math.exp(-6*(b%2)),.004+.16*Math.exp(-13*((b+1)%2))+.07*Math.exp(-19*((b+.5)%1)))
    }
    assert.ok(Math.abs(clock.bpm-bpm)<1.2,bpm+' estimated '+clock.bpm)
  }
})
test('A slow split in the beat is different from both parts riding the tempo together',()=>{
  for(const bpm of [90,124,166]){
    for(const [drift,ride] of [[0,0],[.02,0],[-.02,0],[0,.08],[0,-.08]]){
      const clock=new PulseTrack()
      let split=0
      // Deliberately uneven callbacks. Only the audible band envelopes
      // reach the clock. Both rhythms start on the same beat.
      for(let i=0;i<30*34;i++){
        const t=(i+.12*Math.sin(i*8.2))/34,b=(t+ride*t*t/60)*bpm/60
        const hit=x=>Math.exp(-12*(x%1))+.6*Math.exp(-16*((x+.5)%1))
        const a=hit(b),c=hit((1+drift)*b)
        clock.add(t,.002+.14*a,.004+.03*(a+c),.003+.07*c)
        if(clock.split>.42)split+=1/34
      }
      assert.ok(drift?split>6:split<1,bpm+' BPM, drift '+drift+', ride '+ride+', split '+split)
      clock.add(31,.1,.1,.1)
      assert.equal(clock.split,0)
      assert.equal(clock.focus.count,0)
    }
  }
})
test('flat sound cannot create a clock, and gaps clear old history',()=>{
  const p=new PulseTrack()
  for(let i=0;i<468;i++)assert.equal(p.add(i/45,.033,.013,.006),0)
  for(let i=0;i<368;i++)p.add(11+i/45,...regular(120,i/45))
  assert.ok(Math.abs(p.bpm-120)<1)
  assert.equal(p.add(27,.033,.013,.006),0)
  assert.equal(p.count,0)
})
test('rapid clock changes need a steady run of recent attacks',()=>{
  assert.equal(recentKick(4,[1,1.5,2,2.5,3,3.5]),120)
  assert.equal(recentKick(4,[1,1.5,2.2,2.5,3,3.5]),0)
  assert.equal(recentKick(4,[1.5,2,2.5,3,3.5]),0)
  assert.equal(recentKick(9,[1,1.5,2,2.5,3,3.5]),0)
})
test('a suspended draw loop gets timing pulses without doubling the normal sample rate',()=>{
  assert.equal(needsSample(.016,true),false)
  assert.equal(needsSample(.032,true),true)
  assert.equal(needsSample(.032,false),false)
  assert.equal(needsSample(.09,false),true)
})
test('a fade followed by a held note and two bass level changes is not a fast beat',()=>{
  for(const rate of [25,50,78]){
    const p=new PulseTrack()
    for(let i=0;i<rate*14;i++){
      const t=i/rate
      const volume=t<.12?0:Math.min(1,(t-.12)*24)
      const low=t>=5.5&&t<6.5?.24:t>=9.5&&t<10.5?.022:.095
      const v=p.add(t,low*volume,.24*volume,0)
      assert.equal(v,0)
    }
  }
})
