import {acts,starts,loopIn,loopOut,totalBeats,mixName,labelFor} from './lineups.js'
import {sessionSample} from './session-voices.js'
import {fullKit,playKit,turnaround} from './club-rhythm.js'
import {arrangements} from './club-cuts.js'
// A small deterministic stereo sampler. Guest cuts are rendered locally on a
// worker or with Node. The first kick is on sample zero and every cue is tied to
// the same beat grid, so a hardware DJ can actually mix the last record.
const {sin,cos,PI,exp,max,min,abs,floor,round,tanh}=Math,TAU=2*PI
const hz=k=>440*2**((k-69)/12)
const clamp=n=>max(0,min(1,n))
export const sampleLibrary=rate=>{
  const cache=new Map()
  let seed=319501
  const noise=()=>{seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/2147483648-1}
  function wave(name,n=60,len=0){
    const code=name+':'+n+'-'+len
    if(cache.has(code))return cache.get(code)
    const extra=sessionSample(rate,name,n,len)
    if(extra){cache.set(code,extra);return extra}
    const fixed={kick:.49,clap:.29,hat:.108,open:.28,shaker:.137,rim:.19,tom:.42,crash:1.7,rise:1.99}
    const seconds=fixed[name]||len||.58
    const buf=new Float32Array(Math.ceil(seconds*rate))
    const omega=TAU*hz(n)
    let lp=0,hp=0,prev=0,phase=0,phaseB=0
    for(let j=0;j<buf.length;j++){
      const t=j/rate,x=j/buf.length,p=t*omega,k=noise()
      let v=0
      if(name==='kick'){
        const base=[48,53,46][n]
        phase+=TAU*(base+(n===1?98:126)*exp(-t*(n===2?54:43))+97*exp(-t*330))/rate
        v=tanh(1.49*sin(phase)+.19*sin(phase*2.003)*exp(-23*t))*exp(-(n===1?10.2:n===2?7:7.7)*t)+.21*k*exp(-350*t)
      }else if(name==='clap'){
        lp+=[.35,.52,.40][n]*(k-lp);hp+=[.069,.104,.046][n]*(lp-hp)
        const snap=t<.032?.87*exp(-150*(t%.011)):.67*exp(-17*(t-.032))
        v=(n===1?1.94:2.39)*(lp-hp)*snap+(n===2?.32:.16)*sin((n===2?1070:1244)*t)*exp(-27*t)
      }else if(['open','hat','shaker','crash','rise'].includes(name)){
        const metal=(k-prev)*.55+.17*(Math.sign(sin(64613*t))+Math.sign(sin(35789*t)))
        prev=k
        lp+=.78*(metal-lp)
        const env=name==='rise'?x*x:name==='shaker'?min(1,t*39)*exp(-x*4.1):exp(-x*(name==='open'?3.4:5.1))
        v=(lp+.18*metal)*env
      }else if(name==='rim'||name==='tom'){
        const rim=name==='rim'
        phaseB+=TAU*(hz(n)+(rim?245:73)*exp(-t*48))/rate
        v=(sin(phaseB)+.28*sin(phaseB*1.542)+k*.19*exp(-90*t))*exp(-(rim?33:14)*t)
      }else if(name==='bass'){
        const a=p+.34*(1-exp(-82*t)),bite=exp(-t*22)
        v=tanh(1.13*sin(a)+(.28+.34*bite)*sin(a*2)+.16*sin(3*a)+.092*sin(4*a)*bite)
          *min(1,t*140)*(.66+.34*exp(-t*7))*min(1,(seconds-t)*24)
      }else if(name==='strings'){
        const vibrato=.136*sin(29*t),a=p+vibrato
        v=(.41*sin(a)+.254*sin(1.006*a)+.19*sin(1.994*a)+.12*sin(2.99*a)+.099*sin(4.016*a)+.075*sin(5.01*a)+.067*sin(5.994*a))*min(1,t*11)*min(1,(1-x)*3)
      }else if(name==='bell'){
        v=(.66*sin(p+1.91*sin(3.502*p)*exp(-16*t))+.25*sin(p*2.012)+.1*sin(p*4.23))*min(1,t*120)*exp(-3.9*x)
      }else if(name==='ep'){
        v=(sin(p+1.28*sin(2.001*p)*exp(-12*t))+.32*sin(p*2.003)+.075*sin(p*5.993)*exp(-6*t))*exp(-3*x)*min(1,160*t)
      }else if(name==='pad'){
        v=(.52*sin(p)+.29*sin(.995*p+.32*sin(8*t))+.31*sin(1.004*p)+.12*sin(1.997*p)+.08*sin(3*p))
          *min(1,t*6)*min(1,(1-x)*2.8)*(.78+.12*sin(5*t))
      }else if(name==='pluck'){
        const a=p+.392*sin(2.002*p)*exp(-6*t)
        v=(.76*sin(a)+.27*sin(p*2.01)+.121*sin(3*p)+.06*sin(4*p))*exp(-4.1*x)*min(1,t*150)
      }else if(name==='organ'){
        v=(.39*sin(.5*p)+.68*sin(p)+.28*sin(2*p)+.175*sin(p*3)+.08*sin(p*4)+.05*sin(p*6))
          *(.97+.03*cos(t*32))*min(1,t*200)*min(1,(1-x)*4)*exp(-1.7*x)
      }else if(name==='guitar'){
        const q=p+.62*sin(1.001*p)*exp(-12*t)
        v=(.56*sin(q)+.381*sin(q*2.003)+.22*sin(q*3)+.116*sin(q*4)+.08*sin(q*5)+k*.075*exp(-90*t))*min(1,500*t)*exp(-4.6*x)
      }else if(name==='voice'){
        const q=p-.54*(1-exp(-t*21))+.119*sin(31*t)
        const vowel=n%2
        v=(.27*sin(q)+.32*sin(q*2)+.24*sin(q*3)+.14*sin(q*4)+.095*sin(q*6)+.069*sin(q*8)
           +.22*sin((vowel?3:5)*q)+.13*sin((vowel?5:7)*q))*
           min(1,t*54)*min(1,(1-x)*3.2)*(.75+.26*exp(-9*t))
      }else if(name==='brass'){
        v=(.58*sin(p)+.38*sin(2.002*p)+.27*sin(3*p)+.15*sin(4*p)+.08*sin(6*p))
          *min(1,t*48)*exp(-2.01*x)*min(1,(1-x)*4)
      }
      buf[j]=v*min(1,(buf.length-1-j)/(rate*.009))
    }
    cache.set(code,buf);return buf
  }
  return wave
}
const edits=[
  // Roots, syncopation, chord instrument, lead timbre and a written hook.
  [[36,32,39,34],[2,6,10,13,15],'ep','pluck',[67,70,72,75,74,70,67,65]],
  [[32,34,36,31],[0,3,6,9,11,14],'pad','voice',[60,63,67,70,67,63,62,58]],
  [[36,36,32,34],[2,3,6,10,14],'pluck','ep',[72,70,67,63,67,75,74,70]],
  [[33,38,31,36],[0,3,6,8,10,12,15],'guitar','brass',[69,72,76,74,72,69,67,64]],
  [[38,33,41,40],[0,2,6,7,10,13,15],'ep','voice',[64,69,72,76,74,72,69,67]],
  [[33,31,41,40],[0,3,6,7,10,11,14],'guitar','ep',[69,72,74,76,79,76,72,71]],
  [[29,32,34,36],[0,3,7,10,13],'organ','pluck',[65,68,72,75,72,70,68,63]],
  [[34,36,32,29],[2,5,7,10,14],'ep','voice',[60,65,68,70,72,68,65,63]],
  [[29,29,37,39],[0,3,6,10,11,14],'organ','pluck',[72,68,65,63,65,68,72,77]]
]
// Each guest changes bands twice. The last track leaves its final 32
// beats free of the hook for the handoff. Keep the old chart above for
// matching guest WAVs exported before the new band sessions.
const guestBands=[
  ['C02','fmBass','felt','halo','08b',1.4],['C04','bend','choir','sung','0',4.7],
  ['C03','bass','harp','vibes','26be',1.12],
  ['B01','picked','wah','sax','257adf',.5],['B03','upright','clav','chop','036a',.58],
  ['B02','picked','guitar','brass','257adf',.46],
  ['E02','square','organ','harmonica','0369be',.85],['E04','growl','tape','chop','03a',1.16],
  ['E01','fmBass','organ','marimba','26be',.82]
].map(([ref,bass,keys,lead,stabs,length])=>({
  kit:fullKit(arrangements[ref].band),bass,keys,lead,stabs:[...stabs].map(c=>parseInt(c,16)),length
}))
// Eight bars of answers on the bass. A second pass changes its
// articulation, so a loop can be identified by sound even after the
// melodic parts are gone. Keep the actual beat grid untouched.
const bounce=[[1,3,2,0,3,1,2,3],[0,2,4,1,3,5,2,4],[2,4,0,3,5,1,3,4]]
const major=new Set([32,34,39,31+120,36+120,41+120,32+240,37+240,39+240])
function chord(family,root){
  const bright=major.has(root+family*120)
  return bright?[0,4,7,11]:[0,3,7,10]
}
export function press(key,short=false,rate=44100,{classic=false}={}){
  if(!Object.hasOwn(acts,key))throw Error('Unknown DJ')
  const act=acts[key],family=Object.keys(acts).indexOf(key)
  const seconds=60/act.bpm,offset=short?starts[2]:0
  const indexAt=b=>round((b-offset)*seconds*rate),frames=indexAt(totalBeats)
  const L=new Float32Array(frames),R=new Float32Array(frames),echo=new Float32Array(frames)
  const sound=sampleLibrary(rate)
  function add(cue,name,n,gain,len=0,pan=0,send=0){
    if(!classic){
      if(name==='sung'){name='velvetVox';gain*=.51;send*=.52}
      else if(name==='chop'||name==='voice'){
        name=Math.floor(cue*2)%2?'answerVox':'breathVox'
        gain*=.45;send*=.44
      }else if(name==='choir')gain*=.64
    }
    const idx=indexAt(cue),src=sound(name,n,len)
    if(idx>=frames||idx+src.length<=0)return
    const l=gain*Math.sqrt(1-pan),r=gain*Math.sqrt(1+pan)
    for(let i=max(0,-idx),m=min(src.length,frames-idx);i<m;i++){
      L[idx+i]+=src[i]*l;R[idx+i]+=src[i]*r
      if(send)echo[idx+i]+=src[i]*gain*send
    }
  }
  for(let track=short?2:0;track<3;track++){
    const start=starts[track],beats=track===2?128:64
    const index=family*3+track
    const [roots,pattern,keys,voice,hook]=edits[index],band=classic?null:guestBands[index]
    const comp=band?.keys||keys,lead=band?.lead||voice
    const shift=family===0?.024:family===1?.041:.063
    for(let i=0;i<beats*4;i++){
      const bar=i>>4,j=i%16,b=i*.25,t=start+b+(j%2?shift:0)
      const pass=bar>>3
      const head=track>0&&!(track===2&&short),tail=track<2
      const inGain=head?clamp((b+.61)/15.9):1,outGain=tail?clamp((64-b)/16):1
      const v=Math.sqrt(inGain*outGain),lows=(!head||b>=8)&&(!tail||b<56)
      const clean=track===2&&b>=96,drain=track<2&&b>=48
      const root=roots[floor(bar/2)%4]
      const notes=chord(family,root)
      const breakNow=(track<2?bar===7:bar===11||bar===15)&&j>=4
      const split=family===2&&track===1&&bar%4!==0
      const patternKick=split?[0,6,10].includes(j):j%4===0
      if(band){
        const kit=(name,n,gain,pan=0,send=0,lag=0)=>{
          if(name==='kick'){
            if(lows&&!breakNow)add(t,name,n,gain*1.22)
          }else add(t+lag,name,n,gain,0,pan,send)
        }
        playKit(kit,band.kit,bar,j,patternKick,v,{light:breakNow,fill:!clean&&bar%8===7,ghost:!drain&&!clean})
        if(!clean&&!drain)turnaround(kit,band.kit,bar,j,false)
      }else{
        if(lows&&!breakNow&&patternKick)add(t,'kick',family,.79)
        if(j===4||j===12){
          if(lows&&!breakNow)add(t,'clap',family,.37)
          if(!drain&&track!==1)add(t+.031,'clap',family,.082*v,0,family===1?-.17:.17)
        }
        if(j%4===2&&(track!==1||family===1||bar%2||j===6||j===14))add(t,'open',0,(.133+.025*(bar%2))*v,0,.28)
        if(j%2&&(!breakNow||j<12)&&(track!==0||j%4===3||family===2))add(t,'shaker',0,(j%4===1?.077:.136)*v,0,-.41)
        if((family===2||track>0)&&[3,7,12,14].includes(j))add(t,'hat',0,.083*v,0,.16)
        if([[3,10,15],[2,5,7,11,14],[1,6,9,11,15]][family].includes(j)&&!breakNow){
          const tom=j===10||j===6
          add(t,tom?'tom':'rim',tom?48+track:72+track,.088*v,0,j%3?.42:-.41,.095)
        }
      }
      if(lows&&!breakNow&&pattern.includes(j)){
        const accent=band&&bounce[family][(bar+track+pass*3)%8]===pattern.indexOf(j)
        const interval=accent?((bar>>1)%2?7:12):(family===1&&(j===3||j===7||j===11)||j===15)?12:(j===13&&bar%2?7:0)
        const width=pattern.includes(j+1)||j===15?.114:j%4===2?.197:.234
        const length=band?width*(.76+.09*((bar+track+(j>>2))%4)):width
        // A bassist pushes the second pass, then sits a little behind
        // the drummer. Only the bass moves, by up to nine milliseconds.
        const offset=band?[.004,0,.009,.006][pass]+(j%4?.0015*(bar%3):0):0
        add(t+offset/seconds,band?.bass||'bass',root+interval,accent?.367:.319,length)
      }
      if(band&&lows&&!breakNow){
        const grace=[3,6,7,11,13,9,14,10][(bar+track+family*2+pass)%8]
        if(j===grace||j===(grace+7)%16){
          const hand=family===1?'congaHit':family===0?'tom':'bongoHit'
          add(t+.03,hand,hand==='tom'?52+bar%5:(bar+j)%3,j===grace?.181:.114,0,j===grace?-.25:.31,.14)
        }
      }
      if(clean)continue
      if(bar%8===7&&j===0)add(t,'rise',0,.104*v)
      if(bar>0&&bar%8===0&&j===0)add(t,'crash',0,.171*v,0,.24)
      if(!band&&bar%8===7&&j>=12)add(t,'tom',56-2*(j-12),.133*v,0,(j-13)*.19)
      if(drain&&j%2===0&&j>7)add(t,'hat',0,.092*v,0,-.35)
      if(family===0&&track===2&&b<82&&!drain&&j%2===1){
        add(t,'bell',root+36+notes[(floor(j/2)+bar)%4],.048*v,.53,.53*cos(b*.6),.41)
      }
      if(family===1&&bar%2===0&&j===0&&!drain&&(track!==0||bar>=4)){
        for(let q=0;q<3;q++)add(t,'strings',root+36+notes[q],v*(bar%4===0?.063:.042),seconds*6.7,(q-1)*.47,.25)
      }
      if(family===2&&track!==1&&[1,4,7,12,15].includes(j))add(t,'tom',j===7?56:63,.108*v,0,.25,.17)
      if(family===2&&track===2&&bar%4===3&&j%2===1)add(t,'voice',53+notes[j%4],.108*v,.144,.19,.25)
      if(bar===7&&j===12)add(t,'crash',0,.071*v,0,-.33)
      const hits=band?band.stabs:comp==='guitar'?[2,5,7,10,13,15]:comp==='organ'?[0,3,6,9,11,14]:comp==='pad'?[0]:track===2?[2,6,11,14]:[0,6,11]
      if(hits.includes(j)){
        const dur=band?seconds*band.length:comp==='pad'?seconds*5.2:comp==='guitar'?.215:comp==='organ'?.381:j===0?1.31:.613
        for(let q=0;q<notes.length;q++){
          const n=root+24+notes[q]-(root>36&&q>1?12:0)
          add(t+q*.009,comp,n,v*(comp==='pad'||comp==='choir'?.079:comp==='guitar'||comp==='wah'?.105:.086),dur,(q-1.5)*.31,.18)
        }
      }
      if(bar%2===0&&j===0&&comp!=='pad'&&!drain&&(!band||track===2)){
        for(const q of [1,2,3])add(t,'pad',root+24+notes[q],.052*v,seconds*8.4,(q-2)*.46,.11)
      }
      const melody=family===1?(track===0?[0,3,8,10]:[2,6,9,14]):family===2?(track===2?[2,5,11,14]:[0,6,9,11]):track===0?[2,5,8,14]:track===1?[0,3,6,11]:[0,3,7,10]
      if(melody.includes(j)&&!drain&&bar%8!==0&&bar%8!==7&&(track<2||bar<21)){
        const pos=melody.indexOf(j),oct=['voice','sung','chop','sax','harmonica'].includes(lead)?-12:0
        const pitch=hook[(pos+(bar%2)*4+(bar>=8?2:0))%8]+oct
        const gain=band?(lead==='vibes'?.151:lead==='halo'?.17:.217):lead==='voice'?.193:.15
        add(t,lead,pitch,gain*v,pos===3?.49:lead==='ep'?.639:lead==='chop'?.176:.316,
          .12*sin(i),.29)
      }
      if(family===0&&track===0&&j%2===0&&bar>=2&&!drain){
        add(t,'pluck',root+36+notes[(j/2+bar)%4],v*.041,.292,(j/8-1)*.5,.28)
      }
    }
  }
  // A dotted-eighth ping-pong return, short room reflections and linked
  // saturation keep the two channels coherent through the deck changes.
  const delay=round(rate*seconds*.75),room=round(rate*.071),wet=new Float32Array(delay*2)
  let lp=0,prevL=0,prevR=0,yL=0,yR=0,peak=0,dc=1-2*PI*18/rate
  for(let i=0;i<frames;i++){
    const e=i%wet.length,d=wet[(i+delay)%wet.length],a=wet[e]
    lp+=.33*(echo[i]+.38*d-lp)
    wet[e]=lp
    const v=i>room?echo[i-room]*.24:0
    const l=L[i]+a*.41+d*.74+v,r=R[i]+a*.78+d*.44+v
    yL=dc*yL+l-prevL;yR=dc*yR+r-prevR;prevL=l;prevR=r
    L[i]=tanh(1.07*yL);R[i]=tanh(1.07*yR)
    peak=max(peak,abs(L[i]),abs(R[i]))
  }
  const scale=peak?.872/peak:0,loopFrame=indexAt(loopIn)
  for(let i=0;i<frames;i++){
    // Cross zero at both sides of the optional final loop, keeping the kick attack.
    const at=i-loopFrame
    const g=scale*min(1,(frames-1-i)/(.008*rate),abs(at)/(rate*(at<0?.002:.0004)))
    L[i]*=g;R[i]*=g
  }
  return {key,short,rate,frames,left:L,right:R,bpm:act.bpm,loopStart:indexAt(loopIn),loopEnd:indexAt(loopOut)}
}
export function encodeWave(print){
  const {key,short,rate,frames,left,right,bpm}=print,act=acts[key]
  const info=[['INAM',labelFor(key,short)+' - '+(short?act.tracks[2]:'Guest mix')],['IART',act.name],['IPRD','Nightshift Originals'],['ICMT',bpm+' BPM / '+act.key+' / '+act.code+' / '+act.tracks.join(' + ')]]
  const cues=short?[0,16,96]:[0,48,96,112,192]
  return encodeStereo(print,mixName(key,short),info,cues)
}
export function encodeStereo({rate,frames,left,right,bpm},file,info,cues){
  const bytes=frames*4,cs=4+24*cues.length
  const infoLen=4+info.reduce((sum,[,v])=>sum+8+v.length+1+(v.length+1)%2,0)
  const out=new ArrayBuffer(44+bytes+8+cs+8+infoLen),v=new DataView(out)
  let p=0
  const tag=t=>{for(let i=0;i<t.length;i++)v.setUint8(p++,t.charCodeAt(i))}
  const word=n=>{v.setUint16(p,n,true);p+=2}
  const num=n=>{v.setUint32(p,n,true);p+=4}
  tag('RIFF');num(out.byteLength-8);tag('WAVEfmt ');num(16)
  word(1);word(2);num(rate);num(rate*4);word(4);word(16);tag('data');num(bytes)
  for(let i=0;i<frames;i++){v.setInt16(p,round(left[i]*32767),true);v.setInt16(p+2,round(right[i]*32767),true);p+=4}
  tag('cue ');num(cs);num(cues.length)
  for(const [i,beat] of cues.entries()){
    const sample=round(beat*60*rate/bpm)
    num(i+1);num(sample);tag('data');num(0);num(0);num(sample)
  }
  tag('LIST');num(infoLen);tag('INFO')
  for(const [k,value] of info){
    tag(k);num(value.length+1);tag(value);v.setUint8(p++,0);if(p%2)v.setUint8(p++,0)
  }
  return {file,data:out}
}
