import test from 'node:test'
import assert from 'node:assert/strict'
import {newCareer,loadCareer,settle,line,streetReply,invite,available,helpers,collectLoop,unread} from '../public/career.js'
import {blocks,addresses,friends,landingFor,nearest,walker,advance} from '../public/city-map.js'
import {nextNeighbor} from '../public/city-sheet.js'
import {neighbors,introduction} from '../public/street-stories.js'
import {gigChat,visitNote} from '../public/night-out.js'
import {meet,readBonds,memories,keepsake,hasStep,learnStep,askMore} from '../public/street-friends.js'
import {canVisit,completeVisit,friendList} from '../public/visits.js'
import {exportSave,parseSave,installSave} from '../public/savefile.js'
import {regulars,dances} from '../public/regulars.js'
import {Audience} from '../public/audience.js'
import {bodyParts,pose} from '../public/motion.js'

const earned=s=>[s.rep,s.credits,s.fans,s.unlocked,[...s.shows],[...s.best],s.support,s.plan,s.trial,s.lastVisit]
const show={eligible:true,kind:'club',id:0,minutes:10,score:72,played:true}
const save=s=>parseSave(exportSave(s))
const keys=Object.keys(neighbors)

test('All 64 three-night paths recall both replies, store optional questions and survive real gig settlements and backups',()=>{
  const titles=new Set()
  assert.equal(keys.length,8)
  assert.deepEqual(new Set(keys),new Set(friends))
  for(const key of keys){
    const actor=neighbors[key]
    assert.equal(actor.scenes.length,3)
    assert.equal(actor.ends.length,2)
    assert.ok(helpers[key]&&regulars[key]&&dances[actor.move])
    actor.ends.forEach(end=>titles.add(end.title))
    for(let path=0;path<8;path++){
      let s=newCareer()
      for(let i=0;i<3;i++){
        const m=meet(s,key),scene=actor.scenes[i],choice=(path>>i)&1
        const before=earned(s),hearts=s.hearts[key]||0
        assert.ok(m.ready)
        assert.equal(m.index,i)
        assert.equal(m.prompt,i?scene.prompt[(path>>(i-1))&1]:scene.prompt)
        assert.equal(m.line,m.prompt)
        assert.equal(m.invite,i?actor.invites[i-1][(path>>(i-1))&1]:'')
        if(i)assert.notEqual(actor.invites[i-1][0],actor.invites[i-1][1])
        assert.equal(scene.replies.length,2)
        assert.notEqual(scene.replies[0].answer,scene.replies[1].answer)
        assert.notEqual(scene.replies[0].ask,scene.replies[1].ask)
        if(i)assert.notEqual(scene.prompt[0],scene.prompt[1])
        assert.equal(streetReply(s,key,i+1,choice),null)
        assert.equal(askMore(s,key,i),false)
        const known=canVisit(s,key),messages=s.messages.length
        const result=streetReply(s,key,i,choice)
        assert.equal(result.earned,hearts===5?0:1)
        const reply=scene.replies[choice]
        assert.equal(result.response,reply.response)
        assert.equal(streetReply(s,key,i,1-choice),null)
        assert.equal(meet(s,key).ready,false)
        assert.equal(meet(s,key).invite,'')
        assert.equal(meet(s,key).line,actor.back[i])
        assert.notEqual(meet(s,key).line,result.response)
        assert.equal(meet(s,key).follow.ask,reply.ask)
        if(i===0&&!known)assert.equal(s.messages.at(-1).body,actor.text)
        if(i===0&&known)assert.equal(s.messages.length,messages)
        if(i===2)assert.equal(s.messages.at(-1).body,actor.ends[choice].reply)
        assert.ok(canVisit(s,key))
        if(choice){
          assert.ok(askMore(s,key,i))
          assert.equal(meet(s,key).follow,null)
          assert.ok(!askMore(s,key,i))
        }
        assert.deepEqual(earned(s),before)
        s=save(s)
        const log=memories(s,key)
        assert.equal(log.length,i+1)
        assert.deepEqual(log.at(-1),{night:i+1,prompt:m.prompt,answer:reply.answer,
          response:reply.response,extra:choice?[reply.ask,reply.aside]:null})
        assert.equal(keepsake(s,key),i===2?actor.ends[choice]:null)
        assert.equal(meet(s,key).ready,false)
        assert.ok(settle(s,show))
        s=save(s)
      }
      assert.equal(s.night,4)
      assert.equal(meet(s,key).line,actor.ends[path>>2].after)
      assert.equal(streetReply(s,key,3,1),null)
      assert.ok(!meet(s,key).ready)
      assert.equal(memories(s,key).length,3)
    }
  }
  assert.equal(titles.size,16)
})

test('Every street exchange fits one short turn, with a different optional question for either reply',()=>{
  const short=(line,n)=>{
    assert.equal(typeof line,'string')
    assert.ok(line.trim()&&line.trim().split(/\s+/).length<=n,line)
  }
  for(const [key,actor] of Object.entries(neighbors)){
    short(actor.scenes[0].prompt,12)
    assert.equal(actor.back.length,actor.scenes.length)
    for(const greeting of actor.back)short(greeting,12)
    for(const [i,scene] of actor.scenes.entries()){
      for(const prompt of [scene.prompt].flat())short(prompt,16)
      for(const [choice,r] of scene.replies.entries()){
        short(r.answer,10);short(r.response,16);short(r.ask,10);short(r.aside,16)
        assert.ok(r.ask.endsWith('?'))
        const s=newCareer()
        for(let j=0;j<i;j++){streetReply(s,key,j,0);s.night++}
        const reply=streetReply(s,key,i,choice)
        assert.equal(reply.response,r.response)
        assert.equal(askMore(s,key,i),true)
        assert.deepEqual(memories(save(s),key).at(-1).extra,[r.ask,r.aside])
      }
    }
  }
})

test('People already in the phone do not reintroduce themselves or bury unanswered texts',()=>{
  const s=newCareer()
  const old=line(s,'nate','I can help with sound.','regular')
  const before=unread(s)
  for(const who of ['zig','nate']){
    const messages=structuredClone(s.messages)
    streetReply(s,who,0,1)
    assert.deepEqual(s.messages,messages)
    assert.equal(unread(s),before)
  }
  streetReply(s,'mila',0,0)
  assert.equal(unread(s),before+1)
  assert.equal(s.messages.at(-1).body,neighbors.mila.text)
  assert.ok(!old.seen&&old.selected==null)
})

test('After a flyer, casual questions rotate without editing the three saved chats or awarding more hearts',()=>{
  for(const who of keys)for(const ending of [0,1]){
    const s=newCareer(),lines=new Set(),questions=new Set()
    for(let i=0;i<3;i++){
      streetReply(s,who,i,ending)
      if(ending)askMore(s,who,i)
      s.night++
    }
    for(let n=0;n<3;n++,s.night++){
      const before=structuredClone(s),m=meet(s,who)
      assert.equal(m.status,'Hang out')
      assert.ok(!m.ready&&!m.invite&&m.line&&m.follow.ask&&m.follow.aside)
      assert.equal(askMore(s,who,2),false)
      assert.equal(streetReply(s,who,2,0),null)
      assert.deepEqual(meet(save(s),who).follow,m.follow)
      assert.deepEqual(s,before)
      questions.add(m.follow.ask)
      lines.add(m.line)
    }
    assert.equal(lines.size,3)
    assert.equal(questions.size,3)
  }
})

test('A street callback needs a real reaction from this friend at the last booking. The exact time stays in the log',()=>{
  const s=newCareer()
  for(let i=0;i<3;i++){
    streetReply(s,'nate',i,0)
    askMore(s,'nate',i)
    const floor={regulars:[{key:'nate',favorite:'swap',t:87}]}
    settle(s,{...show,floor})
    if(i<2)assert.equal(meet(s,'nate').line,neighbors.nate.scenes[i+1].prompt[0])
  }
  const loaded=save(s),m=meet(loaded,'nate')
  assert.match(m.line,/Velvet Room/)
  assert.match(m.follow.aside,/bass swap/)
  assert.doesNotMatch(m.line+m.follow.aside,/1:27/)
  assert.match(visitNote(loaded.history[0].friends[0]),/1:27/)
  assert.equal(gigChat(loaded,'zig'),null)
  const guest=loaded.history[0].friends[0]
  for(const kind of [undefined,'constructor','__proto__','unknown']){
    guest.kind=kind
    assert.equal(gigChat(loaded,'nate'),null)
  }
  guest.kind='swap'
  loaded.night++
  assert.equal(gigChat(loaded,'nate'),null)
  assert.doesNotMatch(meet(loaded,'nate').line,/Velvet Room/)
})

test('One introduction at a time reaches every neighbor without duplicates from any arrival order',()=>{
  assert.equal(introduction([]),null)
  for(let mask=1;mask<256;mask++){
    const met=keys.filter((_,i)=>mask&(1<<i))
    while(met.length<8){
      const next=introduction(met)
      assert.ok(met.includes(next.from))
      assert.ok(!met.includes(next.to)&&neighbors[next.to])
      assert.ok(next.line.length>8)
      met.push(next.to)
    }
    assert.equal(introduction(met),null)
  }
})

test('The phone puts personal invitations first without reading messages or adding notifications',()=>{
  const s=newCareer()
  assert.deepEqual(friendList(s),['zig'])
  streetReply(s,'nate',0,1)
  streetReply(s,'zig',0,0)
  settle(s,show)
  streetReply(s,'nate',1,0)
  streetReply(s,'ren',0,1)
  const before=JSON.stringify(s)
  const list=friendList(s)
  assert.equal(list[0],'zig')
  assert.equal(list[1],'nate')
  assert.ok(meet(s,list[0]).invite.includes('print'))
  assert.equal(meet(s,'nate').invite,'')
  assert.equal(JSON.stringify(s),before)
  assert.deepEqual(friendList(save(s)),list)
  streetReply(s,'zig',1,1)
  assert.equal(meet(s,'zig').invite,'')
  settle(s,show)
  assert.match(meet(save(s),'zig').invite,/zine/)
})

test('A casual conversation cannot farm rewards or change a promoter result. Home visits and support stay optional',()=>{
  const a=newCareer(),b=newCareer()
  for(const key of keys){
    assert.ok(streetReply(a,key,0,0))
    assert.equal(a.hearts[key],1)
    assert.ok(learnStep(a,key))
    assert.ok(!available(a,key))
    assert.ok(!invite(a,key))
    assert.ok(!streetReply(a,key,0,1))
    assert.ok(!streetReply(a,key,1,1))
  }
  assert.equal(settle(a,{...show,eligible:false}),null)
  assert.equal(settle(a,{...show,kind:'demo'}),null)
  assert.equal(settle(a,{...show,kind:'lesson'}),null)
  assert.equal(settle(a,{...show,kind:'arcade',played:false}),null)
  assert.ok(!meet(a,'ara').ready)
  assert.deepEqual(earned(a),earned(b))
  assert.equal(completeVisit(a,'ara'),1)
  assert.equal(completeVisit(a,'ren'),0)
  assert.ok(available(a,'ara'))
  assert.ok(invite(a,'ara'))
  assert.ok(invite(a,'ara'))
  assert.equal(a.support,'')
  const withFriends=settle(a,show),alone=settle(b,show)
  assert.equal(withFriends.cash,alone.cash)
  assert.equal(a.rep,b.rep)
  assert.deepEqual(a.best,b.best)
  assert.ok(meet(a,'ara').ready)
  a.hearts.ara=5
  assert.equal(streetReply(a,'ara',1,0).earned,0)
  assert.equal(a.hearts.ara,5)
  assert.ok(invite(a,'ara'))
  assert.equal(save(a).support,'ara')
  a.plan=3;a.hearts.zig=2
  assert.ok(!invite(a,'zig'))
  assert.equal(a.support,'ara')
})

test('Choices are bounded and sanitized. Old careers keep their contacts and start with empty chat logs',()=>{
  const old=newCareer()
  delete old.bonds;delete old.streetStep
  const migrated=loadCareer(old)
  assert.deepEqual(migrated.bonds,{})
  assert.equal(migrated.streetStep,'')
  assert.ok(canVisit(migrated,'zig'))
  assert.ok(!canVisit(migrated,'nate'))
  const ok={night:1,reply:0,aside:true,danced:false}
  for(const night of [0,-1,1.5,'1',8,NaN,Infinity])assert.deepEqual(readBonds({zig:[{...ok,night}]},7),{})
  for(const value of [null,{},'0',true,[],2,1.6,-1,undefined,NaN]){
    assert.deepEqual(readBonds({ara:[{...ok,reply:value}]},5),{})
    assert.equal(streetReply(migrated,'zig',0,value),null)
  }
  for(const bad of [null,'','constructor','__proto__','host0',[],{}]){
    assert.equal(meet(old,bad),null)
    assert.equal(streetReply(migrated,bad,0,0),null)
    assert.equal(learnStep(migrated,bad),false)
    assert.equal(askMore(migrated,bad,0),false)
    assert.deepEqual(memories(old,bad),[])
  }
  assert.deepEqual(readBonds({nobody:[ok],zig:[ok,ok,{...ok,night:3}],ara:'string'},5),{zig:[ok]})
  assert.deepEqual(readBonds({zig:[{...ok,aside:1,danced:'yes',dirty:'payload'}]},5),{zig:[{...ok,aside:false}]})
  assert.equal(loadCareer({...old,streetStep:'zig'}).streetStep,'')
  assert.equal(loadCareer({...old,streetStep:'zig',bonds:{zig:[ok]}}).streetStep,'')
  assert.equal(readBonds({zig:[1,2,3,4].map(night=>({...ok,night}))},4).zig.length,3)
})

test('Learned moves and the friend list persist beyond message rollover and a save import',()=>{
  const s=newCareer()
  assert.ok(!learnStep(s,'mila'))
  streetReply(s,'mila',0,1)
  learnStep(s,'mila')
  streetReply(s,'ellis',0,0)
  learnStep(s,'ellis')
  for(let i=0;i<105;i++)line(s,'host0','Check '+i)
  assert.equal(s.messages.length,100)
  assert.equal(s.messages.some(m=>m.from==='ellis'),false)
  const imported=newCareer()
  const bucket=new Map(),storage={getItem:k=>bucket.get(k),setItem:(k,v)=>bucket.set(k,v)}
  installSave(storage,imported,save(s))
  assert.ok(hasStep(imported,'mila')&&hasStep(imported,'ellis'))
  assert.equal(imported.streetStep,'ellis')
  assert.ok(canVisit(imported,'ellis')&&canVisit(imported,'mila'))
  assert.equal(completeVisit(imported,'ellis',4),2)
  assert.equal(completeVisit(imported,'mila',4),0)
  assert.equal(bucket.size,2)
  assert.deepEqual(parseSave([...bucket.values()][0]).bonds,{})
})

test('Street shortcuts reach all eight neighbors. City tape still works entirely without a conversation',()=>{
  const s=newCareer()
  for(const [i,b] of blocks.entries()){
    const list=addresses(i),people=list.filter(p=>p.kind==='person')
    assert.equal(people.length,2)
    assert.equal(list.filter(p=>p.kind!=='rail'&&p.kind!=='person').length,5)
    for(const pt of people){
      const p=walker(),goal=landingFor(pt)
      assert.ok(b.people.includes(pt.key))
      let arrived=false
      for(let j=0;j<120&&!arrived;j++)arrived=advance(p,1/60,{quick:true},goal)
      assert.ok(arrived)
      assert.equal(nearest(p,list),pt)
    }
  }
  for(const hard of [false,true]){
    let last=''
    for(let n=0;n<8;n++){
      const {p}=nextNeighbor(s.street,last,hard)
      assert.ok(collectLoop(s,p.key,hard))
      last=p.key
    }
    assert.equal(nextNeighbor(s.street,last,hard),undefined)
  }
  assert.deepEqual(s.bonds,{})
  assert.equal(s.street.parts,255)
  assert.equal(s.street.foil,255)
})

test('Every neighbor has a distinct, finite dance over the full 32-beat street session',()=>{
  const styles=new Set(),signatures=new Set()
  for(const actor of Object.values(neighbors)){
    styles.add(actor.move)
    const p=new Audience([{row:0,x:0}],1).people[0]
    Object.assign(p,{gesture:actor.gesture,phase:0,a:.9,old:actor.move,style:actor.move,weight:1,reaction:0,timing:0,half:false})
    const out=bodyParts(),path=[]
    for(let b=0;b<32;b+=.125){
      pose(out,p,{stance:.18,hip:.195,shoulder:.213},b,b/2)
      for(const hand of out.wrist){
        assert.ok(Number.isFinite(hand.length()))
        path.push(hand.x.toFixed(3),hand.y.toFixed(3))
      }
    }
    signatures.add(path.join('/'))
  }
  assert.equal(styles.size,8)
  assert.equal(signatures.size,8)
})
