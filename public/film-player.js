// The preview plays the same stereo print used by the encoder. Volume is a
// monitor control and has no effect on the output file.
export function filmPlayer(readGain,draw,repeat,change,error){
  let ac,gain,source,wave,buffer,at=0,duration=0,begin=0,frame=null,previous=-1
  function clock(){
    if(!source)return at
    const t=at+Math.max(0,ac.currentTime-begin)
    return source.loop?t%duration:Math.min(duration,t)
  }
  function tick(){
    if(!source)return
    const t=clock()
    if(t===duration){pause();draw(duration);return}
    if(t-previous>=1/50||t<previous){
      previous=t
      draw(t)
    }
    frame=requestAnimationFrame(tick)
  }
  function pause(){
    cancelAnimationFrame(frame);frame=null
    if(!source)return
    at=clock()
    source.stop();source.disconnect()
    source=null;change(false)
  }
  function load(sound,d){
    pause()
    buffer=null;wave=sound;duration=d;at=0
  }
  function play(){
    if(!wave||source)return
    try{
      if(!ac){
        ac=new AudioContext()
        gain=ac.createGain();gain.gain.value=readGain()**1.5
        gain.connect(ac.destination)
      }
      ac.resume().catch(()=>{pause();error()})
      if(!buffer){
        buffer=ac.createBuffer(2,wave.left.length,wave.rate)
        buffer.copyToChannel(wave.left,0);buffer.copyToChannel(wave.right,1)
      }
      if(at>=duration-.015)at=0
      source=ac.createBufferSource()
      source.buffer=buffer;source.loop=repeat()
      source.connect(gain)
      begin=ac.currentTime+.02
      source.start(begin,at)
      previous=-1;change(true);tick()
    }catch{pause();error()}
  }
  function seek(t){
    const playing=!!source
    pause();at=Math.max(0,Math.min(duration,t))
    if(playing)play()
    else if(wave)draw(at)
  }
  function volume(v){if(gain)gain.gain.setTargetAtTime(v**1.5,ac.currentTime,.012)}
  function close(){
    load(null,0)
    ac?.close().catch(()=>{})
    ac=gain=null
  }
  return {seek,play,pause,load,volume,close,clock,loop(){if(source)seek(clock())},get playing(){return !!source}}
}
