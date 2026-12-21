import {pairs,practiceWave} from './public/pair-music.js'
import {writeFile,mkdir} from 'node:fs/promises'

import {musicFolder} from './music-folder.mjs'
const folder=musicFolder('Practice crate')
await mkdir(folder,{recursive:true})
const notes=['# Nightshift practice crate','',
  'The eight original stereo WAVs here are full arrangements of the loops in Cue Lab → Mix room. Each has an intro, two lead sections with a short break and a drum outro. Embedded WAV cues are hints. Check the first downbeat and BPM in your DJ software.','',
  '## A two-deck exercise','',
  '1. Put A on the floor. Cue B privately and compare the attacks. If a gap keeps growing, adjust tempo before using the jog wheel. Try the same mix with the waveforms covered.',
  '2. Start B on the first beat of A’s second lead section. Keep B’s lows down and let its drums and backing join the groove. If B is already past the intro, make room for A’s hook.',
  '3. On a phrase boundary, take the low end from A to B. Listen for a hole or a sudden jump. Trade the leads, ride A’s drum outro, and finish on B. Use loops if you need more time.',
  '4. Repeat with A and B reversed. Mark the trade with M in Nightshift. If you arm short live replays before playing, you can hear the transition in your review.',
  '5. Try B after the matching guest file from the Back-to-back pack. Use one master signal in Nightshift. The B file is your record and has no guest prefix.','',
  'The in-game Lows switch controls a bass-and-kick stem. On a physical mixer bass EQ affects the full signal in that frequency band. Your result can sound different.','']
for(const p of pairs){
  const f=b=>{const ms=Math.round(b*60000/p.bpm);return Math.floor(ms/60000)+':'+((ms%60000)/1000).toFixed(3).padStart(6,'0')}
  notes.push('## '+p.name+' · '+p.style+' · '+p.key+' · '+p.code,'')
  for(const side of [0,1]){
    const {file,data}=practiceWave(p,side)
    try{await writeFile(new URL(file,folder),new Uint8Array(data),{flag:'wx'});console.log('Rendered',file,data.byteLength)}
    catch(e){if(e.code!=='EEXIST')throw e;console.log('Kept existing',file)}
    notes.push('- ['+file+']('+encodeURI(file)+')')
  }
  notes.push('',p.partner?'Also pairs with '+p.partner+' at '+p.bpm+' BPM.':'Count two fast A kicks per B pulse. Some DJ software may read either grid at double or half the intended tempo. Check by ear. Each section covers 32 A beats or 16 B beats.','',
    '| Cue | Both records |','| --- | --- |',...['Intro','First hook','Variation and short break','Second lead · start the next deck','Outro','End'].map((n,i)=>'| '+n+' | '+f(32*i)+' |'),'')
}
await writeFile(new URL('Practice guide.md',folder),notes.join('\n'),{flag:'wx'}).catch(e=>{if(e.code!=='EEXIST')throw e})
