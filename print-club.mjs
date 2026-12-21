import {writeFile,mkdir,stat} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {tracks,crates,cueLabels,songName} from './public/club-crate.js'
import {clubWave} from './public/club-press.js'
import {musicFolder,printArgs} from './music-folder.mjs'
import {arrangements} from './public/club-cuts.js'
import {jazzCrates} from './public/jazz-charts.js'

const folder=resolve(fileURLToPath(musicFolder('Desktop crate')))
await mkdir(folder,{recursive:true})
const selected=printArgs.map(s=>s.toUpperCase())
if(selected.some(ref=>!tracks.some(s=>s.ref===ref)))throw Error('Pass codes such as C03 C04, or no codes for the whole crate.')
const stamp=n=>Math.floor(n/60)+':'+(n%60).toFixed(3).padStart(6,'0')
const list=['#EXTM3U']
const entry=song=>['#EXTINF:'+Math.round(song.seconds)+','+song.artist+' - '+song.title,songName(song)]
const sheet=['# Nightshift Originals','','Drag the WAV files or playlist into VirtualDJ. Place beat one at the start of each file. The first kick may come in later. Check the downbeat by ear. Embedded cue support varies, so each marker is also listed below.','','Try C03 and C04 together. Blend eight bars of drums, trim the incoming lows, then swap basslines on the one. A01 and F04 let you try a double-time cut.','','| Ref | Track | BPM | Key | Length | '+cueLabels.join(' | ')+' |','| --- | --- | --- | --- | --- | '+'--- | '.repeat(cueLabels.length).trimEnd()]
const cueCsv=[['Ref','Title','Artist','Genre','BPM','Key','Code','Length (s)',...cueLabels.map(s=>s+' (s)')].join(',')]
for(const song of tracks){
  const path=join(folder,songName(song))
  if(selected.length&&!selected.includes(song.ref))continue
  const exists=await stat(path).catch(e=>{if(e.code!=='ENOENT')throw e})
  if(!exists){
    const {data}=clubWave(song.id)
    await writeFile(path,new Uint8Array(data),{flag:'wx'})
    console.log('Printed',songName(song))
  }else console.log('Kept existing',songName(song))
  list.push(...entry(song))
  sheet.push('| '+[song.ref,song.title+' by '+song.artist,song.bpm,song.key+' / '+song.code,stamp(song.seconds),...song.cues.map(b=>stamp(b*60/song.bpm))].join(' | ')+' |')
  cueCsv.push([song.ref,song.title,song.artist,crates[song.group].genre,song.bpm,song.key,song.code,song.seconds.toFixed(3),...song.cues.map(b=>(b*60/song.bpm).toFixed(3))].join(','))
}
const suffix=selected.length?' '+selected.join(' '):''
sheet.push('','## Opening sounds','')
for(const song of tracks)if(!selected.length||selected.includes(song.ref)){
  sheet.push('- '+song.ref+' · '+song.title+' · '+arrangements[song.ref].label)
}
const files=[['Nightshift'+suffix+'.m3u8',list],['Cue sheet'+suffix+'.md',sheet],['Cue sheet'+suffix+'.csv',cueCsv]]
if(!selected.length){
  const jazz=tracks.filter(song=>jazzCrates.includes(crates[song.group])).sort((a,b)=>a.bpm-b.bpm)
  files.push(['Jazz House.m3u8',['#EXTM3U',...jazz.flatMap(entry)]])
  sheet.push('','## Jazz house','','Open Jazz House.m3u8 for all 15 instrumentals in tempo order. Try Ninth Avenue Rain (G03), Canal Heat (I03) and Corner Pocket (H02) at 121 BPM. All three are in A minor. Trade the solo lines as you blend from deep to Latin to funky house.')
}
for(const [name,lines] of files){
  await writeFile(join(folder,name),lines.join('\r\n')+'\r\n',{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e})
}
console.log('Ready in',folder)
