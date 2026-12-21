import {playedRoom,printCount} from './side-stages.js'
import {dollars} from './money.js'
import {recordById,recordStage} from './label.js'
import {recordCover} from './record-art.js'
import {syllabus} from './lessons.js'
import {byMentor} from './workshops.js'
import {atGig} from './album.js'
import {venueScene} from './flyers.js'
import {gigPlan} from './gig-plan.js'
import {favoriteOf,signalNames} from './fans.js'
import {exportSave,parseSave,installSave,previousSave,maxSaveBytes} from './savefile.js'
import {canVisit,friendList} from './visits.js'
import {friendPhone,friendsPage} from './friend-phone.js'
import {meet} from './street-friends.js'
import {goalCard,goalSection} from './phone-goals.js'
import {tonight} from './night-out.js'
import {regulars} from './regulars.js'
import {el,button,group,icon,$} from './ui.js'
import {helpers,gear,respond,readContact,contacts,conversations,challenges,publish,draftText} from './career.js'
import {rooms,stamp} from './engine.js'
import {cues} from './audience.js'
import {portrait} from './portrait.js'
import {chapters,keepsakes,pendingStory,storyPage} from './guestbook.js'
import {hex,palettes} from './look.js'
const small=(s,cls='')=>el('small',s,cls)
function avatar(who,s){
  return portrait(who,s.look.artist,who==='me'?'#d6fc56':contacts[who].color)
}
function targetLine(c,arcade=$('source').value==='arcade'){
  if(c.index==null)return c.line
  const metrics=!arcade?['energy arc','flow','groove','changes']:$('pattern').value==='free'?
    ['arc','phrases','timing','variety']:['timing','streak','cue matches','variety']
  return c.target+'+ for '+metrics[c.index]
}
function commitments(s,arcade,skip){
  const out=group('tasks')
  out.append(el('h3','Optional challenges'))
  for(const [key,goal] of Object.entries(s.promises)){
    const c=challenges[goal]
    const line=targetLine(c,arcade)
    const task=group('taskRow',avatar(key,s),group('details',el('b',contacts[key].name),el('p',line),small('+'+dollars(c.cash)+'  /  +'+c.fans+' fans')))
    if(skip)task.append(button('Pass',()=>skip(key)))
    out.append(task)
  }
  if(!Object.keys(s.promises).length)out.append(el('p','Reply to a text to take on a challenge.'))
  return out
}
function stats(s,host){
  const hearts=s.hearts[host]||0
  return small('♥'.repeat(hearts)+'♡'.repeat(5-hearts),'hearts')
}
export function lifeUI({s,guestbook,record,route,save,tour,book,journal,album,mentors,learn,goHome,refresh,warn,visit,street,onRestore}){
  let threadKey='',page='texts',writing='',postKind='clip',caption='',photo=''
  const view=$('phoneView'),tabs=$('apps')
  function phoneHeader(){
    $('phoneName').textContent=s.name
    $('phoneStatus').textContent='Night '+s.night+'  /  '+s.fans+' fans  /  '+dollars(s.credits)
  }
  function shell(key){
    page=key;threadKey='';phoneHeader();tabs.replaceChildren();view.replaceChildren();view.scrollTop=0
    for(const [id,i,title] of [['texts','message','Texts'],['feed','feed','Pulse'],['goals','goal','Goals'],['history','history','Gigs']]){
      const b=button(title,e=>{
        showPage(id)
        if(e.detail===0)(view.querySelector('button:not(:disabled),summary')||tabs.querySelector('.on'))?.focus({preventScroll:true})
      },page===id?'on':'')
      if(page===id)b.setAttribute('aria-current','page')
      b.prepend(icon(i));tabs.append(b)
    }
  }
  function openBook(i){
    const picked=Number.isInteger(i)
    const label=picked?chapters[i].title+' · '+(pendingStory(s,i)?'Up next':storyPage(s,i).steps.length===2?'Postcard':'Reply'):'Guestbook · '+keepsakes(s).length+' / 8 postcards'
    const node=button(label+' ↗',()=>guestbook(picked?i:null),'bookPeople')
    if(picked)node.dataset.chapter=i
    return node
  }
  function friends(){
    shell('texts')
    friendsPage({view,s,people:friendList(s),open:key=>openFriend(key,false,true),
      street:key=>{$('phone').close();street(key)},back:()=>{
      texts()
      $('friendList')?.focus({preventScroll:true})
    }})
  }
  function texts(){
    shell('texts')
    const heading=group('palHeading',el('h2','Messages'))
    const people=friendList(s)
    if(people.length){
      const inviting=people.filter(key=>meet(s,key).invite).length
      const link=button('Friends',friends,'palSwitch')
      link.id='friendList'
      link.prepend(icon('heart'))
      if(inviting){
        link.append(el('span',inviting))
        link.setAttribute('aria-label','Friends · '+inviting+' to catch up with')
      }
      heading.append(link)
    }
    view.append(heading)
    const pick=tonight(s)
    if(pick){
      const plan=button('',()=>{$('phone').close();street(pick.key,'tonight')},'nightCard')
      plan.id='phoneTonight';plan.style.setProperty('--nightColor',pick.color)
      plan.append(avatar(pick.key,s),group('details',small('Tonight · '+pick.name),el('b',pick.title),el('span',pick.place)),el('i','›'))
      view.append(plan)
    }
    const threads=[...new Set([...s.messages.map(m=>m.from).reverse(),...Object.keys(s.bonds),...people])]
    const incoming=s.messages.filter(m=>!m.seen&&!m.mine)
    const waiting=new Set(incoming.map(m=>m.from))
    // Put unread threads first and keep recency order within each group.
    threads.sort((a,b)=>Number(waiting.has(b))-Number(waiting.has(a)))
    const extra=el('details','','moreMessages')
    const hidden=new Set(threads.slice(3))
    const left=incoming.filter(m=>hidden.has(m.from)).length
    const rest=el('summary','More conversations · '+(threads.length-3))
    if(left)rest.append(el('b',left+' unread'))
    extra.append(rest)
    for(const [index,key] of threads.entries()){
      const h=contacts[key],items=s.messages.filter(m=>m.from===key)
      const last=items.at(-1),unread=items.filter(m=>!m.seen&&!m.mine).length,pending=items.some(m=>m.reply&&m.selected==null)
      const open=button('',()=>thread(key),'thread')
      const chat=s.bonds[key]&&meet(s,key).ready
      const when=small(unread?unread+' new':pending?'Reply':chat?'Catch up':'↗',unread||chat?'new':'')
      const top=group('threadTop',el('strong',h.name),when)
      open.append(avatar(key,s),group('details',top,small(h.role),el('p',last?.body||'Find me in the city.')))
      if(index<3)view.append(open)
      else extra.append(open)
    }
    if(threads.length>3)view.append(extra)
    if(!pick)view.append(openBook())
  }
  function recordLink(r){
    const b=button('',()=>{$('phone').close();record(r.id)},'pressLink')
    b.append(recordCover(r,192),group('details',el('b',r.title),small(recordStage(r)+' ↗')))
    return b
  }
  function thread(key){
    shell('texts');threadKey=key;readContact(s,key);save()
    const who=contacts[key],list=group('texts')
    const back=button('‹',texts,'return')
    back.setAttribute('aria-label','All messages')
    const header=group('contactTop',back,avatar(key,s),group('details',el('b',who.name),small(who.role)),stats(s,key))
    view.append(header,list)
    let last=0
    for(const item of s.messages.filter(m=>m.from===key)){
      if(item.at!==last){list.append(small('Night '+item.at,'date'));last=item.at}
      list.append(el('div',item.body,item.mine?'reply bubble':'bubble'))
      const track=item.record&&recordById(s,item.record)
      if(track)list.append(recordLink(track))
      if(item.selected==null&&item.reply&&!s.promises[key]){
        for(const [i,[label,,goal]] of conversations[item.reply].entries()){
          const c=challenges[goal],a=button(label,()=>{
            if(respond(s,item.id,i)){save();thread(key)}
          },'replyOption')
          a.append(small(targetLine(c)+' · +'+dollars(c.cash)+' / +'+c.fans+' fans'))
          list.append(a)
        }
      }
    }
    if(s.promises[key]){
      const c=challenges[s.promises[key]]
      list.append(group('promise',small('Next booking'),el('p',targetLine(c)+'  ·  +'+dollars(c.cash)+' / +'+c.fans+' fans')))
    }else if(!list.querySelector('.replyOption'))list.append(small('No reply needed','date'))
    if(canVisit(s,key)){
      const info=meet(s,key)
      const link=button('',()=>openFriend(key),'palLink')
      link.id='friendOpen'
      link.append(icon('heart'),group('details',el('b','Hang out with '+who.name),
        small(info.ending?'Our flyer · '+info.ending.title:info.invite?'Catch up':'Meet in town or invite over')),el('i','›'))
      list.append(link)
    }
    view.scrollTop=view.scrollHeight
  }
  function openFriend(key,flyer=false,fromList=false){
    if(!canVisit(s,key))return
    shell('texts');threadKey=key
    if(!fromList){readContact(s,key);save()}
    if(!$('phone').open)$('phone').showModal()
    const leave=fn=>(...args)=>{$('phone').close();fn(...args)}
    const i=chapters.findIndex(ch=>ch.person===key),extras=[]
    const visits=s.together[key]||0
    extras.push(el('p',helpers[key].label+'  ·  '+visits+(visits===1?' visit':' visits')+'  ·  '+helpers[key].note,'intro'))
    if(storyPage(s,i))extras.push(openBook(i))
    if(byMentor[key])extras.push(button('Workshop · '+byMentor[key].name+' ↗',()=>leave(mentors)(byMentor[key].id),'classLink'))
    const message=()=>thread(key)
    friendPhone({view,key,s,back:fromList?friends:message,message:fromList?message:null,
      visit:leave(visit),street:leave(street),save,extras},flyer)
  }
  function feed(){
    shell('feed')
    view.append(el('h2','Pulse'),el('p','Your local scene · fictional posts visible only in this game.','intro'),button('Photo roll · '+s.roll.length+' ↗',()=>album(feed),'openRoll'))
    for(const d of s.drafts){
      const b=button('Post a recap ↗',()=>{writing=d.id;postKind='clip';caption='';photo=atGig(s,d)[0]?.id||'';compose()},'postDraft')
      b.prepend(small('Night '+d.at+'  /  '+playedRoom(rooms,d).name))
      view.append(b)
    }
    for(const entry of s.feed){
      const key=entry.from,author=key==='me'?s.name:contacts[key].name
      const line=group('author',avatar(key,s),group('details',el('strong',author),small('Night '+entry.at)))
      const article=group('post',line,el('p',entry.body))
      const track=entry.record&&recordById(s,entry.record)
      if(track)article.append(recordLink(track))
      if(entry.moment){
        const {kind,t}=entry.moment
        const skill=({vocal:'stems',melody:'stems',mashup:'stems',swap:'bass',blend:'drift',transition:'phase',drums:'phase',return:'release',break:'release'})[kind]||'phrase'
        const lesson=syllabus.find(l=>l.id===skill)
        const image=el('canvas');image.setAttribute('aria-hidden','true')
        image.width=332;image.height=226;venueScene(image.getContext('2d'),332,226,entry.room,entry.sideKey)
        const ticket=group('floorTicket',image,group('momentCaption',small('FROM THE FLOOR  /  '+stamp(t)),el('strong',cues[kind]),small(playedRoom(rooms,entry).name)))
        article.append(ticket,button('Practice · '+lesson.name+' ↗',()=>{$('phone').close();learn(skill)},'classLink'))
      }
      if(key==='me'){
        const card=group('clipArt',el('b',author),small('LIVE  /  NIGHT '+entry.at))
        if(Number.isInteger(entry.room)&&rooms[entry.room]){
          const picture=s.roll.find(f=>f.id===entry.photo)
          const scene=el(picture?'img':'canvas')
          if(picture){scene.src=picture.image;scene.alt='Stage photo from '+playedRoom(rooms,entry).name}
          else{scene.width=520;scene.height=276;venueScene(scene.getContext('2d'),520,276,entry.room,entry.sideKey)}
          card.classList.add('recapScene');card.prepend(scene)
          card.lastChild.textContent=playedRoom(rooms,entry).name+'  /  NIGHT '+entry.at
        }
        const [a,b]=palettes[s.look.stage.palette][1]
        card.style.setProperty('--a',hex(a));card.style.setProperty('--b',hex(b));article.append(card)
      }
      const tally=()=>{like.textContent=(entry.liked?'♥ ':'♡ ')+(entry.likes+(entry.liked?1:0));like.setAttribute('aria-pressed',String(!!entry.liked))}
      const like=button('',()=>{entry.liked=!entry.liked;tally();save()},'like');tally()
      article.append(like)
      if(entry.reply)article.append(group('comment',el('b',contacts[entry.by].name+' '),document.createTextNode(entry.reply)))
      view.append(article)
    }
  }
  function compose(){
    shell('feed')
    const d=s.drafts.find(v=>v.id===writing)
    if(!d){feed();return}
    const picks=group('pick')
    for(const [key,title] of [['clip','Clip'],['thanks','Thanks'],['gear','Setup']]){
      const b=button(title,()=>{postKind=key;compose()},key===postKind?'active':'')
      picks.append(b)
    }
    const edit=el('textarea');edit.setAttribute('aria-label','Post caption');edit.maxLength=180;edit.rows=4
    edit.placeholder=draftText(d,postKind);edit.value=caption
    edit.oninput=()=>{caption=edit.value}
    const pitch=postKind==='thanks'?'Grow closer to '+rooms[d.room].host+' and pick up a few fans.':postKind==='gear'?'A gear feature pays $15 plus followers.':'A highlight reaches the most new fans.'
    const choices=atGig(s,d)
    const images=group('postFrames')
    if(choices.length){
      images.append(button('Venue art',()=>{photo='';compose()},!photo?'selected':''))
      for(const f of choices){
        const b=button('',()=>{photo=f.id;compose()},photo===f.id?'selected':'')
        const img=el('img');img.alt='Take '+(choices.indexOf(f)+1);img.src=f.image;b.append(img);images.append(b)
      }
    }
    const send=button('Post to Pulse',()=>{
      const info=publish(s,d.id,postKind,caption,photo)
      if(info){save();feed();view.prepend(el('p','Posted · +'+info.fans+' fans'+(info.cash?' · +$15':''),'success'))}
    },'primary')
    view.append(button('‹ Pulse',feed,'textOnly'),el('h2',playedRoom(rooms,d).name),small('Night '+d.at+' / '+d.score+' points'),picks,images,edit,el('p',pitch),send,el('p','This post stays inside Nightshift. Keep photos in your roll to show them here.','intro'))
  }
  function goals(){
    shell('goals')
    view.append(goalCard(s,{tour,route,book:id=>{$('phone').close();book(id)}}))
    const count=Object.keys(s.promises).length
    if(count){
      const tasks=commitments(s,$('source').value==='arcade')
      if(count===1){
        tasks.firstChild.textContent='Optional challenge'
        view.append(tasks)
      }else view.append(goalSection('goal','Challenges',count+' optional',...tasks.querySelectorAll('.taskRow')))
    }
    const collection=goalSection('vinyl','Collections',printCount(s),openBook())
    if(tour)collection.append(button('Tour book · '+printCount(s)+' ↗',tour,'tourLink'))
    collection.append(button('Workshops · '+s.study.signed.length+' / 8 slipmats ↗',()=>{$('phone').close();mentors()},'classLink'),
      button('My tours · '+s.series.tapes.filter(Boolean).length+' / 4 cassettes ↗',route,'routeInvite'))
    const known=friendList(s).length
    const people=goalSection('heart','People & crowd',known+(known===1?' friend':' friends'),
      button('Visit friends ↗',friends,'goalFriends'),el('p','At two hearts, a friend can help under Plan gig.','intro'))
    if(s.hearts.ren)people.append(small('Ren battles · '+s.duels.wins+' won / '+s.duels.losses+' lost'))
    const crowd=Object.entries(s.crowdBook).sort(([,a],[,b])=>b.recalls-a.recalls||b.visits-a.visits)
    if(crowd.length){
      people.append(el('h3','Faces in the crowd'))
      for(const [key,m] of crowd){
        const fav=favoriteOf(m),move=fav?signalNames[fav]:'Still listening'
        people.append(group('ledgerRow',avatar(key,s),group('details',el('b',contacts[key].name+' · '+move),
          small(m.visits+' visits · '+m.vinyl.length+' familiar tracks · '+m.recalls+' times recognized'))))
      }
      people.append(el('p','The game remembers track IDs to spot familiar music.','intro'))
    }
    const venues=goalSection('stage','Venues',(s.unlocked+1)+' / '+rooms.length+' open')
    rooms.forEach((room,i)=>{
      const status=i>s.unlocked?'Locked':s.shows[i]>=3?'Resident':s.shows[i]?s.shows[i]+' / 3 wins':'Open'
      venues.append(group('ledgerRow',el('b','0'+(i+1)+'  '+room.name),small(status)))
    })
    venues.append(el('p','Three wins at a venue add $60 per gig there. Four hearts with its promoter add $25.','intro'))
    view.append(collection,people,venues)
  }
  function history(){
    shell('history');view.append(el('h2','Gig history'))
    if(journal)view.append(button('Mix journal  ·  '+s.journal.length+' takes ↗',journal,'journalLink'))
    if(!s.history.length)view.append(el('p','Completed career bookings will appear here.'))
    for(const g of s.history){
      const summary=group('historyEntry',small('Night '+g.night+' / '+g.kind+(g.minutes?' · '+g.minutes+' min':'')),
        group('ledgerRow',el('strong',playedRoom(rooms,g).name),el('b',g.score+' pts')),
        el('p',(g.passed?'Rebooked':'Try again')+' · +'+dollars(g.cash)+' · +'+g.fans+' fans'),
        small('Floor movement '+g.moving+'%'))
      if(g.best)summary.append(el('p',stamp(g.best.t)+' · '+g.best.lead+' led the '+cues[g.best.kind].toLowerCase()+'.'))
      for(const perk of g.perks||[])summary.append(small(perk))
      if(g.friends?.length)summary.append(small('Front row · '+g.friends.map(p=>contacts[p.key].name).join(' + '),'guestNames'))
      view.append(summary)
    }
  }
  function saves(){
    shell('saves')
    const describe=v=>v.name+'   /   Night '+v.night+'   /   '+rooms[v.unlocked].name+'   /   '+v.rep+' REP   /   '+dollars(v.credits)
    const note=el('p','','success')
    note.setAttribute('role','status')
    const exportButton=button('Download save',()=>{
      const a=el('a')
      const url=URL.createObjectURL(new Blob([exportSave(s)],{type:'application/json'}))
      a.href=url;a.download='Nightshift-Career-Night-'+s.night+'.json';a.click()
      setTimeout(()=>URL.revokeObjectURL(url),2200)
      note.textContent='Check your browser’s downloads for the JSON file.'
    },'primary')
    const area=group('saveDetails')
    function preview(incoming){
      area.replaceChildren(el('h3','Load this career?'),el('p',describe(incoming)),el('p','This replaces your current local career. You can return to it here with Previous career.','intro'))
      const commit=button('Load career',()=>{
        try{installSave(localStorage,s,incoming)}
        catch{note.textContent='Could not save the new career in this browser. Your active career is unchanged.';return}
        $('phone').close();onRestore();warn('Career loaded · '+s.name+' / Night '+s.night)
      },'primary')
      area.append(commit,button('Cancel',()=>area.replaceChildren()))
    }
    const file=el('input');file.hidden=true;file.type='file';file.accept='.json,application/json'
    file.onchange=async()=>{
      area.replaceChildren();note.textContent=''
      const f=file.files[0];if(!f)return
      try{
        if(f.size>maxSaveBytes)throw Error('Choose a Nightshift career file under 1 MB.')
        preview(parseSave(await f.text()))
      }catch(e){note.textContent=e.message}
      file.value=''
    }
    view.append(el('h2','Career saves'),el('p',describe(s)),el('p','Progress saves automatically in this browser. Download a copy to move your career to another browser or back it up.','intro'),exportButton,
      group('importActions',file,button('Choose save file',()=>file.click())),note,area)
    const prior=previousSave()
    if(prior)view.querySelector('.importActions').append(button('Previous career',()=>preview(prior)))
    view.append(el('p','The file includes your artist, equipment, looks, texts, Pulse posts, practice notes and gig history. It leaves out music, hardware settings and playback volume.','intro'))
  }
  $('saves').onclick=saves
  function showPage(id){({texts,feed,history,goals,friends})[id]()}
  const openPhone=(id='texts')=>{showPage(id);$('phone').showModal()}
  $('phoneLink').onclick=()=>openPhone()
  $('phone').onclose=refresh
  function showPlans(room){gigPlan({s,room,save,refresh,commitments})}
  return {openPhone,openFriend,showPlans,refreshBook(){
    if(!$('phone').open)return
    if(threadKey)thread(threadKey)
    else if(['texts','goals'].includes(page))showPage(page)
  }}
}
