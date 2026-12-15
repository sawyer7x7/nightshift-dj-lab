import test from 'node:test'
import assert from 'node:assert/strict'
import {saveSong,readProject,readSong} from '../public/record-files.js'
import {newCareer,loadCareer} from '../public/career.js'
import {cutDemo,removeRecord} from '../public/label.js'
import {makeTrack,blocks,genres} from '../public/composition.js'
import {planVideo,templates,matchVideo,filmSize,framesAt,shotAt,scenePlan,musicCues} from '../public/video-plan.js'
import {analysePrint,soundtrack,dataAt,frameSize} from '../public/film-sound.js'
import {editHistory,includePart,isTemplate,inCut,phraseTip,layers,partSeconds} from '../public/film-cuts.js'

test('plans keep exactly eight shots and ignore arbitrary media, unknown keys and unavailable camera angles',()=>{
  const p=planVideo({preset:4,from:7,length:8,sleeve:0,titles:99,shape:2,
    scenes:[{venue:8,cam:8,guest:-1},{venue:7,cam:9,guest:4,image:'photo.png'}],image:'photo.png'})
  assert.equal(p.scenes.length,8)
  assert.equal(p.length,1);assert.equal(p.shape,2);assert.equal(p.titles,0);assert.equal(p.sleeve,true)
  assert.deepEqual(p.scenes[0],{venue:8,cam:1,guest:0})
  assert.deepEqual(p.scenes[1],{venue:7,cam:9,guest:4})
  assert.ok(!('image' in p))
  for(const d of [null,undefined,[],{},NaN])assert.deepEqual(planVideo(d),planVideo({}))
  for(const [preset] of templates.entries()){
    const edit=planVideo({preset})
    assert.equal(isTemplate(edit),true)
    edit.scenes[2].guest=5
    assert.equal(isTemplate(edit),false)
    assert.equal(scenePlan(preset)[2].guest,2)
  }
})

test('wide, tall and square exports fit even dimensions and round up to full frames only',()=>{
  assert.deepEqual(filmSize(0),[1280,720])
  assert.deepEqual(filmSize(1),[720,1280])
  assert.deepEqual(filmSize(2),[720,720])
  assert.deepEqual(filmSize(0,432),[768,432])
  assert.equal(framesAt(60),1800)
  assert.equal(framesAt(128*60/124),1859)
  for(let bpm=82;bpm<=174;bpm++)for(let n=1;n<=8;n++){
    const seconds=n*32*60/bpm,end=framesAt(seconds)/30
    assert.ok(end+1e-8>=seconds&&end-seconds<1/30)
  }
})

test('at every supported BPM a jump to the start of any included section lands on the right bar',()=>{
  for(let bpm=82;bpm<=174;bpm++){
    for(let from=0;from<8;from++){
      const film=matchVideo({bpm,artist:'DJ Ari'}, {from,length:8})
      const sec=partSeconds(film)
      assert.equal(film.artist,'DJ Ari')
      for(let i=from;i<8;i++){
        const t=sec*(i-from)
        const next=shotAt(film,t)
        assert.equal(next.block,i);assert.equal(next.name,blocks[i])
        assert.ok(next.pos<1e-6)
        if(i>from)assert.equal(shotAt(film,t-.0001).block,i-1)
      }
      assert.equal(shotAt(film,-1).block,from)
      assert.equal(shotAt(film,film.duration).block,7)
      assert.equal(shotAt(film,1e6).block,7)
    }
  }
})

test('the director cuts at eight beats, static shots stay stationary, home angles hold sixteen beats',()=>{
  const film=matchVideo({bpm:120},{length:8})
  assert.equal(shotAt(film,6).part,0)
  assert.equal(shotAt(film,8).part,1)
  assert.deepEqual([0,4,8,12].map(t=>shotAt(film,16+t).part),[0,1,2,3])
  assert.equal(shotAt(film,30,true).part,0)
  assert.equal(shotAt(film,30,true).fraction,.5)
  film.edit.scenes[1].cam=8
  assert.equal(shotAt(film,27).cam,8)
  assert.equal(shotAt(film,27).part,0)
})

test('extending a sequence only adds bars and undo/redo retains independent editable snapshots',()=>{
  const original=planVideo({from:3,length:2})
  const a=includePart(original,1),b=includePart(a,7)
  assert.equal(inCut(original,1),false)
  assert.equal(inCut(a,1),true);assert.equal(inCut(a,5),false)
  assert.deepEqual([b.from,b.length],[1,7])
  const h=editHistory(original)
  assert.equal(h.undo,false);assert.equal(h.push(original),false)
  h.push(a);h.push(b)
  const prev=h.step(-1)
  assert.deepEqual(prev,a);prev.scenes[0].cam=3
  assert.deepEqual(h.read(),a);assert.equal(h.redo,true)
  assert.deepEqual(h.step(1),b)
  h.step(-1);h.push({...b,titles:2})
  assert.equal(h.redo,false)
  for(let n=0;n<100;n++)h.push({...b,titles:n%3})
  let changes=0
  while(h.undo){h.step(-1);changes++}
  assert.equal(changes,31)
})

test('video plans follow pressed demos, survive load, and leave scores, currency and deleted records alone',()=>{
  const s=newCareer(),wallet=JSON.stringify([s.credits,s.fans,s.rep,s.best,s.shows])
  const edit=planVideo({from:3,length:5,preset:3,shape:1,titles:2,sleeve:false})
  s.label.videos.draft=edit
  const {record}=cutDemo(s)
  assert.deepEqual(s.label.videos[record.id],edit)
  edit.scenes[2].cam=6
  assert.notDeepEqual(s.label.videos[record.id],edit)
  s.label.videos.external={external:'photo.png'}
  const restored=loadCareer(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(restored.label.videos[record.id],s.label.videos[record.id])
  assert.deepEqual(restored.label.videos.draft,edit)
  assert.equal(JSON.stringify([restored.credits,restored.fans,restored.rep,restored.best,restored.shows]),wallet)
  assert.deepEqual(Object.keys(restored.label.videos).sort(),[record.id,'draft'].sort())
  assert.ok(removeRecord(restored,record.id))
  assert.deepEqual(restored.label.videos,{draft:edit})
  delete s.label.videos
  assert.deepEqual(loadCareer(s).label.videos,{})
})

test('silenced vocal and guest lanes do not invent musical cues, active layers cue their own reactions',()=>{
  const song=makeTrack({voice:'voice',parts:[7,24,63,7,56,5,4,0],riff:Array(16).fill(-1)})
  const cues=musicCues(song)
  assert.ok(!cues.some(e=>['vocal','mashup'].includes(e.kind)))
  assert.ok(cues.some(e=>e.kind==='break'&&e.beat===32))
  assert.ok(cues.some(e=>e.kind==='return'&&e.beat===64))
  assert.ok(cues.every((e,i)=>!i||cues[i-1].beat<=e.beat))
  assert.deepEqual(layers(song,4),[false,false,false,true,false,false])
  song.riff[4]=0
  assert.ok(musicCues(song).some(e=>e.kind==='vocal'))
  assert.match(phraseTip(song,1),/low end/)
  assert.match(phraseTip(song,2),/back in/)
  assert.match(phraseTip(song,7),/Silence/)
  for(const [genre] of genres.entries())for(let i=0;i<8;i++)assert.ok(phraseTip(makeTrack({genre}),i).length>24)
})

test('offline analysis reacts to frequency, never to how long drawing takes',()=>{
  const rate=48000
  const tone=hz=>Float32Array.from({length:rate},(_,i)=>.42*Math.sin(2*Math.PI*i/rate*hz))
  const tick=hz=>{const v=tone(hz);return {bpm:120,rows:analysePrint(v,v,rate)}}
  const low=tick(84),top=tick(5400)
  assert.equal(low.rows.length,61*frameSize)
  assert.ok(low.rows.every(Number.isFinite))
  const bass=dataAt(low,.4),treble=dataAt(top,.4)
  assert.ok(bass.thump>treble.thump)
  assert.ok(treble.shimmer>bass.shimmer)
  assert.equal(bass.bands.length,24)
  assert.deepEqual(bass,dataAt(low,.4))
  assert.equal(dataAt(top,-1).bpm,120)
  assert.deepEqual(dataAt(top,900),dataAt(top,1))
})

test('film uses exact printed stereo bars with clipped fades, clocked events and a silent-range guard',()=>{
  const song=makeTrack({bpm:127})
  const clip=soundtrack(song,{from:3,length:2},24000)
  assert.ok(Math.abs(clip.left.length-64*60*24000/127)<=1)
  assert.equal(clip.left.length,clip.right.length)
  assert.ok(clip.left.some((x,i)=>Math.abs(x-clip.right[i])>.01))
  assert.ok(clip.rows.every(Number.isFinite))
  assert.ok(clip.events.length)
  assert.ok(clip.events.every(e=>e.beat>=96&&e.beat<160&&Math.abs(e.t-(e.beat-96)*60/127)<.0001))
  assert.ok(Math.abs(clip.left[0])+Math.abs(clip.right.at(-1))<.001)
  assert.throws(()=>soundtrack({parts:Array(8).fill(0)},{from:2,length:1},24000),/silent/)
})
test('portable video edits follow the music alone and support older song files',()=>{
  const s=newCareer()
  const draft=s.label.draft
  const edit=planVideo({shape:2,preset:4,length:7,sleeve:false})
  const raw=saveSong({...draft,artist:'Private',fans:22,look:{},image:'image.png'},{...edit,artist:'Private',file:'image.png'})
  assert.doesNotMatch(raw,/Private|image\.png|fans|look/)
  assert.deepEqual(readProject(raw),{song:draft,shots:edit})
  assert.deepEqual(readSong(raw),draft)
  assert.deepEqual(readProject(saveSong(draft)),{song:draft,shots:null})
})
