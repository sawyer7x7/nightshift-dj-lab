import {clubVoices} from './club-voices.js'
import {deckMix,equalPower} from './layers.js'
import {notesAt,voiceNote} from './arrange-track.js'
import {bandmates} from './composition.js'

// The editor, radio and quick gigs use identical takes. Limit the buffer
// cache to the current player, so changing songs releases the old sounds.
export function webSampler(ac){
  const bank=clubVoices(ac.sampleRate),cache=new WeakMap()
  return (inst,n,len=0)=>{
    const pcm=bank(inst,n,len)
    if(cache.has(pcm))return cache.get(pcm)
    const buf=ac.createBuffer(1,pcm.length,ac.sampleRate)
    buf.copyToChannel(pcm,0);cache.set(pcm,buf)
    return buf
  }
}

function createBand(ac,destination,bpm,trim=.5){
  const sample=webSampler(ac)
  const sum=ac.createGain(),echo=ac.createDelay(),wet=ac.createGain(),echoBack=ac.createGain()
  const soft=ac.createDynamicsCompressor()
  const a=ac.createGain(),b=ac.createGain()
  const beat=60/bpm
  soft.threshold.value=-9;soft.ratio.value=3;soft.attack.value=.005;soft.release.value=.14
  sum.gain.value=trim;sum.connect(soft).connect(destination)
  a.connect(sum);b.connect(sum);b.gain.value=0
  echo.delayTime.value=.75*beat;echo.connect(wet).connect(sum);wet.gain.value=.73
  echo.connect(echoBack).connect(echo);echoBack.gain.value=.34
  const buses=[sum,a,b]
  function fade(x,t=ac.currentTime){
    for(const [i,g] of equalPower(x).entries()){
      const gain=buses[i+1].gain
      gain.cancelScheduledValues(t)
      gain.setTargetAtTime(g,t,.014)
    }
  }
  function play(e,time,boost=1){
    const src=ac.createBufferSource(),p=ac.createStereoPanner(),g=ac.createGain()
    src.buffer=sample(e.inst,e.n,e.sec)
    p.pan.value=e.pan;g.gain.value=e.gain*boost
    src.connect(g).connect(p).connect(buses[e.bus||0])
    if(e.send){
      const route=ac.createGain()
      route.gain.value=e.send*(e.bus===2?b.gain.value:e.bus===1?a.gain.value:1)
      g.connect(route).connect(echo)
    }
    src.start(time+e.at)
  }
  function stop(){
    sum.gain.setTargetAtTime(0,ac.currentTime,.007)
    setTimeout(()=>{soft.disconnect();echoBack.disconnect();echo.disconnect()},100)
  }
  return {play,fade,stop,echo:time=>{
    echoBack.gain.setTargetAtTime(.72,time,.017)
    echoBack.gain.setTargetAtTime(.34,time+beat*2,.026)
  }}
}

// A guest first hears an instrumental lead-in. The edit that follows the
// handoff is the same song moved to the guest's key and tempo.
export function radio(ac,destination,start,game){
  const song=game.single
  const key=bandmates[game.guestArtist]?.key??song.key
  const bpm=game.bpm,step=15/bpm
  const band=createBand(ac,destination,bpm)
  game.applyFade=band.fade
  let index=0,lastX=0
  return until=>{
    while((game.preview||index<512)&&start+index*step<until-.000001){
      const time=start+index*step
      if(time>ac.currentTime-.075){
        const deck=game.preview?null:deckMix(game,index/4)
        if(deck&&deck.x!==lastX){band.fade(deck.x,time);lastX=deck.x}
        if(game.events.some(e=>e.kind==='echo'&&e.at===index*.25))band.echo(time)
        for(const note of notesAt(song,index,{radio:true,preview:game.preview,deck,bpm,key})){
          band.play(note,time)
        }
      }
      index++
    }
  }
}

// A loop is scheduled ahead on the audio clock. The visual playhead uses
// that same clock and never dictates the timing of a note.
export function cuttingRoom(read,gain,update,fail){
  let ac=null,output=null,band=null,timer=0,seq=0,current=null,shot=null
  const level=v=>{if(output)output.gain.setTargetAtTime(v**1.5,ac.currentTime,.015)}
  function ready(){
    if(!ac){
      ac=new AudioContext()
      output=ac.createGain();output.gain.value=gain()**1.5;output.connect(ac.destination)
    }
    return ac.resume()
  }
  function stop(notify=true){
    seq++;clearInterval(timer);timer=0;current=null
    band?.stop();band=null
    if(notify)update(null)
  }
  function close(){
    stop(false);shot?.stop();shot=null
    if(ac)ac.close().catch(()=>{})
    ac=output=null
  }
  function listen(n){
    if(n<0||current)return
    const token=seq
    ready().then(()=>{
      if(!ac||token!==seq)return
      shot??=createBand(ac,output,read().bpm,.62)
      shot.play(voiceNote(read(),n),ac.currentTime+.006)
    }).catch(()=>fail('Audio preview could not start. Try Play again.'))
  }
  async function play(mode,section=0){
    stop(false)
    const token=seq
    try{
      await ready()
      if(!ac||token!==seq)return
      const bpm=read().bpm,step=15/bpm
      const end=mode==='all'?1024:mode==='hook'?read().riff.length:128
      band=createBand(ac,output,bpm,.56)
      const start=ac.currentTime+.08
      let count=0,prev=-1
      current={mode,section,bpm}
      const frame=()=>{
        if(token!==seq||!ac)return
        const t=ac.currentTime
        if(t>=start+step*end&&mode==='all'){stop();return}
        const visible=Math.max(0,Math.floor((t-start)/step))
        const first=mode==='section'?current.section*128:0
        if(visible!==prev){
          prev=visible
          const pos=first+visible%end
          update({mode,step:pos%16,bar:Math.floor(pos/16)+1,section:Math.floor(pos/128),time:pos*step})
        }
        if(count<visible-1)count=visible
        while(start+count*step<t+.145&&(mode!=='all'||count<end)){
          const at=start+count*step,index=first+count%end
          const hook=mode==='hook'
          const flags=hook?{hook,mask:27|(read().guest?32:0)}:{}
          if(at>t-.06)for(const ev of notesAt(read(),index,flags))band.play(ev,at,hook&&ev.row===4?1.19:1)
          count++
        }
      }
      frame()
      timer=setInterval(frame,21)
    }catch{
      stop()
      fail('Could not start the player. Check the selected audio output.')
    }
  }
  // Retain the running beat and effect tails across same-tempo preset taps.
  // Already scheduled notes finish naturally while the next steps read the edit.
  function switchLoop(section){
    if(current?.mode!=='section'||current.bpm!==read().bpm)return false
    current.section=section
    return true
  }
  return {play,listen,level,stop,close,switchLoop,get current(){return current}}
}
