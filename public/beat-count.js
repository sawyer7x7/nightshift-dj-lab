import {el,group} from './ui.js'

// Use the transport itself as the clock. A cue, loop or backspin moves the
// counter with the sound. No timer runs ahead when a deck stops.
export function beat16(beat,origin=0){
  if(!Number.isFinite(beat)||!Number.isFinite(origin))return null
  const whole=Math.floor(beat-origin+1e-7)
  return (whole%16+16)%16+1
}
export function setBeat(position,cue,bpm){
  return bpm>0&&[position,cue,bpm].every(Number.isFinite)?(position-cue)*bpm/60:null
}
export function beatStrip(deck){
  const number=el('span','–','beatDigit')
  const marks=Array.from({length:16},()=>el('i'))
  const bars=group('beatLamps')
  for(let i=0;i<16;i+=4)bars.append(group('beatQuad',...marks.slice(i,i+4)))
  const node=group('beatStrip',number,bars)
  node.dataset.counter=deck
  node.setAttribute('role','img')
  let last=-1
  function paint(beat,playing=true){
    const step=beat16(beat)
    node.classList.toggle('beatHold',!playing)
    if(step===last)return
    last=step
    node.dataset.beat=step||''
    number.textContent=step==null?'–':String(step)
    node.setAttribute('aria-label','Deck '+deck+(step==null?' · No beat grid':' · Beat '+step+' of 16'))
    node.classList.toggle('down',step===1)
    for(const [j,b] of marks.entries()){
      b.className=j+1===step?'hit':j+1<step?'lit':''
    }
  }
  paint(null,false)
  return {node,paint}
}
export function clubBeat(ctx,id){
  const meter=beatStrip(id+1)
  ctx.paint.push(()=>{
    const d=ctx.bus.state.decks[id]
    meter.paint(d.cut<0||ctx.bus.status[id]||ctx.bus.byEar?null:d.beat,d.playing&&!ctx.bus.state.hold&&!d.waiting)
  })
  return meter.node
}

// VirtualDJ supplies a per-deck beat-grid position over OSC / Master FX.
// Never substitute a room-wide tempo or run a synthetic count through a dropout.
export function livePosition(d,now){
  if(!Number.isFinite(d?.get_beatpos)||!Number.isFinite(d.at)||!Number.isFinite(now))return null
  const age=now-d.at
  if(age<-.03||age>.55)return null
  const valid=Number.isFinite(d.get_bpm)&&d.get_bpm>=40&&d.get_bpm<=260
  return d.get_beatpos+(valid?Math.max(0,age)*d.get_bpm/60:0)
}

export function liveCounters(root){
  const rows=new Map()
  function add(id){
    const meter=beatStrip(id),name=el('b','D'+id),bpm=el('small')
    const count=el('button','','liveCount')
    count.type='button'
    count.append(name,bpm,meter.node)
    count.style.setProperty('--deck',['#50e3fc','#ff87bf','#b294ff','#ffc86a'][id-1])
    const row={count,bpm,meter,origin:0,beat:null,track:''}
    count.onclick=e=>{
      if(row.beat==null)return
      row.origin=e.shiftKey?0:Math.round(row.beat)
    }
    rows.set(id,row);root.append(count)
    return row
  }
  return (ds,now)=>{
    for(const [id,row] of rows)if(!ds.some(d=>d.id===id)){
      row.count.remove();rows.delete(id)
    }
    root.hidden=!ds.length
    for(const d of ds){
      const row=rows.get(d.id)||add(d.id)
      if(d.get_title&&row.track!==d.get_title){
        row.track=d.get_title;row.origin=0
      }
      const beat=livePosition(d,now)
      row.beat=beat
      row.meter.paint(beat==null?null:beat-row.origin)
      row.count.disabled=beat==null
      const bpm=d.get_bpm?d.get_bpm.toFixed(1)+' BPM':''
      if(row.bpm.textContent!==bpm)row.bpm.textContent=bpm
      const info=[Number.isFinite(d.volume)?'Fader '+Math.round(d.volume*100)+'%':'',
        Number.isFinite(d.eq_low)?'Low '+Math.round(d.eq_low*100)+'%':'',
        beat==null?'Waiting for the deck grid':'Tap on beat one to count from here · Shift-click to reset'].filter(Boolean)
      const tip=info.join(' · ')
      if(row.count.title!==tip)row.count.title=tip
    }
  }
}
