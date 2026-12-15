import {recordById,recordStage} from './label.js'
import {recordCover} from './record-art.js'
import {syllabus} from './lessons.js'
import {byMentor} from './workshops.js'
import {atGig} from './album.js'
import {venueScene} from './flyers.js'
import {lengthPay} from './logbook.js'
import {favoriteOf,signalNames} from './fans.js'
import {trials,trialTip,supportsTrial} from './trials.js'
import {exportSave,parseSave,installSave,previousSave,maxSaveBytes} from './savefile.js'
import {canVisit} from './visits.js'
import {regulars} from './regulars.js'
import {el,button,group,icon,$} from './ui.js'
import {helpers,skipChallenge,available,invite,rivalScore,gear,respond,readContact,contacts,conversations,plans,canPlan,challenges,fee,publish,draftText,rank,objective} from './career.js'
import {rooms,stamp} from './engine.js'
import {cues} from './audience.js'
import {portrait} from './portrait.js'
import {chapters,keepsakes,pendingStory,storyPage} from './guestbook.js'
import {hex,palettes} from './look.js'
const small=(s,cls='')=>el('small',s,cls)
function avatar(who,s){
  return portrait(who,s.look.artist,who==='me'?'#d6fc56':contacts[who].color)
}
function targetLine(c){
  if(c.index==null)return c.line
  return c.target+'+ for '+['energy arc','flow','groove','changes'][c.index]+' in a live or recorded set, '+
    ['arc','phrases','timing','variety'][c.index]+' in Freestyle, or '+['timing','streak','cue matches','variety'][c.index]+' in guided play'
}
function commitments(s,arcade,skip){
  const out=group('tasks')
  out.append(el('h3','Optional challenges'))
  for(const [key,goal] of Object.entries(s.promises)){
    const c=challenges[goal]
    const line=arcade&&c.index!=null?'Get '+c.target+'+ for '+($('pattern').value==='free'?['arc','phrases','timing','variety']:['timing','streak','cue matches','variety'])[c.index]:c.line
    const task=group('taskRow',avatar(key,s),group('details',el('b',contacts[key].name),el('p',line),small('+'+c.cash+' CR  /  +'+c.fans+' fans')))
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
export function lifeUI({s,guestbook,record,route,save,tour,journal,album,mentors,learn,goHome,refresh,warn,visit,onRestore}){
  let threadKey='',page='texts',writing='',postKind='clip',caption='',photo=''
  const view=$('phoneView'),tabs=$('apps')
  function phoneHeader(){
    $('phoneName').textContent=s.name
    $('phoneStatus').textContent='Night '+s.night+'  /  '+s.fans+' fans  /  '+s.credits+' CR'
  }
  function shell(key){
    page=key;threadKey='';phoneHeader();tabs.replaceChildren();view.replaceChildren();view.scrollTop=0
    for(const [id,i,title] of [['texts','message','Texts'],['feed','feed','Pulse'],['goals','goal','Goals'],['history','history','Gigs']]){
      const b=button(title,()=>showPage(id),page===id?'on':'');b.prepend(icon(i));tabs.append(b)
    }
  }
  function openBook(i){
    const picked=Number.isInteger(i)
    const label=picked?chapters[i].title+' · '+(pendingStory(s,i)?'Up next':storyPage(s,i).steps.length===2?'Postcard':'Reply'):'Guestbook · '+keepsakes(s).length+' / 8 postcards'
    const node=button(label+' ↗',()=>guestbook(picked?i:null),'bookPeople')
    if(picked)node.dataset.chapter=i
    return node
  }
  function texts(){
    shell('texts')
    view.append(el('h2','Messages'),el('p','In-game conversations · replies can change the next gig.','intro'))
    view.append(openBook())
    for(const key of new Set([...s.messages].reverse().map(m=>m.from))){
      const h=contacts[key],items=s.messages.filter(m=>m.from===key)
      const last=items.at(-1),unread=items.filter(m=>!m.seen&&!m.mine).length,pending=items.some(m=>m.reply&&m.selected==null)
      const open=button('',()=>thread(key),'thread')
      const when=small(unread?unread+' new':pending?'Reply':'↗',unread?'new':'')
      const top=group('threadTop',el('strong',h.name),when)
      open.append(avatar(key,s),group('details',top,small(h.role),el('p',last.body)))
      view.append(open)
    }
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
          a.append(small(targetLine(c)+' · +'+c.cash+' CR / +'+c.fans+' fans'))
          list.append(a)
        }
      }
    }
    if(s.promises[key]){
      const c=challenges[s.promises[key]]
      list.append(group('promise',small('Next booking'),el('p',targetLine(c)+'  ·  +'+c.cash+' CR / +'+c.fans+' fans')))
    }else if(!list.querySelector('.replyOption'))list.append(small('No reply needed','date'))
    const i=chapters.findIndex(ch=>ch.person===key)
    if(storyPage(s,i))list.append(openBook(i))
    if(byMentor[key])list.append(button('Workshop · '+byMentor[key].name+' ↗',()=>{$('phone').close();mentors(byMentor[key].id)},'classLink'))
    if(canVisit(s,key)){
      const invite=button('Invite over ↗',()=>{$('phone').close();visit(key)},'visitLink')
      list.append(invite,small(s.lastVisit===s.night?'You’ve hung out tonight. Practice is still open.':'Talk or try a 32-second mix in your room.'))
    }
    view.scrollTop=view.scrollHeight
  }
  function feed(){
    shell('feed')
    view.append(el('h2','Pulse'),el('p','Your local scene · fictional posts visible only in this game.','intro'),button('Photo roll · '+s.roll.length+' ↗',()=>album(feed),'openRoll'))
    for(const d of s.drafts){
      const b=button('Post a recap ↗',()=>{writing=d.id;postKind='clip';caption='';photo=atGig(s,d)[0]?.id||'';compose()},'postDraft')
      b.prepend(small('Night '+d.at+'  /  '+rooms[d.room].name))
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
        image.width=332;image.height=226;venueScene(image.getContext('2d'),332,226,entry.room)
        const ticket=group('floorTicket',image,group('momentCaption',small('FROM THE FLOOR  /  '+stamp(t)),el('strong',cues[kind]),small(rooms[entry.room].name)))
        article.append(ticket,button('Practice · '+lesson.name+' ↗',()=>{$('phone').close();learn(skill)},'classLink'))
      }
      if(key==='me'){
        const card=group('clipArt',el('b',author),small('LIVE  /  NIGHT '+entry.at))
        if(Number.isInteger(entry.room)&&rooms[entry.room]){
          const picture=s.roll.find(f=>f.id===entry.photo)
          const scene=el(picture?'img':'canvas')
          if(picture){scene.src=picture.image;scene.alt='Stage photo from '+rooms[entry.room].name}
          else{scene.width=520;scene.height=276;venueScene(scene.getContext('2d'),520,276,entry.room)}
          card.classList.add('recapScene');card.prepend(scene)
          card.lastChild.textContent=rooms[entry.room].name+'  /  NIGHT '+entry.at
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
    const pitch=postKind==='thanks'?'Grow closer to '+rooms[d.room].host+' and pick up a few fans.':postKind==='gear'?'A gear feature pays 15 CR plus followers.':'A highlight reaches the most new fans.'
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
      if(info){save();feed();view.prepend(el('p','Posted · +'+info.fans+' fans'+(info.cash?' · +15 CR':''),'success'))}
    },'primary')
    view.append(button('‹ Pulse',feed,'textOnly'),el('h2',rooms[d.room].name),small('Night '+d.at+' / '+d.score+' points'),picks,images,edit,el('p',pitch),send,el('p','This post stays inside Nightshift. Keep photos in your roll to show them here.','intro'))
  }
  function goals(){
    shell('goals')
    view.append(el('h2',rank(s)),small(s.rep+' REP / '+s.shows.reduce((a,b)=>a+b,0)+' rebookings'),el('p',objective(s)),commitments(s,$('source').value==='arcade'))
    view.append(openBook())
    if(tour)view.append(button('Tour book · '+s.shows.filter(n=>n>0).length+' / 8 posters ↗',tour,'tourLink'))
    view.append(button('Workshops · '+s.study.signed.length+' / 8 slipmats ↗',()=>{$('phone').close();mentors()},'classLink'))
    view.append(button('My tours · '+s.series.tapes.filter(Boolean).length+' / 4 cassettes ↗',route,'routeInvite'))
    view.append(el('h3','People you know'))
    const friends=Object.keys(helpers).filter(k=>s.messages.some(m=>m.from===k))
    for(const key of friends){
      const invite=button('Invite over',()=>{$('phone').close();visit(key)},'visitLink')
      const n=s.together[key]||0
      view.append(group('ledgerRow',group('details',el('b',contacts[key].name),small(helpers[key].label+(n?' · '+n+' visits':''))),stats(s,key),invite))
    }
    view.append(el('p','Hang out for hearts once a night. With two hearts, invite a friend to help under Plan gig.','intro'))
    if(s.hearts.ren)view.append(small('Ren battles · '+s.duels.wins+' won / '+s.duels.losses+' lost'))
    const book=Object.entries(s.crowdBook).sort(([,a],[,b])=>b.recalls-a.recalls||b.visits-a.visits)
    if(book.length){
      view.append(el('h3','Faces in the crowd'))
      for(const [key,m] of book){
        const fav=favoriteOf(m),move=fav?signalNames[fav]:'Still listening'
        view.append(group('ledgerRow',avatar(key,s),group('details',el('b',contacts[key].name+' · '+move),
          small(m.visits+' visits · '+m.vinyl.length+' familiar tracks · '+m.recalls+' times recognized'))))
      }
      view.append(el('p','Recognitions come from actual in-game reactions. Only comparison IDs for music are kept in the save.','intro'))
    }
    view.append(el('h3','The circuit'))
    rooms.forEach((room,i)=>{
      const status=i>s.unlocked?'Locked':s.shows[i]>=3?'Resident':s.shows[i]?s.shows[i]+' / 3 wins':'Open'
      view.append(group('ledgerRow',el('b','0'+(i+1)+'  '+room.name),small(status)))
    })
    view.append(el('p','Three rebookings in a room add 60 CR to its base fee. Four hearts with the promoter add another 25 CR.','intro'))
  }
  function history(){
    shell('history');view.append(el('h2','Gig history'))
    if(journal)view.append(button('Mix journal  ·  '+s.journal.length+' takes ↗',journal,'journalLink'))
    if(!s.history.length)view.append(el('p','Completed career bookings will appear here.'))
    for(const g of s.history){
      const summary=group('historyEntry',small('Night '+g.night+' / '+g.kind+(g.minutes?' · '+g.minutes+' min':'')),
        group('ledgerRow',el('strong',rooms[g.id].name),el('b',g.score+' pts')),
        el('p',(g.passed?'Rebooked':'Try again')+' · +'+g.cash+' CR · +'+g.fans+' fans'),
        small('Floor movement '+g.moving+'%'))
      if(g.best)summary.append(el('p',stamp(g.best.t)+' · '+g.best.lead+' led the '+cues[g.best.kind].toLowerCase()+'.'))
      for(const perk of g.perks||[])summary.append(small(perk))
      view.append(summary)
    }
  }
  function saves(){
    shell('saves')
    const describe=v=>v.name+'   /   Night '+v.night+'   /   '+rooms[v.unlocked].name+'   /   '+v.rep+' REP   /   '+v.credits+' CR'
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
  function showPage(id){({texts,feed,history,goals})[id]()}
  const openPhone=(id='texts')=>{showPage(id);$('phone').showModal()}
  $('phoneLink').onclick=()=>openPhone()
  $('phone').onclose=refresh
  function showPlans(room){
    const arcade=$('source').value==='arcade'
    const long=lengthPay(+$('length').value,$('source').value)
    $('planBrief').textContent=rooms[room].name+' · '+fee(s,room)+' CR base fee'+(long?' + '+long+' CR for the full slot':'')+' · You have '+s.credits+' CR. A missed rebooking pays 65%. Plans settle after a completed gig.'
    const src=$('source').value,trial=$('trial')
    trial.replaceChildren(new Option('None · choose your own mix',''))
    for(const [key,v] of Object.entries(trials)){
      if(supportsTrial(key,src))trial.add(new Option(v.name,key))
    }
    trial.value=supportsTrial(s.trial,src)?s.trial:''
    const hint=()=>$('trialTip').textContent=trial.value?trialTip(trial.value,src):'Try a technique for a bonus. Passing or missing it has no penalty.'
    trial.onchange=()=>{s.trial=trial.value;hint();save();refresh()}
    hint()
    const list=$('planList');list.replaceChildren()
    for(const [i,p] of plans.entries()){
      const b=button('',()=>{if(canPlan(s,i)){s.plan=i;save();showPlans(room);refresh()}},'planChoice')
      b.setAttribute('aria-pressed',String(i===s.plan))
      b.disabled=!canPlan(s,i)
      b.append(el('b',(i===s.plan?'✓  ':'')+p.title+(i===5?' / Beat '+rivalScore(s,room):'')),small(s.support===p.need?'Your guest is already helping you. Pick someone else below to try this plan.':p.desc))
      list.append(b)
    }
    const members=group('teamGrid')
    list.append(el('h3','Bring a friend'),el('p','Optional · Invite one person for support. Two hearts unlock an invitation. No cost.'),members)
    for(const key of Object.keys(helpers).filter(k=>s.messages.some(m=>m.from===k))){
      const p=helpers[key],chosen=s.support===key
      const b=button('',()=>{if(invite(s,key)){save();showPlans(room);refresh()}},'planChoice helperPick')
      b.setAttribute('aria-pressed',String(chosen))
      b.disabled=!chosen&&!available(s,key)
      b.append(avatar(key,s),group('details',el('b',(chosen?'✓  ':'')+contacts[key].name),small(p.label),stats(s,key),small(p.note)))
      members.append(b)
    }
    $('commitments').replaceChildren(commitments(s,arcade,key=>{skipChallenge(s,key);save();showPlans(room)}))
    if(!$('plans').open)$('plans').showModal()
  }
  return {openPhone,showPlans,refreshBook(){
    if(!$('phone').open)return
    if(threadKey)thread(threadKey)
    else if(['texts','goals'].includes(page))showPage(page)
  }}
}
