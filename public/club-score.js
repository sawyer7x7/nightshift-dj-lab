import {crates,tracks} from './club-crate.js'

const late=[0,.003,-.002,.005,-.003,.001,.004,-.002]
const scale=[0,2,3,5,7,8,10]
const kicks=[
  ['038a','069b','037a','058af','039b'],
  ['048c','0478c','048c','048ce','048c'],
  ['048c','048c','048c','048c','048c'],
  ['048c','048c','048c','048c','048c'],
  ['069','03a','069b','037a','049c'],
  ['0a','0a','07a','0a','069a']
]
const accents=['0358acd','0257bce','0369adf','0368bdf','0259abe']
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
const lowVoices=['sub','round','round','rubber','hollow','reese']
const drums=(kit,n)=>n==='kick'?[2,1,0,1,0,1][kit]:[2,1,0,1,0,2][kit]
const mask=(row,step)=>row.includes(step.toString(16))
const degree=(root,d)=>root+12*Math.floor(d/7)+scale[((d%7)+7)%7]
const bassRange=n=>n>43?n-12:n<29?n+12:n
export const leadSteps=song=>[...phrases[song.group][song.slot]].map(n=>parseInt(n,36))
export function backingChord(song,bar){
  const bars=song.group===0||song.group===4?1:2
  const start=song.chords[Math.floor(bar/bars)%4],note=bassRange(degree(song.root,start))
  return {note,chord:[0,2,4,6].map(d=>degree(song.root,start+d)-degree(song.root,start))}
}

// The whole arrangement is written on the same grid that drives the deck.
// Leave the opening and last 8 bars clear for a handoff. Some call-and-response
// breaths are deliberately empty so a second record can finish the sentence.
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
  const synth=lowVoices[g]
  const leadHits=leadSteps(song)
  const arp=[0,2,4,6,7,6,4,2]
  const stabs=strums[keys][v%strums[keys].length]
  const kit=(v+g)%3,stepSize=(g===0||g===4)?1:2
  const big=g===5,broken=g===0||g===4||big
  const groove=8,hook=24,pause=bars-32,returnBar=bars-24,outro=bars-8
  for(let bar=0;bar<bars;bar++){
    const beat=bar*4,turn=bar%8,even=bar%2===0
    const intro=bar<groove,out=bar>=outro,hush=bar>=pause&&bar<returnBar
    const full=bar>=hook&&bar<pause||bar>=returnBar&&!out
    const lift=bar>=hook-4&&bar<hook||bar>=returnBar-4&&bar<returnBar
    const fill=turn===7,launch=fill&&lift,arrival=bar===hook||bar===returnBar
    const final=bar===bars-1,part=bar>=returnBar?1:0
    const start=bar<4||bar>=bars-4
    const top=full?1:out||intro?.71:lift?.86:.84
    const harmony=chords[Math.floor(bar/stepSize)%4]
    const note=d=>degree(root,harmony+d)
    const pitched=d=>degree(root,d)
    const bass=bassRange(note(0))
    const time=j=>beat+j*.25+(j%2?swing:0)
    const thin=hush||fill&&launch,ghost=(turn+v)%4
    const hitKick=k=>add(0,time(k),'kick',drums(g,'kick'),(.49+.018*song.energy)*(k%4?.84:1)*(start?.9:1))
    if(arrival||bar===8||bar===pause||bar===outro)add(0,beat,'crash',0,arrival?.19:.115,0,-.25,.23)
    if(launch||bar===pause-1)add(2,(bar+1)*4-1.99/sec,'rise',0,launch?.135:.078,0,.19,.09)
    for(let j=0;j<16;j++){
      const t=time(j),loose=t+late[(j+bar)%8],off=j%4===2
      const cut=launch&&j>=12||final&&j>=12
      if(!hush&&!cut){
        const pattern=kicks[g][v]
        if(mask(pattern,j)&&!(fill&&j>11&&bar%16===15))hitKick(j)
        else if(broken&&j===6&&ghost===3&&!thin&&turn!==7)hitKick(6)
        else if(g!==0&&j===14&&turn===3&&full&&v%2)hitKick(14)
        if((j===4||j===12)&&!final){
          add(0,loose+.006,'clap',drums(g,'clap'),(start?.254:.34)*(j===12?1:.94),0,.028,.115)
          if((big||full&&g===0)&&!fill)add(0,loose,'snare',kit,.22,0,-.06,.1)
          if(full&&g===1)add(0,t+.026,'clap',0,.15,0,-.41,.22)
        }
      }
      if(!cut&&(!hush||lift)){
        if(j%2===0||mask(accents[v],j)||big&&turn%2){
          const wide=off&&(!broken||j===14||v===1)&&(!start||turn>1)
          const velo=(off?.128:j%4===0?.065:.059)*(1+(.02*((j*13+bar)%9)))*top
          add(0,loose,wide?'open':'hat',(bar+j)%4,velo,0,off?.29:-.24,wide?.11:.03)
        }
        if((g===1||g===4||turn>3)&&!start&&j%2===1)
          add(0,loose+.014,'shaker',(bar+j)%3,(j%4===3?.085:.045)*top,0,-.38)
        if(broken&&!start&&(j===7&&even||j===15||j===10&&ghost===1))
          add(0,loose,'snare',kit,.06*(j===15?1.35:1),0,.2,.18)
        if((j===3||j===9||j===14)&&mask(accents[v],j)&&!start&&!lift&&turn%2)
          add(0,t,'rim',77+v,.084*top,0,-.31,.29)
      }
      if(lift&&bar%4>=2&&(j%2===0||launch&&j>=8)&&j<15)
        add(0,t,'snare',kit,.072+.112*((bar%4-2)+j/16)*.5,0,j%3?.13:-.16,.16)
      else if(fill&&!lift&&j>=10&&!final&&mask(['ace','bde','adf'][kit],j))
        add(0,t,'tom',64-(j-10)*3,.17,0,(j-12)*.15,.14)
      if(cut)continue

      // Bass has its own rests and octave pickups. It never rides on the music stem.
      const index=hits.indexOf(j)
      if(index>=0&&!start&&!hush&&!(fill&&j>10)&&!(lift&&turn===7)){
        const last=index===hits.length-1
        const gap=(last?16+hits[0]:hits[index+1])-j
        const pickup=last&&bar%stepSize===stepSize-1&&bar%4===3
        const pitch=pickup?bassRange(pitched(chords[Math.floor((bar+1)/stepSize)%4])):
          index>0&&((index+v+turn)%5===0||g===1&&j%4===3)?bass+12:
          index>1&&j%4===1?bassRange(note(4)):bass
        const len=Math.min([1.35,.63,.54,.63,1.08,1.54][g],gap*.238)*(g===1?.83:1)
        add(1,t,synth,pitch,(index?.282:.32)*(intro||out?.72:1),len)
        if(g===1&&j%4===0)add(1,t+.006,'guitar',pitch+12,.065,.32)
        if(g>=3&&j%4!==0&&full&&bar%4===2)add(1,t,'rubber',pitch+12,.085,len*.82)
      }
      if(hush&&even&&j===0)add(1,t,'sub',bass,.134,5.6)
      if(!start&&mask(stabs,j)&&(!hush||j===0||j===6)&&!(fill&&j>10)){
        const sustained=keys==='pad'||keys==='strings'
        const duration=sustained?4.35:keys==='guitar'?.32:keys==='ep'?(j===0?1.9:.89):.64
        const velvet=sustained?.078:keys==='ep'?.084:.079
        for(let k=0;k<4;k++){
          const voiced=note(k*2)+24
          const midi=voiced>75?voiced-12:voiced
          add(2,t+.008*k,keys,midi,velvet*(hush?1:top)*(k===3?.76:1),duration,(k-1.5)*.32,.175)
        }
      }
      if(!start&&j===0&&even&&(keys!=='pad'&&keys!=='strings'||hush)&&(!intro||bar===4)){
        for(let k=0;k<3;k++){
          const d=note(2+k*2)+24
          add(2,t,keys==='pad'?'strings':'pad',d,(hush?.073:.049)*top,Math.min(stepSize*4+.72,8.6),(k-1)*.62,.16)
        }
      }
      if((g===2||g===5||lead==='prism')&&(full||lift||hush)&&j%2===0&&!(turn===7&&j>9)){
        const idx=((j>>1)+v+part*2)%8
        add(2,t,'pluck',note(arp[idx])+24,(lift?.059:.049)*(off?1:.81),.68,.52*Math.cos(j*.72),.34)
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
        if(part&&turn<2)add(melodic,t+.009,'ep',pitched(pitch)+24,.071,duration,.27,.14)
      }
      // Synthesized vowel cuts, placed around the lead. No imported voices.
      if(!start&&(!intro||turn>=6)&&!out){
        const chant=turn===3||turn===7||g===4&&turn===1
        if(chant&&j===[0,2,3,6,4][v]||turn===6&&j===14||turn===1&&j===8){
          const d=turn===3?motif[1]:motif[0]
          add(3,t,'vowel'+v,pitched(d)+24,full?.211:.17,turn===6?.41:1.24,-.12,.35)
        }
        if(chant&&mask(['69c','8be','6ae','adf','79b'][v],j)&&(!lift||turn===3)){
          const d=motif[(j+part)%8]
          add(3,t,'vowel'+((v+j)%5),pitched(d)+24,.165,j%2?.36:.57,.18,.28)
        }
        if(hush&&turn<4&&j===0){
          add(3,t,'vowel'+((v+turn)%5),note(2)+24,.194,2.75,-.18,.38)
          add(3,t+.017,'vowel'+v,note(4)+24,.115,2.41,.35,.3)
        }
        if((g===3||g===0)&&full&&turn%4===0&&j===10)add(3,t,'vowel'+v,pitched(0)+24,.192,.47,.07,.31)
      }
    }
  }
  return notes
}
