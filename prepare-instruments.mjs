// Optional, for maintainers only. Run with two paths to local checkouts.
// The sound bank in public/vendor is already built and requires no downloads.
// VCSL c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e
// legato_vocal_tutorial fac6461ee4c7f498b23246eced644616fa58d2ec
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [, ,music,vocal]=process.argv
if(!music||!vocal)throw Error('Usage: node prepare-instruments.mjs VCSL legato_vocal_tutorial')
const patches={
  crowdClap:[0.235,[
    [0,'Idiophones/Struck Idiophones/Claps/Clap_rr6.wav'],
    [0,'Idiophones/Struck Idiophones/Claps/SoloClap_vl4.wav']
  ]],
  kitSnare:[0.305,[
    [0,'Membranophones/Struck Membranophones/Snare Drum, Modern 2/Snare3M_HitSN_v4_rr1_Mid.wav'],
    [0,'Membranophones/Struck Membranophones/Snare Drum, Modern 2/Snare3M_HitSN_v5_rr1_Mid.wav']
  ]],
  hiHat:[0.205,[
    [0,'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_Close_rr1_Mid.wav'],
    [0,'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav'],
    [0,'Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitLoose_rr1_Mid.wav']
  ]],
  handTamb:[0.349,[
    [0,'Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Hit_v1_rr1_Mid.wav'],
    [0,'Idiophones/Struck Idiophones/Tambourine 1/Tamb1_Shake_rr1_Mid.wav']
  ]],
  congaHit:[0.366,[
    [0,'Membranophones/Struck Membranophones/Conga/Conga_HitN_v2_rr1_Sum.wav'],
    [0,'Membranophones/Struck Membranophones/Conga/Quinto_HitN_v2_rr1_Sum.wav'],
    [0,'Membranophones/Struck Membranophones/Conga/Tumba_HitN_v4_rr1_Sum.wav']
  ]],
  bongoHit:[0.215,[
    [0,'Membranophones/Struck Membranophones/Bongos/BongoH_Hit1_v2_rr1_Mid.wav'],
    [0,'Membranophones/Struck Membranophones/Bongos/BongoL_Hit1_v2_rr1_Mid.wav']
  ]],
  guiro:[0.281,[
    [0,'Idiophones/Struck Idiophones/Guiro/Guiro_Fast_rr1_Mid.wav']
  ]],
  darbuka:[0.354,[
    [0,'Membranophones/Struck Membranophones/Darbuka/Darbuka_1_hit_vl2_rr1.wav'],
    [0,'Membranophones/Struck Membranophones/Darbuka/Darbuka_3_hit_vl2_rr1.wav']
  ]],
  sax:[0.37,[
    [59.94,'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/BrettTenor_Staccato_Main_C3_vl2_rr4.wav'],
    [63.95,'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/BrettTenor_Staccato_Main_E3_vl2_rr3.wav'],
    [68.01,'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/BrettTenor_Staccato_Main_G#3_vl2_rr1.wav'],
    [72.02,'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/BrettTenor_Staccato_Main_C4_vl2_rr3.wav'],
    [76.95,'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/BrettTenor_Staccato_Main_F4_vl2_rr1.wav'],
    [81,'Aerophones/Reed Aerophones/Tenor Saxophone/Staccato/BrettTenor_Staccato_Main_A4_vl2_rr3.wav']
  ]],
  balafon:[0.464,[
    [71.45,'Idiophones/Struck Idiophones/Balafon/Hard Mallet/EthnicXylo_hardM_C4_vl2_rr1_Mid.wav'],
    [77.29,'Idiophones/Struck Idiophones/Balafon/Hard Mallet/EthnicXylo_hardM_F4_vl2_rr1_Mid.wav'],
    [84,'Idiophones/Struck Idiophones/Balafon/Hard Mallet/EthnicXylo_hardM_C5_vl2_rr1_Mid.wav']
  ]],
  zither:[0.912,[
    [71.08,'Chordophones/Zithers/Dan Tranh/Normal/B3_mf_1.wav'],
    [73.08,'Chordophones/Zithers/Dan Tranh/Normal/C#4_f_1.wav'],
    [78,'Chordophones/Zithers/Dan Tranh/Normal/F#4_f_1.wav'],
    [82.96,'Chordophones/Zithers/Dan Tranh/Normal/B4_f_1.wav']
  ]],
  harmonica:[0.86,[
    [59.98,'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_C3.wav'],
    [63.98,'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_E3.wav'],
    [72.01,'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_C4.wav'],
    [79,'Aerophones/Free Aerophones/Harmonica-Hohner-Special20-C/Sustains/Normal/Hohner-Special20_Normal_G4.wav']
  ]],
  chop:[0.298,[
    [51.87,'Samples/vowel_short/a/vowel_a_e3_short_rr1.wav'],
    [56.92,'Samples/vowel_short/a/vowel_a_a3_short_rr1.wav'],
    [59.6,'Samples/vowel_short/a/vowel_a_c4_short_rr1.wav'],
    [64.14,'Samples/vowel_short/a/vowel_a_e4_short_rr1.wav'],
    [68.8,'Samples/vowel_short/a/vowel_a_a4_short_rr1.wav']
  ]],
  sung:[1.28,[
    [56.7,'Samples/vowel_sustain/a/vowel_a_a3.wav'],
    [63.67,'Samples/vowel_sustain/a/vowel_a_e4.wav']
  ]],
  answerVox:[0.298,[
    [51.65,'Samples/vowel_short/a/vowel_a_e3_short_rr2.wav'],
    [57.48,'Samples/vowel_short/a/vowel_a_a3_short_rr2.wav'],
    [60.17,'Samples/vowel_short/a/vowel_a_c4_short_rr2.wav'],
    [64.19,'Samples/vowel_short/a/vowel_a_e4_short_rr2.wav'],
    [68.55,'Samples/vowel_short/a/vowel_a_a4_short_rr2.wav']
  ]],
  velvetVox:[1.52,[
    [59.96,'Samples/vowel_sustain/a/vowel_a_c4.wav'],
    [66.67,'Samples/vowel_sustain/a/vowel_a_g4.wav']
  ]],
  grand:[1.44,[
    [47.91,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_C2_v2_rr1_Player.wav'],
    [53.95,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_F#2_v2_rr1_Player.wav'],
    [59.97,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_C3_v2_rr1_Player.wav'],
    [63.91,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_E3_v2_rr1_Player.wav'],
    [67.96,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_G#3_v2_rr1_Player.wav'],
    [71.98,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_C4_v2_rr1_Player.wav'],
    [76,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_E4_v2_rr1_Player.wav'],
    [80.04,'Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_G#4_v2_rr1_Player.wav']
  ]],
  softVibes:[1.31,[
    [63.99,'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_E3_v2_rr1_Main.wav'],
    [71,'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_B3_v2_rr1_Main.wav'],
    [77,'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_F4_v2_rr1_Main.wav'],
    [84,'Idiophones/Struck Idiophones/Vibraphone/Soft Mallets/Vibes_soft_C5_v2_rr1_Main.wav']
  ]],
  sand:[0.213,[
    [0,'Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerLowFaster_Down_rr1.wav'],
    [0,'Idiophones/Struck Idiophones/Shaker, Small/Mid_ShakerLowFaster_Up_rr1.wav']
  ]]
}

const {min,max,round,abs,sin,cos,PI,log1p,sign}=Math
function mono(file){
  const data=readFileSync(file)
  const int=p=>data.readUInt32LE(p),short=p=>data.readUInt16LE(p)
  let fmt,start,bytes
  for(let p=12;p+8<=data.length;){
    const name=data.toString('ascii',p,p+4),len=int(p+4)
    if(name==='fmt ')fmt=p+8
    if(name==='data'){start=p+8;bytes=len;break}
    p+=8+len+len%2
  }
  if(!fmt||!start||![1,65534].includes(short(fmt)))throw Error('Expected PCM in '+file)
  const rate=int(fmt+4),size=short(fmt+14)/8,channels=short(fmt+2),step=size*channels
  const src=new Float32Array(Math.floor(bytes/step))
  for(let i=0;i<src.length;i++)for(let c=0;c<channels;c++)
    src[i]+=data.readIntLE(start+i*step+c*size,size)/(2**(8*size-1)*channels)
  return {src,rate}
}
const target=22050
function trim(file,seconds,pitched){
  const {src,rate}=mono(file)
  let peak=0
  for(const x of src)peak=max(peak,abs(x))
  const first=max(0,src.findIndex(x=>abs(x)>peak*.035)-round(.001*rate))
  const frames=min(round(seconds*target),Math.floor((src.length-first)*target/rate))
  const wave=new Float32Array(frames)
  const edge=pitched?.042:.015
  peak=0
  // Low-pass before decimating and remove leading silence. Pack with
  // 8-bit logarithmic companding to retain quiet tails in a small download.
  const cutoff=.915*target/rate
  for(let i=0;i<frames;i++){
    const center=first+i*rate/target
    let s=0
    for(let k=Math.ceil(center-24);k<center+24;k++){
      const d=k-center
      s+=(src[k]||0)*(.5+.5*cos(PI*d/24))*(d?sin(cutoff*PI*d)/(PI*d):cutoff)
    }
    wave[i]=s*min(1,i/10,(frames-1-i)/(target*edge))
    peak=max(peak,abs(wave[i]))
  }
  if(peak<1e-6)throw Error('Silent sample '+file)
  return Buffer.from(wave.map(x=>128+round(sign(x)*127*log1p(abs(x)*255/peak)/log1p(255)))).toString('base64')
}
const bank=['// Generated by prepare-instruments.mjs. CC0 sources and edits in instrument-credits.txt.',
  'export const sourceRate='+target,'export const samples={']
for(const [name,[duration,rows]] of Object.entries(patches)){
  bank.push('  '+name+':[')
  for(const [midi,path] of rows){
    const input=join(path.startsWith('Samples/')?vocal:music,path)
    const data=trim(input,duration,midi>0)
    bank.push('    ['+midi+",'"+data+"'],")
  }
  bank.push('  ],')
}
bank.push('}','')
writeFileSync(new URL('./public/vendor/session-kit.js',import.meta.url),bank.join('\n'))
