import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,settle,loadCareer,finishBedroom} from '../public/career.js'
import {exportSave,parseSave} from '../public/savefile.js'
import {bookRelease,catalogState,cutDemo,framedRecord,loadedSong,OnAirRecords,recordById,recordLimit,removeRecord,routes,titleCode} from '../public/label.js'
import {cutId,makeTrack} from '../public/composition.js'
import {Performance} from '../public/arcade.js'
import {Relay} from '../public/relay.js'
const show=(s,single,id=0,score=96)=>settle(s,{kind:'arcade',eligible:true,played:true,score,id,single})
function record(){
  const s=newCareer()
  finishBedroom(s,true)
  const {record:r}=cutDemo(s)
  assert.ok(r)
  return [s,r]
}
test('A first demo is free, immutable on the shelf and portable in a career save',()=>{
  const [s,r]=record()
  assert.equal(s.credits,230)
  assert.equal(loadedSong(s),r);assert.equal(framedRecord(s),r)
  s.label.draft.title='New name'
  assert.match(cutDemo(s).error,/already/)
  s.label.draft.riff[3]=0
  assert.notEqual(s.label.draft.riff[3],r.riff[3])
  const {record:b}=cutDemo(s)
  assert.notEqual(b.id,r.id)
  const parsed=parseSave(exportSave(s))
  assert.deepEqual(parsed.label,s.label)
  assert.equal(framedRecord(parsed).title,r.title)
  assert.equal(loadedSong(parsed).title,'New name')
  assert.equal(removeRecord(parsed,b.id),true)
  assert.equal(loadedSong(parsed),undefined);assert.ok(framedRecord(parsed))
  assert.equal(removeRecord(parsed,r.id),true);assert.equal(framedRecord(parsed),undefined)
  assert.equal(removeRecord(parsed,r.id),false)
})
test('Collaborations require friendship. Changing cover art cannot create duplicate audio',()=>{
  const [s,r]=record()
  s.label.draft.guest='ren'
  assert.match(cutDemo(s).error,/hearts/)
  s.hearts.ren=2
  const {record:b}=cutDemo(s)
  assert.equal(b.guest,'ren');assert.notEqual(b.id,r.id)
  s.label.draft.palette=4;s.label.draft.shape=2
  assert.match(cutDemo(s).error,/already/)
  show(s,b.id);assert.equal(s.hearts.ren,3)
  show(s,b.id);assert.equal(s.hearts.ren,3)
})
test('Old saves and malformed demo snapshots are bounded, validated and de-duplicated',()=>{
  const [s,r]=record()
  const legacy={...s};delete legacy.label
  assert.deepEqual(loadCareer(legacy).label,catalogState(s))
  const fake={...r,issue:999,route:'constructor',venue:32,spins:[12,-12],first:99,artist:'\u0000'}
  const bad=loadCareer({...s,label:{items:[null,{id:'__proto__'},{...r,bpm:141},fake,r],selected:'__proto__',walls:{room:'bad'},draft:{guest:'ren',bpm:-1}}})
  assert.equal(bad.label.items.length,1)
  const [item]=bad.label.items
  assert.equal(item.issue,0);assert.equal(item.route,'');assert.equal(item.artist,s.name)
  assert.equal(bad.label.selected,'');assert.equal(bad.label.draft.guest,'')
  assert.equal(framedRecord(bad),undefined)
  for(let i=1;i<recordLimit;i++){s.label.draft.bpm=124+i;assert.ok(cutDemo(s).record)}
  s.label.draft.bpm=160;assert.match(cutDemo(s).error,/slots/)
  assert.equal(parseSave(exportSave(s)).label.items.length,recordLimit)
})
test('A first spin needs a completed booking. A label meeting spends no cash and respects locked venues',()=>{
  const [s,r]=record()
  const g={kind:'arcade',eligible:true,played:true,score:100,id:0,single:r.id}
  assert.equal(bookRelease(s,r.id,'diy',0),false)
  for(const patch of [{kind:'demo'},{eligible:false},{played:false},{id:2}]){
    assert.equal(settle(s,{...g,...patch}),null);assert.equal(r.first,0)
  }
  show(s,'NSLP00000000');assert.equal(r.first,0)
  const result=show(s,r.id);assert.equal(r.first,result.night)
  assert.ok(s.messages.some(v=>v.from==='vinyl'&&v.record===r.id))
  const cash=s.credits
  assert.equal(bookRelease(s,r.id,'diy',7),false)
  assert.equal(bookRelease(s,r.id,'constructor',0),false)
  assert.equal(bookRelease(s,r.id,'orbit',0),true)
  assert.equal(bookRelease(s,r.id,'orbit',0),false)
  assert.equal(bookRelease(s,r.id,'diy',0),true)
  assert.equal(s.credits,cash)
})
for(const name of Object.keys(routes))test(name+' adds only its advertised credits and fans. A missed party can be replayed',()=>{
  const [s,r]=record(),base=parseSave(exportSave(s)),config=routes[name]
  const play=(n,score,extra=0,fans=0)=>{
    const withMusic=show(s,r.id,n,score),other=show(base,'',n,score)
    assert.equal(withMusic.cash-other.cash,extra)
    assert.equal(withMusic.fans-other.fans,fans)
    for(const key of ['score','next','passed','metrics'])assert.deepEqual(withMusic[key],other[key])
    for(const key of ['rep','shows','unlocked'])assert.deepEqual(s[key],base[key])
  }
  play(0,100)
  bookRelease(s,r.id,name,0)
  play(1,97);assert.equal(r.issue,0)
  play(0,38);assert.ok(r.missed);assert.equal(r.issue,0)
  play(0,32);assert.equal(s.messages.filter(m=>m.record===r.id&&m.from==='host0').length,1)
  play(0,97,config.release,config.fans);assert.ok(r.issue)
  assert.equal(bookRelease(s,r.id,name,1),false)
  play(0,100)
  play(1,98,config.second,config.extra)
  play(2,96,config.second,config.extra)
  play(2,98);play(3,99)
  assert.deepEqual(r.spins,[0,1,2])
  const saved=parseSave(exportSave(s))
  assert.deepEqual(recordById(saved,r.id),r)
  assert.equal(saved.feed.filter(p=>p.record===r.id).length,2)
  assert.equal(saved.messages.find(m=>m.body.includes('in gold'))?.record,r.id)
})
test('A deck title counts once per time slice. Silence, cue channels, missing data and long gaps do not count',()=>{
  const [s,r]=record()
  s.label.draft=makeTrack({genre:4})
  const {record:b}=cutDemo(s)
  const d={is_audible:true,volume:.6,get_title:r.id.toLowerCase()+' - My demo'}
  assert.equal(titleCode('mis'+r.id), '');assert.equal(titleCode(d.get_title),r.id)
  const clock=new OnAirRecords(s)
  let t=0
  function run(data,signal=true,steps=80){
    for(let i=0;i<steps;i++){t+=.2;clock.hear(t,signal,data)}
  }
  run([d],false);run([{...d,is_audible:false}]);run([{...d,volume:0}]);run([{...d,get_title:'no code'}])
  t+=45;run([d,d],true,45);assert.equal(clock.chosen,'')
  run([d],true,34);assert.equal(clock.chosen,r.id)
  run([{...d,get_title:b.id}]);assert.equal(clock.chosen,b.id)
  assert.deepEqual(clock.played,[r.id,b.id])
})
test('An original track respects the lesson, handoff key, guest tempo, and score logic',()=>{
  const [s,r]=record()
  const g=new Performance(0,{single:r}),other=new Performance(0)
  assert.equal(g.bpm,r.bpm);assert.equal(g.record,0)
  for(const v of [g,other])for(const target of v.targets)v.tap(target.id,(target.at-.2)*60/v.bpm)
  assert.equal(g.report().score,other.report().score)
  assert.deepEqual(g.report().tracks,[r.title])
  const guest=new Performance(0,{single:r,guest:new Relay({key:'zig'})})
  assert.equal(guest.bpm,118);assert.equal(guest.guestArtist,'zig')
  assert.equal(guest.duration,128*60/118)
  const lesson=new Performance(0,{single:r,lesson:true})
  assert.equal(lesson.single,null);assert.equal(lesson.duration,32)
  assert.equal(cutId(r),r.id)
})
