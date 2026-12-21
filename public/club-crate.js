import {jazzCrates,jazzCatalog} from './jazz-charts.js'
// Nightshift Originals • five cuts per crate.
// Melody degrees index a natural minor scale. Each row has its own chart,
// bass syncopation and two-bar lead line. All cue offsets are in quarter notes.
export const crates=[
  {name:'Beat tapes',genre:'Hip-hop',color:'#ff9a69',sign:'A',bars:64,swing:.055},
  {name:'Roller rink',genre:'Nu disco',color:'#ff78bc',sign:'B',bars:72,swing:.037},
  {name:'Solar tide',genre:'Melodic house',color:'#78edff',sign:'C',bars:80,swing:.009},
  {name:'After hours',genre:'Tech house',color:'#cdabff',sign:'D',bars:80,swing:.023},
  {name:'Pirate radio',genre:'UK garage',color:'#9bfa98',sign:'E',bars:88,swing:.066},
  {name:'Jet stream',genre:'Drum & bass',color:'#ffda60',sign:'F',bars:96,swing:.008},
  ...jazzCrates
]
const catalog=[
  // Title • artist • tempo • root MIDI • energy • chord degrees • bass hits (hex) • comp • lead • motif
  ['Velvet Receipt','Sunday Dial',86,33,2,'0526','037ad','ep','flute','42763520'],
  ['Half a Mango','Garden FM',90,33,3,'0354','069be','guitar','balafon','02471342'],
  ['Amber Window','Park Service',94,38,2,'3056','03aef','ep','sax','62456320'],
  ['Roll the Dice','Paper Weight',98,31,4,'0106','058ab','organ','brass','00024742'],
  ['Pocket Money','Sunday Dial',102,36,3,'0245','0367ad','pluck','harmonica','42013464'],
  ['Velour Seats','Easy Orbit',105,36,3,'0325','0257ace','guitar','brass','75424520'],
  ['Satin Relay','Liv Vela',108,31,4,'5306','0369be','ep','grand','20765432'],
  ['Sugar Prism','Mirror Tax',111,38,3,'0653','025678be','organ','clav','47267142'],
  ['Marquee Moonrise','Garden FM',114,33,4,'0346','0357abf','guitar','strings','24574232'],
  ['Kite Parade','Easy Orbit',117,33,4,'5063','02679ce','ep','sax','62764012'],
  ['Aerial Roots','Pollen Drift',118,33,2,'0562','26ae','strings','flute','46210246'],
  ['Night Ferry','Iona Ray',120,38,3,'0536','26abe','pad','harp','42024675'],
  ['Solar Bloom','Halo Dial',122,33,4,'0526','236ae','pad','pluck','07426742'],
  ['Glass Horizon','Iona Ray',124,33,4,'6053','269ae','ep','prism','20427564'],
  ['Saturn Returns','Violet Vector',126,40,5,'3026','256ade','pluck','strings','47624520'],
  ['Pressure Line','Unit Seven',126,40,3,'0006','0267ade','organ','dub','02043520'],
  ['Circuit Crush','Exit 38',128,33,5,'0504','269bf','pluck','saw','06402420'],
  ['Latch Key','Club Soda',130,33,4,'0042','1236ace','guitar','pluck','42422760'],
  ['Metro Static','Unit Seven',132,38,4,'0306','2369abf','ep','pulse','20301240'],
  ['Tunnel Vision','Violet Vector',134,31,5,'0005','026abe','pad','acid','07434320'],
  ['First Bus','Rain Index',134,31,3,'0326','036bde','ep','flute','42064532'],
  ['Lockstep','North Quay',136,36,4,'0506','0359ac','organ','organ','01764242'],
  ['Secret Station','Liv Vela',138,36,4,'6203','037adf','pluck','vibes','21046740'],
  ['2 AM Delivery','Mall Walkers',140,38,5,'0034','03679d','guitar','sax','24267124'],
  ['Dial It In','Exit 38',144,33,5,'0654','0259bef','strings','bell','04247342'],
  ['Air Mail','Rain Index',160,38,3,'0536','069cf','pad','tines','24674210'],
  ['Vacuum Violet','Halo Dial',164,33,4,'0365','036ad','pad','dub','67564202'],
  ['Solar Flare','Jet Lag Club',168,33,5,'0502','07af','pad','pulse','02470646'],
  ['Split Second','North Quay',172,31,4,'6023','0379be','ep','dub','46764021'],
  ['Runway Lights','Jet Lag Club',174,33,5,'0046','0369adf','organ','acid','20476321'],
  ...jazzCatalog
]
const wheel={31:['Gm','6A'],33:['Am','8A'],36:['Cm','5A'],38:['Dm','7A'],40:['Em','9A']}
export const cueLabels=['Intro','Groove','Build','Hook','Break','Rise','Return','Mix out']
export const lanes=['Drums','Bass','Music','Voice']
export const originals=catalog.length
export const tracks=catalog.map(([title,artist,bpm,root,energy,chords,hits,keys,lead,motif],id)=>{
  const group=Math.floor(id/5),slot=id%5,{genre,color,sign,bars}=crates[group]
  const [key,code]=wheel[root]
  const cues=[0,8,16,24,bars-32,bars-28,bars-24,bars-8].map(b=>b*4)
  return {id,ref:sign+'0'+(slot+1),group,slot,genre,color,title,artist,bpm,root,energy,key,code,
    chords:[...chords].map(Number),hits:[...hits].map(c=>parseInt(c,16)),keys,lead,motif:[...motif].map(Number),
    instrumental:jazzCrates.includes(crates[group]),bars,beats:bars*4,seconds:bars*240/bpm,cues}
})
export function landmark(song,beat){
  let i=0
  while(i<7&&beat>=song.cues[i+1])i++
  const names=song.labels||cueLabels
  return {i,label:names[i],next:names[i+1]||'End',left:(song.cues[i+1]??song.beats)-beat}
}
export function match(from,to,bpm=from.bpm){
  const rates=[1,.5,2].map(value=>({factor:value,bpm:bpm*value,shift:bpm*value/to.bpm-1}))
  const best=rates.sort((a,b)=>Math.abs(a.shift)-Math.abs(b.shift))[0]
  const distance=Math.abs(parseInt(from.code)-parseInt(to.code))
  const gap=Math.min(distance,12-distance)
  return {...best,same:gap===0,related:gap<=1,close:Math.abs(best.shift)<=.08,
    cost:Math.abs(best.shift)*90+(gap>1?7:gap*2)+Math.abs(from.energy-to.energy)*.5+(best.factor===1?0:4)}
}
export const songName=s=>'NS '+s.ref+' - '+s.artist+' - '+s.title+' ('+s.bpm+' '+s.code+').wav'
export const fmtTime=t=>Math.floor(Math.max(0,t)/60)+':'+String(Math.floor(Math.max(0,t)%60)).padStart(2,'0')
