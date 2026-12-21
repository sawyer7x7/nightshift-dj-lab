import {el,button,group} from './ui.js'
import {genres,blocks,tracks,changeGenre,keyText,songKeys,voices,pitchText,partTemplates,bandmates,palettes,designs,musicAdvice,sourceTrack,drumSounds,bassSounds} from './composition.js'
import {families} from './studio-instruments.js'
import {canInvite} from './label.js'
import {drawCover} from './record-art.js'
import {surpriseEdit,quickSounds,quickVersions,originalEdit,comparisonBase} from './draft-tools.js'
import {jacket} from './club-art.js'
import {originals} from './club-crate.js'

export const blurb=text=>el('p',text,'rdNote')
export const caption=text=>el('small',text,'rdCaption')
export function choose(title,entries,value,change,id){
  const list=el('select')
  list.id=id
  if(id==='rdVoice'){
    for(const [label,options] of Object.entries(families)){
      const group=el('optgroup')
      group.label=label
      for(const [k,v] of options)group.append(new Option(v,k))
      list.append(group)
    }
  }else for(const [k,v] of entries)list.append(new Option(v,k))
  list.value=String(value);list.onchange=()=>change(list.value)
  const label=el('label','','rdField');label.append(caption(title),list)
  return label
}
const indexList=(xs,fn)=>xs.map((x,i)=>[i,fn(x,i)])
const tagged=(btn,title,pressed)=>{
  btn.title=title;btn.setAttribute('aria-label',title)
  if(pressed!=null)btn.setAttribute('aria-pressed',String(pressed))
  return btn
}
const helper=(title,detail)=>group('rdHelp',el('strong',title),blurb(detail))
export function hookEditor({s,save,preview,refresh,change,mark,half,setHalf}){
  const song=s.label.draft,g=genres[song.genre],source=sourceTrack(song)
  const begin=source?half*16:0
  const style=source?group('rdSourceName',caption('Based on'),el('b',source.title)):choose('Groove',indexList(genres,a=>a.name),song.genre,n=>{
    s.label.draft=changeGenre(song,+n)
    change('Groove and tempo updated. Your hand-edited notes and sections stay in place.')
  },'rdGroove')
  const tone=choose('Instrument',Object.entries(voices),song.voice,n=>{song.voice=n;change()},'rdVoice')
  const key=choose('Key',indexList(songKeys,(_,n)=>keyText(n)),song.key,n=>{song.key=+n;change()},'rdKey')
  const rate=el('input');rate.type='number';rate.id='rdTempo';rate.value=song.bpm;rate.min=82;rate.max=174;rate.step=1
  rate.onchange=()=>{
    const n=Math.min(174,Math.max(82,Math.round(rate.valueAsNumber||song.bpm)))
    rate.value=n
    if(n!==song.bpm){song.bpm=n;change('Tempo set to '+n+' BPM.')}
  }
  rate.onkeydown=e=>{if(e.key==='Enter')rate.blur()}
  const bpm=el('label','','rdField');bpm.append(caption('BPM'),rate)
  const mini=group('rdSettings',style,tone,key,bpm)
  const grid=group('rdNotes')
  grid.setAttribute('role','group');grid.setAttribute('aria-label','Hook bar '+(begin/16+1)+' in sixteenth notes')
  const num=group('rdNotesRow',el('b','1/16'))
  const columns=[]
  for(let j=0;j<16;j++){
    const b=el('b',j%4?['','e','&','a'][j%4]:String(1+j/4))
    b.dataset.noteCol=j+begin
    columns.push([b]);num.append(b)
  }
  grid.append(num)
  function set(j,n){
    const value=song.riff[begin+j]===n?-1:n
    song.riff[begin+j]=value
    for(const cell of columns[j].slice(1))cell.setAttribute('aria-pressed',String(+cell.dataset.pitch===value))
    if(value>=0)preview(value)
    save();refresh()
  }
  const notes=[]
  for(let i=7;i>=0;i--){
    const pitch=pitchText(song.key,i)
    const side=tagged(button(pitch,()=>preview(i),'rdPiano'),'Hear '+pitch)
    const row=group('rdNotesRow',side)
    for(let j=0;j<16;j++){
      const c=tagged(button('',()=>set(j,i),'rdCell'),pitch+' · beat '+(1+Math.floor(j/4))+['',' e',' &',' a'][j%4],song.riff[begin+j]===i)
      c.dataset.pitch=i;c.dataset.noteCol=begin+j
      c.tabIndex=(i===4&&j===0)?0:-1
      c.addEventListener('keydown',ev=>{
        const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:-16,ArrowDown:16}[ev.key]
        if(!move)return
        ev.preventDefault()
        const next=notes[(7-i)*16+j+move]
        if(next){c.tabIndex=-1;next.tabIndex=0;next.focus()}
      })
      notes.push(c);columns[j].push(c);row.append(c)
    }
    grid.append(row)
  }
  const reshape=(riff,detail)=>{
    song.riff.splice(begin,16,...riff)
    for(let j=0;j<16;j++)for(const c of columns[j].slice(1))c.setAttribute('aria-pressed',String(+c.dataset.pitch===riff[j]))
    save();refresh();mark(detail)
  }
  const shift=button('Shift →',()=>reshape([song.riff[begin+15],...song.riff.slice(begin,begin+15)],'Shifted by one sixteenth. Listen to where the kick lands.'))
  const answer=button('New idea',()=>{
    const start=Math.floor(Math.random()*5),scale=[0,2,3,4,6,7,4,2]
    const count=[0,2,3,6,7,10,12,14]
    const riff=Array.from({length:16},()=>-1)
    for(const [i,k] of count.entries())if(!i||Math.random()>.22)riff[k]=scale[(start+i+Math.floor(Math.random()*3))%8]
    reshape(riff,'One idea in '+keyText(song.key)+'. Make it yours by taking a few notes out.')
  })
  const bars=source?[0,1].map(i=>tagged(button('Bar '+(i+1),()=>setHalf(i)),'Edit hook bar '+(i+1),i===half)):[caption('Draw your hook')]
  const options=group('rdTools',...bars,answer,shift,
    button('Reset',()=>reshape(originalEdit(song).riff.slice(begin,begin+16),'Original pattern restored.')),
    button('Clear',()=>reshape(Array(16).fill(-1),'Click a cell to write your first note.')))
  return group('rdPage',mini,options,grid,
    helper(source?source.genre+' · '+source.artist:g.feel,'Four squares per beat. Tap to add or erase a note.'))
}
export function arrangementEditor({s,save,refresh,section,pick,mark,change}){
  const song=s.label.draft
  const grid=group('rdTable')
  const heads=group('rdPartsRow',caption('Bars'))
  for(const [i,name] of blocks.entries()){
    const b=tagged(button(name,()=>pick(i),'rdBlock'),'Loop '+name+' from bar '+(1+i*8),i===section)
    b.append(el('span',''+(i*8+1)+'–'+(i*8+8)))
    b.dataset.partCol=i;heads.append(b)
  }
  grid.append(heads)
  const cells=[]
  const advice=group('rdAdvice')
  const update=()=>{
    for(const row of cells)for(const c of row)c.setAttribute('aria-pressed',String(!!(song.parts[c.dataset.partCol]&(1<<c.dataset.lane))))
    const tips=musicAdvice(song)
    advice.replaceChildren(el('b','Mix notes'),...tips.map(blurb))
    refresh()
  }
  for(const [i,name] of tracks.entries()){
    const title=i===5&&song.guest?bandmates[song.guest].label:name
    const row=group('rdPartsRow',el('b',title));cells[i]=[]
    for(let j=0;j<8;j++){
      const c=tagged(button('',()=>{
        song.parts[j]^=1<<i;save();update()
        mark(song.parts[j]?'':'A silent section won’t print. Bring in another part.')
      },'rdLayer'),title+' · '+blocks[j])
      c.dataset.partCol=j;c.dataset.lane=i
      row.append(c);cells[i].push(c)
    }
    grid.append(row)
  }
  const tools=group('rdTools',caption('Sections'),...partTemplates.map(p=>button(p.name,()=>{
    song.parts=p.parts.slice();save();update();mark(p.name+' arrangement applied.')
  })))
  update()
  const guests=choose('Guest musician',[['','Solo'],...Object.entries(bandmates).map(([id,v])=>[id,v.label+(canInvite(s,id)?' · '+v.part:' · '+(s.hearts[id]||0)+'/2 ♥')])],song.guest,id=>{
    if(!canInvite(s,id))return
    song.guest=id
    if(id&&!song.parts.some(m=>m&32))song.parts[3]|=32
    change(id?bandmates[id].label+' plays the Reply part.':'Solo again.')
  },'rdGuest')
  for(const o of guests.querySelector('select').options)o.disabled=!canInvite(s,o.value)
  guests.title='Reply to texts or share the booth to earn two hearts.'
  const drums=choose('Drum kit',[['','Original'],...indexList(drumSounds,v=>v)],song.drum??'',k=>{
    if(k==='')delete song.drum
    else song.drum=+k
    change()
  },'rdDrum')
  const bass=choose('Bass',[['','Original'],...Object.entries(bassSounds)],song.bass||'',k=>{
    if(k)song.bass=k
    else delete song.bass
    change()
  },'rdBass')
  return group('rdPage',tools,group('rdArrangeTop',guests,drums,bass),grid,advice)
}
export function sleeveTools(song,artist,apply){
  const row=group('rdDesigns'),colors=group('rdInks')
  function render(){
    for(const [i,b] of [...row.children].entries()){
      b.setAttribute('aria-pressed',String(i===song.shape))
      const canvas=b.firstChild
      drawCover(canvas.getContext('2d'),canvas.width,canvas.height,{...song,artist,shape:i})
    }
    for(const [i,b] of [...colors.children].entries())b.setAttribute('aria-pressed',String(i===song.palette))
  }
  function change(shape,palette){
    song.shape=shape;song.palette=palette
    render();apply()
  }
  const another=button('Shuffle',()=>{
    const newIndex=(i,n)=>(i+1+Math.floor(Math.random()*(n-1)))%n
    change(newIndex(song.shape,designs.length),newIndex(song.palette,palettes.length))
  },'rdShuffle')
  another.title='Try another sleeve and color together'
  for(const [i,name] of designs.entries()){
    const b=tagged(button('',()=>change(i,song.palette)),name,i===song.shape)
    const canvas=el('canvas');canvas.width=canvas.height=200
    b.dataset.design=i;b.append(canvas,el('span',name));row.append(b)
  }
  for(const [i,[name,ink,base,lit]] of palettes.entries()){
    const b=tagged(button(name,()=>change(song.shape,i)),name,i===song.palette)
    b.dataset.palette=i
    b.style.setProperty('--color',lit);b.style.setProperty('--shade',base);b.style.setProperty('--base',ink)
    colors.append(b)
  }
  render()
  const area=group('rdArtChoices',group('rdTools',caption('Sleeve'),another),row,colors)
  return {area,render}
}
export function createEditor({s,save,refresh,previewGroove,browse,applyEdit,compare,artwork}){
  const song=s.label.draft,source=sourceTrack(song)
  if(artwork){
    const covers=sleeveTools(song,s.name,()=>{save();refresh()})
    covers.area.querySelector('.rdShuffle').textContent='Shuffle sleeve'
    return {page:group('rdPage rdCreate rdCoverPage',covers.area),render:covers.render}
  }
  const library=button('Change track ↗',()=>browse(false))
  library.id='rdLibrary';library.title='Choose from '+originals+' booth tracks or '+genres.length+' starters'
  const base=comparisonBase(song)
  const header=group('rdTools',caption(source?'Booth track':'Studio starter'))
  if(base){
    const ab=button('Hear base',()=>compare(base))
    ab.id='rdCompare'
    ab.title='Compare at '+song.bpm+' BPM'
    ab.setAttribute('aria-pressed','false')
    header.append(ab)
  }
  header.append(library)
  const label=source?.title||genres[song.genre].name
  const hero=button('',()=>previewGroove(song.genre))
  hero.id='rdStyle'+song.genre
  hero.setAttribute('aria-label','Listen to '+label+' · '+song.bpm+' BPM')
  hero.style.setProperty('--beatColor',source?.color||palettes[song.palette][3])
  const bars=group('rdRiff')
  bars.style.gridTemplateColumns='repeat('+song.riff.length+',1fr)'
  for(const [j,n] of song.riff.entries()){
    const bar=el('i')
    bar.style.setProperty('--note',n<0?'9%':(30+n*10)+'%')
    bar.dataset.noteCol=j
    bars.append(bar)
  }
  if(source)hero.append(jacket(source))
  hero.append(group('rdPreset',el('span','▶'),el('b',label),el('small',source?source.artist+' · '+source.genre:song.bpm+' BPM')),bars)
  const choices=group('rdGrooves rdPlayingSource'+(!source?' rdStarterTrack':''),hero)
  function presets(label,field,choicesFor){
    const row=group('rdQuickRow',caption(label))
    for(const [i,item] of choicesFor(song).entries()){
      const b=button(item.name,()=>applyEdit(choicesFor(song)[i],b.id))
      b.title=item.hint
      b.id='rd'+field+i;b.dataset[field]=i
      b.setAttribute('aria-pressed',String(item.active))
      if(field==='version'){
        const bars=group('rdBlocks')
        bars.setAttribute('aria-hidden','true')
        for(const mask of item.song.parts){
          const bar=el('i')
          bar.style.height=(2+mask.toString(2).split('1').length*2)+'px'
          if(mask&16)bar.className='hook'
          bars.append(bar)
        }
        b.append(bars)
      }
      row.append(b)
    }
    return row
  }
  const shuffle=button('Shuffle edit',()=>applyEdit(surpriseEdit(song),shuffle.id))
  shuffle.id='rdShuffleMusic';shuffle.title='Try another mix and sound. Undo brings the last one back.'
  const version=presets('Mix','version',quickVersions)
  const sound=presets('Sound','tone',quickSounds)
  return {page:group('rdPage rdCreate rdRemixPage',header,choices,group('rdTools',caption('Your edit'),shuffle),version,sound)}
}
