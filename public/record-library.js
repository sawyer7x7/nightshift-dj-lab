import {button,el,group} from './ui.js'
import {tracks,crates,originals} from './club-crate.js'
import {jacket} from './club-art.js'
import {boothEdit} from './record-source.js'
import {genres,wheel} from './composition.js'
import {recordCover} from './record-art.js'
import {chooseGroove,previewSection} from './draft-tools.js'
import {cuttingRoom} from './single-audio.js'

// Audition in isolation. Browsing, searching and cancelling never write a
// draft, create a shelf entry, or change the pair loaded in the booth.
export function chooseTrack({dialog,s,starters=false,gain,use}){
  const box=el('dialog','','rdIncoming rdLibrary')
  box.setAttribute('aria-label','Choose a track')
  const title=el('h3','Choose a track'),close=button('×',()=>box.close(),'rdClose')
  close.setAttribute('aria-label','Cancel track selection')
  const search=el('input');search.type='search';search.id='rdFind'
  search.placeholder='Track, artist, BPM or key'
  search.setAttribute('aria-label',search.placeholder)
  const filter=el('select');filter.id='rdFilter';filter.setAttribute('aria-label','Genre')
  filter.append(new Option('Booth tracks · '+originals,'all'))
  crates.forEach((c,i)=>filter.append(new Option(c.genre,i)))
  filter.append(new Option('Studio starters · '+genres.length,'studio'))
  if(starters)filter.value='studio'
  const list=group('rdCatalog'),tip=el('small','','rdLibraryTip')
  tip.setAttribute('role','status')
  let chosen=null,current=null
  const player=cuttingRoom(()=>chosen,gain,()=>{},message=>{stop();tip.textContent=message})
  function stop(){
    player.stop()
    if(current){
      current.textContent='▶';current.setAttribute('aria-pressed','false')
    }
    chosen=current=null
    tip.textContent='▶ Listen first · Pick a title to edit a 64-bar copy.'
  }
  const library=tracks.slice(0,originals).map(t=>({
    song:boothEdit(t),group:String(t.group),label:t.title,artist:t.artist,genre:t.genre,
    image:()=>jacket(t)
  }))
  genres.forEach((g,i)=>{
    const song=chooseGroove(s.label.draft,i)
    library.push({song,group:'studio',label:g.name,artist:'Studio starter',genre:g.name,
      image:()=>recordCover({...song,artist:s.name},160)})
  })
  function render(){
    stop();list.replaceChildren();list.scrollTop=0
    const term=search.value.trim().toLowerCase()
    for(const {group:type,song,label,artist,genre,image} of library){
      if(filter.value==='all'?type==='studio':filter.value!==type)continue
      const tempo=song.bpm+' BPM · '+wheel[song.key]+'A'
      if(![label,artist,tempo,genre,song.origin].join(' ').toLowerCase().includes(term))continue
      const hear=button('▶',()=>{
        const repeat=current===hear
        stop()
        if(repeat)return
        chosen=song;current=hear
        hear.textContent='■';hear.setAttribute('aria-pressed','true')
        tip.textContent=gain()?label+' · '+genre+' · 8-bar preview':'Sound muted · Raise Sound in Records.'
        player.play('section',previewSection(song))
      },'rdListen')
      hear.setAttribute('aria-label','Preview '+label);hear.setAttribute('aria-pressed','false')
      const select=button('',()=>{
        player.close();box.close();use(song)
      },'rdTake')
      if(song.origin)select.dataset.original=song.origin
      else select.dataset.starter=song.genre
      select.title='Edit '+label+' · '+artist+' · '+genre
      select.append(image(),group('rdTakeName',el('b',label),el('span',artist),el('small',tempo)))
      list.append(group('rdCut',select,hear))
    }
    if(!list.childElementCount)list.append(el('p','No matches. Try a title, BPM or key.','rdNote'))
  }
  search.oninput=render;filter.onchange=()=>{search.value='';render()}
  box.append(group('rdLibTop',title,close),group('rdLibFilters',search,filter),tip,list)
  box.onclose=()=>{player.close();box.remove()}
  box.addEventListener('keydown',e=>e.stopPropagation())
  dialog.append(box);render();box.showModal()
}
