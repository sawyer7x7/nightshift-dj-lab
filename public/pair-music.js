import {makeTrack,genres,palettes,songKeys,wheel,cutId,labelText} from './composition.js'
import {notesAt} from './arrange-track.js'
import {encodeStereo} from './press.js'
import {clubVoices} from './club-voices.js'
import {arrangements} from './club-cuts.js'
import {fullKit,playKit,turnaround} from './club-rhythm.js'

// Two original sides for each session. The third and fourth stems share
// harmony but have deliberately different hooks. Beat times here are
// counted on A, including B's half-time groove in High / Low.
export const pairs=[
  {id:'halo',name:'Afterglow',style:'Melodic house',bpm:124,key:'C minor',code:'5A',partner:'Ren Vale',names:['Ember Sky','Lunar Pool'],root:36,
   colors:['#ed897b','#a19cff'],steps:[0,-4,3,-2],chord:['felt','pad'],lead:['prism','sung'],
   hook:[[7,10,14,15,10,7,5,3],[3,7,10,7,3,0,-2,0]],swing:.009},
  {id:'cherry',name:'Soda pop',style:'Disco funk',bpm:118,key:'A minor',code:'8A',partner:'Zig',names:['Velour','Cherry Cola'],root:33,
   colors:['#ff83b9','#ffd570'],steps:[0,-2,-4,-5],chord:['wah','clav'],lead:['chop','sax'],
   hook:[[7,3,0,3,7,10,7,5],[12,15,14,12,10,7,10,12]],swing:.032},
  {id:'metro',name:'Night bus',style:'Garage',bpm:128,key:'F minor',code:'4A',partner:'Bea',names:['Metro Blue','Second Train'],root:29,
   colors:['#83e6d9','#c3f878'],steps:[0,0,8,10],chord:['organ','tape'],lead:['vibes','dub'],
   hook:[[12,15,19,22,19,17,15,14],[19,12,15,12,10,12,19,17]],swing:.045},
  {id:'gravity',name:'High / low',style:'Breakbeat to hip-hop',bpm:160,ratio:2,key:'E minor',code:'9A',names:['High Wire','Low Gravity'],root:28,
   colors:['#bca2ff','#8deaff'],steps:[0,0,3,-2],chord:['strings','ep'],lead:['zither','nylon'],
   hook:[[12,14,15,19,22,19,17,14],[7,0,3,7,5,3,0,-2]],swing:.018}
]
const bands=['C04','C03','B01','B02','E02','E04','F04','A01'].map((ref,i)=>fullKit(arrangements[ref].band,i===7))
const basses=['round','fmBass','picked','rubber','square','hollow','reese','upright']
export const byPair=Object.fromEntries(pairs.map(p=>[p.id,p]))
export function studioPair(raw){
  const song=makeTrack(raw),g=genres[song.genre],key=song.key
  // Give the two sides different kick timbres. Only the partner's arrangement
  // is transposed. A new edit leaves the pressed catalog master untouched.
  const base=pairs[[1,0,0,1,2,2][song.genre]]
  return {...base,name:'My edit · '+song.title,style:g.name,names:[base.names[0],song.title],
    song,reference:cutId(song),key:songKeys[key]+' minor',code:wheel[key]+'A',bpm:song.bpm,
    colors:palettes[song.palette].slice(2,4),partner:null,root:key<=4?36+key:24+key,
    steps:g.line.map(i=>[0,-4,3,-2][i])}
}
export const pairRequest=p=>p.song?{song:makeTrack(p.song),id:p.id}:{id:p.id}
export function pairFromMessage(m){return m.song?studioPair(m.song):byPair[m.id]}
const safeTitle=s=>labelText(s,28).replace(/[\\/:*?"<>|]/g,'-')
export const practiceName=(p,side)=>(p.song?'Exercise '+p.reference.slice(4)+' - '+safeTitle(p.names[side]):p.names[side])+' - '+p.bpm/(side?p.ratio||1:1)+' BPM '+p.code+' - '+(side?'B':'A')+'.wav'
export const beatsInLoop=32
export const laneNames=['Drums','Lows','Music','Hook']
const {min,max,round,sqrt,tanh}=Math
export function stems(p,side,rate=32000,variation=false){
  const ratio=side?p.ratio||1:1
  const step=60/p.bpm,frames=round(rate*step*beatsInLoop)
  const sound=clubVoices(rate)
  const kit=pairs.findIndex(x=>x.id===p.id)
  const band=bands[kit*2+side],bass=basses[kit*2+side]
  const lanes=laneNames.map(()=>[new Float32Array(frames),new Float32Array(frames)])
  function hit(lane,at,key,pitch,gain,len=0,pan=0,send=0,timed=false){
    const wave=sound(key,pitch,len*step)
    const shifted=timed?at:at+(Math.abs(at-Math.floor(at)-.5)<.02||at%1===.75?p.swing:0)
    for(let echo=0;echo<(send?3:1);echo++){
      const start=round((shifted+.75*echo)*frames/beatsInLoop)%frames
      const amp=gain*(echo?send*(echo===1?1:.43):1)
      const side=echo?echo===1?-.67:.72:pan
      const left=amp*sqrt(1-side),right=amp*sqrt(1+side),[a,b]=lanes[lane]
      let pos=start
      for(let j=0;j<wave.length;j++){
        a[pos]+=wave[j]*left;b[pos]+=wave[j]*right
        if(++pos===frames)pos=0
      }
    }
  }
  const low=[[[.5,0],[1.5,7],[2.5,0],[3.25,12],[3.75,7]],[[0,0],[.75,12],[1.5,7],[2,0],[2.75,12],[3.5,7]],[[0,0],[.75,12],[1.5,7],[2.5,0],[3.25,3]],[[0,0],[1.5,12],[2.5,0],[3.5,7]]]
  const alt=[[[0,0],[.75,12],[1.25,0],[2.5,7],[3.5,12]],[[0,0],[.5,12],[1.25,0],[1.75,7],[2.5,12],[3,0],[3.75,7]],[[.5,0],[1.25,7],[1.75,0],[2.5,12],[3.5,7]],[[0,0],[1.5,12],[3,7]]]
  if(side&&p.song){
    // A dedicated loop for the handoff. Unlike an extended intro, all four
    // parts must be available to the learner. Kick body follows the lows.
    const start=variation?5:2
    for(let i=0;i<128;i++){
      const index=128*start+i
      for(const e of notesAt(p.song,index,{mask:31|(p.song.guest?32:0)})){
        const beat=i*.25+e.at/step
        const lane=[1,0,1,2,3,3][e.row]
        if(e.row===0)hit(0,beat,'hat',0,.099,0,.17,0,true)
        hit(lane,beat,e.inst,e.n,e.gain*[1.09,1.03,1.25,1.12,1.34,1.09][e.row],e.sec/step,e.pan,e.send,true)
      }
      const bar=i>>4,sub=i%16
      // Unique syncopation distinguishes both 8-bar passes in a live take.
      if(variation&&sub===[2,6,14,5,1,10,2,7][bar]){
        hit(0,i*.25+.125,'rim',79,.143,0,.33,.08)
        hit(0,i*.25+.375,'hat',0,.12,0,-.42)
      }
    }
  }else for(let bar=0;bar<8;bar++){
    const down=bar*4,root=p.root+p.steps[(bar>>1)%4],slow=ratio===2
    const minor=((root-p.root+24)%12===0)||root===p.root-5
    const intervals=minor?[0,3,7,10]:[0,4,7,11]
    const kicks=slow?(bar%2?[1,3.5]:[0,1.5]):kit===3?(bar%2?[0,.75,2.5,3.5]:[0,2.5]):kit===2&&side?[0,1.75,2.5]:[0,1,2,3]
    // Preserve the four practice stems and the double-time grid. A tiny
    // attack on the drum bus is still audible with the lows fully cut.
    for(let j=0;j<16;j++){
      const at=down+j*.25
      const send=(inst,n,g,pan=0,send=0,lag=0)=>{
        if(inst==='kick'){
          hit(1,at,inst,n,g*1.37)
          hit(0,at,'hat',0,.101,0,side?.17:-.17)
        }else hit(0,at+lag,inst,n,g,0,pan,send)
      }
      playKit(send,band,bar,j,kicks.includes(j*.25),1,{ghost:!slow,fill:bar===7})
      if(!slow)turnaround(send,band,bar,j,false)
    }
    if(bar===4&&!slow)hit(0,down,side?'splash':'ride',0,.113,0,-.12)
    for(const [b,n] of (side?alt:low)[kit])hit(1,down+b,bass,root+n,n===12?.319:.414,(kit===0?.415:kit===3?.616:.31),0)
    const piano=p.chord[side]
    const voicing=kit===0?(side?[0]:[0,2.5]):kit===1?(side?[0,1.75,3]:[.5,1.5,2.25,3.5]):kit===2?(side?[.5,1.5,2.75]:[0,.75,2.5]):(side?[0,2.5]:[0])
    for(const at of voicing){
      for(const [k,i] of intervals.entries()){
        hit(2,down+at+k*.009,piano,root+24+i,piano==='pad'?.099:.119,piano==='strings'||piano==='pad'?4.8:kit===1?.433:.934,(k-1.5)*.29,.106)
      }
    }
    let entry=(side?[[0,.75,2,2.5],[.5,1.5,2.25,3.5],[.75,1.5,2.75,3.25],[0,.75,1.75,2.75]]:[[.5,1.25,2.5,3.25],[.25,1.5,2,2.75],[.5,1.25,2.5,3.75],[0,1.25,2.25,3.5]])[kit]
    if(variation)entry=bar%2===0?[.5,1.25,2.75,3.5]:[0,.75,2.5,3]
    if(kit===1||variation){
      for(const k of [0,1.5,3])hit(0,down+k+.125,'rim',kit===1?69:78,.059,.124,-.46,.127)
    }
    const motif=p.hook[side],voice=p.lead[side]
    for(let j=0;j<4;j++){
      if((bar===3&&j>1)||(bar===6&&j===0)||(bar===7&&j===3)||slow&&j%2===1)continue
      const k=(bar%2)*4+j
      const n=p.root+24+motif[variation?(k+3)%8:bar===5?7-k:k]
      const length=slow?1.25:j===2?.52:.345
      const take=voice==='sung'?'velvetVox':voice==='chop'?(k%2?'answerVox':'breathVox'):voice
      const vocal=take!==voice
      hit(3,down+entry[j],take,n,vocal?.135:voice==='zither'?.268:voice==='vibes'?.159:.212,length,side?.119:-.12,vocal?.082:.225)
      if(voice==='sung'||slow)hit(3,down+entry[j]+.013,slow?'ep':'strings',n+(slow?12:0),.083,length*1.34,-.33,.165)
      if((variation&&j===0)||kit===2&&side&&j===3)hit(3,down+entry[j]+.25,'breathVox',n+7,.055,.17,.33,.092)
      if(j===1&&(bar===2||bar===5))hit(3,down+entry[j]+.25,'bell',n+12,.124,.725,-.41,.26)
    }
  }
  // Leave gain for two decks. Muting or soloing never changes other stems.
  for(const pair of lanes)for(const arr of pair)for(let i=0;i<frames;i++)arr[i]=tanh(arr[i])*.41
  const trace=[]
  for(let j=0;j<1024;j++){
    const end=Math.floor((j+1)*frames/1024)
    let sum=0
    for(let i=Math.floor(j*frames/1024);i<end;i+=8){
      let v=0
      for(const [left] of lanes)v+=left[i]
      sum=max(sum,Math.abs(v))
    }
    trace.push(min(1,sum*1.96))
  }
  return {frames,rate,lanes,trace}
}

export function practiceMaster(p,side,rate=44100,split=false){
  const wave=stems(p,side,rate),bpm=p.bpm/(side?p.ratio||1:1)
  const alternate=stems(p,side,rate,true)
  const blocks=5,frames=round(blocks*beatsInLoop*rate*60/p.bpm)
  const left=new Float32Array(frames),right=new Float32Array(frames)
  let peak=0
  const hook=split?[new Float32Array(frames),new Float32Array(frames)]:null
  // Full versions include intros, two hook variations and a 32-beat outro.
  for(let j=0;j<blocks;j++){
    const offset=round(j*beatsInLoop*rate*60/p.bpm),end=round((j+1)*beatsInLoop*rate*60/p.bpm)
    for(let i=offset;i<end;i++){
      const pos=(i-offset)%wave.frames,b=(i-offset)/wave.frames*beatsInLoop
      let a=0,c=0,instrumentL=0,instrumentR=0
      for(let k=0;k<4;k++){
        const [L,R]=((j===2&&b>=16)||j===3?alternate:wave).lanes[k]
        const w=k===3?j===0||j===4?0:j===2&&b<16?.15:1:k===2&&(j===0&&b<16||j===4&&b>=16)?.26:k===1&&j===2&&b>=8&&b<16?.095:1
        if(k===3&&split){instrumentL=a;instrumentR=c}
        a+=w*L[pos];c+=w*R[pos]
      }
      const fade=min(1,(frames-1-i)/(.029*rate))
      left[i]=tanh(a*1.93)*fade;right[i]=tanh(c*1.93)*fade
      if(hook){hook[0][i]=left[i]-tanh(instrumentL*1.93)*fade;hook[1][i]=right[i]-tanh(instrumentR*1.93)*fade}
      peak=max(peak,Math.abs(left[i]),Math.abs(right[i]))
    }
  }
  const scale=.875/peak
  for(let i=0;i<frames;i++){left[i]*=scale;right[i]*=scale}
  if(hook)for(let i=0;i<frames;i++){hook[0][i]*=scale;hook[1][i]*=scale}
  return {frames,rate,bpm,left,right,...(hook?{hook,hookAt:wave.frames}:{})}
}
export function practiceWave(p,side){
  const master=practiceMaster(p,side),ratio=side?p.ratio||1:1
  const title=(p.song?'Exercise '+p.reference.slice(4)+' - '+p.names[side].replace(/[^\x20-\x7e]/g,'?'):p.names[side])
  const meta=[['INAM',title],['IART','Nightshift Lab'],['IPRD','Practice crate'],['ICMT',master.bpm+' BPM / '+p.key+' / '+p.code+' / '+(side?'B':'A')]]
  return encodeStereo(master,practiceName(p,side),meta,[0,32,64,96,128].map(b=>b/ratio))
}
