import {makeTrack,wheel,trackFile,labelText,cutId} from './composition.js'
import {byPair,pairs,practiceName} from './pair-music.js'

export const maxCuts=64
export const techniques={auto:'Suggest',drift:'Long blend',trade:'Bass swap',stem:'Hook exchange',cut:'Cut on one'}
export const timing=[8,16,32]
export const maximumSeconds=60*60*4
const valid=(v,min,max,d=0)=>Number.isFinite(v)&&v>=min&&v<=max?v:d
const validInt=(v,min,max,d=0)=>Number.isInteger(v)?valid(v,min,max,d):d
const beatNames={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
export function keyCode(raw){
  const name=labelText(raw,24).replace(/♭/g,'b').replace(/♯/g,'#').replace(/\s+/g,'')
  const code=/^0?(1[0-2]|[1-9])([ab])$/i.exec(name)
  if(code)return +code[1]+code[2].toUpperCase()
  const n=/^([a-g])([b#]?)(m|maj|major|min|minor)?$/i.exec(name)
  if(!n)return ''
  const root=beatNames[n[1].toUpperCase()]+(n[2]==='#'?1:n[2]?-1:0)
  const minor=n[3]!=='M'&&/^m(in|inor)?$/i.test(n[3]||'')
  return wheel[(root+(minor?12:9))%12]+(minor?'A':'B')
}
export function harmonic(a,b){
  if(!a||!b)return 'unknown'
  if(a===b)return 'same'
  const dist=Math.abs(parseInt(a)-parseInt(b))
  if(dist===0)return 'relative'
  if((dist===1||dist===11)&&a.at(-1)===b.at(-1))return 'neighbor'
  return 'outside'
}
export const harmonyNames={unknown:'Key not set',same:'Same key',relative:'Relative keys',neighbor:'Adjacent keys',outside:'Audition the hooks'}
export function safeLeaf(raw){
  const value=typeof raw==='string'?raw.trim().split(/[\\/]/).at(-1):''
  return value.length<=255&&/^[^#]/.test(value)&&!/[<>:"|?*\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(value)&&/\.(mp3|mp4|m4a|m4v|flac|ogg|oga|aac|aif|aiff|wav|wave|wma|opus|webm|mov|alac|mkv)$/i.test(value)?value:''
}
export const blankPlan=(room=2,minutes=10)=>({name:'After dark',room:validInt(room,0,7,2),minutes:[10,30,60].includes(minutes)?minutes:10,tracks:[]})
export const fullTitle=t=>[t?.artist,t?.title].filter(Boolean).join(' — ')
export const span=t=>(t.end||t.length||240)-t.cue
export const playable=t=>!!(t?.file||t?.pair||t?.song)
export const generated=t=>!!(t?.pair||t?.song)
export const leafOf=t=>t.file?.name||(t.pair?practiceName(byPair[t.pair],t.side):t.song?trackFile(t.song)+'.wav':t.leaf)
export function makeCut(raw={}){
  const r=raw&&typeof raw==='object'?raw:{}
  const pair=typeof r.pair==='string'&&Object.hasOwn(byPair,r.pair)?byPair[r.pair]:null
  const side=r.side===1?1:0
  const song=!pair&&r.song&&typeof r.song==='object'&&!Array.isArray(r.song)?{...makeTrack(r.song),artist:labelText(r.song.artist,22)||'Nightshift'}:null
  const knownLength=pair?160*60/pair.bpm:song?256*60/song.bpm:0
  const length=knownLength||valid(r.length,1,maximumSeconds)
  const cue=valid(r.cue,0,(length||valid(r.end,1,maximumSeconds)||240)-1),end=valid(r.end,cue+1,length||maximumSeconds)
  const leaf=pair||song?'':safeLeaf(r.leaf)
  const title=pair?pair.names[side]:song?song.title||'Studio take':labelText(r.title,140)||leaf.replace(/\.[^.]+$/,'')||'Untitled'
  const bpm=pair?pair.bpm/(side?pair.ratio||1:1):song?song.bpm:valid(r.bpm,40,260)
  const artist=pair?'Nightshift Lab':song?song.artist:labelText(r.artist,120)
  const key=pair?pair.code:song?wheel[song.key]+'A':keyCode(r.key)
  const energy=validInt(r.energy,1,10)
  const method=typeof r.method==='string'&&Object.hasOwn(techniques,r.method)?r.method:'auto'
  const bars=timing.includes(r.bars)?r.bars:0
  return {title,artist,leaf,length,bpm,key,energy,cue,end,method,bars,note:labelText(r.note,220),pin:r.pin===true,estimate:!pair&&!song&&r.estimate===true,
    ...(pair?{pair:pair.id,side}:song?{song}:{})}
}
export function readSet(raw){
  let v
  try{v=typeof raw==='string'?JSON.parse(raw):raw}catch{throw Error('Choose a Nightshift set JSON file.')}
  if(v?.format!=='Nightshift set'||v.version!==1||!Array.isArray(v.tracks)||v.tracks.some(t=>!t||typeof t!=='object'||Array.isArray(t)))throw Error('This file is not a Nightshift set. Choose a .nightshift-set.json plan.')
  if(v.tracks.length>maxCuts)throw Error('A set holds up to '+maxCuts+' records.')
  const plan=blankPlan(v.room,v.minutes)
  plan.name=labelText(v.name,54)||plan.name
  plan.tracks=v.tracks.map(makeCut)
  return plan
}
// Export an allow-list of planning fields only. In particular, a selected
// File and its samples never become save data. Paths are reduced to basenames.
export function saveSet(plan){
  const data=readSet({...plan,format:'Nightshift set',version:1,tracks:plan.tracks.map(t=>({...t,leaf:leafOf(t)}))})
  return JSON.stringify({format:'Nightshift set',version:1,...data},null,2)
}
export const originals=()=>pairs.flatMap((p,i)=>[0,1].map(side=>makeCut({pair:p.id,side,energy:[5,6,3,4,7,8,9,6][2*i+side]})))
export const labelCuts=s=>(s.label?.items||[]).map(song=>makeCut({song,energy:[5,4,7,3,8,4][song.genre]}))
export const token=t=>t.song?cutId(t.song):t.pair?t.pair+'-'+t.side:''
export function setExamples(){
  const [ember,lunar,velour,cherry,metro,train,high,low]=originals()
  const song=(title,genre,bpm,key,energy,extra={})=>makeCut({song:{title,genre,bpm,key,artist:'Nightshift',...extra},energy})
  const sequence=(name,room,settings)=>({name,room,minutes:10,tracks:settings.map(([t,method,bars,note,pin])=>makeCut({...t,method,bars,note,pin}))})
  return [
    sequence('One more sunrise',2,[
      [song('Soft Landing',1,120,7,4),'trade',16,'Open with percussion. Listen for room in the low end.',true],
      [song('Sundial',0,122,0,5,{voice:'guitar',riff:[4,-1,2,0,4,2,7,-1,6,4,-1,2,0,-1,4,-1]}),'drift',32,'Bring up one first kick at a time.'],
      [ember,'cut',8,'Let the pads finish. Land the next kick without overlapping the two basslines.'],
      [lunar,'stem',8,'Keep just the outgoing hook above the new groove.'],
      [song('Deep Field',2,127,5,7),'drift',8,'Check the kick spacing again halfway through.'],
      [metro,'trade',8,'Hold the pocket. Does the crowd need another peak?'],
      [song('Jetstream',0,130,5,8,{voice:'brass',riff:[7,6,-1,4,2,-1,4,-1,2,-1,4,6,4,2,-1,0]}),'trade',8,'Save the big melody for the close.',true]
    ]),
    sequence('Side streets',4,[
      [velour,'trade',8,'Find the swing before you touch the filters.',true],
      [cherry,'trade',8,'Keep the rhythm guitar out of the next hook.'],
      [ember,'cut',8,'Wait for the phrase to resolve, then change keys on one.'],
      [lunar,'drift',16,'Follow the kick through the blend.'],
      [metro,'trade',8,'Hand off the lows between two kicks.'],
      [train,'stem',8,'Cut the old melody as the new one answers.'],
      [high,'cut',8,'Use the break to switch tempo.'],
      [low,'trade',8,'Count two fast beats for one slow one.',true]
    ]),
    sequence('Last call',0,[
      [velour,'trade',8,'Give the first groove a little space.'],
      [cherry,'trade',8,'Count four bars together, then trade lows.'],
      [song('City Lights',1,119,2,5,{voice:'ep'}),'drift',16,'The tempo is close. Listen again after eight bars.']
    ])
  ]
}
