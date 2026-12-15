import {writeFile,mkdir} from 'node:fs/promises'
import {choices} from './public/floor-choices.js'
import {printChoice} from './public/choice-music.js'
import {byPair} from './public/pair-music.js'
import {regulars} from './public/regulars.js'
import {rooms} from './public/engine.js'
import {encodeStereo} from './public/press.js'

const root=new URL('./Floor reads/',import.meta.url)
await mkdir(root,{recursive:true})
const write=async(file,data)=>{
  try{await writeFile(new URL(file,root),data,{flag:'wx'})}
  catch(e){if(e.code!=='EEXIST')throw e;console.log('Kept existing',file)}
}
// Fixed for this standalone edition. In the game the numbers are shuffled
// on each fresh visit. The filenames, tags and cue positions are neutral.
const positions=[[1,2,0],[0,2,1],[2,0,1],[1,0,2],[2,1,0],[0,1,2],[2,0,1],[1,2,0]]
const lines=['#EXTM3U'],briefs=[],answers=[],cards=[]
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
for(const [i,r] of choices.entries()){
  const person=regulars[r.key].name,where=rooms[r.room].name,pair=byPair[r.pair]
  const name='0'+(i+1)+' / '+person+' / '+where
  const wave=printChoice(r,44100),{frames,rate,bpm}=wave
  const info=pair.names.join(' → ')+' · '+bpm+' BPM · '+pair.key+' · '+pair.code
  const id=positions[i].indexOf(0)+1
  briefs.push(name,info,r.request,'','Listen for this. '+r.clue,'','My pick   [ ] 1    [ ] 2    [ ] 3','')
  answers.push(name+'  —  Take '+id,info)
  const takes=[]
  for(const [j,k] of positions[i].entries()){
    const label='0'+(i+1)+' - '+person+' - Take '+(j+1)
    const file=label+' - '+bpm+' BPM '+pair.code+'.wav'
    const [left,right]=wave.versions[k]
    const tags=[['INAM',label],['IART','Nightshift Lab'],['IPRD','Read the floor'],['ICMT',bpm+' BPM / '+pair.key+' / '+pair.code]]
    const {data}=encodeStereo({frames,rate,left,right,bpm},file,tags,[0,4,8,12,16,20,24,28])
    await write(file,new Uint8Array(data))
    lines.push('#EXTINF:'+Math.round(frames/rate)+',Nightshift - '+label,file)
    const t=r.takes[k]
    answers.push('Take '+(j+1)+' · '+t.title,t.note)
    takes.push('<button class="cue" data-src="'+encodeURI(file)+'" aria-pressed="false">Take '+(j+1)+'</button>')
  }
  answers.push('','On the decks',r.transfer,'')
  console.log(name+' · '+bpm+' BPM · 3 takes')
  cards.push('<article data-bpm="'+bpm+'" data-row="'+i+'"><div class="line"><span>'+esc(name)+'</span><span>'+bpm+' BPM</span></div>'+
    '<h2>'+esc(r.title)+'</h2><div class="names">'+esc(info)+'</div><p>'+esc(r.request)+'</p>'+
    '<div class="bank">'+takes.join('')+'</div><div class="meter"><i></i></div><div class="line"><output>8 bars</output>'+
    '<button class="lock" disabled>Choose a take</button></div><p class="mark"></p>'+
    '<details><summary>Listening tip</summary><p>'+esc(r.clue)+'</p></details></article>')
}
const how=['NIGHTSHIFT   /   READ THE FLOOR','Eight guest requests · 24 original stereo WAVs · 44.1 kHz / 16-bit','',
  'Extract this folder before playing. Open Start.html in your browser or use the numbered files in your DJ program. The playlist uses paths relative to this folder.',
  'Each guest has three ways out of the same opening. Listen before looking at the waveform. Keep one comfortable monitoring level. The first two bars match, then the choices can diverge.',
  'Count eight four-beat bars against the starting tempo. Cues mark the start of bars. Some applications ignore these cues or show half or double the tempo.',
  'Pick the transition that answers the specific request. Try to name the musical change, then check Answers.txt. A different choice could be right on another night.',
  'The take numbers apply to this pack. Nightshift shuffles its in-game choices. This pack contains complete short transitions. For separate A and B files use the Practice crate or Mix room.',
  '']
await write('Read the floor.m3u8',lines.join('\r\n')+'\r\n')
await write('Requests.txt',[...how,...briefs].join('\r\n'))
await write('Answers.txt',['NIGHTSHIFT   /   ANSWERS','For these files only. The game shuffles the numbers.','',...answers].join('\r\n'))

const sheet=String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; media-src 'self' file:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
<title>Read the floor · Nightshift</title>
<style>
:root{color-scheme:dark;background:#0e0d1d;color:#f7f5ed;font:16px/1.48 "Segoe UI",Arial,sans-serif;--lime:#d7ff59;--mint:#88eae7;--line:#45425d}
*{box-sizing:border-box}body{max-width:1100px;margin:auto;padding:24px 28px 54px}
header,.line,.bank,.controls{display:flex;justify-content:space-between;align-items:center;gap:10px}
header{flex-wrap:wrap;border-bottom:1px solid var(--line);padding-block:4px 18px}
header strong{font:1000 italic 24px/1 "Arial Black",Arial;letter-spacing:-.06em}
header strong:before{content:"///";margin-right:8px;color:var(--lime)}
header output,.line{font:700 13px/1.4 Consolas,monospace;text-transform:uppercase;color:var(--mint)}
h1,h2{line-height:1.02;letter-spacing:-.04em;margin:0}h1{font:1000 italic clamp(35px,6vw,72px)/1 "Arial Black",Arial,sans-serif;margin:24px 0 15px;text-transform:uppercase}
h2{font-size:24px;margin:12px 0 5px}
p{margin:12px 0}.names,.intro p,details p,footer{color:#c2c1d4;font-size:14px}
.intro p{max-width:77ch;font-size:16px}.intro strong{color:var(--lime)}
.controls{position:sticky;top:0;z-index:2;background:#17152bfa;border:1px solid var(--line);padding:12px 13px;border-radius:8px;flex-wrap:wrap;margin:20px 0 16px}
label{display:flex;align-items:center;gap:10px;font-size:14px}
input{accent-color:var(--lime);width:116px}
button{font:700 14px/1.3 "Segoe UI",Arial,sans-serif;color:inherit;background:#24213c;border:1px solid #5c577e;border-radius:6px;padding:10px 14px;cursor:pointer}
button:hover,summary:hover,a:hover{color:var(--lime)}
button[aria-pressed=true]{background:var(--lime);color:#0b0920;border-color:var(--lime)}
button:disabled{cursor:default;color:#afacbf;opacity:.65}
:focus-visible{outline:2px solid #ffe97e;outline-offset:3px}
main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
article{display:flex;flex-direction:column;background:linear-gradient(140deg,#211d39,#141222);border:1px solid var(--line);border-radius:9px;padding:21px;break-inside:avoid}
article:nth-child(4n+2) .line:first-child,article:nth-child(4n+3) .line:first-child{color:#ffb186}
article.on{border-color:var(--mint)}article p{font-size:16px}.bank{margin-top:auto;padding-top:6px}
.cue{flex:1}.lock{background:#182c34;color:var(--mint);border-color:#456975}
.meter{height:5px;background:#3c3952;margin:14px 0 11px;border-radius:6px;overflow:hidden}
.meter i{display:block;width:0;height:100%;background:var(--mint)}
.mark{font-size:14px;color:#ffe1a2}.mark:empty{display:none}.mark.good{color:var(--lime)}
details{margin-top:14px;padding-top:11px;border-top:1px solid var(--line)}
summary{cursor:pointer;color:#d3c7ff;font-size:14px;font-weight:650}
footer{margin-top:21px}a{color:var(--mint)}
@media(max-width:740px){body{padding:14px}main{grid-template-columns:1fr}article{padding:15px}.controls button{padding:8px 9px}.controls{gap:7px;padding:9px}.bank{gap:6px}.cue{padding:10px 6px}}
@media print{:root{color-scheme:light;background:white;color:black;font-size:11pt}body{padding:0}h1{font-size:26pt}article{color:black;background:none;padding:12px}header output,.controls,.line:last-of-type,.meter,details,.mark{display:none}.line,.names,article .line:first-child,.intro p{color:black!important}article p{font-size:10pt}button,button[aria-pressed=true]{background:none;color:black;font-size:9pt;padding:6px}.bank{justify-content:start}}
</style>
</head><body>
<header><strong>NIGHTSHIFT</strong><output id="result">0 / 8 requests</output></header>
<section class="intro"><h1>Read the floor</h1>
<p>Eight guests, three takes each. <strong>Play a take</strong> to preview it, then choose the one that meets the request. All three open with the same two bars. Cover the waveforms if you practice in DJ software.</p></section>
<div class="controls"><label>Volume <input id="level" type="range" min="0" max="100" value="36"><span id="val">36%</span></label>
<div><button id="skip" aria-pressed="false">From bar 1</button> <button id="stop">Stop</button></div></div>
<main>${cards.join('\n')}</main>
<footer>Score lasts until this page closes. <a href="Requests.txt">Print the briefs</a> · <a href="Answers.txt">Check the answers</a> · Take numbers are specific to this folder. Keep all WAVs next to this page.</footer>
<audio id="player" preload="none"></audio>
<script>
'use strict'
const byId=id=>document.getElementById(id)
const player=byId('player'),level=byId('level'),skip=byId('skip')
const correct=${JSON.stringify(positions.map(x=>x.indexOf(0)))}
const solved=new Set()
let from=0,active=null,serial=0
function stop(){
  serial++
  player.onloadedmetadata=player.onerror=null
  player.pause()
  if(active){
    active.classList.remove('on')
    active.querySelector('output').textContent='8 bars'
    active.querySelector('.meter i').style.width='0'
    active=null
  }
}
function volume(){
  player.volume=(+level.value/100)**1.5
  byId('val').textContent=level.value+'%'
}
level.oninput=volume;volume()
skip.onclick=()=>{
  from=from?0:8
  skip.setAttribute('aria-pressed',String(!!from))
  skip.textContent=from?'From bar 3':'From bar 1'
}
function start(card,b){
  stop()
  const run=serial
  const out=card.querySelector('output'),lock=card.querySelector('.lock')
  active=card;card.classList.add('on');out.textContent='Loading'
  function fail(){
    if(serial!==run)return
    stop()
    out.textContent='Extract WAVs here'
  }
  player.onerror=fail
  player.onloadedmetadata=()=>{
    if(run!==serial)return
    player.currentTime=60*from/+card.dataset.bpm
  }
  player.src=b.dataset.src
  player.play().then(()=>{if(run===serial)lock.disabled=false}).catch(fail)
}
player.onended=stop
byId('stop').onclick=stop
player.addEventListener('timeupdate',()=>{
  if(!active)return
  const n=Math.min(7,Math.floor(player.currentTime*Number(active.dataset.bpm)/240))
  active.querySelector('output').textContent='Bar '+(n+1)+' / 8'
  active.querySelector('.meter i').style.width=(player.duration?100*player.currentTime/player.duration:0)+'%'
})
for(const card of document.querySelectorAll('article')){
  const lock=card.querySelector('.lock'),mark=card.querySelector('.mark'),row=Number(card.dataset.row)
  const buttons=[...card.querySelectorAll('.cue')]
  let pick=-1
  buttons.forEach((b,i)=>b.onclick=()=>{
    pick=i
    buttons.forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)))
    mark.textContent=''
    lock.textContent='Choose '+(i+1);lock.disabled=true
    start(card,b)
  })
  lock.onclick=()=>{
    if(pick<0)return
    const hit=correct[row]===pick
    if(hit)solved.add(row)
    mark.classList.toggle('good',hit)
    mark.textContent=hit?'Request filled. Try the change on your decks.':'That take goes in a different direction. Open the tip and try another.'
    byId('result').textContent=solved.size+' / 8 requests'
  }
}
window.addEventListener('pagehide',stop)
</script></body></html>`
await write('Start.html',sheet)
