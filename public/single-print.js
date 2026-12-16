import {encodeStereo} from './press.js'
import {clubVoices} from './club-voices.js'
import {notesAt} from './arrange-track.js'
import {makeTrack,trackFile,cutId,keyText,labelText,bandmates} from './composition.js'
const {max,min,sqrt,abs,round}=Math
export const groupNames=['Drums','Bass','Chords','Hook']
export const groupFor=[0,0,1,2,3,3]
export const printOptions=['Full mix',...groupNames,'Instrumental']
const ascii=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/♯/g,'#').replace(/♭/g,'b').replace(/ · /g,' / ').replace(/[^\x20-\x7e]/g,'?')

// Mix the four buses separately. Use a shared linear gain for every print.
// Matching stem files add back up to the same master to within PCM rounding.
export function printTrack(raw,option=0,rate=44100,split=false,{startBar=0,bars=64,stem}={}){
  if(!Number.isInteger(option)||!printOptions[option])throw Error('Choose a mix or stem.')
  const song=makeTrack(raw),{bpm}=song
  if(!Number.isInteger(startBar)||!Number.isInteger(bars)||startBar<0||bars<1||startBar+bars>64)throw Error('Invalid print range.')
  const beat=60/bpm,frames=round(bars*4*beat*rate),sound=clubVoices(rate)
  const events=groupNames.map(()=>[])
  for(let j=0;j<bars*16;j++)for(const ev of notesAt(song,startBar*16+j)){
    ev.frame=round((j*beat*.25+ev.at)*rate)
    events[groupFor[ev.row]].push(ev)
  }
  const buf=()=>new Float32Array(frames)
  const left=buf(),right=buf(),L=buf(),R=buf(),send=buf()
  const hook=split?[buf(),buf()]:null
  const partL=option?buf():left,partR=option?buf():right
  const delay=round(beat*rate*.75),wall=round(rate*.048),ring=new Float32Array(delay*2)
  const dc=Math.exp(-Math.PI*2*16/rate)
  let peak=.0001
  for(let k=0;k<4;k++){
    L.fill(0);R.fill(0);send.fill(0);ring.fill(0)
    for(const e of events[k]){
      const src=sound(e.inst,e.n,e.sec),end=min(src.length,frames-e.frame)
      const a=e.gain*sqrt(1-e.pan),b=e.gain*sqrt(1+e.pan),fx=e.gain*e.send
      for(let j=0,i=e.frame;j<end;j++,i++){
        L[i]+=src[j]*a;R[i]+=src[j]*b
        if(fx)send[i]+=src[j]*fx
      }
    }
    const keep=option===k+1||option===5&&k!==3
    const write=stem?.(k,frames)
    let lp=0,x=0,y=0,prevL=0,prevR=0
    for(let i=0;i<frames;i++){
      const j=i%ring.length,a=ring[j],b=ring[(i+delay)%ring.length]
      lp+=.29*(send[i]+(song.genre===5?.5:.36)*b-lp)
      ring[j]=lp
      const bounce=i>=wall?.19*send[i-wall]:0
      // Short side reflections cancel in mono and leave the kick and bass centered.
      const spread=k<2||i<wall?0:.24*((L[i-wall]+R[i-wall])*.5-(L[i-(wall>>1)]+R[i-(wall>>1)])*.5)
      const l=L[i]+a*.81+b*.28+bounce+spread,r=R[i]+a*.28+b*.81+bounce-spread
      x=x*dc+l-prevL;y=y*dc+r-prevR;prevL=l;prevR=r
      if(k===3&&hook){hook[0][i]=x;hook[1][i]=y}
      if(write)write(i,x,y)
      left[i]+=x;right[i]+=y
      peak=max(peak,abs(x),abs(y),abs(left[i]),abs(right[i]))
      if(keep){partL[i]+=x;partR[i]+=y}
    }
  }
  const gain=min(1.25,.889/peak)
  for(let i=0;i<frames;i++){
    const fade=gain*min(1,(frames-i-1)/(rate*.009))
    partL[i]*=fade;partR[i]*=fade
    if(hook){hook[0][i]*=fade;hook[1][i]*=fade}
  }
  return {left:partL,right:partR,frames,bpm,rate,gain,...(hook?{hook,hookAt:round(64*beat*rate)}:{})}
}
export function printFile(raw,option=0,rate=44100){
  const song=makeTrack(raw),print=printTrack(song,option,rate)
  song.artist=labelText(raw.artist,22)||'Nightshift'
  const who=song.artist+(song.guest?' feat. '+bandmates[song.guest].label:'')
  const kind=option?printOptions[option]:''
  const info=[['INAM',ascii(cutId(song)+' - '+(song.title||'Studio take')+(kind?' ('+kind+')':''))],
    ['IART',ascii(who)],['IPRD','Nightshift Records'],
    ['ICMT',ascii(song.bpm+' BPM / '+keyText(song.key)+' / '+printOptions[option]+' / 64 bars')]]
  return encodeStereo(print,trackFile(song,kind)+'.wav',info,Array.from({length:8},(_,i)=>i*32))
}
