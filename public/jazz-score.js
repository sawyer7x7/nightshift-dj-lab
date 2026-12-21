import {jazzByRef} from './jazz-charts.js'
import {playKit,turnaround} from './club-rhythm.js'

// Comping is written in sixteenths. Push or lay back only the players,
// leaving the quarter-note house kick and the eight cue points on the grid.
const {min,max}=Math
const scale=[0,2,3,5,7,8,10,12]
const bass=n=>n>43?n-12:n<29?n+12:n
const octave=(n,lo)=>lo+(n-lo+36)%12
const late=[.007,.017,.004,.014,.01,.022,.006,.012]
const touch=[1,.71,.87,.76,.95,.8,.69,.86]
const attack={tines:.106,grand:.162,softVibes:.098,nylon:.143,wah:.118,clav:.148,organ:.099}
const front={grand:.24,softVibes:.176,flugel:.155,tines:.16,flute:.139,clav:.202,brass:.159,sax:.224,wah:.15}
const lengths={tines:1.92,grand:1.26,softVibes:2.24,nylon:.96,wah:.51,clav:.47,organ:.58}

export function jazzChord(song,bar){
  const [change,...shell]=jazzByRef[song.ref].progression[bar%8]
  const note=bass(song.root+change)
  return {note,chord:[0,shell[0],shell[1]===6?6:7,shell[2]===11?11:shell[2]===9?9:10]}
}

function voicings(song,chart){
  // Move to the closest inversion of the next chord. Keep the upper
  // extensions in the right hand instead of doubling the bass note.
  let previous=[53,57,61,65]
  return chart.progression.map(([change,...notes])=>{
    const pitches=notes.map((d,i)=>{
      let p=octave(song.root+change+d,previous[i]-6)
      if(p<49)p+=12
      if(p>72)p-=12
      return p
    }).sort((a,b)=>a-b)
    previous=pitches
    return pitches
  })
}

function horn(add,instrument,lane,at,pitch,length,level,side,send){
  // Use a breath between sax attacks and play the brass hits in octaves.
  const dur=instrument==='sax'?min(.76,length):length
  add(lane,at,instrument,pitch,level,dur,side,send)
  if(instrument==='brass')add(lane,at+.014,'flugel',pitch-12,level*.48,dur*.92,-side,.102)
}

// One piano pattern is the thread through an entire recording. Expose
// more of the chord on the return and leave space under the horn response.
function comping(add,c,notes,t,j,index,turn,deep,latin,solo,hush,full){
  const instrument=c.keys
  const hits=c.comp[turn%2],last=hits[index+1]??16+c.comp[1-turn%2][0]
  const duration=hush?3.8:min(lengths[instrument],(last-j)*.258*(deep?1.54:1))
  const push=instrument==='wah'||instrument==='nylon'
  const velocity=hush?.78:touch[(index*3+turn)%8]*(full?1:.92)*(solo?.76:1)
  const power=attack[instrument]*velocity
  const order=push&&index%2?[3,2,1,0]:[0,1,2,3]
  for(const k of order){
    if(latin&&!hush&&index%2===1&&k!==0&&k!==3)continue
    if(!hush&&k===1&&(solo||push)&&index>0)continue
    const dt=late[(turn+index)%8]+(push?.012:.006)*(order[0]?3-k:k)
    const d=notes[k]+(latin&&index%2===1&&k===3&&notes[k]<64?12:0)
    add(2,t+dt,instrument,d,power*(k===3?1:.87),duration,(k-1.5)*.24-.07,deep?.143:.087)
  }
}

export function jazzScore(song,kit,swing,separateLead,add){
  const c=jazzByRef[song.ref],shapes=voicings(song,c)
  const deep=c.ref[0]==='G',latin=c.ref[0]==='I',funk=!deep&&!latin
  const v=song.slot,stop=song.bars-8,pause=song.bars-32,second=song.bars-24
  const bassEntry=c.start==='bass'?0:c.start==='drums'?6:4
  const keysEntry=c.start==='keys'||c.start==='solo'?0:c.start==='bass'?2:4
  for(let bar=0;bar<song.bars;bar++){
    const turn=bar%8,odd=bar%2,pair=bar%4,head=bar<8,exit=bar>=stop
    const lift=bar>=20&&bar<24||bar>=second-4&&bar<second
    const hush=bar>=pause&&bar<second
    const full=bar>=24&&bar<pause||bar>=second&&bar<stop
    const last=turn===7,down=bar*4,energy=full?1:exit?.79:head?.84:.92
    const [change,third,fifth]=c.progression[turn]
    const root=bass(song.root+change)
    const next=bass(song.root+c.progression[(turn+1)%8][0])
    const call=full&&pair<2||!head&&!exit&&!hush&&turn>=4&&turn<6||hush&&turn<2
    const solo=head?c.start==='solo'&&turn<2:!exit&&(pair>=2&&!last||pair===3&&!lift&&bar%16<8)
    const entry=bar===24||bar===second
    if(entry||bar===pause||bar===stop)add(0,down,deep?'ride':'splash',v,entry?.142:.08,0,-.19,.14)
    for(let j=0;j<16;j++){
      const step=odd*16+j
      const t=down+j*.25+(j%2?swing:0)
      const tap=(name,n,level,pan=0,send=0,lag=0)=>{
        const trim=name==='brush'?.43:name==='handTamb'?.74:name==='sand'?.82:1
        add(0,t+lag,name,n,level*trim,0,pan,send)
      }
      const cut=last&&(lift||bar===song.bars-1)&&j>=12
      if(!cut&&(!hush||lift)){
        playKit(tap,kit,bar,j,j%4===0,energy,{light:hush,fill:last,final:bar===song.bars-1})
        if(latin&&(!head||v!==0)){
          const clave=v%2===odd?[0,6,12]:[4,8]
          if(kit.hand!=='claves'&&clave.includes(j))tap('claves',0,.086*energy,.28,.045,.014)
          if(kit.hand==='claves'&&[3,6,10,14].includes(j))tap('congaHit',(j+turn)%3,(j===14?.174:.105)*energy,-.31,.084,.006)
        }
        if((latin||funk&&full)&&!hush&&((v+bar)%4!==3||j<12)){
          if(j%2===0||latin&&odd&&j%4===3)tap('sand',j%4===2?0:1,(j%4===2?.153:j%2?.055:.081)*energy,.31,0,.005)
        }
      }
      if(lift||!exit&&last&&bar%16===15)turnaround(tap,kit,bar,j,lift)
      if(cut)continue
      // A walking approach in Blue Hour, octave pops in Uptown,
      // anticipated roots over a two-bar clave in South Ferry.
      const hits=c.hits[odd],hit=hits.indexOf(j)
      if(bar>=bassEntry&&bar<stop+4&&!hush&&hit>=0&&!(last&&lift&&j>=10)){
        const end=hit===hits.length-1
        const gap=(end?16+c.hits[1-odd][0]:hits[hit+1])-j
        let pitch=root
        if(latin&&end)pitch=next
        else if(deep&&end&&turn%2)pitch=next+(next<=root?1:-1)
        else if(funk&&hit>0&&j%4===3)pitch=root+12
        else if(hit>0&&(hit+turn)%3===1)pitch=bass(root+(fifth===6?6:7))
        else if(hit>1&&turn%4===2)pitch=bass(root+third)
        const width=latin&&end?min(gap*.245,1.46):min(gap*.226,deep?1.58:funk?.68:.93)
        const weight=(c.bass==='upright'||c.bass==='picked'?.365:.302)*(hit?.86:1)
        add(1,t+late[(turn+hit)%8]*.47,c.bass,pitch,weight*(head||exit?.79:1),width)
      }
      const index=c.comp[odd].indexOf(j)
      if(bar>=keysEntry&&bar<stop+4&&(hush?j===0&&turn<7:index>=0)){
        comping(add,c,shapes[turn],t,j,max(0,index),turn,deep,latin,solo,hush,full)
      }
      // Both phrases resolve into the next pianist's voicing. The
      // eight editable melody positions are also the booth cue pattern.
      const position=c.steps.indexOf(step)
      if(call&&position>=0&&(full||position<5)){
        const interval=scale[song.motif[position]]
        const pitch=song.root+interval+(['flute','softVibes','grand'].includes(c.lead)?36:24)
        const gap=(c.steps[position+1]??32)-step
        const width=min(gap*.235,deep?1.43:.87)
        const velocity=touch[(position+(bar>=second?2:0))%8]*(full?1:.79)
        horn(add,c.lead,separateLead?4:2,t+late[(v+position)%8],pitch,width,front[c.lead]*velocity,.19,deep?.24:.127)
      }
      const response=c.answer.indexOf(step)
      if(solo&&response>=0&&(!last||j<11)){
        const degree=c.answerLine[response]
        const n=shapes[turn][degree%4]
        const pitch=octave(n,c.solo==='flute'||c.solo==='softVibes'?67:59)
        const gap=(c.answer[response+1]??34)-step
        const width=min(gap*.233,deep?1.7:1.09)
        const velocity=(head?.86:full?1.08:.82)*touch[(response+turn+v)%8]
        horn(add,c.solo,3,t+late[(response+v+2)%8],pitch,width,front[c.solo]*velocity,-.16,deep?.213:.144)
      }
    }
  }
}
