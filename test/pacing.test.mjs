import test from 'node:test'
import assert from 'node:assert/strict'
import {OpenArc,TempoMap} from '../public/set-arc.js'
import {Density} from '../public/density.js'

test('short and hour-long free takes are divided into the played thirds with bounded memory',()=>{
  for(const seconds of [18,180,3600,7224]){
    const target=[.41,.59,.78]
    const arc=new OpenArc(target)
    for(let j=0;j<seconds*12;j++){
      const t=(j+1)/12
      arc.measure(t,1/12,target[Math.floor(j/(seconds*4))])
    }
    assert.ok(arc.store.length<2049)
    const q=arc.scale(seconds)
    assert.ok(q.targetError/seconds<.0005)
    q.phases.forEach(({time,sum},i)=>{
      assert.ok(Math.abs(sum/time-target[i])<.004)
      assert.ok(Math.abs(time-seconds/3)<.001)
    })
  }
})
test('a free take excludes absent readings and preserves the cost of abrupt deviations',()=>{
  const a=new OpenArc([.5,.5,.5])
  for(let i=0;i<150;i++)a.measure((i+1)/10,.1,i%2?.75:.25)
  for(let i=0;i<150;i++)a.measure((i+1)/10+30,.1,.5)
  const q=a.scale(45)
  assert.equal(q.phases[1].time,0)
  assert.ok(Math.abs(q.targetError-2.25)<.01)
})
test('pacing notes wait for stable evidence and do not infer transport from a missing feed',()=>{
  const a=new TempoMap()
  for(let i=0;i<400;i++){
    const bpm=i<75?124:i<85?180:i<112?124:i<180?160:i<265?80:i<332?0:127
    a.sample(i/10,bpm,'Estimated',!!bpm)
  }
  const notes=[]
  a.notes(notes)
  assert.deepEqual(notes.map(x=>x.tag).sort(),['Tempo change','Tempo feel'])
  assert.match(a.overview(),/124 → 127/)
  assert.equal(a.low,80)
  const b=new TempoMap()
  for(let i=0;i<900;i++)b.sample(i/10,i<340?120:170,'Tapped',true)
  assert.equal(b.moves.length,0)
})
test('a typical hour of pacing history stays compact',()=>{
  const p=new TempoMap()
  for(let j=0;j<=36000;j++)p.sample(j*.1,121+Math.sin(j*.121),'Deck',true)
  assert.ok(p.path.length<=1800)
  assert.match(p.overview(),/Steady pulse/)
  assert.equal(p.moves.length,0)
})
test('activity follows musical density and remains consistent at different monitor-independent signal levels',()=>{
  function read(curve,gain){
    const d=new Density();let level=0
    for(let i=0;i<480;i++){
      const step=Math.exp(-11*((i/30)%1)),rms=curve==='full'?.1+.07*step:.003+.14*step
      level=d.adjust({level:rms*gain,pulse:true,energy:.75,rhythm:.9,bpm:120},1/60,rms*.19*gain,.008*gain)
    }
    return level
  }
  const high=read('full',1),low=read('sparse',1)
  assert.ok(high>low+.14)
  assert.ok(Math.abs(read('full',.15)-high)<.005)
  assert.ok(Math.abs(read('sparse',.19)-low)<.005)
})
