import {examples} from './city-audio.js'
import {contributor} from './city-listening.js'
import {distance} from './city-map.js'

const {min,max}=Math
const clamp=x=>max(0,min(1,x))
function job(action,data,running){
  return new Promise((resolve,reject)=>{
    const worker=new Worker('./city-worker.js',{type:'module'})
    function done(value){
      if(!running.has(worker))return
      running.delete(worker);worker.terminate()
      if(value?.failed)reject(Error('Could not render this tape. Close other audio editors and try again.'))
      else resolve(value)
    }
    running.set(worker,()=>done(null))
    worker.onmessage=e=>done(e.data)
    worker.onerror=()=>done({failed:true})
    worker.postMessage({action,...data})
  })
}
export async function printShow(title,cells){
  if(cells?.length!==4)throw Error('Finish a street show first.')
  const {blob}=await job('save',{title,ticket:{cells}},new Map())
  return blob
}
function makeBuffer(ctx,a){
  const b=ctx.createBuffer(2,a.frames,a.rate)
  b.copyToChannel(a.left,0);b.copyToChannel(a.right,1)
  return b
}
function color(ctx){
  const shaper=ctx.createWaveShaper()
  const values=new Float32Array(8193)
  for(let i=0;i<values.length;i++)values[i]=.94*Math.tanh(1.42*(i/4096-1)*2)
  shaper.curve=values;return shaper
}
// One output and a shared clock. A new action invalidates all pending
// audio work so rapidly changing stops cannot accidentally start two sets.
export function cityDeck(gain,notify,problem){
  let ac,output,partPromise,parts,loops,active=null,tag=0,loading=false
  const running=new Map()
  function warm(){
    if(!partPromise)partPromise=job('stems',{},running).then(v=>v?.rows).catch(e=>{partPromise=null;throw e})
    return partPromise
  }
  function level(v){
    if(output)output.gain.setTargetAtTime(v,ac.currentTime,.012)
  }
  function stop(){
    tag++;loading=false
    const now=active
    if(now){
      const end=ac.currentTime+.018
      now.bus.gain.setTargetAtTime(0,ac.currentTime,.004)
      for(const source of now.sources){
        try{source.stop(end)}catch{}
      }
    }
    active=null
    notify(null)
  }
  function state(){
    if(!active)return loading?{loading}:null
    const {mode,start,total,index}=active
    const heard=mode==='party'?ac.getOutputTimestamp?.().contextTime:0
    const at=max(0,(heard>0&&heard<=ac.currentTime?heard:ac.currentTime)-start)
    return {mode,at,total,index,column:(index||0)+Math.floor(at/8),fraction:(at/8)%1}
  }
  async function start(mode,settings={}){
    stop()
    const seq=tag
    loading=mode
    notify(state())
    try{
      if(!ac){
        ac=new AudioContext()
        output=ac.createGain()
        output.gain.value=gain()
        output.connect(ac.destination)
      }
      const party=mode==='party'
      const ready=party?job('party',{area:settings.area,tier:settings.tier},running).then(v=>v?.rows):warm()
      const [rows]=await Promise.all([ready,ac.resume()])
      if(seq!==tag||!rows)return
      if(!party){parts=rows;loops??=rows.map(r=>makeBuffer(ac,r))}
      const bus=ac.createGain()
      bus.connect(output)
      const list=[],channels=[]
      const index=settings.index||0
      const total=party?rows[0].frames/rows[0].rate:mode==='radio'?Infinity:mode==='tape'?64-index*8:mode==='pair'?16:8
      const add=(buffer,out=bus,loop=false,delay=0)=>{
        const source=ac.createBufferSource()
        source.buffer=buffer;source.loop=loop;source.connect(out)
        list.push(source)
        return {source,delay}
      }
      const pending=[]
      if(party){
        pending.push(add(makeBuffer(ac,rows[0])))
      }else if(mode==='sample'||mode==='pair'){
        const pair=examples(parts,settings.who,settings.hard)
        const order=mode==='sample'?[settings.variant]:[settings.variant,1-settings.variant]
        order.forEach((v,i)=>pending.push(add(makeBuffer(ac,pair[v]),bus,false,i*8)))
      }else if(mode==='solo'){
        pending.push(add(loops[index]))
      }else{
        const amp=color(ac)
        amp.connect(bus)
        for(const buffer of loops){
          const lane=ac.createGain(),pan=ac.createStereoPanner()
          lane.gain.value=0;lane.connect(pan);pan.connect(amp)
          channels.push({lane,pan})
          pending.push(add(buffer,lane,true))
        }
      }
      const at=ac.currentTime+.044
      bus.gain.setValueAtTime(0,at);bus.gain.linearRampToValueAtTime(mode==='radio'?.76:1,at+.006)
      active={mode,bus,sources:list,channels,start:at,total,index,done:settings.done}
      if(party)active.clap=makeBuffer(ac,rows[1])
      if(mode==='tape')update(settings.cells)
      if(mode==='radio')walk(settings.hero,settings.points)
      if(Number.isFinite(total)){
        bus.gain.setValueAtTime(1,at+total-.012)
        bus.gain.linearRampToValueAtTime(0,at+total)
        list.at(-1).onended=()=>{
          if(tag!==seq||!active)return
          const next=active.done
          stop();next?.()
        }
      }
      for(const {source,delay} of pending){
        source.start(at+delay)
        if(mode==='tape')source.stop(at+total)
      }
      loading=false;notify(state())
    }catch{
      if(seq===tag){stop();problem('Could not start listening. Check your audio output and try again.')}
    }
  }
  function walk(hero,points){
    if(active?.mode!=='radio')return
    const nearby=points.filter(p=>p.kind==='person')
    let weight=0,key,nearest
    for(const point of nearby){
      const v=clamp((3.74-distance(hero,point))/2.6)
      if(v>weight){weight=v;key=contributor[point.key].lane;nearest=point}
    }
    const t=ac.currentTime
    active.channels.forEach(({lane,pan},i)=>{
      const base=([.84,.84,.89,.85,.96,.54,.68,.99][i])*(1-weight*.54)
      lane.gain.setTargetAtTime((base+(key===i?.917*weight:0))*.5,t,.13)
      const pos=key===i&&i>1?clamp(.5+(nearest.x-hero.x)/5)-.5:0
      pan.pan.setTargetAtTime(pos,t,.12)
    })
    return nearest
  }
  function update(cells){
    if(active?.mode!=='tape')return
    const {start,total,index,channels}=active,time=ac.currentTime
    const elapsed=max(0,time-start)
    const col=index+Math.floor(elapsed/8)
    channels.forEach(({lane},i)=>{
      const bit=1<<i,g=lane.gain
      g.cancelScheduledValues(time)
      for(let k=col;k<8;k++){
        const open=(cells[k]&bit)?.5:0
        const at=max(time,start+(k-index)*8)
        if(at>=start+total)break
        if(k===col&&time>start)g.setTargetAtTime(open,time,.008)
        else{g.setValueAtTime(0,at);g.linearRampToValueAtTime(open,at+.0045)}
        const off=start+(k-index+1)*8
        if(off-.0045>time)g.setValueAtTime(open,off-.0045)
        g.linearRampToValueAtTime(0,off)
      }
    })
  }
  function clap(locked){
    if(active?.mode!=='party')return
    const source=ac.createBufferSource(),vol=ac.createGain()
    source.buffer=active.clap
    vol.gain.value=locked?.74:.24
    source.connect(vol);vol.connect(active.bus)
    source.start()
  }
  return {start,stop,level,walk,update,state,clap,
    async save(ticket,pack){return (await job('save',{ticket,pack},running))?.blob},
    close(){
      stop()
      for(const cancel of running.values())cancel()
      ac?.close().catch(()=>{});ac=null;output=null
      parts=null;partPromise=null;loops=null
    }}
}
