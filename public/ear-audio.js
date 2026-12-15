import {sampleLibrary} from './press.js'
import {goal,initialAdjustment} from './lessons.js'

const {min,max,round,tanh,abs,sqrt}=Math
// The same score drives both what is heard and the after-answer diagram.
export function arrange(q,adjustment=initialAdjustment(q)){
  const {unit,bpm,root,error}=q,{id,beats}=unit
  const a=unit.target==null?error+adjustment:adjustment
  const events=[],step=60/bpm
  let labels=['Kick','Rim']
  const hit=(lane,b,key,n,v,len=0,side=0,draw=true)=>{
    if(b<-.12||b>=beats||v<=0)return
    events.push({lane,b,key,n,v,len,side,draw})
  }
  function kit(b,gain=1,kick=true,extras=true){
    if(kick)hit(0,b,'kick',1,.796*gain)
    if(extras){
      hit(0,b+.505,'open',0,.138*gain,0,.25,false)
      if(b%2===1)hit(0,b,'clap',2,.219*gain,0,-.19,false)
      hit(0,b+.785,'shaker',0,.117*gain,0,-.38,false)
    }
  }
  function chords(b,level=.115,stagger=0){
    for(const [i,n] of [0,3,7,10].entries())hit(0,b+stagger*i,'ep',root+24+n,level,.87,-.33+i*.21,false)
  }
  if(id==='phase'||id==='drift'){
    for(let b=0;b<beats;b++){
      kit(b,1,true,false)
      hit(0,b+.5,'shaker',0,.076,0,-.22,false)
      if(b<2&&id==='phase')continue
      const entry=id==='phase'?b+a/(step*1000):b*bpm/(bpm+a)
      hit(1,entry,'rim',80,.501,.177,.14)
      hit(1,entry,'hat',0,.28,.066,.2,false)
    }
  }else if(id==='half'){
    labels=['Fast clicks','Slow groove']
    for(let b=0;b<beats;b++){
      hit(0,b,'rim',83,.394,0,.16)
      hit(0,b+.5,'shaker',0,.152,0,.38,false)
      if(b%2===0){
        const entry=b*(bpm/2)/(bpm/2+a)
        hit(1,entry,'kick',2,.841)
        if(b%4)hit(1,entry,'clap',0,.268,0,-.21,false)
      }
    }
  }else if(id==='phrase'){
    labels=['Build & fill','New hook']
    for(let b=0;b<beats;b++){
      kit(b,1,b<7||b>=8,true)
      if(!(b%2)&&b<8)chords(b,.104,.003)
      if(b>=4&&b<8){
        const count=[1,2,3,4][b-4]
        for(let j=0;j<count;j++)hit(0,b+j/count,'clap',0,.173+.054*(b-4))
      }
    }
    const entry=8+a
    hit(1,entry,'crash',0,.248)
    for(let k=0;k<13;k++){
      const beat=entry+[0,.75,1.5,2.5,3,3.5][k%6]+Math.floor(k/6)*4
      hit(1,beat,'brass',root+24+[12,10,7,10,7,3][k%6],.312,.41)
      hit(1,beat,'bass',root+(k%3?0:12),.323,.24,0,false)
    }
  }else if(id==='bass'){
    labels=['Old bass','New bass']
    for(let b=0;b<beats;b++){
      kit(b,.67,true);if(b%2===0)chords(b,.081,.004)
      const attenuation=b<4?1:10**(a/20)
      hit(0,b+.25,'bass',root+(b%2?7:0),.451*attenuation,.236,-.06)
      hit(0,b+.775,'bass',root+12,.27*attenuation,.119,-.06)
      if(b>=4){
        hit(1,b,'bass',root+(b%2?3:10),.421,.293,.06)
        hit(1,b+.534,'bass',root+(b%2?10:3),.387,.178,.06)
      }
    }
  }else if(id==='level'){
    labels=['Outgoing','Incoming']
    for(let b=0;b<beats;b++){
      const gain=(b>=4?10**(a/20):1)*.61
      hit(b>=4?1:0,b,'kick',0,.685*gain)
      hit(b>=4?1:0,b+.5,'open',0,.193*gain,0,.27)
      if(b%2)hit(b>=4?1:0,b,'clap',1,.334*gain,0,-.14)
      if(b%2===0)chords(b,.146*gain,.004)
      hit(b>=4?1:0,b+.5,'bass',root,.352*gain,.173)
      if(b>=4)hit(1,b+.78,'shaker',0,.073*gain,0,-.43,false)
    }
  }else if(id==='stems'){
    labels=['First voice','Answer']
    for(let b=0;b<beats;b++){
      kit(b,.746)
      if(b%4===0)chords(b,.103)
      hit(0,b+.5,'bass',root+(b%4===2?7:0),.263,.179,0,false)
    }
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const pos=i*4+[0,.75,1.5,2.5,3][j]
      hit(0,pos,'voice',root+24+[3,7,10,7,3][j],.327*(i<2?1:10**(a/20)),j===4?.481:.328,-.162)
      if(i>=2)hit(1,i*4+[0,.5,1.25,2,2.75][j],'voice',root+36+[7,5,3,0,7][j],.308,j===4?.553:.269,.167)
    }
  }else{
    labels=['Kick','Guide rhythm']
    for(let b=0;b<beats;b++){
      const mid=b>=4&&b<8
      if(!mid){
        kit(b,.857)
        hit(0,b+.5,'bass',root+(b%2?7:0),.326,.237,0,false)
      }
      if(b%4===0){
        for(const [i,v] of [0,3,7,10].entries())hit(0,b,'pad',root+24+v,.106,2.08,.4-i*.24,false)
      }
      if(mid){
        hit(1,b,'rim',75,.203*a/100,0,.23)
        hit(1,b+.5,'shaker',0,.228*a/100,0,-.34)
      }
      if(b===8)hit(0,8,'crash',0,.152,0,0,false)
    }
  }
  return {events,labels,step,beats}
}
export function earClip(q,adjustment,rate=44100){
  const {events,step,beats}=arrange(q,adjustment)
  const frames=round((beats*step+.098)*rate),left=new Float32Array(frames),right=new Float32Array(frames)
  const sound=sampleLibrary(rate)
  for(const {key,n,b,v,len,side} of events){
    const start=round((.039+b*step)*rate),wave=sound(key,n,len)
    const l=v*sqrt(1-side),r=v*sqrt(1+side)
    for(let j=max(0,-start),stop=min(wave.length,frames-start);j<stop;j++){
      left[j+start]+=wave[j]*l;right[j+start]+=wave[j]*r
    }
  }
  for(let i=0;i<frames;i++){
    const g=.58*min(1,(frames-1-i)/(.109*rate))
    left[i]=tanh(left[i])*g;right[i]=tanh(right[i])*g
  }
  return {rate,frames,left,right}
}

export function earPlayer(onProgress){
  let context,source,gain,frame,serial=0,volume=.4
  function level(v){volume=v;if(context&&gain)gain.gain.setTargetAtTime(v**1.5,context.currentTime,.016)}
  function stop(){
    serial++;cancelAnimationFrame(frame)
    if(source){source.onended=null;source.stop();source.disconnect();source=null}
    if(context){context.close().catch(()=>{});context=null;gain=null}
  }
  async function play(q,label,adjustment){
    stop()
    const ticket=serial,ac=context=new AudioContext()
    await ac.resume()
    if(serial!==ticket)return
    const clip=earClip(q,adjustment),buffer=ac.createBuffer(2,clip.frames,clip.rate)
    buffer.copyToChannel(clip.left,0);buffer.copyToChannel(clip.right,1)
    gain=ac.createGain();gain.gain.value=volume**1.5
    source=ac.createBufferSource();source.buffer=buffer;source.connect(gain).connect(ac.destination)
    const t=ac.currentTime+.051
    source.onended=()=>{if(serial===ticket){stop();onProgress(label,1)}}
    source.start(t)
    function update(){
      if(serial!==ticket)return
      onProgress(label,Math.max(0,Math.min(.999,(ac.currentTime-t)/buffer.duration)))
      frame=requestAnimationFrame(update)
    }
    update()
  }
  return {stop,play,level}
}
export function clipSetting(q,label){
  return q.correct===label?goal(q):initialAdjustment(q)
}
