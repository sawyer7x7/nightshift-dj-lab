import {el,button,group} from './ui.js'
import {genres,blocks,tracks,changeGenre,keyText,songKeys,voices,pitchText,partTemplates,bandmates,palettes,designs,musicAdvice,makeTrack} from './composition.js'
import {canInvite} from './label.js'
import {recordCover} from './record-art.js'

export const blurb=text=>el('p',text,'rdNote')
export const caption=text=>el('small',text,'rdCaption')
export function choose(title,entries,value,change,id){
  const list=el('select')
  list.id=id
  for(const [k,v] of entries)list.append(new Option(v,k))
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
export function hookEditor({s,save,preview,refresh,change,mark}){
  const song=s.label.draft,g=genres[song.genre]
  const style=choose('Groove',indexList(genres,a=>a.name),song.genre,n=>{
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
  grid.setAttribute('role','group');grid.setAttribute('aria-label','One bar of sixteenth notes')
  const num=group('rdNotesRow',el('b','1/16'))
  const columns=[]
  for(let j=0;j<16;j++){
    const b=el('b',j%4?['','e','&','a'][j%4]:String(1+j/4))
    b.dataset.noteCol=j
    columns.push([b]);num.append(b)
  }
  grid.append(num)
  function set(j,n){
    const value=song.riff[j]===n?-1:n
    song.riff[j]=value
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
      const c=tagged(button('',()=>set(j,i),'rdCell'),pitch+' · beat '+(1+Math.floor(j/4))+['',' e',' &',' a'][j%4],song.riff[j]===i)
      c.dataset.pitch=i;c.dataset.noteCol=j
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
    song.riff=riff
    for(let j=0;j<16;j++)for(const c of columns[j].slice(1))c.setAttribute('aria-pressed',String(+c.dataset.pitch===riff[j]))
    save();refresh();mark(detail)
  }
  const shift=button('Shift →',()=>reshape([song.riff.at(-1),...song.riff.slice(0,15)],'Shifted by one sixteenth. Listen to where the kick lands.'))
  const answer=button('New idea',()=>{
    const start=Math.floor(Math.random()*5),scale=[0,2,3,4,6,7,4,2]
    const count=[0,2,3,6,7,10,12,14]
    const riff=Array.from({length:16},()=>-1)
    for(const [i,k] of count.entries())if(!i||Math.random()>.22)riff[k]=scale[(start+i+Math.floor(Math.random()*3))%8]
    reshape(riff,'One idea in '+keyText(song.key)+'. Make it yours by taking a few notes out.')
  })
  const options=group('rdTools',caption('01 / Draw your hook'),answer,shift,
    button('Reset',()=>reshape(g.riff.slice(),'Original pattern restored.')),
    button('Clear',()=>reshape(Array(16).fill(-1),'Click a cell to write your first note.')))
  return group('rdPage',mini,options,grid,
    helper(g.feel,'Each group of four squares is one beat. Click a square to add or erase a note. Try moving the hook off the kick while Loop hook plays.'))
}
export function arrangementEditor({s,save,refresh,section,pick,mark}){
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
  const tools=group('rdTools',caption('02 / Sections'),...partTemplates.map(p=>button(p.name,()=>{
    song.parts=p.parts.slice();save();update();mark(p.name+' arrangement applied.')
  })))
  update()
  return group('rdPage',tools,blurb('Switch parts on and off. Choose any column heading to hear those eight bars.'),grid,advice)
}
export function sleeveEditor({s,save,change}){
  const song=s.label.draft
  const collaborators=group('rdGuests')
  for(const [id,v] of [['',{label:'Solo',part:'Your reply'}],...Object.entries(bandmates)]){
    const allowed=canInvite(s,id),locked='Needs 2 ♥ · '+(s.hearts[id]||0)+'/2'
    const b=tagged(button('',()=>{
      song.guest=id
      if(id&&!song.parts.some(m=>m&32))song.parts[3]|=32
      save();change(id?v.label+' is on the Reply row.':'The reply is yours again.')
    }),v.label,!!(song.guest===id))
    b.disabled=!allowed
    b.append(el('b',v.label),el('small',allowed?v.part:locked));collaborators.append(b)
  }
  const designsRow=group('rdDesigns')
  for(const [i,name] of designs.entries()){
    const b=tagged(button('',()=>{song.shape=i;change()}),name,i===song.shape)
    b.append(recordCover({...makeTrack(song),artist:s.name,shape:i},182),el('span',name))
    designsRow.append(b)
  }
  const colors=group('rdInks')
  for(const [i,[name,ink,base,lit]] of palettes.entries()){
    const b=tagged(button(name,()=>{song.palette=i;change()}),name,i===song.palette)
    b.style.setProperty('--color',lit);b.style.setProperty('--shade',base);b.style.setProperty('--base',ink)
    colors.append(b)
  }
  return group('rdPage',caption('03 / Cover art'),designsRow,colors,caption('Guest musician'),collaborators,
    blurb('Earn two hearts by replying to texts or sharing the booth. A guest adds their instrument to the Reply row. Try looping the Return section to hear them.'))
}
