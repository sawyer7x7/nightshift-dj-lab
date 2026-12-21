// The four songs with sung pickups have a written vocal part. Elsewhere
// the singer answers the lead at the end of a phrase. Delays are in beats.
const pickup=['breathVox','answerVox']
const timing=[.003,.016,.01,.022,.005,.013,.019,.006]
const energy=[1,.62,.81,.7,.91,.61,.77,.54]
const register=n=>n<52?n+12:n>69?n-12:n
const cut=(n,pass)=>pickup[(n+pass)%2]

export function vocalPickup(add,ref,{bar,t,note,index,n,gain,length,full,turn}){
  const pitch=register(note(n)+24)
  const breath=(bar>>1)%4
  if(ref==='B02'){
    // Satin Relay. Let the held vowel lead. On the last syllable a
    // second, quieter singer lands a different chord tone behind it.
    if(turn===3||turn===5&&index>1)return
    const lead=gain*(index%2?.47:.64)
    const duration=length*(index===0?1.18:index===2?.84:1)
    add(3,t+timing[index],'velvetVox',pitch,lead,duration,-.09,.135)
    if(index===0||index===3){
      const lower=register(note(index===0?2:0)+24)
      add(3,t+.043,'velvetVox',lower,lead*.48,duration*.91,.42,.189)
      add(3,t+.076,'sung',pitch-.066,lead*.235,duration*.87,-.52,.12)
    }
    return
  }
  const latch=ref==='D03'
  // Keep the onsets of Latch Key's hook and change the answer. Don't
  // retrigger all eight syllables every two bars.
  if(latch){
    if(!full&&(turn===3||turn===5||turn===7)&&index!==4)return
    if(turn===2&&index===1||turn===4&&index>1||turn===6&&index===2)return
  }else if(turn>1&&index%2)return
  const level=gain*(latch?.49:ref==='E03'?.32:.42)
  const width=latch?[1.15,.72,1.25,.69,1.13,.63,.84,1.16][index]:1
  const offset=timing[(index+breath)%8]
  add(3,t+offset,cut(index,breath),pitch,level*energy[index%8],length*width,
    index%2?.106:-.08,latch?.07:.083)
}

// Sixteenth-note answers. The first and last notes are chord tones,
// even when the bass changes while the lead is resting.
const answers=[
  ['06b','3a','079','4c','27be'],
  ['36ad','08','69c','2be','057a'],
  ['0a','3b','06e','29c','0'],
  ['37be','06a','27ab','3ae','47ad'],
  ['26b','037c','3ae','26af','19b'],
  ['0','6e','037ab','2eb','39c']
]
const turns=[[1,6],[2,5],[3,7],[1,6],[2,7],[3,6]]
export function singReply(add,song,voice,{bar,part,turn,j,t,note,full,lift,hush}){
  const {group:g,slot:v,ref}=song
  const pass=turns[g].indexOf(turn)
  const satin=ref==='B02',latch=ref==='D03'
  const lead=satin||latch||ref==='A04'||ref==='E03'
  if(hush){
    if(j||turn!==(lead?5:2+v%2))return
    add(3,t+.02,satin?'velvetVox':g===5?'whisper':'reverseVox',register(note(2)+24),satin?.089:.043,1.8,-.14,.156)
    return
  }
  if(pass<0||lift||!full&&pass===0||lead&&turn>=6)return
  if(g===5&&pass!==1||!lead&&pass===0&&!((bar>>3)%2))return
  const call=answers[g][(v+pass+part)%5]
  const pos=call.indexOf(j.toString(16))
  const held=satin||voice==='sung'||voice==='choir'
  if(pos<0||pos>1||pos>0&&(held||g===5))return
  const degree=pos?0:pass?4:2
  const pitch=register(note(degree)+24)
  const take=held?'velvetVox':voice==='whisper'||voice==='reverseVox'?voice:cut(pos+v,part+pass)
  const width=held?1.55:pos?.36:.55
  const level=(satin?.104:latch?.096:g===5?.049:.066)*(full?1:.76)*(pos?.74:1)
  add(3,t+timing[(pos+v+pass)%8],take,pitch,level,width,pos?.17:-.11,held?.15:.093)
  if(satin&&full)add(3,t+.057,'velvetVox',register(note(0)+24),level*.39,width*.87,.41,.12)
}
