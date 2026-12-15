import {byPair} from './pair-music.js'
const abs=Math.abs

// Private practice goals. Never used to change reputation, a gig grade or pay.
export function checkpoint(pair,r,live=false){
  if(r.status!=='matched')return null
  const p=r.timing,l=r.low
  const result={id:pair.id,live:!!live,phrase:r.phrase,ms:p?.ms??null,first:p?.first??null,last:p?.last??null,
    steady:p?p.spread<=12&&Math.max(abs(p.first),abs(p.last),abs(p.ms))<=25:false,
    lows:l?.problem||'',at:l&&r.stable?l.beat:null}
  return result
}
export function targets(p){
  return [p.phrase==null?null:p.phrase===0,p.ms==null?null:p.steady,!p.lows||p.at==null?null:p.lows==='clear']
}
export function savedCheckpoints(raw){
  const number=(v,max)=>Number.isInteger(v)&&abs(v)<=max?v:null
  return Array.isArray(raw)?raw.filter(p=>p&&Object.hasOwn(byPair,p.id)).slice(0,24).map(p=>({
    id:p.id,live:p.live===true,phrase:number(p.phrase,180),ms:number(p.ms,700),first:number(p.first,700),last:number(p.last,700),
    steady:p.steady===true,lows:['clear','dip','both','placement'].includes(p.lows)?p.lows:'',at:number(p.at,180)
  })):[]
}
export function storeCheck(s,p){
  if(!p||targets(p).every(v=>v==null))return
  s.checkpoints=savedCheckpoints([p,...(s.checkpoints||[])])
}
export const direction=ms=>Math.abs(ms)<5?'Within 5 ms':Math.abs(ms)+' ms '+(ms<0?'early':'late')
const beats=n=>Math.abs(n)+' beat'+(Math.abs(n)===1?'':'s')
export function feedback(pair,r,p){
  const count=pair.ratio?'fast ':'',v=r.timing,l=r.low
  const cards=[]
  const add=(heading,title,detail,anchor,skill)=>cards.push({heading,title,detail,t:Math.max(0,Math.min(r.duration,anchor||0)),skill})
  const near=r.bAt+8*60/pair.bpm
  if(r.issue==='silence')add('Phrase','Quiet gap in the mix','The master got very quiet for about '+r.trouble.beats+' beats between the two records. Check the input and try a continuous blend.',r.trouble.t,'phrase')
  else if(r.issue==='lost')add('Phrase','Lost the reference','I lost both records for part of the blend. Try the exercise at the original speeds, without a loop, key change or effect.',r.trouble.t,'phrase')
  else if(r.issue==='short')add('Phrase','Check the entry by ear','I can hear both records but cannot confirm a blend. Bring up B’s drums earlier so the two parts play together.',near,'phrase')
  else if(r.phrase==null)add('Phrase','Check the downbeat','The repeated sections sound too similar to identify the bar. Include at least eight bars of each deck playing alone.',near,'phrase')
  else if(!r.phrase)add('Phrase','Right phrase','B’s first beat lines up with A’s second lead section. The timing check measures smaller offsets. Listen for room between the hooks.',near,'phrase')
  else add('Phrase',beats(r.phrase)+(r.phrase>0?' late':' early'),'B’s grid falls outside the planned beat. Count six groups of four bars from A’s opening kick and start B on the next one.',near,'phrase')
  if(!v)add('Beat alignment','Need more overlap','I couldn’t separate enough shared beats. Leave both drum parts up for at least eight bars and avoid loops.',r.bAt+16*60/pair.bpm,'phase')
  else if(v.change)add('Beat alignment',direction(v.first)+' → '+direction(v.last),
    abs(v.last)<=12&&abs(v.first)>=28?'B landed closer to A by the end. Listen for the extra attack disappearing. Try making the correction before opening the fader wider.':
      abs(v.first)<=16&&abs(v.last)>28?'The decks started close and moved apart. Check the speeds and listen several bars later before making another nudge.':
      'The timing shifted. A growing gap can point to tempo drift. A sudden change can be a jog correction. Compare both ends by ear.',v.peak,'drift')
  else add('Beat alignment',direction(v.ms),'Across about '+v.beats+' shared '+count+'beats. '+
    (p.steady?'Try the same blend with your grids covered. Listen for the clap landing as a single hit.':v.spread>12?'The alignment varies. Listen at both ends and check the speed before nudging.':'The gap is fairly steady. Try a small nudge '+(v.ms<0?'back':'forward')+' on B and listen for a single attack.'),v.peak,'phase')
  if(!l||!r.stable)add('Low end','Check the change by ear','No reliable single exchange to place. Make sure both tracks get a solo section with their lows open.',r.bAt+32*60/pair.bpm,'bass')
  else if(l.problem==='dip')add('Low end','Weight dropped','Both bass parts sound reduced for about '+l.dip.beats+' '+count+'beats. Try bringing B’s lows in as A’s come down.',l.dip.t,'bass')
  else if(l.problem==='both')add('Low end','Two low parts','Both low parts seem prominent for about '+l.double.beats+' '+count+'beats. Listen for a second bass rhythm. Trade them on a single downbeat.',l.double.t,'bass')
  else{
    const shift=l.beat-32,at='The change is estimated within about '+beats(l.spread)+'. '
    if(l.problem==='placement')add('Low end','Trade '+beats(shift)+(shift>0?' late':' early'),at+'For this exercise, aim for the start of B’s first hook, after 32 '+count+'beats.',l.t,'bass')
    else add('Low end','Clean exchange likely',at+'The bass passed to B near the target phrase. Check whether the kick kept its weight.',l.t,'bass')
  }
  return cards
}
