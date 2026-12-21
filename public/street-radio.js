import {job,makeBuffer,color} from './city-deck.js'
import {contributor} from './city-listening.js'
import {distance} from './city-map.js'
import {tracks,originals} from './club-crate.js'

// Climb from house into D&B, then halve the tempo into the beat tapes.
// The street recording comes back once per rotation. Player edits in the
// shared crate belong to the decks and never enter this playlist.
const music=tracks.slice(0,originals).sort((a,b)=>a.bpm-b.bpm||a.id-b.id)
const first=music.findIndex(v=>v.bpm>=120)
export const rotation=[{id:-1,title:'Last Train West',artist:'Night Line',bpm:120,seconds:32},
  ...music.slice(first),...music.slice(0,first)]
const clamp=x=>Math.max(0,Math.min(1,x))

// Only Last Train West uses the eight spatial loops. Moving away from
// the street fades back to a centered mix, without rewinding any source.
function spatial(ac,channels,hero,points){
  let weight=0,key,nearest
  if(hero)for(const point of points){
    if(point.kind!=='person')continue
    const v=clamp((3.74-distance(hero,point))/2.6)
    if(v>weight){weight=v;key=contributor[point.key].lane;nearest=point}
  }
  const t=ac.currentTime
  channels.forEach(({lane,pan},i)=>{
    const base=([.84,.84,.89,.85,.96,.54,.68,.99][i])*(1-weight*.54)
    lane.gain.setTargetAtTime((base+(key===i?.917*weight:0))*.5,t,.13)
    const pos=key===i&&i>1?clamp(.5+(nearest.x-hero.x)/5)-.5:0
    pan.pan.setTargetAtTime(pos,t,.12)
  })
  return nearest
}

// The player outlives individual district scenes. Suspending this clock
// parks every layer at the same sample for a lesson, performance or tab switch.
export function streetRadio(gain,changed,problem){
  let ac=null,output=null,live=null,ahead=null,wanted=0,allowed=true
  const running=new Map()
  function state(){
    if(!ac)return null
    const song=rotation[live?.index??wanted]
    const at=live?Math.max(0,ac.currentTime-live.start):0
    return {song,at,beat:at*song.bpm/60,loading:live?.index!==wanted,paused:!allowed}
  }
  function level(){
    if(output)output.gain.setTargetAtTime(gain(),ac.currentTime,.012)
  }
  function allow(play){
    if(allowed===play)return
    allowed=play
    if(!ac)return
    const context=ac
    const action=play?ac.resume():ac.suspend()
    action.catch(()=>{if(ac===context)fail()})
    changed()
  }
  function stop(){
    const old=ac
    if(live)live.sources[0].onended=null
    ac=live=ahead=output=null
    for(const cancel of running.values())cancel()
    old?.close().catch(()=>{})
    changed()
  }
  function fail(){
    stop()
    problem('Radio unavailable. Try turning it back on.')
  }
  function start(slot){
    const {buffers,index}=slot
    const t=ac.currentTime,at=t+.026
    if(live){
      live.sources[0].onended=null
      live.bus.gain.cancelScheduledValues(t)
      live.bus.gain.setTargetAtTime(0,t,.006)
      for(const source of live.sources)source.stop(at)
    }
    const bus=ac.createGain(),sources=[],channels=[]
    bus.connect(output)
    const stems=index===0,amp=stems?color(ac):null
    if(amp)amp.connect(bus)
    const duration=stems?rotation[0].seconds:buffers[0].duration
    const peak=stems?.76:1
    bus.gain.setValueAtTime(0,at)
    bus.gain.linearRampToValueAtTime(peak,at+.008)
    bus.gain.setValueAtTime(peak,at+duration-.036)
    bus.gain.linearRampToValueAtTime(0,at+duration)
    for(const buffer of buffers){
      const source=ac.createBufferSource()
      source.buffer=buffer;source.loop=stems
      if(stems){
        const lane=ac.createGain(),pan=ac.createStereoPanner()
        lane.gain.value=0;lane.connect(pan);pan.connect(amp)
        channels.push({lane,pan});source.connect(lane)
      }else source.connect(bus)
      sources.push(source)
    }
    if(stems)spatial(ac,channels)
    live={index,sources,bus,channels,start:at}
    sources[0].onended=()=>{
      if(live?.sources===sources&&wanted===index)skip()
    }
    for(const source of sources){source.start(at);source.stop(at+duration)}
    ahead=null
    changed()
    prepare((index+1)%rotation.length)
  }
  function prepare(index){
    if(ahead?.index===index){
      if(ahead.buffers&&index===wanted)start(ahead)
      return
    }
    for(const cancel of running.values())cancel()
    const slot=ahead={index}
    job(index?'record':'stems',{id:rotation[index].id},running).then(data=>{
      if(!data||ahead!==slot)return
      slot.buffers=data.rows.map(r=>makeBuffer(ac,r))
      if(wanted===index)start(slot)
    }).catch(()=>{
      if(ahead!==slot)return
      ahead=null
      if(wanted===index)fail()
    })
  }
  function skip(){
    if(!ac)return
    wanted=(wanted+1)%rotation.length
    prepare(wanted)
    changed()
  }
  function toggle(){
    if(ac){stop();return}
    try{
      const context=ac=new AudioContext()
      output=ac.createGain()
      output.gain.value=gain();output.connect(ac.destination)
      const action=allowed?ac.resume():ac.suspend()
      action.catch(()=>{if(ac===context)fail()})
      prepare(wanted)
      changed()
    }catch{fail()}
  }
  function walk(hero,points){
    if(live?.channels.length)return spatial(ac,live.channels,hero,points)
  }
  return {state,allow,level,toggle,skip,stop,walk}
}
