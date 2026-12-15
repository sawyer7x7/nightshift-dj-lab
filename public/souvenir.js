import {stems,pairs,beatsInLoop} from './pair-music.js'
import {sampleLibrary,encodeStereo} from './press.js'

const tau=Math.PI*2
const up=(t,width=.052)=>Math.max(0,Math.min(1,t/width+.5))
export const souvenirPair=code=>pairs[[1,0,2,3][code]]
export const tourChapters=['Soundcheck','Second wind','Last dance']
export const souvenirLength=beatsInLoop*3
export const notes=[[4,'drums'],[12,'melody'],[24,'vocal'],[30,'blend'],[32,'swap'],[39.5,'drums'],[48,'mashup'],[56,'break'],[64,'return'],[72,'vocal'],[80,'mashup'],[88,'peak']]
export function mixAt(b){
  // Keep the outgoing drums above the incoming bass for the second chapter.
  const x=up(b-32,16),y=up(b-47,2),soft=up(b-56)*up(64-b)
  const a=up(b-64,1),flip=Math.floor(b/4)%2
  return {x,swap:b>=32&&b<56||b>=64,soft,
    a:[(1-y)*.92+(1-soft)*a*.16,(1-up(b-32))*.98,(1-x)*.78+soft*.52+a*.36,up(b-8)*(1-up(b-24))*.79+(1-a)*y*.55+a*flip*.71],
    b:[.44*up(b-24)*(.52+1.35*y)+.08*a,up(b-32)*(1-soft*.96),x*(1-.44*a)*.86,(up(b-24)-up(b-48))*.81+soft*.59+a*(1-flip)*.88]}
}
// A keepsake is an original arrangement of the game's practice instruments.
// No user audio, recording, filename or controller activity enters the print.
export function souvenir(run,rate=44100){
  const p=souvenirPair(run.code)
  if(!p||run.stops?.length!==3||run.shows?.length!==3)throw Error('Complete a tour first.')
  const bpm=p.bpm,seconds=60/bpm,frames=Math.round(souvenirLength*seconds*rate)
  const left=new Float32Array(frames),right=new Float32Array(frames)
  const wave=sampleLibrary(rate)
  function add(b,name,n,v,length,pan=0){
    const sample=wave(name,n,length)
    const at=Math.round(b*seconds*rate)
    const u=Math.sqrt(1-pan)*v,w=Math.sqrt(1+pan)*v
    for(let i=Math.max(0,-at),j=i+at;i<sample.length&&j<frames;i++,j++){
      left[j]+=sample[i]*u;right[j]+=sample[i]*w
    }
  }
  for(let chapter=0;chapter<3;chapter++){
    const room=run.stops[chapter],at=chapter*beatsInLoop
    const decks=[stems(p,0,rate,chapter===1),stems(p,1,rate,chapter===2)]
    const motif=[0,3,7,10,12,15,19,14]
    const sound=['ep','pluck','organ','guitar','bell','strings','brass','pad'][room]
    const lead=run.shows[chapter].partner?'voice':sound
    add(at,'crash',0,.137)
    if(chapter)add(at-1.99/seconds,'rise',0,.073)
    for(let bar=0;bar<8;bar++){
      const down=at+bar*4
      const notes=bar%2===0?[0,1.5,2.75]:[.5,2,3.25]
      for(const [i,h] of notes.entries()){
        const pitch=p.root+24+motif[(room+i+(bar%4===3?3:0))%8]
        const t=down+h+.015*(i%2),level=(i===0?.09:.063)*(chapter===2?1.2:1)
        add(t,lead,pitch,level,seconds*(i===0?1.26:.65),.37*Math.sin(t))
        add(t+.75,lead,pitch,level*.24,seconds*.75,.51*Math.cos(t))
      }
      if(bar===7&&chapter<2)for(let i=0;i<8;i++)add(down+2+i/4,'tom',39+i,.089+i*.016,0,(i-4)/7)
    }
    const first=Math.round(at*seconds*rate),limit=Math.round((at+32)*seconds*rate)
    for(let i=first;i<limit;i+=48){
      const b=i/rate/seconds,current=mixAt(b)
      const w=.96+.044*Math.sin(tau*b)
      for(let j=i;j<Math.min(limit,i+48);j++){
        const k=(j-first)%decks[0].frames
        let l=0,r=0
        for(let q=0;q<4;q++){
          const a=decks[0].lanes[q],d=decks[1].lanes[q]
          l+=current.a[q]*a[0][k]+current.b[q]*d[0][k]
          r+=current.a[q]*a[1][k]+current.b[q]*d[1][k]
        }
        left[j]+=w*l;right[j]+=w*r
      }
    }
  }
  let peak=0
  for(let i=0;i<frames;i++){
    const fade=Math.min(1,(frames-i-1)/(rate*seconds*1.8),i/(rate*.003))
    left[i]=Math.tanh(left[i]*1.83)*fade;right[i]=Math.tanh(right[i]*1.83)*fade
    peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
  }
  const boost=.864/Math.max(.05,peak)
  for(let i=0;i<frames;i++){left[i]*=boost;right[i]*=boost}
  return {bpm,frames,rate,left,right}
}
export function printSouvenir(run){
  const p=souvenirPair(run.code)
  const name='Nightshift - Tour '+run.number+' - '+p.name.replace('/','x')+' - '+p.bpm+' BPM '+p.code
  return encodeStereo(souvenir(run),name+'.wav',[['INAM',name],['IPRD','Nightshift Tours'],['IART','Nightshift Lab'],['ICMT',p.bpm+' BPM / '+p.key+' / '+p.code]],[0,32,64])
}
