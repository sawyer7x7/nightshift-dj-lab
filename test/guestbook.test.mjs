import {Technique} from '../public/trials.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {rooms} from '../public/engine.js'
import {Performance} from '../public/arcade.js'
import {newCareer,loadCareer,settle,guests,replyToStory} from '../public/career.js'
import {chapters,guestCue,storyPage,storyTarget,storyTip,chooseStory,rewindStory,
  pendingStory,pinCard,pinnedCard,keepsakes,pages,expectedProof} from '../public/guestbook.js'
import {choices} from '../public/floor-choices.js'
import {regulars} from '../public/regulars.js'

const full=(id,opts={})=>({id,eligible:true,score:93,kind:'live',metrics:[90,92,94,98],...opts})
const round=s=>loadCareer(JSON.parse(JSON.stringify(s)))
const ready=(i,score=92)=>{
  const s=newCareer()
  s.unlocked=i
  const g=settle(s,full(i,{score}))
  assert.ok(g.visit.invite)
  return s
}
function show(s,i,pattern='guide',visit=s.shows[i]){
  const g=new Performance(i,{pattern,visit})
  const prior=g.targets.map(x=>x.at)
  const cue=guestCue(s,i,'arcade',g)
  assert.ok(cue)
  assert.deepEqual(g.targets.map(v=>v.at),prior)
  for(const [n,c] of g.targets.entries()){
    const play=(c.at-.21)*60/g.bpm
    assert.ok(g.tap(c.id,play))
    const t=(c.at+.02)*60/g.bpm
    const signals=g.sample(t)
    if(cue.key==='lift')for(let j=1;j<=18;j++)cue.update(play+j*.004,.004,g.bpm,[],.83,true)
    cue.update(t,.1,g.bpm,signals.events,.82,true)
  }
  if(cue.key==='lift')for(let t=10;t<g.duration;t+=.1)cue.update(t,.1,g.bpm,[],.83,true)
  if(cue.key)assert.ok(cue.done,JSON.stringify({i,pattern,visit,key:cue.key,ids:g.targets.map(x=>x.id)}))
  const {score,metrics}=g.report()
  assert.equal(score,100)
  const v=settle(s,full(i,{kind:'arcade',played:g.played,score,metrics,storyCue:cue}))
  assert.ok(v.visit.next||v.visit.complete)
  return v
}

test('every story has a matching rehearsal, local character, two returns and a clear choice for each source',()=>{
  assert.equal(chapters.length,rooms.length)
  assert.equal(new Set(chapters.map(ch=>ch.person)).size,8)
  for(const [i,ch] of chapters.entries()){
    assert.equal(choices.find(c=>c.room===i).key,ch.person)
    assert.ok(regulars[ch.person])
    assert.equal(ch.choices.length,2)
    for(const [n,set] of ch.choices.entries()){
      assert.equal(set.length,2)
      assert.ok(!set[0].goal.key&&set[1].goal.key)
      for(const a of set)for(const m of ['guided','free','audio']){
        assert.ok(storyTarget(i,n,a.goal,m).length>5)
        assert.ok(storyTip(a.goal,m).length>8)
      }
    }
  }
})

test('all 32 endings pay only once per chapter and preserve the actual cue order windows, score and REP',()=>{
  for(let i=0;i<8;i++){
    let s=ready(i,38)
    assert.equal(s.shows[i],0)
    for(let k=0;k<4;k++){
      if(k)assert.ok(rewindStory(s,i))
      for(let j=0;j<2;j++){
        const pick=j?k%2:k>>1
        assert.ok(replyToStory(s,i,pick))
        assert.equal(replyToStory(s,i,pick),false)
        assert.ok(guests(s,i).includes(chapters[i].person))
        assert.equal(pendingStory(s,i),chapters[i].choices[j][pick])
        const rep=s.rep
        const out=show(s,i,['guide','club','rush'][(j+k+i)%3])
        assert.equal(out.score,100);assert.equal(s.rep,rep+100)
        assert.equal(out.visit.cash,k?0:j?pick?15:35:15)
        assert.equal(out.visit.fans,k?0:j?pick?24:8:5)
        assert.equal(storyPage(s,i).steps.length,j+1)
        assert.equal(pendingStory(s,i),null)
        s=round(s)
      }
      const p=storyPage(s,i)
      assert.equal(p.ends.length,k+1)
      assert.equal(p.ends.at(-1).code,k)
      assert.ok(pinCard(s,i,k))
      assert.deepEqual(pinnedCard(round(s)),{room:i,...p.ends.at(-1)})
      assert.ok(pinCard(s,i,k));assert.equal(pinnedCard(s),null)
      assert.match(s.feed.find(m=>m.from===chapters[i].person).body,new RegExp(rooms[i].name))
      assert.deepEqual(keepsakes(s),[i])
    }
  }
})

test('technical requests can be met in all three pad patterns on every rotation without changing cue count',()=>{
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){
    const seed=ready(i)
    if(j){replyToStory(seed,i,0);show(seed,i)}
    replyToStory(seed,i,1)
    for(const pattern of ['guide','club','rush'])for(let visit=0;visit<3;visit++){
      const s=round(seed),v=show(s,i,pattern,visit)
      assert.ok(v.visit.when!=null)
    }
  }
})

test('an acceptance survives practice, early stops, missed technique, other rooms and reload',()=>{
  const a=ready(2)
  assert.ok(replyToStory(a,2,1))
  const before=structuredClone(a.guestbook)
  for(const opts of [{kind:'lesson'},{kind:'demo'},{eligible:false},{kind:'arcade',played:false}]){
    assert.equal(settle(a,full(2,opts)),null)
    assert.deepEqual(a.guestbook,before)
  }
  settle(a,full(0))
  assert.deepEqual(storyPage(a,2),before.pages[2])
  const s=round(a)
  assert.equal(guestCue(s,2,'file'),null)
  const file=settle(s,full(2,{kind:'file'}))
  assert.ok(file.visit.wait)
  assert.equal(s.guestbook.pages[2].last,null)
  assert.ok(settle(s,full(2,{storyCue:{key:'release',done:true,when:3}})).visit.wait)
  const cue=guestCue(s,2,'live')
  cue.update(4,.14,125,[{kind:'blend'}],.8,true)
  const miss=settle(s,full(2,{storyCue:cue}))
  assert.ok(miss.visit.retry)
  assert.equal(miss.visit.cash,0)
  assert.ok(storyPage(s,2).last)
  const again=round(s)
  const tr=guestCue(again,2,'live')
  tr.update(8,.05,123,[{kind:'blend'}],.7,true)
  tr.update(17,.05,123,[{kind:'swap'}],.7,true)
  const won=settle(again,full(2,{storyCue:tr}))
  assert.ok(won.visit.next);assert.equal(won.visit.when,17)
  assert.equal(storyPage(again,2).last,null)
})

test('the second night needs a rebooking and failed attempts can change route or pause',()=>{
  const s=ready(0)
  replyToStory(s,0,0)
  const first=settle(s,full(0,{kind:'arcade',freestyle:true,played:true}))
  assert.equal(first.visit.next,true)
  assert.equal(expectedProof(0,0,s.guestbook.pages[0].steps[0]),'Timing 94')
  replyToStory(s,0,1)
  const attempt=settle(s,full(0,{score:40,storyCue:{key:'release',done:true,when:18}}))
  assert.ok(attempt.visit.retry)
  assert.equal(attempt.visit.cash,0)
  assert.equal(storyPage(s,0).ends.length,0)
  assert.ok(chooseStory(s,0,-1));assert.equal(pendingStory(s,0),null)
  assert.equal(settle(s,full(0)).visit,undefined)
  replyToStory(s,0,0)
  assert.ok(settle(s,full(0)).visit.complete)
  assert.deepEqual(keepsakes(s),[0])
})

test('migration invites old players without exposing locked rooms or trusting scripts, malformed stamps or pin targets',()=>{
  const s=ready(1)
  delete s.guestbook
  const migrated=round(s)
  assert.deepEqual(pages(migrated),[1])
  assert.ok(!pinnedCard(migrated))
  const p=storyPage(migrated,1)
  p.pick=99;p.steps=[{night:9,pick:1},null];p.ends=[{code:900,steps:[null,null]}]
  p.last={pick:'bad'};p.external='private'
  migrated.guestbook.pins[migrated.address]={room:1,code:900}
  migrated.guestbook.pages[7]=p
  const r=round(migrated)
  assert.deepEqual(pages(r),[1])
  assert.equal(pendingStory(r,1),null)
  assert.equal(pinnedCard(r),null)
  assert.equal(storyPage(r,1).steps.length,0)
  assert.equal(JSON.stringify(r.guestbook).includes('private'),false)
  assert.equal(chooseStory(r,7,0),null)
  assert.equal(chooseStory(r,'__proto__',0),null)
  assert.ok(!pinCard(r,1,900))
})
test('unobserved inputs pause requests and explain why without replacing a missing reading with a failed grade',()=>{
  const s=ready(2)
  s.trial='bass'
  replyToStory(s,2,1)
  const cue=guestCue(s,2,'live')
  const one={id:1,eq_low:.5},two={id:2}
  cue.observe([one],{})
  assert.match(cue.gap,/No two decks/)
  cue.observe([one,two],{})
  assert.match(cue.gap,/low EQ/)
  const before=structuredClone(s.guestbook)
  const out=settle(s,full(2,{storyCue:cue,trial:cue}))
  assert.equal(out.score,93)
  assert.equal(out.visit.wait,true)
  assert.match(out.visit.review,/low EQ/)
  assert.equal(s.trial,'bass')
  assert.deepEqual(s.guestbook,before)
  cue.observe([one,two],{tones:new Map([[2,{high:true}]])})
  assert.equal(cue.gap,'')
  const next=settle(s,full(2,{storyCue:cue,trial:cue}))
  assert.ok(next.visit.retry)
  assert.equal(s.trial,'')
  const stem=new Technique('layered','window')
  stem.observe([one,two],{})
  assert.match(stem.gap,/Stem controls/)
  stem.observe([{...one,stemReady:true,parts:{vocal:{value:.8}}},two],{observed:new Map([['2-drums',{}]])})
  assert.equal(stem.gap,'')
  const played=new Technique('bass','arcade')
  played.observe([],{})
  assert.equal(played.gap,'')
})

test('the on-screen target matches what a player can do in a particular mode',()=>{
  const a=chapters[0].choices[0][0].goal
  assert.equal(storyTarget(0,0,a,'guided'),'Hit 6 of 8 cues')
  assert.equal(storyTarget(0,0,a,'guided','rush'),'Hit 17 of 24 cues')
  assert.equal(storyTarget(0,0,a,'free'),'Timing 68+ / 100')
  assert.equal(storyTarget(0,0,a,'audio'),'Groove 68+ / 100')
  const b=chapters[1].choices[1][0].goal
  assert.equal(storyTarget(1,1,b,'guided','club'),'Match 12 in a row · Rebook at 65+')
  assert.equal(storyTarget(1,1,b,'free'),'Play across 6 of 8 phrases · Rebook at 65+')
})
