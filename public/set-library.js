import {el,group,button} from './ui.js'
import {fullTitle,labelCuts,originals,token,leafOf,maxCuts,harmonic,harmonyNames} from './set-model.js'
import {matchRate} from './prep-plan.js'
import {countLabel,onClock} from './set-route.js'
import {action,input,messageBox,choose} from './set-tools.js'

export function recordBrowser(s,plan,library,add,openList){
  const box=messageBox('Library','Add records')
  const pool=[...library.tracks,...labelCuts(s),...originals()],limit=maxCuts-plan.tracks.length
  const kept=new Set(),last=plan.tracks.at(-1)
  const close=action('Back','×',()=>box.close())
  close.setAttribute('aria-label','Back to set')
  const search=input('Search','',100,'search')
  search.placeholder='Title, artist, key or BPM'
  search.setAttribute('aria-label','Filter titles, artists, key or BPM')
  const tabs=choose('Shelf',[[0,'All records'],[1,'My playlist · '+library.tracks.length],[2,'My Records · '+s.label.items.length],[3,'Practice crate']],library.tracks.length?1:0)
  tabs.setAttribute('aria-label','Record source')
  const order=choose('Sort',[[0,'List order'],[1,'Closest BPM'],[2,'Energy ↑'],[3,'Title']],0)
  order.setAttribute('aria-label','Sort order')
  order.options[1].disabled=!last?.bpm
  const head=group('setBar',el('h2','Add records'),close),matches=el('small')
  const results=group('setLibraryList'),hint=el('p'),footer=group('setBar')
  const next=action('LibraryMore','Next',()=>{page++;render()})
  const prev=action('LibraryPrev','Previous',()=>{page--;render()})
  let page=0
  const submit=action('AddChoice','Add tracks',()=>{
    const chosen=pool.filter(t=>kept.has(t)).map(t=>({...t}))
    if(!chosen.length||chosen.length>limit)return
    box.close();add(chosen)
  },'primary')
  const all=action('AddAll','Select shown',()=>{
    for(const b of results.children)if(b.getAttribute('aria-pressed')!=='true'&&!b.disabled&&kept.size<limit)b.click()
  })
  const clear=action('Deselect','Deselect',()=>{kept.clear();render()})
  const playlist=action('ReadList','Import playlist',()=>{box.close();openList()})
  const already=new Set(plan.tracks.map(t=>token(t)||t.path||leafOf(t)||fullTitle(t)))
  function changed(){
    submit.disabled=!kept.size
    submit.textContent=kept.size?'Add '+countLabel(kept.size):'Choose tracks'
    clear.disabled=!kept.size
    all.disabled=kept.size>=limit
    for(const b of results.children)b.disabled=kept.size>=limit&&b.getAttribute('aria-pressed')!=='true'
    hint.textContent=kept.size>=limit?'The set is full. Remove a track to make room.':
      (library.skipped?library.skipped+' missing or remote files skipped. ':'')+'Tracks enter in source order. '+(limit-kept.size)+' open slots.'
  }
  function render(){
    const needle=search.value.trim().toLowerCase()
    const list=pool.filter((t,i)=>{
      if(+tabs.value&&+tabs.value!==(i<library.tracks.length?1:t.pair?3:2))return false
      return [fullTitle(t),t.key,t.bpm||''].join(' ').toLowerCase().includes(needle)
    })
    const cost=t=>t.bpm?Math.abs(Math.log(matchRate(last.bpm,t.bpm).rate)):4
    if(order.value==='1'&&last?.bpm)list.sort((a,b)=>cost(a)-cost(b))
    if(order.value==='2')list.sort((a,b)=>(a.energy||11)-(b.energy||11))
    if(order.value==='3')list.sort((a,b)=>a.title.localeCompare(b.title))
    const start=page*40
    prev.disabled=!start;next.disabled=start+40>=list.length
    matches.textContent=list.length?(start+1)+'–'+Math.min(start+40,list.length)+' of '+list.length:'No matches'
    results.replaceChildren()
    for(const t of list.slice(start,start+40)){
      const b=button('',()=>{
        if(kept.has(t))kept.delete(t)
        else if(kept.size<limit)kept.add(t)
        b.setAttribute('aria-pressed',String(kept.has(t)))
        changed()
      })
      const inSet=already.has(token(t)||t.path||leafOf(t)||fullTitle(t))
      b.className='setSelectRow'
      b.setAttribute('aria-pressed',String(kept.has(t)))
      b.append(el('i'),group('',el('strong',t.title),el('small',t.artist||'Artist unknown')),
        el('span',(t.bpm||'—')+' BPM'),el('span',t.key||'—'),el('span',t.length?onClock(t.length):'—'),
        el('small',inSet?'In set':last?.key&&t.key?harmonyNames[harmonic(last.key,t.key)]:t.pair?'Practice':t.song?'Records':'Playlist'))
      results.append(b)
    }
    changed();results.scrollTop=0
  }
  tabs.onchange=order.onchange=search.oninput=()=>{page=0;render()}
  footer.append(group('setRow',all,clear),group('setRow',prev,next),submit)
  box.append(head,group('setRow',search,tabs,order,playlist),group('setBar',matches,el('small',last?'Compare with '+last.title:'Select an opener')),results,hint,footer)
  render();box.showModal()
}
