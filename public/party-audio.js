import {sampleLibrary} from './press.js'
import {streetParties} from './night-out.js'
import {partyBeats,pulseIn,replyPattern} from './street-rhythm.js'

// Independent scores for the four corners of the night train. Notes are
// MIDI pitches. Each number in the groove is a sixteenth within the bar.
const arrangements=[
  {roots:[36,41,32,34],chords:[[55,58,63,67],[53,56,60,63],[55,60,63,70],[53,58,62,65]],
    kick:[0,4,8,12],bass:[[0,0,1.45],[2,12,1.27],[5,0,2.21],[8,7,1.3],[10,0,2],[13,12,1.4],[15,7,.75]],
    kit:4,low:'picked',top:'hiHat',accent:'handTamb',stab:'wah',keys:[2,3,7,10,14],lead:'sax',hook:[0,2,3,1],swing:.085},
  {roots:[30,38,35,37],chords:[[54,57,61,64],[54,57,61,66],[54,57,59,62],[53,56,59,61]],
    kick:[0,7,10],bass:[[1,0,2.9],[5,7,1.63],[7,12,1.2],[9,0,2.3],[12,0,1.03],[14,12,1.8]],
    kit:9,low:'square',top:'chick',accent:'block',stab:'organ',keys:[2,6,9,13],lead:'chop',hook:[2,0,1,3],swing:.206},
  {roots:[43,39,34,41],chords:[[55,58,62,65],[55,58,62,67],[53,58,62,69],[53,57,60,67]],
    kick:[0,6,8,14],bass:[[0,0,2.8],[3,7,2.63],[6,0,1.3],[8,0,2.53],[11,12,1.88],[14,7,1.5]],
    kit:8,low:'upright',top:'grain',accent:'bongoHit',stab:'clav',keys:[2,5,7,10,12,15],lead:'pan',hook:[3,1,2,0],swing:.128},
  {roots:[33,29,36,31],chords:[[52,57,60,64],[53,57,60,64],[52,55,59,62],[50,55,59,64]],
    kick:[0,4,8,12],bass:[[2,0,1.9],[6,0,1.7],[9,7,.79],[10,0,1.79],[14,12,1.4]],
    kit:5,low:'fmBass',top:'ride',accent:'drop',stab:'halo',keys:[0,8],lead:'harp',hook:[1,3,2,0],swing:.038}
]
const {min,round,sqrt,tanh,PI,sin}=Math
function stereo(frames,rate){
  return {left:new Float32Array(frames),right:new Float32Array(frames),frames,rate}
}
export function partyMusic(area,tier,rate=44100){
  const {bpm}=streetParties[area],band=arrangements[area]
  const slots=replyPattern(area,tier),step=rate*15/bpm
  const song=stereo(round(partyBeats*4*step),rate)
  const reply=stereo(round(rate*.39),rate)
  const voice=sampleLibrary(rate)
  const put=(dest,samples,at,level,pan=0)=>{
    const offset=round(at*step)
    const left=level*sqrt(1-pan),right=level*sqrt(1+pan)
    const len=min(dest.frames-offset,samples.length)
    for(let j=0;j<len;j++){
      dest.left[j+offset]+=samples[j]*left;dest.right[j+offset]+=samples[j]*right
    }
  }
  // The host's clap has a short pitched tail, easy to hear over the hats.
  put(reply,voice('clap',area%3),0,.332,-.13)
  put(reply,voice('rim',[80,76,83,85][area]),.034,.189,.17)
  put(reply,voice('clap',(area+2)%3),.101,.154,.36)
  const clap=(at,volume)=>{
    const p=round(at*step)
    for(let j=0;j<reply.frames&&p+j<song.frames;j++){
      song.left[p+j]+=reply.left[j]*volume
      song.right[p+j]+=reply.right[j]*volume
    }
  }
  const hit=(when,kind,k,g,len=1,pan=0,echo=0)=>{
    const sound=voice(kind,k,len*step/rate)
    put(song,sound,when,g,pan)
    if(echo){
      put(song,sound,when+3.01,g*echo,-.59)
      put(song,sound,when+6.02,g*echo*.47,.62)
    }
  }
  for(let b=0;b<10;b++){
    const s=b*16,r=Math.max(0,b-1)>>1,slot=r%4
    const intro=b===0,end=b===9
    const chord=band.chords[slot],root=band.roots[slot]
    const drums=n=>s+n+(n%2?band.swing:0)
    if(intro||end){
      // The count stays on four quarters, but the prop and the band
      // change with each neighborhood. Leave the host's clap alone.
      if(end)hit(s,'splash',1,.124)
      for(let i=0;i<4;i++)hit(s+i*4,band.accent,i,i===0?.18:.128)
    }
    if(b>0)for(const n of band.kick)hit(drums(n),'kick',band.kit,.441)
    if(area===1&&b%2===0)hit(s+15.21,'kick',band.kit,.216)
    if(area===2){
      hit(s+3.12,'tom',55,.112,1,-.51)
      hit(s+11.13,'rim',64,.099,1,.38,.129)
    }
    for(let i=0;i<4;i++){
      const u=s+i*4
      const level=area===3?.57:1
      if(!intro&&i%2===0)hit(u+.031,band.top,0,.069*level,1,-.25)
      hit(u+2.017,band.top,i%3,(intro?.098:.154)*level,1,.31)
      if(!intro&&(area===1||i%2===area%2))hit(drums(i*4+3),band.accent,i,.092,1,-.36)
      if(b>2&&i!==2)hit(drums(i*4+1),area===2?'guiro':'grain',i,.064,1,-.19)
      if(b%2&&b<9&&pulseIn(slots[r],i)||end&&i!==3)clap(u,1)
    }
    if(!intro)for(const [n,up,len] of band.bass){
      hit(drums(n),band.low,root+up,(up? .196:.273)*(area===2?.78:1),len)
    }
    for(const [j,note] of chord.entries()){
      const spread=(j-1.5)*.31
      for(const at of band.keys){
        hit(drums(at)+.029*j,band.stab,note,area===3?.068:area===1?.066:.085,
          area===3?8.72:j%2?1.78:1.33,spread,.108)
      }
      if(area!==3)hit(s+.04*j,b<5?'pad':'strings',note+12,.035,15.91,spread)
    }
    if(area===3){
      for(let j=0;j<8;j++)hit(s+2*j,'bell',chord[[0,2,1,3,2,1,3,1][j]]+12,.042,2.89,sin(j*1.67)*.51,.206)
    }
    // Leave space for the reply, then play a turnaround on the train bell.
    const phrase=intro||end?[[0,3,6,10],[2,6,9,14],[0,5,8,13],[0,6,11,14]][area]:b%2?[2,7,14]:[6,14]
    for(const [j,n] of phrase.entries()){
      const pitch=chord[band.hook[(j+slot)%4]]+(area===1||area===0?0:12)
      const take=band.lead==='chop'?(j%2?'answerVox':'breathVox'):band.lead
      hit(drums(n),take,pitch,(intro||end?.138:.106)*(take===band.lead?1:.64),j===1?2.97:1.77,.06,.195)
    }
    if(b===4||b===8)hit(s+2,'rise',1,.059)
  }
  for(const pcm of [song.left,song.right]){
    for(let i=0;i<pcm.length;i++){
      const attack=min(1,i/32),release=min(1,(pcm.length-i-1)/(rate*.29))
      pcm[i]=.78*tanh(pcm[i]*1.34)*attack*release
    }
  }
  return [song,reply]
}
