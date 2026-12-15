import {radio} from './single-audio.js'
import {deckMix,equalPower} from './layers.js'
import {records} from './arcade.js'
import {rehearsal} from './engine.js'
// Original sixteen-bar soundcheck in A minor. Times are scheduled on the audio
// clock in sixteenth notes so the groove is independent of the GPU frame rate.
export function groove(ac,destination,start,game=null){
  if(game?.single)return radio(ac,destination,start,game)
  const sum=ac.createGain(),compress=ac.createDynamicsCompressor(),delay=ac.createDelay(),wet=ac.createGain()
  compress.threshold.value=-15;compress.ratio.value=3;compress.attack.value=.009;compress.release.value=.16
  sum.gain.value=.83;sum.connect(compress).connect(destination)
  const record=game?.record||0,{bpm,swing}=records[record],time=60/(game?.bpm||bpm)
  const phrase=game?game.events:rehearsal.map(([s,kind])=>({kind,at:s*2}))
  const feedback=ac.createDelay(),send=ac.createGain(),returnGain=ac.createGain()
  send.gain.value=0;feedback.delayTime.value=time;returnGain.gain.value=.47
  sum.connect(send).connect(feedback).connect(returnGain).connect(compress)
  returnGain.connect(feedback)
  wet.gain.value=.21;delay.delayTime.value=time*.75;delay.connect(wet).connect(sum);wet.connect(delay)
  let bus=sum
  const parts=game?.free?[ac.createGain(),ac.createGain()]:null
  if(parts){
    for(const [i,part] of parts.entries()){
      part.gain.value=1-i
      part.connect(sum);part.connect(delay)
    }
    game.applyFade=(x,t=ac.currentTime)=>{
      const amounts=equalPower(x)
      for(let i=0;i<2;i++){
        parts[i].gain.cancelScheduledValues(t)
        parts[i].gain.setTargetAtTime(amounts[i],t,.016)
      }
    }
  }
  const samples=ac.createBuffer(1,ac.sampleRate*1.5,ac.sampleRate)
  const data=samples.getChannelData(0)
  let seed=7
  for(let i=0;i<data.length;i++){seed=seed*16807%2147483647;data[i]=seed/1073741824-1}
  const hz=key=>440*2**((key+(game?.shift||0)-69)/12)
  function env(source,at,len,v,pan=0,echo=false,attack=.004){
    const g=ac.createGain(),st=ac.createStereoPanner()
    st.pan.value=pan
    g.gain.setValueAtTime(.00001,at);g.gain.linearRampToValueAtTime(v,at+attack)
    g.gain.exponentialRampToValueAtTime(.00001,at+len)
    source.connect(g).connect(st).connect(bus);if(echo&&bus===sum)st.connect(delay)
  }
  function tone(at,f,type,v,len,pan=0,echo=false,attack=.004,end=0){
    const osc=ac.createOscillator();osc.type=type;osc.frequency.setValueAtTime(f,at)
    if(end)osc.frequency.exponentialRampToValueAtTime(end,at+.085)
    env(osc,at,len,v,pan,echo,attack);osc.start(at);osc.stop(at+len+.01)
  }
  function noise(at,f,v,len,pan=0,attack=.002){
    const src=ac.createBufferSource(),filter=ac.createBiquadFilter()
    src.buffer=samples;filter.type=f<5000?'bandpass':'highpass';filter.frequency.value=f;filter.Q.value=.72
    src.connect(filter);env(filter,at,len,v,pan,false,attack);src.start(at);src.stop(at+len+.01)
  }
  const chords=[[60,64,67,71],[57,60,64,67],[59,62,64,67],[59,62,64,69]]
  const bass=[33,29,36,31]
  const riff=[
    [76,79,81,84,83,81,79,76],[72,76,81,76,79,83,84,79],
    [69,72,74,79,72,83,79,76],[64,67,69,71,72,69,67,64],
    [76,84,79,83,81,79,76,74],[72,74,76,79,81,84,83,76],
    [67,69,76,79,72,69,76,67],[69,76,72,71,67,72,69,64]
  ][record]
  let mode='opening',changedAt=-64,bassLine=0,deck=0,echoBeat=-99
  const vowels=new Map()
  function vowel(t,key,dur,open){
    // Voiced, wordless chops. Harmonics follow the note while the vowel
    // formants stay in place. A short pitch scoop softens each entrance.
    const f=hz(key),id=key*2+Number(open)
    if(!vowels.has(id)){
      const real=new Float32Array(41),imag=new Float32Array(41)
      const peaks=open?[[730,135,1],[1140,118,.63],[2520,210,.23]]:[[402,122,.88],[882,132,.68],[2240,204,.15]]
      for(let n=1;n<=40;n++){
        let scale=.12/n
        for(const [center,width,amount] of peaks)scale+=amount*Math.exp(-.5*((f*n-center)/width)**2)/Math.pow(n,.54)
        imag[n]=scale
      }
      vowels.set(id,ac.createPeriodicWave(real,imag))
    }
    const v=ac.createOscillator(),amp=ac.createGain(),pan=ac.createStereoPanner()
    v.setPeriodicWave(vowels.get(id));v.frequency.setValueAtTime(f*.963,t)
    v.frequency.exponentialRampToValueAtTime(f,t+.04)
    v.frequency.linearRampToValueAtTime(f*1.004,t+dur*.68)
    v.frequency.exponentialRampToValueAtTime(f*.993,t+dur)
    pan.pan.value=open?-.095:.085
    amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(.121,t+.015)
    amp.gain.linearRampToValueAtTime(.084,t+dur*.46);amp.gain.exponentialRampToValueAtTime(.0001,t+dur)
    v.connect(amp).connect(pan).connect(sum);pan.connect(delay)
    v.start(t);v.stop(t+dur+.01)
  }
  // A soft electric piano. The lower partial rings past the short hammer,
  // with a slightly detuned overtone on the other side of the stereo field.
  function keys(t,f,accent){
    const body=accent?.11:.084
    tone(t,f*.5,'sine',body,accent?1.14:.83,-.12,false,.016)
    tone(t+.005,f*1.0025,'sine',.056,accent?.79:.58,.2,true,.012)
    tone(t,f*1.5,'sine',.025,.27,-.27,true,.006)
    tone(t+.003,f*2.01,'sine',.013,.165,.29,false,.006)
  }
  function schedule(i){
    const bar=i>>4,step=i%16,beat=Math.floor(i/4)
    const t=start+i*time/4+(i%2?swing:0)
    if(step%4===0){
      for(const event of phrase){
        if(event.at!==beat)continue
        if(event.kind==='echo'){echoBeat=beat;continue}
        mode=event.kind;changedAt=beat
        if(mode==='swap'||mode==='transition')bassLine=1-bassLine
        if(mode==='transition')deck=1-deck
      }
      if(beat===echoBeat){
        send.gain.setTargetAtTime(.67,t,.019);send.gain.setTargetAtTime(0,t+time*.97,.016)
      }
    }
    const layers=parts?deckMix(game,i/4):null
    if(layers){
      bassLine=layers.bass
      deck=0
      game.applyFade(layers.x,t)
    }
    const age=beat-changedAt,group=(Math.floor((bar+(!game&&bar>=9?-1:0))/2)+deck+record)%4
    const breakdown=layers?layers.breaking:mode==='break'&&age<16,peak=layers?layers.peak:mode==='return'&&age<16
    const dropKeys=!game&&beat>=48&&beat<56
    const xtra=layers?layers.drums&&!breakdown:mode==='drums'&&age<9,layer=layers?0:mode==='blend'?Math.min(1,(age+1)/10):mode==='mashup'?1:0
    const kick=record===6&&bar%4===2?[0,6,10].includes(step):record===7?[0,7,8].includes(step):record===2?[0,6,10].includes(step):record===3?[0,3,10,14].includes(step):step%4===0
    if(kick&&!breakdown&&(!dropKeys||step===0)){
      tone(t,164,'sine',.74,.45,0,false,.002,49)
      tone(t,93,'sine',.17,.105,0,false,.002,51)
      noise(t,3200,.11,.024)
    }
    if((step===4||step===12)&&!breakdown&&!dropKeys){
      for(let j=0;j<3;j++)noise(t+.009*j,1150+440*j,.27-j*.047,j===2?.29:.068,(j-1)*.23)
      tone(t,185,'triangle',.073,.13)
    }
    if(step%4===2&&!dropKeys&&(game||bar!==8))noise(t,7300,.16,peak?.27:.18,.24)
    if(step%2&&(bar>=2||record===2)&&!breakdown&&!dropKeys)noise(t,9200,.036+(step%4===3?.036:0),.079,-.42)
    if([3,7,10,15].includes(step)&&bar>=2&&!breakdown)tone(t,step===10?402:538,'sine',.056,.154,-.38,false,.003,260)
    if(xtra&&[1,3,6,10,13,14,15].includes(step)){
      tone(t,hz([55,62,57][step%3]),'triangle',.147,.157,(step%3-1)*.53,false,.002,91)
      noise(t,2340,.14,.073)
    }
    if(((layers?layers.vocal:mode==='vocal'||mode==='mashup')||game?.deck===3&&bar%8===7)&&[0,3,6,10,14].includes(step)){
      const degree=[0,1,2,1,0][[0,3,6,10,14].indexOf(step)]
      vowel(t,chords[group][degree]-(record===3?12:0),Math.min(step===0?.53:.305,time*(step===0?.76:.51)),[0,6,10].includes(step))
    }
    if(layer&&[1,4,7,10,13].includes(step)){
      const key=chords[group][step%4]
      tone(t,hz(key+12),'triangle',.071*layer,.327,.42,true,.011)
      tone(t+.013,hz(key),'sine',.068*layer,.43,-.34)
    }
    const specialBass=[
      [2,3,6,10,13,15],[0,3,4,7,10,11,14],[0,3,6,10,12,15],[0,6,9,13]
    ][record-4]
    const pattern=bassLine?[0,3,6,7,11,14]:specialBass|| (record===1?[0,2,4,6,10,11,14]:bar%2?[2,5,7,10,12,15]:[2,3,6,9,10,14])
    if(!breakdown&&!dropKeys&&pattern.includes(step)){
      const n=bass[group]+(step===3||step===12?12:step===15?7:0),f=hz(n)
      const dur=(step===3||step===5||step===9||step===15)?.18:.39
      tone(t,f,'sine',.37,dur,0,false,.008);tone(t,f*2,'triangle',bassLine?.173:.105,dur*.77)
      if(bassLine)tone(t,f*3,'sine',.068,dur*.52)
    }
    if(!dropKeys&&(!breakdown||record===4)){
      const c=chords[group]
      if(record===4&&step%2===0){
        const n=c[((step>>1)+bar)%4]+12
        tone(t,hz(n),'sine',.088,.47,(step/8-1)*.5,true,.009)
        tone(t,hz(n+12),'triangle',.024,.184,.4,false,.006)
      }
      if(record===5&&[2,5,6,10,13].includes(step)){
        for(const [i,n] of c.entries()){
          tone(t+i*.009,hz(n+12),'triangle',.058,.153,.31,false,.002)
          tone(t+i*.009,hz(n),'sine',.078,.218,-.22,true,.004)
        }
        noise(t,4600,.047,.041,.3)
      }
      if(record===6&&[0,3,7,10,14].includes(step)){
        for(const n of c){
          tone(t,hz(n),'sine',.058,.298,-.3,false,.009)
          tone(t,hz(n)*3,'sine',.028,.219,.27,step===7,.004)
        }
        if(bar%4===3&&step===14)vowel(t,c[1],.23,true)
      }
      if(record===7&&step%4===2){
        for(const n of c.slice(1))tone(t,hz(n),'triangle',.087,.167,.3,true,.005)
        noise(t,1670,.085,.088,-.17)
      }
    }
    if(parts)bus=parts[0]
    if(!dropKeys&&([0,6,11].includes(step)||breakdown&&step===8)){
      const c=chords[group],long=step===0||breakdown
      c.forEach((n,j)=>{
        tone(t+j*.004,hz(n),'sine',long?.078:.058,long?1.78:.66,(j-1.5)*.245,false,long?.043:.011)
        tone(t+j*.004,hz(n)*2.003,'triangle',.021,long?.69:.31,(1.5-j)*.18)
      })
    }
    if((bar>=2||game)&&[2,5,8,11,14].includes(step)&&(bar%2===1||mode==='melody'||peak||breakdown||deck)){
      const n=riff[(bar+step*3)%8],f=hz(n)
      keys(t,f,step===2||step===11)
    }
    if(parts){
      bus=parts[1]
      const phrase=bar%2?[0,3,5,7,10,14]:[0,2,6,9,11,13,15]
      const c=chords[group]
      if(phrase.includes(step)){
        const j=phrase.indexOf(step),key=c[[0,2,3,1,2,1,3][j]]
        const f=hz(key+(j===3||j===6?12:0))
        const length=j===0||j===4?.85:.49
        tone(t,f,'triangle',.107,length,.21,false,.006)
        tone(t+.005,f*.5,'sine',.071,length*1.13,-.19,false,.011)
        tone(t,f*2.001,'sine',.041,length*.57,-.21,false,.006)
      }
      if(step===0||step===7||step===12)for(const n of [c[1],c[3]]){
        tone(t,hz(n),'sine',.071,1.364,-.17,false,.037)
      }
      bus=sum
    }
    if(!game&&i===128||game&&breakdown&&age===5&&step%4===0)noise(t,5800,.102,1.48,.06,1.27)
    if(peak&&age===0&&step%4===0||mode==='transition'&&age===0&&step%4===0)noise(t,6100,.18,1.38,.28)
    if(!game&&i>135&&i<144)noise(t,1600,.029*(i-135),.109,.15)
  }
  let current=0
  return until=>{
    while(current<(game?.preview?Infinity:game&&!game.lesson?512:256)&&start+current*time*.25<until-.000001){
      if(start+current*time*.25>ac.currentTime-.064)schedule(current)
      current++
    }
  }
}
