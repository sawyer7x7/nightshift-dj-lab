import {dollars} from './money.js'
import {el,button,group} from './ui.js'
import {blurb,caption,choose,sleeveTools} from './record-matrix.js'
import {freshSong} from './draft-tools.js'
import {planVideo} from './video-plan.js'
import {routes,recordBrief,recordStage,bookRelease,removeRecord,recordById,replaceSleeve} from './label.js'
import {makeTrack,demoError,cutId,trackFile,keyText,cueText,musicAdvice,showTime} from './composition.js'
import {rooms} from './engine.js'
import {line} from './career.js'
import {recordCover,drawCover} from './record-art.js'
import {includesPart,packMB} from './record-files.js'
import {printOptions} from './single-print.js'
import {reserved} from './calendar.js'
import {currentStop} from './series.js'

const named=(b,id)=>{b.id=id;return b}
const places=(s,name,at,fn)=>choose(name,rooms.slice(0,s.unlocked+1).map((r,i)=>[i,r.name]),at,k=>fn(+k),'rdVenue')
function editCover(s,record,save,redraw,mark){
  const box=el('dialog','','rdRevise'),design={...record}
  box.setAttribute('aria-label','Edit demo sleeve')
  const art=recordCover(design,660)
  const title=el('input');title.maxLength=28;title.value=design.title;title.id='rdRename'
  const label=el('label','','rdName');label.append(caption('Track name'),title)
  const done=named(button('Update sleeve',()=>{
    if(!replaceSleeve(s,record.id,design))return
    box.close();save();redraw();mark('Sleeve updated. Your music is unchanged.')
  },'primary'),'rdUpdate')
  function update(){
    drawCover(art.getContext('2d'),660,660,design)
    art.setAttribute('aria-label',design.title+' record sleeve')
    done.disabled=!!demoError(design)
  }
  const choices=sleeveTools(design,design.artist,update)
  title.oninput=()=>{design.title=title.value;choices.render();update()}
  title.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();done.click()}}
  box.append(group('rdReviseBody',art,group('rdReviseInputs',label,choices.area)),
    group('rdShelfActions',button('Cancel',()=>box.close()),done))
  box.onclose=()=>box.remove()
  document.getElementById('recordsDesk').append(box)
  box.showModal();title.select()
}
export function shelf({s,record:r,mix,save,openRecord,mark,go,chooseDraft,redraw}){
  if(!r)return group('rdPage rdEmpty',caption('Your shelf'),
    el('strong','No demos yet'),blurb('Pick a track and choose Save to shelf.'),
    button('Start a track ↗',()=>chooseDraft(),'primary'))
  const links=choose('My records',s.label.items.map(v=>[v.id,v.title+' · '+v.artist]),r.id,openRecord,'rdPick')
  const pin=s.label.walls[s.address]===r.id
  const frame=named(button(pin?'Framed here ✓':'Frame here',()=>{
    if(pin)delete s.label.walls[s.address]
    else s.label.walls[s.address]=r.id
    save();redraw();mark(pin?'Sleeve taken down.':'Look for the cover on your wall when you get home.')
  }),'rdPin')
  frame.setAttribute('aria-pressed',String(pin))
  const led=named(button(r.led?'LEDs ✓':'Use LEDs',()=>{
    r.led=!r.led;save();redraw();mark(r.led?'The sleeve appears for four bars in every sixteen. Custom video or photo cues take priority.':'Your usual LED show will run throughout this track.')
  }),'rdLed')
  led.title='Show the sleeve on stage while this record is playing'
  led.setAttribute('aria-pressed',String(r.led))
  const controls=group('rdShelfHead',links,led,frame)
  const body=group('rdPage rdShelf',controls)
  if(s.label.items.length>1){
    const covers=group('rdFlip')
    for(const song of s.label.items){
      const b=button('',()=>openRecord(song.id))
      b.dataset.recordId=song.id;b.title=song.title+' · '+song.bpm+' BPM'
      b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(r===song))
      b.append(recordCover(song,160))
      covers.append(b)
    }
    body.append(covers)
    requestAnimationFrame(()=>{
      const selected=covers.querySelector('[aria-pressed="true"]')
      if(selected)covers.scrollLeft=selected.offsetLeft-(covers.clientWidth-selected.clientWidth)*.5
    })
  }
  const note=group('rdStory',caption(recordStage(r)),el('strong',recordBrief(r)))
  body.append(note)
  const roomsLeft=Array.from({length:s.unlocked+1},(_,i)=>i).filter(i=>!r.spins.includes(i))
  const firstVenue=reserved(s)?.room??currentStop(s)??s.unlocked
  let venue=r.route&&!r.issue?r.venue:r.issue&&roomsLeft.length?roomsLeft.at(-1):firstVenue
  const actions=group('rdShelfActions')
  const confirm=group('rdConfirm')
  let route=r.route
  if(r.first&&!r.issue){
    const offers=group('rdDeals')
    const select=()=>{
      for(const btn of offers.children)btn.setAttribute('aria-pressed',String(btn.dataset.offer===route))
      commit.disabled=!route||route===r.route&&venue===r.venue
    }
    for(const [id,v] of Object.entries(routes)){
      const b=button('',()=>{route=id;select()})
      b.dataset.offer=id
      b.append(el('b',v.name+' · '+(id==='diy'?'Zig':'Bea')),blurb(v.pitch),
        el('small','Party +'+dollars(v.release)+' · +'+v.fans+' fans'),
        el('small','Next two rooms +'+dollars(v.second)+' and +'+v.extra+' fans each'))
      offers.append(b)
    }
    const commit=named(button(r.route?'Move party':'Plan release',()=>{
      if(!bookRelease(s,r.id,route,venue))return
      const who=routes[route].from
      const item=line(s,who,'Let’s launch “'+r.title+'” at '+rooms[venue].name+' on '+routes[route].name+'.')
      item.mine=true;item.seen=true;item.record=r.id
      line(s,who,'I’ll bring the first copies. Get the host to book you again and we’ll make it official.').record=r.id
      save();redraw();mark('Party set for '+rooms[venue].name+'. You can play it on any career night there.')
    },'primary'),'rdCommit')
    body.append(offers,group('rdShelfHead',places(s,'Release venue',venue,n=>{venue=n;select()}),commit))
    select()
  }else{
    if(r.first){
      const launch=routes[r.route]
      body.append(group('rdStamps',...[0,1,2].map(i=>{
        const room=rooms[r.spins[i]]
        return group('rdStamp'+(room?' on':''),caption((i+1)+'/3'),el('b',room?room.name:'Different venue'))
      })),blurb(launch.name+' · Released on night '+r.issue+(r.spins.length<3?' · +'+dollars(launch.second)+' and +'+launch.extra+' fans per new room.':' · Gold stamp earned.')))
    }
    body.append(places(s,'Play at',venue,n=>{venue=n;hint()}))
  }
  const reminder=blurb(''),sourceHint=blurb('')
  const slot=choose('Input',[['club','Desktop decks'],['arcade','Arcade pads'],['window','VirtualDJ window'],['live','Live input']],reserved(s)?.partner?'arcade':'club',hint,'rdSource')
  function hint(){
    const held=reserved(s),stop=currentStop(s),source=slot.querySelector('select').value
    const booked=held&&(held.room!==venue||held.partner&&source==='club')?'A solo gig here releases '+held.name+' at '+rooms[held.room].name+'. Check Calendar first.':
      stop!=null&&stop!==venue?'Next tour stop is '+rooms[stop].name+'. Check Calendar before you play.':''
    sourceHint.textContent=source==='club'?'Deck A gets your edit. Deck B gets a match. Play yours for 8 bars.':
      source==='arcade'?'Play a short 32-bar version on the pads.':
      'Export the WAV. Keep '+r.id+' in the deck title and send live audio and deck data for 8 bars.'
    reminder.textContent=booked
    reminder.hidden=!booked
  }
  body.querySelector('#rdVenue').addEventListener('change',hint);hint()
  if(navigator.userAgent.includes('Electron/'))slot.querySelector('option[value="window"]').disabled=true
  const launch=()=>{
    if(r.first&&!r.issue&&(!r.route||r.venue!==venue||r.route!==route)){
      mark('Plan the release first to make this night the party. You can still play this demo from the gig menu.');return
    }
    go(r.id,venue,true,slot.querySelector('select').value)
  }
  const show=named(button(r.route&&!r.issue?'Party gig ↗':'Career gig ↗',launch,'primary'),'rdCareer')
  const practice=button('Free play',()=>go(r.id,venue,false,slot.querySelector('select').value))
  body.append(reminder,group('rdLaunch',slot,practice,show),sourceHint)
  function ask(label,explain,fn){
    confirm.replaceChildren(blurb(explain),button('Cancel',()=>confirm.replaceChildren()),button(label,fn,'confirmDo'))
    confirm.scrollIntoView({block:'nearest'})
  }
  const selectTake=button(s.label.selected===r.id?'Selected ✓':'Select',()=>{
    s.label.selected=r.id;save();redraw();mark('Selected in the gig menu.')
  })
  selectTake.disabled=s.label.selected===r.id
  const remix=named(button('Remix',()=>{
    const copy=()=>{
      s.label.draft=makeTrack({...r,title:r.title.slice(0,19)+' Remix'})
      if(s.label.videos?.[r.id])s.label.videos.draft=planVideo(s.label.videos[r.id])
      else delete s.label.videos.draft
      save()
      chooseDraft('Remix in progress. Change the music before cutting a new demo.')
    }
    const draft=s.label.draft
    if(cutId(draft)===r.id&&['title','shape','palette'].every(k=>draft[k]===r[k])&&!s.label.videos.draft)copy()
    else ask('Use as draft','Replace your current draft and video edits with this song? Saved demos stay on the shelf.',copy)
  }),'rdRemix')
  const remove=named(button('Remove',()=>ask('Remove record','Remove “'+r.title+'” and its release history? Save the WAV first. Your current draft stays.',()=>{
    removeRecord(s,r.id);save();openRecord(s.label.items[0]?.id||'')
  }),'rdRemove'),'rdRemove')
  const edit=named(button((r.trained?'✓ ':'')+'Mix room ↗',()=>mix(r.id)),'rdPair')
  const fresh=named(button('New track',()=>{
    const start=()=>{
      s.label.draft=freshSong(s.label.draft,s.label.items)
      delete s.label.videos.draft
      save();chooseDraft('New draft. Your saved records stay on the shelf.')
    }
    const draft=s.label.draft,saved=recordById(s,cutId(draft))
    if(saved&&['title','palette','shape'].every(k=>draft[k]===saved[k])&&!s.label.videos.draft)start()
    else ask('Replace draft','Replace the current draft and its video edits? Saved records will stay on the shelf.',start)
  }),'rdNew')
  actions.append(edit)
  if(!selectTake.disabled)actions.append(selectTake)
  if(!r.issue)actions.append(named(button('Edit sleeve',()=>editCover(s,r,save,redraw,mark)),'rdEditCover'))
  actions.append(remix,fresh,remove)
  body.append(actions,confirm)
  return body
}

export function deliver(blob,name){
  const url=URL.createObjectURL(blob),a=el('a')
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function exportPage({song:r,startPrint,stopPrint,mark,printing,packing}){
  const duration=256*60/r.bpm
  const output=choose('Version',printOptions.map((k,i)=>[i,k]),0,()=>{},'rdPrintKind')
  const present=i=>includesPart(r,i)
  for(const [i,item] of Array.from(output.querySelector('select').options).entries()){
    if(!present(i)){item.disabled=true;item.textContent+=' · empty'}
  }
  const render=button(printing&&!packing?'Printing…':'Save WAV ↓',()=>startPrint(r,+output.querySelector('select').value),'primary')
  render.id='rdBounce';render.disabled=printing||!present(0)
  const title=caption('VirtualDJ / '+showTime(duration,true)+' · '+(duration*44100*4/1e6).toFixed(1)+' MB each')
  const description=blurb('64 bars, with cues every eight. Stems share timing and gain. Studio ZIP includes every available mix, a sleeve, cue sheet, editable song and two 40-bar exercise WAVs.')
  const saveNotes=button('Cue sheet ↓',()=>{
    deliver(new Blob([cueText(r)],{type:'text/plain;charset=utf-8'}),trackFile(r)+'.txt');mark('Saved your section times and mix notes.')
  })
  const saveCover=button('Sleeve PNG ↓',()=>{
    recordCover(r,1800).toBlob(blob=>{
      if(blob)deliver(blob,trackFile(r,'Cover')+'.png')
      else mark('Unable to create that sleeve.')
    },'image/png')
  })
  const error=demoError(r)
  const pack=named(button(packing?'Cancel ZIP':'Studio ZIP · ~'+packMB(r)+' MB ↓',()=>packing?stopPrint():startPrint(r,-1)),'rdPack')
  pack.disabled=!!(printing&&!packing||!packing&&error)
  pack.title=packing?'Stop creating the ZIP':error||'Package this record and its Mix room exercise as a single ZIP file'
  return group('rdPage',title,description,group('rdShelfHead',output,render),
    group('rdShelfActions rdDelivery',saveNotes,saveCover,pack),
    group('rdStory',caption('Load on a spare deck'),el('strong',r.bpm+' BPM · '+keyText(r.key)),
      blurb('Check the first kick and the grid by ear. Save to shelf and keep '+cutId(r)+' in the track title for career spins. Enable the deck feed to recognize the title.')),
    blurb(error||musicAdvice(r).slice(0,2).join(' ')))
}
