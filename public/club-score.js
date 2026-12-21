import {crates,tracks} from './club-crate.js'
import {arrangements} from './club-cuts.js'
import {playKit,turnaround} from './club-rhythm.js'

const scale=[0,2,3,5,7,8,10]
const kicks=[
  ['038a','069b','037a','058af','039b'],
  ['048c','0478c','048c','048ce','048c'],
  ['048c','048c','048c','048c','048c'],
  ['048c','048c','048c','048c','048c'],
  ['069','03a','069b','037a','049c'],
  ['0a','0a','07a','0a','069a']
]
const phrases=[
  ['036aegjn','368bdhkp','0279cgjm','0357cgjq','267achjo'],
  ['23679chl','0379beim','036bchkp','267adgin','0258bdjo'],
  ['06aegmqv','267beins','026aghkn','0368egkn','257begjp'],
  ['367abgkn','26afgjmn','026abgko','36abgiln','267aegkn'],
  ['037aegkn','036abejm','067achkp','02579ein','237behko'],
  ['038beiot','036aegno','026bdfik','027ahmqu','0369ceko']
]
const strums={ep:['06b','26b','069e','036a','069'],pluck:['26ae','036be','26a','167ace','36be'],
  organ:['267ae','36b','26ae','26ae','136ae'],guitar:['257ade','26ae','367ae','2569be','2367ade'],pad:['0'],strings:['0']}
const mask=(row,step)=>row.includes(step.toString(16))
const degree=(root,d)=>root+12*Math.floor(d/7)+scale[((d%7)+7)%7]
const bassRange=n=>n>43?n-12:n<29?n+12:n
export const leadSteps=song=>[...phrases[song.group][song.slot]].map(n=>parseInt(n,36))
export function backingChord(song,bar){
  const bars=song.group===0||song.group===4?1:2
  const start=song.chords[Math.floor(bar/bars)%4],note=bassRange(degree(song.root,start))
  return {note,chord:[0,2,4,6].map(d=>degree(song.root,start+d)-degree(song.root,start))}
}

// The opening figure returns in the spaces left by the lead. The breakdown
// starts on a different note of the same figure over the current chord.
function phraseAt(add,cut,{ref,bar,j,t,note,intro,out,hush,full,turn,part,fill}){
  if(out||fill&&j>=10)return
  const f=cut.feature,odd=bar%2
  if((intro||hush)&&turn<4){
    // Only answer these particular calls. Keep the instrumental on the
    // Music stem so a DJ can isolate just the singer in the intro.
    if(ref==='A02'&&[2,10,14].includes(j)){
      for(const k of [0,2,4])add(2,t+k*.009,'nylon',note(k)+24,.091,.56,.18,.14)
    }
    if(ref==='A03'&&j===(odd?6:0)){
      for(const k of [0,2,6])add(2,t+k*.006,'ep',note(k)+24,.107,2.48,-.23,.235)
    }
    if(ref==='A04'&&[8,14].includes(j))add(2,t,'sax',note(j===8?2:0)+24,.154,.79,.29,.173)
    if(ref==='B02'&&(j===0||odd&&j===10)){
      for(const k of [0,4,6])add(2,t,'tape',note(k)+24,.095,j?1.4:3.66,(k-3)*.127,.17)
    }
    if(ref==='E03'&&[2,7,11,14].includes(j))add(2,t,'vibes',note(j===7||j===11?4:7)+24,.109,.85,.31,.215)
    if(ref==='C01'&&[3,10,13].includes(j))add(2,t,'kalimba',note(odd?6:4)+24,.106,.92,-.28,.34)
    if(ref==='C05'&&[2,6,10,13].includes(j))add(2,t,'zither',note(j===6?6:4)+24,.185,1.25,.22,.37)
  }
  const step=f.steps[odd].indexOf(j)
  if(step<0)return
  const {type,name}=f,voice=type==='voice'
  if(intro){
    if(bar<(type==='drums'?4:type==='bass'?2:0)||bar===6)return
  }else if(hush){
    if(turn>4||turn===1&&voice)return
  }else if(full){
    if(turn<6&&(turn!==0||step>1||part))return
  }else if(turn>3||bar%16>=8&&turn<2)return
  const index=step+(odd?f.steps[0].length:0)
  const n=f.notes[(index+(hush||part?2:0))%f.notes.length]
  const gain=f.level*(intro?(bar>=4?.66:1):hush?.87:full?(turn===0?.57:.69):.7)
  const length=f.length*(step%2?.76:1)
  if(type==='chord'||type==='air'){
    const chord=type==='air'?[0,4,9]:[0,2,6]
    for(let k=0;k<3;k++){
      const midi=note(chord[k])+24+(k<n?12:0)
      const p=midi>80?midi-12:midi
      add(2,t+k*(name==='wah'?.014:.007),name,p,gain*(k===2?.9:1),length,(k-1)*.39,.186)
    }
  }else{
    const midi=note(n)+(name==='acid'||ref==='A04'?12:24)
    const d=midi>(voice?71:81)?midi-12:midi<50&&voice?midi+12:midi
    const accent=(index%3?.91:1)*(j%2?.93:1)
    add(voice?3:2,t,name,d,gain*accent,length,odd?.17:-.182,voice?.27:.214)
  }
}

// Two call and response phrases for each style. Leave entire bars
// empty between them. Counts in a phrase are sixteenths within a bar.
const replies=[
  ['06b','3a','079','4c','27be'],
  ['36ad','08','69c','2be','057a'],
  ['0a','3b','06e','29c','0'],
  ['37be','06a','27ab','3ae','47ad'],
  ['26b','037c','3ae','26af','19b'],
  ['0','6e','037ab','2eb','39c']
]
const responseBars=[[1,6],[2,5],[3,7],[1,3,6],[2,4,7],[3,6]]
function replyAt(add,voice,song,{part,turn,j,t,note,pitched,full,lift,hush}){
  const {group:g,slot:v,motif}=song
  const long=voice==='sung'||voice==='choir'
  const sample=long||voice==='chop'||voice==='reverseVox'||voice==='phoneVox'
  if(hush){
    if(turn<4&&j===0&&turn%2===v%2){
      const name=long?voice:sample?'reverseVox':'vowel'+((v+turn)%5)
      add(3,t,name,note(2)+24,sample?.192:.154,2.75,-.18,.37)
      if(turn>1)add(3,t+.017,'choir',note(4)+24,.122,2.41,.35,.3)
    }
    return
  }
  const pass=responseBars[g].indexOf(turn)
  if(pass<0){
    if(full&&turn%4===0&&j===[10,6,14,3,11][v])add(3,t,voice,pitched(motif[0])+24,sample?.184:.145,.77,.07,.31)
    return
  }
  const call=replies[g][(v+pass+part)%5]
  const pos=call.indexOf(j.toString(16))
  if(pos<0||long&&pos%2||lift&&j>=10)return
  const d=motif[(pos+part*2+pass*3)%8]
  const octave=g===0&&v===3&&pitched(d)>=39?12:24
  const len=long?(pos?1.46:1.93):voice==='reverseVox'?.61:j%2?.36:.58
  const strength=voice==='choir'?.171:voice==='phoneVox'?.199:sample?.227:voice==='whisper'?.194:.165
  const answer=pos>0&&pos===call.length-1&&!long
  const sound=answer&&g===4?'chop':answer&&g===5?'whisper':voice
  add(3,t,sound,pitched(d)+octave,strength*(full?1:.81)*(pos?.86:1),len,pos?.21:-.129,g===3?.156:.316)
  if(long&&pass===1&&pos===0)add(3,t+.014,'choir',note(4)+24,.115,1.68,.33,.28)
}

// Cue markers, the written hook and the clean exit survive every arrangement.
export function score(id,{separateLead=false}={}){
  const song=tracks[id]
  if(!song)throw Error('Unknown Nightshift cut')
  const {slot:v,group:g,root,bars,chords,hits,keys,lead,motif,bpm}=song
  const swing=crates[g].swing,sec=60/bpm
  const notes=[]
  function add(lane,at,name,midi,level,beats=0,pan=0,send=0){
    if(level<=0||at>=song.beats)return
    notes.push({lane,at,name,midi,level,len:beats*sec,pan,send})
  }
  const cut=arrangements[song.ref],{band,comp,bass:synth,voice}=cut
  const leadHits=leadSteps(song)
  const arp=[0,2,4,6,7,6,4,2]
  const stabs=strums[keys][v%strums[keys].length]
  const stepSize=(g===0||g===4)?1:2
  const broken=g===0||g===4||g===5
  const groove=8,hook=24,pause=bars-32,returnBar=bars-24,outro=bars-8
  for(let bar=0;bar<bars;bar++){
    const beat=bar*4,turn=bar%8,even=bar%2===0
    const intro=bar<groove,out=bar>=outro,hush=bar>=pause&&bar<returnBar
    const full=bar>=hook&&bar<pause||bar>=returnBar&&!out
    const lift=bar>=hook-4&&bar<hook||bar>=returnBar-4&&bar<returnBar
    const fill=turn===7,launch=fill&&lift,arrival=bar===hook||bar===returnBar
    const final=bar===bars-1,part=bar>=returnBar?1:0
    const start=bar<(cut.feature.type==='drums'?6:4)||bar>=bars-4
    const top=full?1:out||intro?.71:lift?.86:.84
    const harmony=chords[Math.floor(bar/stepSize)%4]
    const note=d=>degree(root,harmony+d)
    const pitched=d=>degree(root,d)
    const bass=bassRange(note(0))
    const time=j=>beat+j*.25+(j%2?swing:0)
    const thin=hush||fill&&launch,ghost=(turn+v)%4
    const cymbal=['air','splash','ride','crash','handTamb'][(g+v+part)%5]
    if(arrival||bar===8||bar===pause||bar===outro){
      if(cymbal!=='air'||bar!==outro)add(0,beat,cymbal,v,arrival?.165:.106,0,-.25,.23)
    }
    if(launch||bar===pause-1){
      if(v===0||v===3)add(2,(bar+1)*4-1.99/sec,'rise',0,launch?.125:.078,0,.19,.09)
      else if(v!==2)add(0,(bar+1)*4-.72/sec,'air',0,.154,0,.19,.12)
    }
    for(let j=0;j<16;j++){
      const t=time(j),off=j%4===2
      const stop=launch&&j>=12||final&&j>=12
      const send=(name,n,power,pan=0,echo=0,lag=0)=>{
        // Amber Window opens on sticks. Once the upright enters the
        // drummer brings the live kit in underneath it.
        if(song.ref==='A03'&&bar>=4&&!out){
          if(name==='kick'){n=4;power*=1.11}
          if(name==='stick')add(0,t+lag+.009,'brush',n,.221*top,0,-.09,.081)
        }
        add(0,t+lag,name,n,power,0,pan,echo)
      }
      if(!stop&&(!hush||lift)){
        const pulse=mask(kicks[g][v],j)&&!(fill&&j>11&&bar%16===15)
        const extra=broken&&j===6&&ghost===3&&!thin&&turn!==7||g!==0&&j===14&&turn===3&&full&&v%2
        playKit(send,band,bar,j,pulse||extra,intro?.91:top,{light:hush,fill,final,ghost:broken})
      }
      if(!final)turnaround(send,band,bar,j,lift)
      if(stop)continue
      phraseAt(add,cut,{ref:song.ref,bar,j,t,note,intro,out,hush,full,turn,part,fill})
      // Bass has its own rests and octave pickups. It never rides on the music stem.
      const index=hits.indexOf(j)
      if(index>=0&&bar>=cut.bassIn&&bar<bars-4&&!hush&&!(fill&&j>10)&&!(lift&&turn===7)){
        const last=index===hits.length-1
        const gap=(last?16+hits[0]:hits[index+1])-j
        const pickup=last&&bar%stepSize===stepSize-1&&bar%4===3
        const pitch=pickup?bassRange(pitched(chords[Math.floor((bar+1)/stepSize)%4])):
          index>0&&((index+v+turn)%5===0||g===1&&j%4===3)?bass+12:
          index>1&&j%4===1?bassRange(note(4)):bass
        const len=Math.min([1.35,.63,.54,.63,1.08,1.54][g],gap*.238)*(g===1?.83:1)
        add(1,t,synth,pitch,(index?.282:.32)*(intro&&cut.bassIn===0?.94:intro||out?.72:1),len)
        if(g===1&&j%4===0)add(1,t+.006,'guitar',pitch+12,.065,.32)
        if(g>=3&&j%4!==0&&full&&bar%4===2)add(1,t,'rubber',pitch+12,.085,len*.82)
      }
      if(hush&&even&&j===0)add(1,t,'sub',bass,.134,5.6)
      if(!start&&mask(stabs,j)&&(!hush||j===0||j===6)&&!(fill&&j>10)){
        const sustained=keys==='pad'||keys==='strings'
        const inst=comp!==keys&&(hush||bar%16<8)?keys:comp
        const duration=sustained?(inst==='saw'?.95:4.35):keys==='guitar'?.32:keys==='ep'?(j===0?1.9:.89):.64
        const velvet=sustained?.078:keys==='ep'?.084:.079
        for(let k=0;k<4;k++){
          const voiced=note(k*2)+24
          const midi=voiced>75?voiced-12:voiced
          add(2,t+.008*k,inst,midi,velvet*(hush?1:top)*(k===3?.76:1),duration,(k-1.5)*.32,.175)
        }
      }
      if(!start&&j===0&&even&&(keys!=='pad'&&keys!=='strings'||hush)&&(!intro||bar===4)){
        for(let k=0;k<3;k++){
          const d=note(2+k*2)+24
          add(2,t,['tape','halo','pad','choir','strings'][v],d,(hush?.068:.041)*top,Math.min(stepSize*4+.72,8.6),(k-1)*.62,.16)
        }
      }
      if((g===2||g===5||lead==='prism')&&(full||lift||hush)&&j%2===0&&!(turn===7&&j>9)){
        const idx=((j>>1)+v+part*2)%8
        const pick=['kalimba','harp','pulse','prism','zither'][(v+(g===5?3:0))%5]
        add(2,t,pick,note(arp[idx])+24,(lift?.078:.059)*(off?1:.81),.68,.52*Math.cos(j*.72),.34)
      }
      const spot=leadHits.indexOf(j+(even?0:16))
      const playLead=full?turn!==7:hush?turn<=3:bar>=8&&bar<24&&turn>=4&&spot<4
      if(spot>=0&&playLead&&!(part&&turn===3)){
        const next=leadHits[spot+1]||32
        const pitch=motif[(spot+(part&&turn>=4?4:0))%8]
        const octave=lead==='reed'||lead==='brass'||lead==='acid'?24:36
        const duration=Math.min(lead==='flute'||lead==='strings'?1.75:.87,(next-leadHits[spot])*.243)
        const melodic=separateLead?4:2
        add(melodic,t,lead,pitched(pitch)+octave,(spot%2?.127:.155)*(hush?.83:1),duration,.23*Math.sin(spot),.32)
        if(part&&turn<2)add(melodic,t+.009,['nylon','pipe','tape','vibes','clav'][v],pitched(pitch)+24,.07,duration,.27,.14)
      }
      if(!start&&(!intro||turn>=6)&&!out){
        replyAt(add,voice,song,{part,turn,j,t,note,pitched,full,lift,hush})
      }
    }
  }
  return notes
}
