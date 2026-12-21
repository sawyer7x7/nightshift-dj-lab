import {press,encodeWave} from './public/press.js'
import {acts,starts,mixName,totalBeats,handover,loopIn} from './public/lineups.js'
import {writeFile,mkdir} from 'node:fs/promises'
import {musicFolder} from './music-folder.mjs'
const folder=musicFolder('Guest sets')
await mkdir(folder,{recursive:true})
const list=['# Nightshift guest sets','','Original stereo mixes at 44.1 kHz. Drag one FULL file into VirtualDJ. Each mix already has three records on a single deck. OUT starts directly on the last record for a shorter practice.','',
  'Use one deck for the guest mix and cue your first record on another. Check the first kick against the beat grid. Bring in your track during the final record. If you need time, loop the last 32 beats before the guest file runs out. The player must start the file and set any loops. Embedded WAV cue points are optional hints and may be ignored by the DJ software.','',
  'In Nightshift, choose the same partner and file length under Back-to-back, use a clean master input and connect deck data if available. Start listening before you press play. Use the manual clock and handoff controls if there are no deck readings. Read the soundcheck guide before a live gig.','']
for(const [key,act] of Object.entries(acts)){
  const stamp=b=>{const ms=Math.round(b*60000/act.bpm);return Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0')}
  list.push('## '+act.name+' · '+act.bpm+' BPM · '+act.key+' · '+act.code,'',act.story,'','| Cue | FULL | OUT |','| --- | --- | --- |')
  for(const [i,b] of starts.entries())list.push('| '+(i+1)+'. '+act.tracks[i]+' | '+stamp(b)+' | '+(i===2?stamp(0):'—')+' |')
  for(const [label,b] of [['Mix in',handover],['32-beat loop starts',loopIn],['End',totalBeats]])list.push('| '+label+' | '+stamp(b)+' | '+stamp(b-starts[2])+' |')
  list.push('')
  for(const short of [false,true]){
    const {file,data}=encodeWave(press(key,short))
    try{await writeFile(new URL(file,folder),new Uint8Array(data),{flag:'wx'});console.log('Rendered',file,data.byteLength)}
    catch(e){if(e.code!=='EEXIST')throw e;console.log('Kept existing',file)}
    list.push('- ['+file+']('+encodeURI(mixName(key,short))+')')
  }
  list.push('')
}
await writeFile(new URL('Cue sheet.md',folder),list.join('\n'),{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e})
