import test from 'node:test'
import assert from 'node:assert/strict'
import {blankPlan,setExamples,makeCut,readSet,saveSet,keyCode,harmonic,span,originals,token,safeLeaf} from '../public/set-model.js'
import {parseList,playlistString,playlistText,fileTags,seconds} from '../public/set-import.js'
import {attachmentFor} from '../public/set-audio.js'
import {schedule,suggest,cueSheet,moveName,onClock,handoff,targetAt} from '../public/set-route.js'
import {playPosition,renderSet,setWave,packSet} from '../public/set-render.js'
import {matchAudible,SetFollow,transitionReads} from '../public/set-follow.js'
import {rooms} from '../public/engine.js'
const near=(x,y,eps=1e-6)=>assert.ok(Math.abs(x-y)<eps,x+' should be within '+eps+' of '+y)
const deck=(get_title,get_artist='',is_audible=true)=>({get_title,get_artist,is_audible})
const track=(title,bpm=120,key='8A',energy=5,length=180)=>makeCut({title,bpm,key,energy,length})
const make=(...tracks)=>({...blankPlan(),tracks})

test('musical notation, enharmonic pairs, relative keys and wheel edges',()=>{
  const pairs=[['8a','Am','A minor'],['08B','C','C Major'],['12a','C#m','D♭ minor'],['5A','Cm','Cmin'],['04B','Ab','G#maj'],['2B','F#','G♭'],['2A','D#m','E♭ minor']]
  for(const group of pairs)for(const a of group)assert.equal(keyCode(a),keyCode(group[0]),a)
  assert.equal(keyCode('C'),'8B')
  assert.equal(keyCode('G♯m'),'1A')
  for(const bad of ['13A','01m','barely','4',undefined,'A blues','0B'])assert.equal(keyCode(bad),'')
  for(const [a,b,k] of [['1A','12A','neighbor'],['9A','9B','relative'],['6A','7B','outside'],['8A','8A','same'],['','10A','unknown']])assert.equal(harmonic(a,b),k)
})

test('VirtualDJ and standard local playlist lines keep metadata and ignore remote tracks',()=>{
  const list=parseList('\uFEFF#EXTM3U\r\n#EXTVDJ:<artist>Haze &amp; Gold</artist><title>Moon</title><bpm>124</bpm><songlength>198.52</songlength><key>Cm</key>\r\nD:\\Private\\moon.mp3\r\n#EXTINF:141,Jo - Ocean\r\n./waves.flac\r\n#EXTINF:37,Unknown\r\nhttps://example.org/fail.wav\n\\\\other\\share\\audio.mp3\n#EXTVLCOPT:arg\nFloor - Drum - 127 BPM 4A.wav\n','Night.m3u')
  assert.equal(list.skipped,2)
  assert.equal(list.tracks.length,3)
  const [one,two,three]=list.tracks
  assert.equal(one.artist,'Haze & Gold');assert.equal(one.title,'Moon');assert.equal(one.bpm,124);assert.equal(one.length,198.52);assert.equal(one.key,'5A')
  assert.equal(two.artist,'Jo');assert.equal(two.title,'Ocean');assert.equal(two.length,141)
  assert.deepEqual([three.title,three.artist,three.bpm,three.key],['Drum','Floor',127,'4A'])
  assert.ok(playlistString(list,true).includes('Private'))
  assert.ok(!playlistString(list).includes('Private'))
  assert.equal(parseList(playlistString(list),'out.m3u8').tracks.length,3)
})

test('CSV, separator lines, TSV, quoted names and BOM-safe input',async()=>{
  const csv='sep=;\r\n"File Path";"Artist";"Title";"Length";"BPM";"Harmonic Key";"Energy"\r\n"D:\\mix\\é.wav";"Art";"Song ""2"", Side A";"1:09";"123,5";"08A";7'
  const encoded=new Blob([Buffer.from('\uFEFF'+csv,'utf16le')])
  const out=parseList(await playlistText(encoded),'file.csv').tracks[0]
  assert.deepEqual([out.title,out.leaf,out.length,out.bpm,out.key,out.energy],['Song "2", Side A','é.wav',69,123.5,'8A',7])
  assert.equal(parseList('Artist\tSong Title\tTime\tComment\nArt\tMoon\t3:25.5\t"quiet\nintro"','file.tsv').tracks[0].length,205.5)
  assert.throws(()=>parseList('bad header\nabc','file.csv'))
  assert.throws(()=>parseList('Title\n"no close','list.txt'))
  assert.throws(()=>parseList('Title\n'+'Record\n'.repeat(2001),'list.csv'))
  assert.throws(()=>parseList('https://example.org/hls.m3u8','in.m3u8'))
  assert.equal(seconds('33:60'),0)
  assert.equal(seconds('02:55.125'),175.125)
  assert.equal(seconds('1:04:03'),3843)
})

test('editable plans exclude file samples and source paths, block directive injection and reject bad versions',()=>{
  const cut=makeCut({title:'A\r\n#EXTVLCOPT:abc',note:'Hi\n#file',leaf:'D:\\Private\\one.mp3',length:190})
  const plan=make({...cut,path:'D:\\Private\\one.mp3',file:{name:'one.mp3',bytes:['sensitive']}})
  const raw=saveSet(plan),restored=readSet(raw)
  assert.doesNotMatch(raw,/Private|sensitive/)
  assert.equal(restored.tracks[0].leaf,'one.mp3')
  assert.doesNotMatch(playlistString(plan,true),/\r\n#EXTVLCOPT:/)
  for(const leaf of ['#EXT.mp3','x.mp3\nfile.m4a','folder/exe.cmd','blank','evil:mix.wav'])assert.equal(safeLeaf(leaf),'')
  assert.throws(()=>playlistString(make({...cut,leaf:'#EXT.mp3'})))
  assert.throws(()=>readSet('{}'));assert.throws(()=>readSet('invalid'))
  assert.throws(()=>readSet({...JSON.parse(raw),version:2}))
  assert.throws(()=>readSet({...JSON.parse(raw),tracks:Array(65).fill(cut)}))
  assert.equal(makeCut({method:'constructor',pair:'__proto__'}).method,'auto')
  assert.equal(makeCut({length:5,cue:74,end:130}).end,0)
  const dupe=make({...cut,path:'D:\\A\\one.mp3'},{...cut,path:'D:\\B\\one.mp3'})
  assert.throws(()=>playlistString(dupe));assert.ok(playlistString(dupe,true).includes('D:\\B\\'))
})

test('local file attachment requires a unique name and never overrides an original',()=>{
  const t=makeCut({leaf:'one.mp3',title:'Track 1'})
  const file={name:'ONE.MP3'}
  assert.equal(attachmentFor([t],file),t)
  assert.equal(attachmentFor([t,t],file),null)
  assert.equal(attachmentFor([{...t,file}],file),null)
  assert.equal(attachmentFor(originals(),{name:'Ember Sky.wav'}),null)
  const named=makeCut({artist:'A',title:'Song'})
  assert.equal(attachmentFor([named],{name:'A - Song.wav'}),named)
  assert.equal(fileTags('DJ - Night - 126 BPM 5A - A.wav').key,'5A')
})

test('the first example has seven playable tracks and a ten minute clock',()=>{
  const [p,open,bar]=setExamples()
  const route=schedule(p)
  near(route.duration,600,.01)
  assert.equal(onClock(route.duration),'10:00')
  assert.deepEqual(route.steps.map(s=>s.move?.method),[undefined,'drift','cut','stem','drift','trade','trade'])
  assert.equal(route.steps[1].at,64);assert.equal(route.steps[1].focus,96)
  assert.equal(route.steps[1].move.bars,32)
  assert.match(cueSheet(p),/01:04[\s\S]*Sundial/)
  assert.equal(schedule(open).steps.at(-1).move.f,2)
  assert.equal(bar.tracks.length,3)
  for(const plan of [p,open,bar]){
    assert.deepEqual(readSet(saveSet(plan)),plan)
    assert.equal(parseList(playlistString(plan),'orig.m3u8').tracks.length,plan.tracks.length)
  }
})

test('set timing agrees with source positions after overlaps, tempo ramps and half time',()=>{
  const q=make(track('A',120),track('B',124),track('C',150),track('D',75))
  const route=schedule(q)
  for(const {cut,move,at,until} of route.steps){
    near(playPosition(move,until-at),span(cut))
    if(!move)continue
    near(playPosition(move,move.seconds),move.used)
    near(playPosition(move,move.seconds+move.ramp),move.used+move.rampSource)
  }
  assert.equal(route.steps[2].move.method,'cut')
  assert.match(moveName(route.steps[3].move),/Bass swap/)
  const short=handoff(track('intro',96,'',4,35),track('out',96,'',4,37))
  assert.equal(short.method,'cut')
  const noData=make(makeCut({title:'X'}),makeCut({title:'Y'}))
  assert.equal(schedule(noData).estimated,2)
  assert.equal(schedule(noData).duration,480)
  assert.match(cueSheet(noData),/four-minute/)
})

test('rate limits, clip boundaries and variable-length cuts never allow three records to overlap',()=>{
  const xs=Array.from({length:64},(_,i)=>makeCut({title:'Cut '+i,bpm:40+(i*53)%221,energy:1+i%10,length:5+i*6,cue:i%5,method:'trade',bars:32}))
  const q=schedule(make(...xs))
  for(const [i,s] of q.steps.entries()){
    assert.ok(s.at>=0&&s.until>s.at)
    if(i>=2)assert.ok(q.steps[i-2].until<=s.at+.0001)
    near(playPosition(s.move,s.until-s.at),span(s.cut))
    if(i)assert.ok(Math.abs(s.move.speed-1)<=.18)
  }
})

test('suggested orders hold pins, preserve all cuts and respond to the room',()=>{
  const songs=[7,8,5,5,4,3].map((n,i)=>track('Track '+i,120,'8A',n))
  songs[2].pin=true
  const plan=make(...songs)
  const order=suggest(plan)
  assert.equal(order[2],songs[2])
  assert.deepEqual(new Set(order),new Set(songs))
  assert.ok(order[0].energy<order.at(-1).energy)
  assert.equal(plan.tracks[0].energy,7)
  for(const [i,r] of rooms.entries())assert.deepEqual([0,.5,1].map(t=>targetAt(i,t)),r.target)
})

test('deck matching ignores cue decks, fragments, unknown edits and ambiguous artists',()=>{
  const a=makeCut({artist:'A',title:'Black & Gold'}),b=makeCut({artist:'B',title:'Black & Gold'}),plan=make(a,b)
  assert.equal(matchAudible(plan,deck('Black & Gold','A')),0)
  assert.equal(matchAudible(plan,deck('Black & Gold','B')),1)
  assert.equal(matchAudible(plan,deck('Black & Gold')), -1)
  assert.equal(matchAudible(plan,deck('Black & Gold','A',false)), -1)
  assert.equal(matchAudible(plan,deck('Black & Gold (Live)','A')), -1)
  assert.equal(matchAudible(plan,deck('Black','A')), -1)
  const p=setExamples()[0]
  assert.equal(matchAudible(p,deck(token(p.tracks[1])+' - Sundial')),1)
  assert.equal(matchAudible(p,deck('Ember Sky - 124 BPM 5A - A.wav')),2)
})

test('sustained title readings update once, allow quiet gaps, and never advance on silence',()=>{
  const f=new SetFollow(make(track('One'),track('Two'),track('Tree')))
  const one=deck('One'),two=deck('Two')
  for(let i=0;i<18;i++)f.hear(i/10,false,[one])
  assert.equal(f.current,-1)
  f.hear(2,true,[one]);f.hear(3,true,[one])
  assert.equal(f.current,-1)
  for(let i=31;i<=40;i++)f.hear(i/10,true,[one])
  assert.equal(f.current,0)
  near(f.state(4).delta,3)
  for(let i=41;i<=60;i++)f.hear(i/10,true,[one,two])
  assert.equal(f.current,1)
  assert.equal(f.state(6).active.cut.title,'Two')
  f.hear(7,true,[one]);f.hear(7.4,true,[one]);f.hear(7.9,true,[one])
  assert.equal(f.current,1)
  assert.ok(f.mark(0,8));assert.equal(f.entries.size,1)
  assert.ok(!f.mark(99,9))
  f.auto=false
  for(let i=80;i<=120;i++)f.hear(i/10,true,[two])
  assert.equal(f.current,0)
  assert.match(f.lines(12)[0],/1 manual/)
})

test('reference playback follows the printed entry times and never accepts manual evidence',()=>{
  const f=new SetFollow(setExamples()[0],true)
  assert.equal(f.mark(2,0),false)
  f.hear(0,true,[]);assert.equal(f.current,0)
  f.hear(63.99,true,[]);assert.equal(f.current,0)
  f.hear(64,true,[]);assert.equal(f.current,1)
  assert.equal(f.state(67).active.i,1)
  f.hear(611,false,[]);assert.equal(f.current,6)
  assert.match(f.lines(611)[0],/Reference playback/)
})

test('a real stereo reference stays inside headroom and has sample-accurate positions',()=>{
  const p=setExamples()[0]
  p.tracks=p.tracks.slice(2,4)
  const sound=renderSet(p,8000)
  assert.equal(sound.frames,Math.round(schedule(p).duration*8000))
  assert.equal(sound.cues.length,2)
  let peak=0,diff=0,rms=0
  for(let i=0;i<sound.frames;i++){
    peak=Math.max(peak,Math.abs(sound.left[i]),Math.abs(sound.right[i]))
    diff+=Math.abs(sound.left[i]-sound.right[i])
    rms+=sound.right[i]**2
  }
  assert.ok(peak>.6&&peak<.901)
  assert.ok(diff/sound.frames>.002)
  assert.ok(rms/sound.frames>.001)
  assert.ok(Math.abs(sound.left.at(-1))<.005)
  const wav=setWave(p,null,8000).data
  assert.equal(new DataView(wav).getUint32(40,true),sound.frames*4)
  assert.throws(()=>renderSet(make(track('Local'))))
  assert.throws(()=>packSet(make(track('No redistribution'))))
  assert.throws(()=>renderSet(make(...Array(20).fill(p.tracks[0]))))
})
test('review links use sustained samples, skip gaps and label theoretical midpoints only for consecutive tracks',()=>{
  const f=new SetFollow(make(track('A'),track('B'),track('C')))
  f.mark(0,0);f.mark(1,15)
  const timeline={hop:.25,points:Array.from({length:200},(_,i)=>({t:i/4,e:i<60?.3:.6,m:i<60?.2:.4,ok:true}))}
  const read=transitionReads(f,45,timeline)
  assert.equal(read[0].samples,'')
  assert.equal(read[1].midpoint,31)
  assert.match(read[1].samples,/30% → 60%.*20% → 40%/)
  timeline.points[61].ok=false
  assert.equal(transitionReads(f,45,timeline)[1].samples,'')
  f.mark(0,0);f.mark(2,15)
  assert.equal(transitionReads(f,45,timeline)[1].midpoint,null)
  const src=makeCut({cue:300,end:498})
  assert.equal(span(src),198)
  assert.equal(new SetFollow(setExamples()[0],true).current,0)
})
