import {$,button,el,group,icon} from './ui.js'
import {tracks,crates,fmtTime,match} from './club-crate.js'
import {arrangements} from './club-cuts.js'
import {voices,bassSounds,drumSounds} from './studio-instruments.js'
import {printer,downloadRecord} from './club-live.js'
import {jacket} from './club-art.js'
import {nextTracks} from './club-suggest.js'
import {direction,energyBars} from './club-next.js'

export function selectBox(id,options,value){
  const node=el('select')
  node.id=id
  for(const [v,label] of options)node.add(new Option(label,v))
  node.value=value
  return node
}
export function labeled(name,input){
  const l=el('label','','cbField')
  l.append(el('span',name),input)
  return l
}
export function modal(id,title){
  const box=el('dialog','','cbDialog')
  box.id=id;box.setAttribute('aria-label',title)
  const close=button('×',()=>box.close(),'cbClose')
  close.setAttribute('aria-label','Close '+title)
  box.append(close);document.body.append(box)
  box.addEventListener('close',()=>box.remove(),{once:true})
  return box
}
const label=s=>s.same?'Same key':s.related?'Near key':s.factor!==1?'Tempo flip':s.close?'Close BPM':'Open cut'
export function openCrate({deck,from,tempo,selected,occupied=[],byEar=false,choose,status}){
  if($('clubCrate'))return
  const box=modal('clubCrate','Practice library')
  const reference=tracks[from]
  const bpm=tempo||reference?.bpm
  const suggested=nextTracks(from,bpm,[selected,...occupied])
  const head=group('cbTop',el('h2','Load deck '+(deck+1)),
    group('cbRef',el('small',reference?'Match to':'Library'),el('strong',reference?reference.title+(byEar?'  ·  ':'  ·  '+(+bpm.toFixed(1))+' BPM  /  ')+reference.code:crates.length+' crates')))
  const search=el('input');search.type='search';search.placeholder=byEar?'Track, sound or key':'Track, sound, key or BPM';search.setAttribute('aria-label','Search tracks, artists or instruments');search.id='clubSearch'
  const own=tracks.some(t=>t.personal)?[[crates.length,'My records']]:[]
  const genre=selectBox('clubGenre',[[-1,'All genres'],...own,...crates.map((c,i)=>[i,c.genre])],-1)
  genre.setAttribute('aria-label','Genre')
  const sort=selectBox('clubSort',[['match','Best match'],['bpm','BPM ↑'],['key','Key'],['energy','Energy ↓'],['name','Title']],reference?'match':'bpm')
  if(byEar)sort.querySelector('[value=bpm]').remove()
  sort.setAttribute('aria-label','Sort')
  const grid=group('cbTracks')
  const notice=el('span','','cbNotice')
  notice.setAttribute('role','status')
  const volume=el('input');volume.type='range';volume.min=0;volume.max=100;volume.value=$('volume').value
  volume.setAttribute('aria-label','Preview volume')
  let section='intro'
  const parts=group('cbHearFrom')
  parts.setAttribute('role','group');parts.setAttribute('aria-label','Preview from')
  for(const text of ['Intro','Hook']){
    const which=text.toLowerCase()
    const part=button(text,()=>{
      if(section===which)return
      section=which
      for(const item of parts.children)item.setAttribute('aria-pressed',String(item===part))
      if(previewButton){
        const node=previewButton,song=previewSong
        stop();hear(song,node)
      }
    })
    part.setAttribute('aria-pressed',String(which===section))
    parts.append(part)
  }
  const footer=group('cbLibraryFoot',parts,notice,labeled('Preview',volume))
  const filters=group('cbFilters',search,genre,sort)
  box.append(head,filters,grid,footer)
  let player=null,speaker=null,channel=null,pre=null,previewButton=null,previewSong=null,download=null
  const update=()=>{if(channel)channel.gain.value=(volume.value/100)**1.5}
  volume.oninput=update
  const stop=()=>{
    pre?.abort();pre=null
    if(player){player.onended=null;player.stop();player.disconnect();player=null}
    if(previewButton)previewButton.setAttribute('aria-pressed','false')
    previewButton=previewSong=null
  }
  const hear=async(song,node)=>{
    const same=node===previewButton
    stop()
    if(same){notice.textContent='Preview stopped.';return}
    previewButton=node;previewSong=song
    node.setAttribute('aria-pressed','true')
    const ctrl=pre=new AbortController()
    try{
      if(!speaker){
        speaker=new AudioContext()
        channel=speaker.createGain();channel.connect(speaker.destination);update()
      }
      await speaker.resume()
      if(ctrl.signal.aborted)return
      notice.textContent='Loading the '+section+' from '+song.title+'…'
      const sample=await printer(song.id,false,ctrl.signal,null,section)
      if(ctrl.signal.aborted)return
      const clip=speaker.createBuffer(2,sample.frames,sample.rate)
      clip.copyToChannel(sample.left,0);clip.copyToChannel(sample.right,1)
      player=speaker.createBufferSource();player.buffer=clip;player.connect(channel)
      player.onended=()=>{stop();notice.textContent='Preview finished.'}
      player.start()
      const info=arrangements[song.ref]?.label||song.artist
      notice.textContent=song.title+'   /   '+info+(+volume.value?'':'   ·   Preview muted')
    }catch(e){if(!ctrl.signal.aborted){stop();notice.textContent=e.message}}
  }
  const save=async(song,node)=>{
    if(download){notice.textContent='One WAV at a time. Wait for the current render.';return}
    const ctrl=download=new AbortController()
    node.disabled=true
    try{
      notice.textContent='Rendering '+song.title+' for VirtualDJ…'
      await downloadRecord(song.id,ctrl.signal,v=>{node.textContent=Math.round(v*100)+'%'})
      if(!ctrl.signal.aborted)notice.textContent=song.title+'   ·   WAV ready with eight cue markers.'
    }catch(e){if(!ctrl.signal.aborted)notice.textContent=e.message}
    finally{node.disabled=false;node.textContent='WAV';download=null}
  }
  const items=tracks.map(song=>{
    const a=arrangements[song.ref],edit=song.personal
    const ids=a?[a.bass,a.comp,a.feature?.name,a.band.hand,a.band.snare,a.band.hat,a.voice,a.solo,song.keys,song.lead]
      :[edit?.voice,edit?.bass]
    const sounds=[a?.label,drumSounds[edit?.drum],...ids,...ids.map(id=>voices[id]||bassSounds[id])]
    if(song.instrumental)sounds.push('instrumental solo')
    if(ids.includes('tines'))sounds.push('rhodes electric piano')
    if(ids.includes('sax'))sounds.push('saxophone')
    if(ids.includes('softVibes'))sounds.push('vibraphone')
    if(song.genre==='Drum & bass')sounds.push('dnb drum and bass')
    if(ids.some(id=>/^(vowel|sung|choir|chop|whisper|\w+Vox|voice)/.test(id)))sounds.push('vocal')
    return {song,fit:reference?match(reference,song,bpm):null,sounds:sounds.join(' ')}
  })
  function draw(){
    stop()
    const query=search.value.trim().toLowerCase()
    const filtered=items.filter(({song:s,sounds})=>(+genre.value===-1||s.group===+genre.value)&&
      [s.title,s.genre,s.artist,s.key,s.code,byEar?'':s.bpm,s.ref,sounds].join(' ').toLowerCase().includes(query))
    const picks=!query&&+genre.value===-1&&sort.value==='match'?suggested:[]
    const priority=song=>picks.findIndex(p=>p.song.id===song.id)
    const cost=({song,fit})=>priority(song)!==-1?priority(song)-3:song.id===from?10000:fit?.cost||0
    filtered.sort((a,b)=>sort.value==='match'?cost(a)-cost(b):sort.value==='name'?a.song.title.localeCompare(b.song.title):
      sort.value==='energy'?b.song.energy-a.song.energy:sort.value==='key'?parseInt(a.song.code)-parseInt(b.song.code):a.song.bpm-b.song.bpm)
    if(!download)notice.textContent=filtered.length+' of '+items.length+' tracks'
    grid.replaceChildren()
    if(picks.length)grid.append(group('cbNextHead',icon('vinyl'),el('strong','Next up'),el('small','After '+reference.title)))
    for(const {song:s,fit} of filtered){
      const next=picks[priority(s)]
      const preview=button('',()=>hear(s,preview),'cbAudition')
      preview.append(jacket(s))
      preview.setAttribute('aria-pressed','false')
      preview.title='Preview '+s.title+' · '+(arrangements[s.ref]?.label||'My records')+' · Only you can hear it'
      preview.setAttribute('aria-label','Preview '+s.title)
      const load=button(s.id===selected?'Reload':'Load',()=>{
        const blocked=status?.()
        if(blocked){notice.textContent=blocked;return}
        choose(s.id);box.close()
      },'cbLoad')
      load.dataset.track=s.id;load.setAttribute('aria-label','Load '+s.title+' on deck '+(deck+1))
      const wav=button('WAV',()=>save(s,wav),'cbWaveDownload')
      wav.title='Save a stereo WAV for VirtualDJ';wav.setAttribute('aria-label','Download '+s.title+' as WAV')
      const fitText=next?direction(next.energy):s.id===from?'Reference':fit?label(fit):s.genre
      const pct=fit?(fit.shift>=0?'+':'')+(fit.shift*100).toFixed(1)+'%':''
      const badge=group('cbFit',el('b',fitText),el('small',fit&&!byEar?(fit.factor===1?'':fit.factor===2?'2× ':'½× ')+pct:''))
      badge.classList.toggle('cbCompatible',!!fit?.close&&fit.related&&s.id!==from)
      const energy=energyBars(s)
      const row=group('cbTrack',preview,group('cbArtist',el('strong',s.title),el('small',s.artist+'  ·  '+s.genre)),
        group('cbSongGrid',el('b',byEar?'':s.bpm+' BPM'),el('small',s.code+' / '+s.key)),group('cbSongLen',energy,el('small',fmtTime(s.seconds))),badge,wav,load)
      row.style.setProperty('--pick',s.color)
      row.classList.toggle('cbLoaded',s.id===selected)
      if(next){
        row.classList.add('cbSuggested')
        row.dataset.next=s.id
        badge.title=label(fit)+' · '+direction(next.energy)+' energy'
      }
      grid.append(row)
      if(next===picks.at(-1)&&next)grid.append(el('div','Library','cbAllHead'))
    }
    if(!filtered.length)grid.append(el('p','No matches. Try a shorter title or choose All genres.'))
    grid.scrollTop=0
  }
  search.oninput=genre.onchange=sort.onchange=draw
  box.addEventListener('close',()=>{stop();download?.abort();speaker?.close()},{once:true})
  draw();box.showModal();search.focus({preventScroll:true})
}
