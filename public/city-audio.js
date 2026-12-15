import {sampleLibrary,encodeStereo} from './press.js'
import {sessions,sceneNames,contributor} from './city-listening.js'
import {Archive} from './zip-store.js'

// Last train west · 120 BPM · D minor. One four-bar phrase is eight
// seconds exactly. All voices are synthesized here, including the vowels.
export const cityBpm=120
export const songName='Last train west'
export const citySeconds=8
const {cos,sin,PI,round,min,max}=Math
const hz=k=>440*2**((k-69)/12)
function bed(rate,bars=4){
  const frames=rate*bars*2
  return {left:new Float32Array(frames),right:new Float32Array(frames),frames,rate,bpm:cityBpm}
}
const chords=[[53,57,60,64],[50,53,57,60],[50,53,57,58],[52,55,57,62]]
const roots=[38,34,31,36]
const scats=[
  [2,65,3.3],[6,64,1.4],[7.98,62,4.3],[13,60,1.6],[14.68,62,2.74],
  [22,57,4.92],[27,60,1.2],[29.78,62,2.2],
  [34,65,3.3],[38,69,1.41],[40,67,4.3],[45,65,1.44],[47,62,2.36],
  [53,60,3.1],[57,62,2.14],[60,64,3.7]
]
const guitar=[[0,69,2.6],[3,72,2.1],[6,76,2.2],[10,72,1.3],[11.24,69,2.4],[14,67,1.6],
  [16,65,4.2],[21.12,62,1.8],[24,65,1.4],[26,69,2.21],[30,72,2.14],
  [32,74,3.4],[36,69,1.37],[38,70,2.47],[43.14,65,1.72],[46,62,2.12],
  [48,64,3.39],[51.26,67,2],[54,69,1.63],[58,72,2.41],[61.14,67,2.21]]
function pluck(k,duration,rate){
  const data=new Float32Array(Math.ceil(duration*rate))
  const f=hz(k)*Math.PI*2
  for(let i=0;i<data.length;i++){
    const t=i/rate,life=i/data.length,a=t*f+.073*sin(t*27)+.18*(1-Math.exp(-t*45))
    const pick=.75*Math.exp(-33*t),warp=a+.57*sin(a*2.002)*Math.exp(-21*t)
    const v=.52*sin(warp)+.29*sin(a*1.998)+.166*sin(a*3.004)+pick*(.25*sin(a*4)+.14*sin(a*6.005))
    data[i]=v*min(1,t*660)*min(1,(1-life)*8)*Math.exp(-life*2.42)
  }
  return data
}
function voice(k,duration,rate){
  const data=new Float32Array(Math.ceil(duration*rate))
  const hz0=hz(k)
  // Move two formants from an open vowel to a rounded finish. An
  // independent vibrato and a short rising onset keep the phrasing loose.
  const vowel=[.18,.88,.42,.69][k%4]
  const harmonics=[]
  for(let j=1;j<=12;j++){
    const band=(center,width)=>Math.exp(-.5*((hz0*j-center)/width)**2)
    harmonics.push([.275/j+.451*band(829,226)+.213*band(1280,209)+.116*band(2610,283),
      .226/j+.449*band(469,184)+.194*band(939,196)+.059*band(2120,280)])
  }
  for(let i=0;i<data.length;i++){
    const t=i/rate,u=i/data.length
    const p=t*hz0*2*PI-.88*(1-Math.exp(-t*51))+.217*sin(34*t)*min(1,t*8)
    const mix=vowel*.63+.32*sin(u*PI*.65)
    let v=0
    for(let j=0;j<harmonics.length;j++){
      const h=harmonics[j];v+=sin(p*(1+j)+.25*j)*(h[0]+(h[1]-h[0])*mix)
    }
    data[i]=v*min(1,t*69)*min(1,(1-u)*3.67)*(.73+.19*cos(t*7))
  }
  return data
}
function voices(rate){
  const sample=sampleLibrary(rate),cache=new Map()
  return function hit(dest,step,type,key,amp,len=2,pan=0,delay=0){
    const code=type+'-'+key+'_'+len
    let samples=cache.get(code)
    if(!samples){
      samples=type==='strum'?pluck(key,len/8,rate):type==='vox'?voice(key,len/8,rate):sample(type,key,len/8)
      cache.set(code,samples)
    }
    function put(when,p,level){
      const offset=round(when*rate/8)
      const l=amp*level*Math.sqrt(1-p),r=amp*level*Math.sqrt(1+p)
      for(let j=0;j<samples.length;j++){
        const n=(offset+j)%dest.frames
        dest.left[n]+=l*samples[j];dest.right[n]+=r*samples[j]
      }
    }
    put(step,pan,1)
    if(delay){
      put(step+3.02,-.53-pan*.38,delay)
      put(step+6.041,.64,delay*.52)
      put(step+9.009,-.71,delay*.22)
    }
  }
}
export function streetParts(rate=44100){
  const rows=sessions.map(()=>bed(rate))
  const hit=voices(rate)
  for(let i=0;i<16;i++){
    hit(rows[0],4*i,'kick',2,.514)
    if(i%2)hit(rows[1],4*i+.035,'clap',1,.31,2,-.06,.058)
    hit(rows[2],4*i+2.025,'open',0,i%2?.235:.187,1,.241)
    hit(rows[2],4*i+3.18,'shaker',1,.137,1,-.233)
    if(i%4)hit(rows[2],4*i+1.22,'hat',2,.113,1,-.32)
    if([2,7,10,13,15].includes(i))hit(rows[1],4*i+3.16,'rim',i===13?72:66,.086,2,.35,.176)
  }
  for(let bar=0;bar<4;bar++){
    const s=16*bar,b=roots[bar]
    const bounce=bar===1||bar===3
    const notes=bounce?[[0,0,1.82],[2.97,12,2.35],[6,0,1.892],[9.18,7,1.69],[10.95,0,2.24],[14,12,1.35]]:[[0,0,1.127],[2,0,1.84],[5.19,12,1.41],[7.18,0,2.48],[10,0,2.59],[13.25,7,1.48],[15.01,12,.94]]
    for(const [at,k,l] of notes)hit(rows[3],s+at,'bass',b+k,at===0?.271:k===12?.226:.311,l)
    chords[bar].forEach((n,j)=>{
      const pan=(j-1.45)*.27
      for(const [offset,dur,v] of [[0,4.9,.102],[6.05,3.05,.089],[10.94,2.06,.066],[14.04,1.823,.088]]){
        hit(rows[4],s+offset+j*.043,'ep',n,v,dur,pan,.176)
      }
      hit(rows[7],s+j*.08,'pad',n+12,.043,16.9,pan,.232)
    })
    for(let j=0;j<8;j++){
      const n=chords[bar][[2,1,0,2,3,1,2,3][j]]
      hit(rows[7],s+j*2,'bell',n+12+(j===2?12:0),j%2?.024:.039,2.8,.47*sin(j),.339)
    }
  }
  for(const [at,n,d] of scats)hit(rows[5],at,'vox',n,.187,d,.051,.223)
  for(const [at,n,d] of guitar)hit(rows[6],at,'strum',n,.236,d*1.28,-.227,.213)
  hit(rows[7],48,'rise',0,.066)
  hit(rows[7],0,'crash',1,.089,3,.37)
  for(let n=0;n<rows.length;n++){
    const v=[.0,0,0,.751,.536,.139,.24,.513][n]
    const row=rows[n]
    if(!v)continue
    for(let i=0;i<row.frames;i++){
      const u=(i*2%rate)/rate
      const g=1-v*Math.exp(-u*7.1)
      row.left[i]*=g;row.right[i]*=g
    }
  }
  return rows
}
function add(dest,src,on=0,off=16,move=0,volume=1,start=0){
  const offset=round(start*dest.rate*.5),shift=round(move*dest.rate*.5)
  const from=round(on*dest.rate*.5)
  const end=round(off*dest.rate*.5),ramp=dest.rate*.0045
  for(let i=from;i<end;i++){
    const at=i-shift
    if(at<0||at>=src.frames||offset+i>=dest.frames)continue
    const f=volume*min(1,(i-from+1)/ramp,(end-i)/ramp)
    dest.left[i+offset]+=src.left[at]*f
    dest.right[i+offset]+=src.right[at]*f
  }
}
const limit=x=>.94*Math.tanh(1.42*x)
function master(dest){
  for(let i=0;i<dest.frames;i++){
    const edge=min(1,i/(dest.rate*.0007),(dest.frames-i-1)/(dest.rate*.005))
    dest.left[i]=limit(dest.left[i])*edge
    dest.right[i]=limit(dest.right[i])*edge
  }
  return dest
}
export function examples(rows,who,close=false){
  const rate=rows[0].rate,hit=voices(rate)
  const out=[bed(rate),bed(rate)]
  const skill=contributor[who].skill
  const both=(...indices)=>{
    for(const b of out)for(const n of indices)add(b,rows[n])
  }
  if(skill==='half'){
    both(0,4);if(close)both(2,3,6)
    add(out[0],rows[1],8)
    for(const dest of out)add(dest,rows[1],0,8)
    for(let i=10;i<16;i+=4)hit(out[1],i*4+.035,'clap',1,.31,2,-.06,.058)
  }else if(skill==='drift'){
    both(0,4)
    if(close)both(3,5)
    const amount=close?.0048:.0196
    for(let j=0;j<2;j++)for(let i=0;i<16;i++)hit(out[j],4*i*(1-j*amount),'rim',73,.191,1,.17)
  }else if(skill==='phase'){
    both(0,2)
    if(close)both(3,4)
    const delay=close?.328:.896
    for(let j=0;j<2;j++)for(let i=0;i<16;i++)hit(out[j],4*i+j*delay,'kick',1,.313)
  }else if(skill==='level'){
    both(0,1,2)
    if(close)both(3,6)
    add(out[0],rows[4])
    add(out[1],rows[4],0,8)
    add(out[1],rows[4],8,16,0,close?.564:.193)
  }else if(skill==='stems'){
    both(0,3)
    if(close)both(1,2,4)
    for(let j=0;j<2;j++){
      add(out[j],rows[5],0,j?(close?10:16):8)
      add(out[j],rows[6],8,16)
    }
  }else if(skill==='phrase'){
    both(0,1,4)
    if(close)both(2,3,7)
    const delay=close?.25:1
    add(out[0],rows[6],8+delay,16,delay)
    add(out[1],rows[6],8,16)
  }else if(skill==='release'){
    both(1,2,4,7)
    if(close)both(3,5)
    add(out[0],rows[0])
    add(out[1],rows[0],0,close?11:8)
    add(out[1],rows[0],12)
  }else if(skill==='bass'){
    both(0,2)
    if(close)both(1,4,6)
    for(const dest of out){
      for(let j=0;j<4;j++){
        const n=j<2?38:34
        hit(dest,j*8,'bass',n,.26,3.4)
        hit(dest,j*8+5.1,'bass',n+7,.227,2.76)
      }
      add(dest,rows[3],8)
    }
    const level=close?.167:.31
    for(const i of [32.28,35.95,38.94,41.95,45.12])hit(out[1],i,'bass',i===38.94?41:34,level,2.84)
  }
  return out.map(master)
}
export function assemble(rows,cells){
  const mix=bed(rows[0].rate,cells.length*4)
  cells.forEach((mask,i)=>{
    rows.forEach((row,j)=>{if(mask&1<<j)add(mix,row,0,16,0,1,i*16)})
  })
  return master(mix)
}
export function takeWave(b,title=songName){
  return encodeStereo(b,title+'.wav',[['INAM',title],['IART','Nightshift'],['IPRD','Night Line'],['ICMT','120 BPM / D minor / First kick at zero when enabled']],Array.from({length:b.frames/(8*b.rate)},(_,i)=>16*i))
}
export function takeArchive(rows,book){
  const pack=new Archive()
  const mix=takeWave(assemble(rows,book.cells));pack.add(mix.file,mix.data)
  const labels=[]
  for(let i=0;i<8;i++){
    if(!(book.parts&1<<i))continue
    const s=sessions[i],name='0'+(i+1)+' - '+s.kind+' - '+s.loop
    pack.add('Loops/'+name+'.wav',takeWave(rows[i],name).data)
    labels.push(s.kind+' / '+s.loop)
  }
  const lines=book.cells.map((mask,i)=>'Bar '+String(1+4*i).padStart(2,'0')+'    '+(i*8)+'s    '+sceneNames[i]+'    '+(sessions.filter((_,j)=>mask&1<<j).map(s=>s.kind).join(', ')||'Rest'))
  pack.add('Cue sheet.txt',[songName+' / Nightshift','D minor    120 BPM    4/4    32 bars    64 seconds',
    'Play the first four-bar phrase at 0:00. Each grid column starts eight seconds after the last.',
    'For a hardware practice blend, load the stereo mix in VirtualDJ. Check its beat grid and cue the downbeat of Return at 0:48.',
    'If you start with a quiet scene, check the grid against a column with Kick turned on.',
    'The included original loop WAVs are dry of master limiting. Each lasts four bars. Align their starts in your DAW.',
    'The stereo mix includes gentle bus saturation and a short edge fade at column changes.','',...lines,'',...labels].join('\r\n'))
  return pack.finish()
}
