import {cutId,makeTrack,trackFile,keyText,labelText,bandmates,showTime} from './composition.js'

import {planVideo} from './video-plan.js'

export const songFileMax=16384
export const songFileName=r=>trackFile(r)+'.nightshift.json'
export function saveSong(raw,shots){
  const song=makeTrack(raw)
  return JSON.stringify({format:'nightshift-song',version:1,id:cutId(song),song,video:shots?planVideo(shots):undefined},null,2)
}
export const readSong=text=>readProject(text).song
export function readProject(text){
  let doc
  const bad='Open a Nightshift song file (.nightshift.json). Unzip a Studio ZIP first.'
  if(typeof text!=='string'||text.length>songFileMax)throw Error(bad)
  try{doc=JSON.parse(text)}catch{throw Error(bad)}
  const raw=doc?.song
  if(doc?.format!=='nightshift-song'||doc.version!==1||!raw||typeof raw.title!=='string')throw Error(bad)
  const song=makeTrack(raw)
  for(const k of Object.keys(song)){
    if(JSON.stringify(song[k])!==JSON.stringify(raw[k]))throw Error('Some notes or settings are damaged. Try another saved track.')
  }
  if(cutId(song)!==doc.id)throw Error('This arrangement did not match its record code.')
  return {song,shots:doc.video&&typeof doc.video==='object'?planVideo(doc.video):null}
}
export function includesPart(r,i){
  const mask=[63,3,4,8,48,15][i]??0
  const lanes=r.riff.some(n=>n>=0)?mask:mask&~16
  return r.parts.some(m=>m&lanes)
}
export const versions=r=>[0,1,2,3,4,5].filter(i=>includesPart(r,i))
export const packMB=r=>Math.ceil((versions(r).length*256+320)*60*44100*4/1e6/r.bpm+2.7)
export function kitGuide(r,pair){
  const time=beat=>showTime(beat*60/r.bpm,true)
  const who=labelText(r.artist,22)||'Nightshift'
  return [
    'NIGHTSHIFT     /     '+who+' — '+r.title+(r.guest?' feat. '+bandmates[r.guest].label:''),
    r.bpm+' BPM     /     '+keyText(r.key)+'     /     '+cutId(r),'',
    '1   Play the release',
    'Play the full mix in Release. The extended version is 64 bars long. Read the cue sheet for your arrangement.',
    'Check the first downbeat by ear. A section can start without a kick. Keep the NSLP code in the deck title',
    'if you want the game to recognize the song during a paid gig with on-air deck data and a live master.',
    '',
    '2   Build the mix by ear',
    'Use the Stems folder. Start each part from the beginning at the same level and original speed.',
    'Leave the full mix and the instrumental off. Gain correction on individual stems changes the balance.',
    'Only active parts are included. Drums includes the kick. Hook also carries the Reply part.',
    'Try the instrumental with the Hook part on a second deck. Bring the hook in on the new phrase,',
    'then repeat it four bars later. Which version leaves more space for the outgoing record?',
    '',
    '3   Measure a two-deck transition',
    'Use only the two 40-bar records in Exercise. These have a fixed practice structure.',
    'Open Records in Nightshift. If you do not have this song, use Open song and select the .nightshift.json',
    'file in this folder. Choose Save to shelf. In Shelf choose Mix room, then Check my mix.',
    'Use the original tempos. Leave loops, stems and effects off for the measured drill.',
    '',
    '  '+time(0)+'   A bar  1    Start '+pair.names[0]+'. B is cued on beat one with the lows cut and fader down.',
    '  '+time(96)+'   A bar 25    Start '+pair.names[1]+' on B. Fade it in gradually. Listen for one attack.',
    '  '+time(128)+'   A bar 33    Trade A’s bass for B’s as the hook arrives.',
    '  '+time(160)+'   B bar 17    Finish fading A out. Leave B playing alone.',
    '  '+time(192)+'   B bar 25    Earliest suggested stop for your recording.',
    '',
    '4   Try a different arrangement',
    'Open the song file in Records and change the intro or the hook. Listen again before pressing a remix.',
    'Song files contain notes and artwork settings. Credits, career progress and recordings stay out of them.',
    'Guest parts require two hearts with that artist in the destination career.',
    '',
    'All coaching is for practice. A timing estimate cannot tell you whether the phrasing felt right.'
  ].join('\r\n')
}
