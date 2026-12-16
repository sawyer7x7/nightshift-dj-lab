import {tracks as library,originals} from './club-crate.js'
// Music stays in the career save as steps, not audio. Eight sections of
// eight bars make the extended WAV. The live game plays a four-bar radio edit.
export const genres=[
  {name:'Orbit house',feel:'Rolling bass · wide pads',bpm:124,key:0,kit:0,swing:.011,bass:[2,3,6,10,14],keys:'pad',lead:'pluck',line:[2,1,0,3],riff:[4,-1,-1,6,7,-1,6,-1,4,-1,2,4,-1,-1,1,-1],parts:[3,11,31,47,24,63,15,3]},
  {name:'Seaside disco',feel:'Skips · muted guitar',bpm:118,key:9,kit:1,swing:.023,bass:[0,3,6,7,10,12,15],keys:'guitar',lead:'brass',line:[0,3,1,2],riff:[-1,-1,0,2,-1,-1,4,6,-1,7,-1,-1,6,4,-1,-1],parts:[3,7,15,31,10,63,39,3]},
  {name:'Night garage',feel:'Two-step · organ offbeats',bpm:128,key:5,kit:2,swing:.034,bass:[0,3,7,10,13],keys:'organ',lead:'ep',line:[3,0,2,1],riff:[7,-1,4,-1,-1,6,4,-1,2,-1,-1,4,3,-1,2,-1],parts:[3,11,39,31,26,55,15,3]},
  {name:'After hours',feel:'Half-time · soft keys',bpm:94,key:2,kit:2,swing:.029,bass:[0,3,6,10,11,14],keys:'ep',lead:'bell',line:[0,2,3,1],riff:[4,-1,-1,3,-1,2,-1,1,0,-1,-1,4,-1,-1,6,-1],parts:[3,11,15,55,8,31,39,3]},
  {name:'Meteor breaks',feel:'Fast breaks · sub movement',bpm:160,key:7,kit:1,swing:.005,bass:[0,3,7,8,10,14],keys:'strings',lead:'voice',line:[0,1,2,3],riff:[0,-1,-1,4,-1,-1,6,-1,7,-1,6,-1,-1,4,-1,-1],parts:[3,19,15,55,10,63,7,3]},
  {name:'Sunset dub',feel:'Lazy skank · tape echoes',bpm:108,key:4,kit:0,swing:.017,bass:[0,2,5,7,11,13],keys:'pluck',lead:'organ',line:[0,3,2,1],riff:[-1,-1,2,-1,4,-1,3,-1,-1,-1,2,0,-1,-1,4,-1],parts:[3,11,15,31,42,55,15,3]}
]
export const voices={pluck:'Glass pluck',ep:'Electric piano',bell:'Night bell',brass:'Pocket brass',organ:'Garage organ',voice:'Vowel chops',guitar:'Palm mute',flute:'Air flute',strings:'Strings',prism:'Prism',reed:'Reed',acid:'Acid'}
export const drumSounds=['Room','Punch','Dust']
export const bassSounds={round:'Round',sub:'Sub',rubber:'Rubber',reese:'Reese',hollow:'Hollow'}
// Only the bundled 30 cuts are valid source references. A shelf edit cannot
// recursively embed a different save or depend on a temporary deck slot.
const sources=new Map(library.slice(0,originals).map(t=>[t.ref,t]))
export const sourceTrack=song=>sources.get(song?.origin)
export const songKeys=['C','C♯','D','E♭','E','F','F♯','G','G♯','A','B♭','B']
export const wheel=[5,12,7,2,9,4,11,6,1,8,3,10]
export const scale=[0,2,3,5,7,8,10,12]
export const keyText=k=>songKeys[k]+' minor · '+wheel[k]+'A'
// Spell each minor scale with seven different note letters. In C minor
// the sixth degree reads A-flat, and E-flat minor includes C-flat.
export function pitchText(k,n){
  const letters='CDEFGAB',natural=[0,2,4,5,7,9,11]
  const diatonic=(letters.indexOf(songKeys[k][0])+n)%7
  const offset=(k+scale[n]-natural[diatonic]+18)%12-6
  return letters[diatonic]+(offset<0?'♭':offset>0?'♯':'')+(n===7?' ↑':'')
}
export const blocks=['Cue','Build','Lift','Answer','Break','Return','Sunset','Outro']
export const tracks=['Kick','Tops','Bass','Chords','Hook','Reply']
export const bandmates={
  ren:{label:'Ren Vale',part:'an arpeggio',inst:'bell',key:0},
  zig:{label:'Zig',part:'disco guitar',inst:'guitar',key:9},
  vinyl:{label:'Bea',part:'organ stabs',inst:'organ',key:5}
}
export const palettes=[
  ['Solar flare','#160e30','#f65592','#ffca72','#fff0ce'],
  ['Sea glass','#0b1f39','#156aab','#48edd2','#f3ffb0'],
  ['Ultraviolet','#281142','#a047e6','#fda3f8','#fffbd4'],
  ['Night bus','#10142a','#384fff','#ff7158','#ffee89'],
  ['Orchard','#092522','#0c855a','#cded53','#fff8b6'],
  ['Moon rock','#120e27','#716382','#d1c9e8','#fffaf2']
]
export const designs=['Satellite','Waves','Bloom','Prism','Tunnel','Dusk']
export const partTemplates=[
  {name:'Long blend',parts:[3,11,15,31,24,63,7,3]},
  {name:'Early hook',parts:[3,19,15,47,10,31,39,3]},
  {name:'Double drop',parts:[3,11,55,15,26,63,31,3]}
]
export const stepValue=(n,min,max,d)=>Number.isInteger(n)&&n>=min&&n<=max?n:d
export const has=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k)
export const labelText=(v,limit=28)=>typeof v==='string'?Array.from(v.replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/g,'').replace(/\s+/g,' ').trim()).slice(0,limit).join(''):''
export function makeTrack(draft={}){
  const d=draft&&typeof draft==='object'?draft:{}
  const genre=stepValue(d.genre,0,genres.length-1,0),g=genres[genre]
  return {title:labelText(d.title) || (d.title===''?'':'Second Sun'),genre,
    ...(sourceTrack(d)?{origin:d.origin}:{}),
    ...(Number.isInteger(d.drum)&&drumSounds[d.drum]?{drum:d.drum}:{}),
    ...(has(bassSounds,d.bass)?{bass:d.bass}:{}),
    bpm:stepValue(d.bpm,82,174,g.bpm),key:stepValue(d.key,0,11,g.key),
    voice:has(voices,d.voice)?d.voice:g.lead,
    guest:has(bandmates,d.guest)?d.guest:'',
    palette:stepValue(d.palette,0,palettes.length-1,genre),shape:stepValue(d.shape,0,designs.length-1,genre),
    riff:Array.from({length:sourceTrack(d)?32:16},(_,i)=>stepValue(d.riff?.[i],-1,7,g.riff[i]??-1)),
    parts:g.parts.map((mask,i)=>stepValue(d.parts?.[i],0,63,mask))}
}
export function changeGenre(d,genre){
  const old=genres[d.genre]
  const ownRiff=old.riff.some((n,i)=>n!==d.riff[i])
  const ownParts=old.parts.some((n,i)=>n!==d.parts[i])
  return makeTrack({genre,title:d.title,guest:d.guest,palette:d.palette,shape:d.shape,drum:d.drum,bass:d.bass,
    riff:ownRiff?d.riff:null,parts:ownParts?d.parts:null,voice:old.lead===d.voice?null:d.voice})
}
export function songToken(d){
  const base=[d.genre,d.key,d.bpm,d.voice,d.guest,d.parts.join('.'),d.riff.join('.')].join('/')
  // Do not change the fingerprint of an existing unmodified project.
  return d.origin||d.drum!=null||d.bass?base+'/'+[d.origin,d.drum,d.bass].join('/'):base
}
export const lane=(mask,n)=>!!(mask&(1<<n))
export function musicAdvice(song){
  const p=song.parts
  const firstBass=p.findIndex(m=>lane(m,2)),firstHook=p.findIndex(m=>lane(m,4))
  const bar=i=>1+8*i
  const msg=[]
  const quieter=p.findIndex((m,i)=>i>0&&i<7&&!(m&5)&&(p[i-1]&5))
  const returnAt=p.findIndex((m,i)=>quieter>=0&&i>quieter&&(m&5)===5)
  if(firstBass>0)msg.push('Keep the other bass until bar '+bar(firstBass)+'. Your low line starts there.')
  else msg.push(firstBass===0?'Bass on beat one. Cut the other low line first, or leave this bass out for eight bars.':'No bass line. Try adding it after the intro and listen for a change in weight.')
  if(firstHook>=0)msg.push((firstHook<2?'Leave room for an early lead. ':'')+'Clear the outgoing hook by bar '+bar(firstHook)+'.')
  if(returnAt>0)msg.push('The low end rests for '+(returnAt-quieter)*8+' bars. Listen for the kick and bass together on bar '+bar(returnAt)+'.')
  if(p[7]&52)msg.push('Your outro still carries a melody or bass. Try taking a part away so the next DJ can blend.')
  else msg.push('The last eight bars leave space for a new bass line and melody.')
  return msg
}
export function demoError(song){
  if(!labelText(song.title))return 'Name this record on the sleeve.'
  if(!song.parts.some(m=>m&3))return 'Switch on a kick or tops so another DJ has a pulse to follow.'
  if(!song.riff.some(n=>n>=0)||!song.parts.some(m=>m&16))return 'Write at least one note and turn on the hook in one section.'
  const mute=song.parts.indexOf(0)
  if(mute>=0)return blocks[mute]+' is silent. Add at least one part to that section before pressing.'
  if(song.guest&&!song.parts.some(m=>m&32))return 'Switch on the Reply row to hear '+bandmates[song.guest].label+', or choose Solo.'
  return ''
}
export function showTime(t,decimal=false){
  const unit=decimal?1000:1
  const value=Math.round(t*unit),seconds=Math.floor(value/unit)
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')+(decimal?'.'+String(value%1000).padStart(3,'0'):'')
}
export function cueText(song){
  return [song.artist+' / '+song.title,keyText(song.key)+' · '+song.bpm+' BPM / 4/4',
    'Check your first kick and set your own loop in VirtualDJ. Times start at beat one.','',
    ...blocks.map((title,i)=>showTime(i*32*60/song.bpm,true)+'   Bar '+String(1+8*i).padStart(2,' ')+'   '+title+'  /  '+(tracks.filter((name,k)=>lane(song.parts[i],k)).join(' + ')||'Silence')),
    showTime(256*60/song.bpm,true)+'   End','','Try this handoff',...musicAdvice(song)].join('\r\n')
}
export function cutId(song){
  let hash=2166136261
  for(const ch of songToken(song))hash=Math.imul(hash^ch.charCodeAt(0),16777619)
  return 'NSLP'+(hash>>>0).toString(16).padStart(8,'0').toUpperCase()
}
export function trackFile(song,kind=''){
  const artist=labelText(song.artist,22)||'Nightshift'
  const title=labelText(song.title)||'Studio take'
  const name=artist+' - '+title
  const safe=name.replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,' ')
  return [cutId(song),safe,kind,song.bpm+' BPM '+wheel[song.key]+'A'].filter(Boolean).join(' - ')
}
