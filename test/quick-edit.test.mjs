import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,originals} from '../public/club-crate.js'
import {leadSteps,score} from '../public/club-score.js'
import {boothEdit} from '../public/record-source.js'
import {makeTrack,cutId,genres,demoError,sourceTrack,wheel} from '../public/composition.js'
import {quickVersions,quickSounds,surpriseEdit,chooseGroove,nextTitle,freshSong,fillMissing,editHistory,previewSection,comparisonBase} from '../public/draft-tools.js'
import {notesAt} from '../public/arrange-track.js'
import {saveSong,readProject} from '../public/record-files.js'
import {cutDemo,replaceSleeve,recordLimit,OnAirRecords} from '../public/label.js'
import {newCareer,loadCareer} from '../public/career.js'
import {printTrack} from '../public/single-print.js'

test('One-tap edits retain track identity, hook, personal sleeve and undo for every starter and booth track',()=>{
  for(const initial of [...genres.map((_,genre)=>makeTrack({genre})),...tracks.slice(0,originals).map(t=>boothEdit(t))]){
    const song={...initial,title:'Hudson Rerun',shape:3,palette:4}
    const copy=structuredClone(song)
    for(const n of [0,.33,.6,.9999]){
      const history=editHistory(song)
      const edited=surpriseEdit(song,()=>n)
      history.remember(edited.song)
      assert.equal(demoError(edited.song),'')
      assert.notEqual(cutId(song),cutId(edited.song))
      assert.deepEqual(song,copy)
      for(const key of ['origin','genre','key','bpm','title','riff','shape','palette'])assert.deepEqual(edited.song[key],copy[key])
      assert.deepEqual(history.step(false).draft,copy)
    }
  }
})
import {mountShelf,rememberPair,recallPair,fromShelf} from '../public/club-shelf.js'
import {planVideo} from '../public/video-plan.js'
import {studioCut} from '../public/club-single.js'
import {ClubDeck} from '../public/club-deck.js'
import {nextTracks} from '../public/club-suggest.js'
import {exportSave,parseSave} from '../public/savefile.js'

const oldIds=['NSLPF62A274B','NSLPD6E843DA','NSLPE69E9402','NSLP906D3B02','NSLP5C253AC9','NSLP7B80AC29']
const library=tracks.slice(0,originals)
test('A/B compares every starter and booth edit at the edited tempo without mutating the song',()=>{
  for(const base of [...library.map(boothEdit),...genres.map((_,genre)=>makeTrack({genre}))]){
    const bpm=base.bpm===123?128:123
    const art=makeTrack({...base,bpm,title:'My version',palette:2,shape:5})
    assert.equal(comparisonBase(art),null)
    const edit=quickSounds(art)[4].song
    const before=structuredClone(edit)
    const listen=comparisonBase(edit)
    assert.equal(listen.bpm,bpm)
    assert.equal(cutId(listen),cutId(art))
    listen.riff.fill(-1)
    listen.parts.fill(0)
    assert.deepEqual(edit,before)
  }
})
test('0.17 music IDs and file imports survive the new optional instrument and origin fields',()=>{
  const s=newCareer()
  for(const [genre,id] of oldIds.entries()){
    const draft=makeTrack({genre})
    assert.equal(cutId(draft),id)
    for(const key of ['origin','drum','bass'])assert.equal(Object.hasOwn(draft,key),false)
    s.label.draft=draft
    const {record}=cutDemo(s)
    assert.equal(record.id,id)
    assert.deepEqual(readProject(saveSong(record)).song,draft)
    assert.equal(cutId({...record,palette:4,shape:5,title:'Sleeve revision'}),id)
  }
  assert.deepEqual(parseSave(exportSave(s)).label.items.map(r=>r.id),oldIds.slice().reverse())
  const invalid=makeTrack({origin:oldIds[0],drum:-1,bass:'__proto__',voice:'constructor'})
  assert.deepEqual(invalid,makeTrack())
  assert.equal(boothEdit({ref:'A01'}),null)
})

test('All originals retain their two-bar hooks, key, tempo and actual backing phrases',()=>{
  const ids=new Set()
  for(const track of library){
    const before=JSON.stringify(track)
    const song=boothEdit(track)
    ids.add(cutId(song))
    assert.equal(sourceTrack(song),track)
    assert.equal(track.bpm,song.bpm)
    assert.equal(track.code,wheel[song.key]+'A')
    assert.equal(song.voice,track.lead)
    assert.equal(song.riff.length,32)
    assert.equal(song.riff.filter(n=>n>=0).length,8)
    assert.deepEqual(leadSteps(track).map(i=>song.riff[i]),track.motif)
    assert.equal(demoError(song),'')
    const full=score(track.id)
    const a=full.filter(e=>e.lane===1&&e.at>=96&&e.at<128).map(e=>[e.name,e.midi]).sort()
    const b=[]
    for(let section=0;section<8;section++){
      let lanes=0
      for(let j=0;j<128;j++)for(const e of notesAt(song,section*128+j)){
        assert.ok(Number.isFinite(e.n+e.at+e.gain+e.pan+e.send+e.sec))
        assert.ok(e.at>=0&&e.at<15/song.bpm&&e.gain>0&&Math.abs(e.pan)<1)
        lanes|=1<<e.row
        if(e.row===2&&section===3)b.push([e.inst,e.n])
      }
      assert.equal(lanes,song.parts[section])
    }
    assert.deepEqual(b.sort(),a)
    assert.ok(b.length>0)
    assert.deepEqual(readProject(saveSong(song)).song,song)
    assert.equal(JSON.stringify(track),before)
  }
  assert.equal(ids.size,originals)
})

test('Every combination of ready mixes and sounds remains playable without touching the sleeve or lead notes',()=>{
  const inputs=library.map(boothEdit).concat(genres.map((_,genre)=>makeTrack({genre})))
  for(const base of inputs){
    const song=makeTrack({...base,title:'Tape 27',palette:5,shape:3})
    const mixes=quickVersions(song),fingerprints=new Set()
    assert.equal(mixes.filter(p=>p.active).length,1)
    for(const v of mixes){
      assert.ok(v.song.parts[v.section])
      for(const t of quickSounds(v.song)){
        const edit=t.song
        assert.deepEqual(edit.parts,v.song.parts)
        assert.equal(edit.title,'Tape 27');assert.equal(edit.palette,5);assert.equal(edit.shape,3)
        assert.deepEqual(edit.riff,song.riff)
        assert.equal(demoError(edit),'')
        assert.equal(quickSounds(edit).filter(p=>p.active).length,1)
        assert.equal(cutId(quickSounds(edit)[0].song),cutId(v.song))
        assert.deepEqual(quickVersions(edit)[0].song.parts,song.parts)
        assert.ok(edit.parts[t.section]&16)
        fingerprints.add(cutId(edit))
      }
    }
    assert.equal(fingerprints.size,25)
  }
  const guest=makeTrack({guest:'ren'})
  for(const option of quickVersions(guest))assert.equal(demoError(option.song),'')
})

test('A two-bar edit can switch keys, isolate every row, add a guest and play a short pad version',()=>{
  const song=boothEdit(library[12]),low=Object.assign(makeTrack(song),{voice:'brass',bass:'sub',drum:2})
  for(let k=0;k<8;k++){
    const heard=new Set()
    for(let j=0;j<128;j++)for(const e of notesAt(low,k*128+j,{mask:63})){
      heard.add(e.row)
      if(e.row===0)assert.equal(e.n,2)
      if(e.row===2)assert.equal(e.inst,'sub')
    }
    assert.equal(heard.size,6)
  }
  const find=(opt)=>Array.from({length:128},(_,j)=>notesAt(low,j,{mask:4,...opt})).flat()[0]
  const n=find(),m=find({key:low.key+1,bpm:low.bpm/2})
  assert.equal(m.n,n.n+1);assert.equal(m.sec,2*n.sec)
  const guest={...low,guest:'zig'}
  for(let j=0;j<64;j++)for(const e of notesAt(guest,j,{mask:32}))assert.equal(e.inst,'guitar')
  const events=Array.from({length:512},(_,i)=>notesAt(guest,i,{radio:true,deck:{bass:true,drums:true,peak:true}})).flat()
  assert.ok(events.some(e=>e.bus===2))
  assert.ok(events.some(e=>e.row===4&&e.inst==='brass'))
  assert.ok(events.some(e=>e.inst==='sub'))
})

test('Fresh ideas work through a full shelf, repairs preserve intentional edits and history isolates the video',()=>{
  const s=newCareer(),list=s.label.items
  for(let i=0;i<recordLimit;i++){
    const next=freshSong(s.label.draft,list)
    assert.ok(!list.some(v=>v.id===cutId(next)))
    assert.notEqual(next.title,s.label.draft.title)
    s.label.draft=next
    assert.ok(cutDemo(s).record)
  }
  assert.equal(list.length,12)
  assert.ok(!list.some(v=>v.title===nextTitle(s.label.draft,list)))
  const song=boothEdit(library[25]),copy=makeTrack(song)
  song.parts[2]=0;song.parts[4]=8;song.riff.fill(-1);song.title=''
  const repaired=fillMissing(song,list)
  assert.equal(demoError(repaired),'')
  assert.equal(repaired.parts[2],copy.parts[2]);assert.equal(repaired.parts[4],8)
  assert.deepEqual(repaired.riff,copy.riff)
  assert.ok(repaired.parts[previewSection(repaired)]&16)
  const plan=planVideo({preset:2})
  const undo=editHistory(repaired,plan)
  const other=chooseGroove(repaired,repaired.genre)
  assert.equal(sourceTrack(other),undefined);assert.equal(other.riff.length,16)
  undo.remember(other)
  plan.scenes[2].guest=7
  const old=undo.step()
  assert.deepEqual(old.draft,repaired);assert.deepEqual(old.shots,planVideo({preset:2}))
  old.draft.title='Different';old.shots.scenes[2].guest=5
  assert.deepEqual(undo.step(true),{draft:other,shots:null})
  assert.deepEqual(undo.step(),{draft:repaired,shots:planVideo({preset:2})})
  undo.remember({...repaired,shape:3})
  assert.equal(undo.canRedo,false)
  for(let j=0;j<50;j++)undo.remember({...other,title:'Roll '+j})
  let count=0
  while(undo.step())count++
  assert.equal(count,32)
})

test('Editing a different sleeve preserves an unsaved draft, existing IDs, frames and released jackets',()=>{
  const s=newCareer()
  s.label.draft=boothEdit(library[12])
  const {record:r}=cutDemo(s),id=r.id
  assert.ok(replaceSleeve(s,id,{title:'Sun Rise',palette:5,shape:1}))
  assert.equal(s.label.draft.title,'Sun Rise')
  assert.equal(s.label.walls.room,id)
  s.label.draft.title='My unfinished work'
  assert.ok(replaceSleeve(s,id,{title:'Moon Light',palette:3,shape:4}))
  assert.equal(s.label.draft.title,'My unfinished work')
  assert.equal(r.id,id);assert.equal(r.id,cutId(r))
  assert.ok(!replaceSleeve(s,id,{title:'',palette:1,shape:4}))
  assert.ok(!replaceSleeve(s,id,{title:'Bad',palette:24,shape:4}))
  const restored=loadCareer(s)
  assert.equal(restored.label.items[0].title,'Moon Light')
  assert.equal(restored.label.items[0].origin,'C03')
  r.issue=1
  assert.ok(!replaceSleeve(s,id,{title:'Changed',palette:0,shape:1}))
})

test('Shelf references and suggested partners survive reordering, deletion and alternate mixes',t=>{
  t.after(()=>mountShelf([]))
  const s=newCareer()
  s.label.draft=boothEdit(library[13])
  const a=cutDemo(s).record
  mountShelf([a])
  const pair=fromShelf(a.id),remember=rememberPair(pair)
  assert.equal(remember[0],a.id);assert.notEqual(remember[1],13)
  s.label.draft=quickVersions(a)[1].song
  const b=cutDemo(s).record
  mountShelf([b,a,a,{...a,id:'invalid'}])
  assert.equal(tracks.length,originals+2)
  assert.equal(tracks[originals].genre,library[13].genre)
  assert.deepEqual(recallPair(remember),[originals+1,pair[1]])
  assert.equal(boothEdit(tracks[originals]),null)
  for(const index of [13,originals,originals+1]){
    const choices=nextTracks(index)
    assert.equal(choices.length,3)
    assert.ok(choices.every(v=>v.song.id<originals&&v.song.id!==13))
  }
  mountShelf([b])
  assert.equal(fromShelf(a.id),null)
  assert.deepEqual(recallPair(remember),[12,13])
  assert.deepEqual(recallPair([originals,2]),[12,13])
  assert.deepEqual(recallPair([0,29]),[0,29])
})

test('Eight bars count at the heard speed even with a tempo change, a renamed track and duplicate decks',()=>{
  const s=newCareer(),r=cutDemo(s).record
  const listen=new OnAirRecords(s)
  const deck={is_audible:true,volume:.65,recordId:r.id,get_title:'Revised sleeve',get_bpm:90}
  for(let i=0;i<=40;i++)listen.hear(i/4,true,[deck,deck])
  assert.equal(listen.chosen,'')
  deck.get_bpm=120
  for(let i=41;i<=73;i++)listen.hear(i/4,true,[deck])
  assert.equal(listen.chosen,'')
  listen.hear(18.5,true,[deck])
  assert.equal(listen.chosen,r.id)
})

test('The four worklet lanes reproduce the studio master and run without a mounted shelf',()=>{
  const rate=8000,song=quickSounds(boothEdit(library[28]))[2].song
  const id=originals+3,r={...song,id:cutId(song)}
  const sound=studioCut(id,r,rate),master=printTrack(r,0,rate)
  assert.equal(tracks[id],undefined)
  assert.equal(sound.frames,master.frames)
  assert.equal(sound.parts.length,4)
  assert.ok(sound.traces.every(x=>x.length===256*24&&x.some(v=>v>0)))
  let worst=0
  for(const [ch,target] of [master.left,master.right].entries()){
    for(let i=0;i<target.length;i++){
      let sum=0
      for(const part of sound.parts)sum+=part[2*i+ch]
      worst=Math.max(worst,Math.abs(target[i]-sum*sound.gain/32767))
    }
  }
  assert.ok(worst<.0004,'PCM deviation '+worst)
  const deck=new ClubDeck(0,48000)
  assert.ok(deck.load(sound))
  assert.equal(deck.view.tempo,song.bpm);assert.equal(deck.view.cut,id)
  assert.deepEqual(deck.view.hot,[0,32,64,96,128,160,192,224])
  const preview=studioCut(id,r,rate,{preview:true})
  assert.equal(preview.frames,Math.round(rate*24*60/r.bpm))
  assert.ok(preview.left.some(x=>Math.abs(x)>.05))
  assert.throws(()=>studioCut(id,{...r,bpm:92},rate))
  assert.throws(()=>printTrack(r,0,rate,false,{startBar:60,bars:6}))
})
