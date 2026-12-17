import {action,title,nextNeighbor,emptyTape} from './city-sheet.js'
import {sessions,suggest,countStamps,sceneNames,setSquare} from './city-listening.js'
import {regulars} from './regulars.js'
import {blocks,addresses} from './city-map.js'
import {saveAs} from './set-tools.js'
import {el,group} from './ui.js'

export function ctTape(ctx){
  const {host,s,deck,save,back,map,go}=ctx
  const book=s.street,count=countStamps(book.parts)
  if(!count){emptyTape(ctx);return}
  let focus=-1,saveRun=false,undo=null
  const grid=group('ctGrid'),header=group('ctSteps'),body=group('ctGridBody')
  const warn=el('p','','ctStatus')
  warn.id='ctTapeNote';warn.setAttribute('role','status')
  const now=el('span','','ctCurrent')
  const start=i=>deck.start('tape',{cells:book.cells,index:i})
  const play=action('PlayTape','Play track',()=>{
    if(deck.state()){deck.stop();return}
    start(0)
  },'primary')
  const zip=action('Pack','Loop pack ↓',()=>output(true))
  const wave=action('Wave','Mix WAV ↓',()=>output(false))
  const defaults=action('Pattern','Suggested mix',()=>{
    if(!undo){
      undo=book.cells.slice()
      book.cells=suggest(book.parts)
    }else{book.cells=undo;undo=null}
    write()
  })
  const pinned=action('Display','',()=>{book.display=!book.display;write()})
  pinned.hidden=book.parts!==255
  const scenes=[],lines=[],solos=[]
  header.append(el('small','SOLO   /   PART'))
  for(const [i,name] of sceneNames.entries()){
    const b=action('Start'+i,'',()=>start(i))
    b.title='Play from '+name+' · bar '+(1+4*i)
    b.append(el('span','0'+(i+1)),el('small',name))
    scenes.push(b);header.append(b)
  }
  for(let lane=0;lane<8;lane++){
    const available=!!(book.parts&(1<<lane)),take=sessions[lane]
    const line=group('ctStemLine')
    line.style.setProperty('--ctLane',take.tint)
    const name=regulars[take.key].name
    const run=action('Solo'+lane,'',()=>{
      if(!available){meet(take);return}
      const state=deck.state()
      if(state?.mode==='solo'&&state.index===lane){deck.stop();return}
      deck.start('solo',{index:lane})
    })
    run.append(el('b',take.kind),el('span',(book.foil&(1<<lane)?'★ ':'')+name))
    run.setAttribute('aria-label',available?'Solo '+take.loop:'Meet '+name)
    run.title=available?'Play '+take.loop+' on its own':'Meet '+name
    solos.push(run)
    line.append(run)
    const steps=[]
    if(available){
      for(let j=0;j<8;j++){
        const key=action('Pad'+lane+'n'+j,'',()=>{
          if(setSquare(book,lane,j)){undo=null;write()}
        },'ctSquare')
        key.setAttribute('aria-label',take.kind+' · '+sceneNames[j])
        key.setAttribute('aria-pressed','false')
        line.append(key);steps.push(key)
      }
    }else{
      line.classList.add('ctLocked')
      line.append(action('Earn'+lane,'Meet '+name+' for '+take.loop+' →',()=>meet(take)))
    }
    lines.push(steps);body.append(line)
  }
  grid.append(header,body)
  const tools=group('ctButtons ctExports',play,now,defaults,wave,zip)
  const n=nextNeighbor(book),foot=group('ctButtons ctFooter')
  if(n)foot.append(action('Band','Listen with '+n.p.name+' →',()=>go(n.i,n.p,true)))
  foot.append(pinned,action('BackMap','City map',map),action('Back','Back outside',back))
  host.append(title('City tape   /   '+count+' of 8 parts   /   120 BPM   /   D minor','Last Train West'),
    el('p','Tap squares to arrange eight four-bar sections. Play from any column or tap a part to hear it solo. Your mix saves here.'),
    tools,grid,warn,foot)
  function meet(take){
    const i=blocks.findIndex(a=>a.people.includes(take.key))
    go(i,addresses(i).find(p=>p.key===take.key),true)
  }
  function write(persist=true){
    const empty=!book.cells.some(Boolean)
    if(persist){deck.update(book.cells);save()}
    defaults.textContent=undo?'Undo suggestion':'Suggested mix'
    pinned.textContent=book.display?'Remove desk ticket':'Show desk ticket'
    for(let i=0;i<8;i++){
      lines[i].forEach((square,j)=>{
        square.setAttribute('aria-pressed',String(!!(book.cells[j]&(1<<i))))
      })
      scenes[i].disabled=!book.cells.slice(i).some(Boolean)
    }
    wave.disabled=zip.disabled=!!saveRun||empty
    play.disabled=empty&&!deck.state()
    if(!saveRun){
      const rest=book.cells.filter(n=>!n).length
      warn.textContent=empty?'Turn on a few squares to play or export the tape.':rest?'Your track has '+rest+' silent section'+(rest===1?'':'s')+' · 8 seconds each.':'64-second stereo WAV · the pack includes your mix, cue sheet and '+count+' loop'+(count>1?'s':'')+'.'
    }
  }
  write(false)
  async function output(pack){
    if(saveRun||!book.cells.some(Boolean))return
    saveRun=true
    const printed=book.cells.join(',')
    write(false)
    warn.textContent='Rendering a copy of this arrangement…'
    try{
      const result=await deck.save(book,pack)
      if(!result||!zip.isConnected)return
      saveAs('Nightshift - Last train west'+(pack?' - Loop pack.zip':'.wav'),result)
      saveRun=false;write(false)
      warn.textContent=printed===book.cells.join(',')?'Download ready · cue points at the start of each section.':'Downloaded the previous arrangement. Export again for your latest changes.'
    }catch{
      saveRun=false;write(false);warn.textContent='Could not render the download. Close other audio editors and retry.'
    }
  }
  return state=>{
    const live=state?.mode==='tape'
    const next=live?state.column:-1
    if(focus!==next){
      focus=next
      scenes.forEach((b,j)=>{
        b.classList.toggle('now',j===focus)
        for(const line of lines)line[j]?.classList.toggle('now',j===focus)
      })
    }
    for(let i=0;i<8;i++)solos[i].classList.toggle('ctSoloing',state?.mode==='solo'&&state.index===i)
    const name=state?'Stop ■':'Play track'
    if(play.textContent!==name)play.textContent=name
    play.disabled=!state&&!book.cells.some(Boolean)
    const text=state?.loading?'Loading…':live?sceneNames[next]+' · '+Math.floor(state.at+state.index*8)+'s':state?.mode==='solo'?sessions[state.index].kind+' · '+Math.floor(state.at)+'s':'0 / 64s'
    if(now.textContent!==text)now.textContent=text
  }
}
