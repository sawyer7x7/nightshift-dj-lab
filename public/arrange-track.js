import {genres,scale,lane,sourceTrack} from './composition.js'
import {changeSounds,editBacking,pitchShift} from './record-source.js'
import {backingChord} from './club-score.js'
import {crates} from './club-crate.js'

// The same note writer drives the editor, the radio edit and the stereo print.
// Instrument length is in beats. Microtiming is local to a sixteenth, so the
// first kick of every section stays on the exported cue exactly.
const roots=[0,-4,3,-2]
const chords=[[0,3,7,10],[0,4,7,11],[0,4,7,11],[0,4,7,10]]
const voicings=[[0],[2,5,7,10,13,15],[0,3,6,9,11,14],[0,6,11],[0],[2,6,10,14]]
const fills=[[3,7,13],[2,5,11,14],[1,6,9,11,15],[3,10],[2,7,11,13],[1,7,10,15]]
const backbeats=[[4,12],[4,12],[4,12],[8],[4,12],[4,12]]
const breakKicks=[[0,4,8,12],[0,4,8,12],[0,6,10],[0,6,10,15],[0,6,10,14],[0,8,11]]
const leadColor={voice:.144,bell:.181,pluck:.183,organ:.158,ep:.149,guitar:.203,brass:.147,reed:.142,flute:.159,strings:.128,acid:.137,prism:.148}
const baseNote=k=>k<=4?36+k:24+k
export const rootNote=(song,bar,key=song.key)=>{
  const track=sourceTrack(song)
  if(track){
    const {note,chord}=backingChord(track,bar)
    return {note:note+pitchShift(track,key),chord}
  }
  const degree=genres[song.genre].line[Math.floor(bar/2)%4]
  let note=baseNote(key)+roots[degree]
  if(note<28)note+=12
  if(note>42)note-=12
  return {note,chord:chords[degree]}
}
export function hookNote(song,n,key=song.key){
  const track=sourceTrack(song)
  const root=track?track.root+pitchShift(track,key):baseNote(key)
  const low=song.voice==='voice'||song.voice==='acid'||song.voice==='reed'||track&&song.voice==='brass'
  return root+(low?24:36)+scale[n]
}
function nextGap(riff,j){
  for(let i=1;i<=6;i++)if(riff[(i+j)%riff.length]>=0)return i
  return 6
}
export function voiceNote(song,n,{key=song.key,bpm=song.bpm}={}){
  const pitch=hookNote(song,n,key)
  return {inst:song.voice,n:pitch,sec:.92*60/bpm,pan:.04,gain:leadColor[song.voice],send:.19,at:0,row:4}
}
export function notesAt(song,index,opt={}){
  const {genre,parts,guest,voice,riff}=song,g=genres[genre]
  const {radio=false,deck=null,preview=false,key=song.key,bpm=song.bpm}=opt
  const span=radio?4:8,bar=Math.floor(index/16),j=index%16,part=Math.floor(bar/span)%8,local=bar%span
  const air=60/bpm,out=[],strong=local===0,end=local===span-1
  const {note:root,chord:c}=rootNote(song,radio?bar*2:bar,key)
  const semis=baseNote(key)
  const mask=preview?(bar%8<4?3:15):opt.mask??parts[part]
  const light=!!deck?.breaking,peak=!!deck?.peak
  const kick=!light&&(lane(mask,0)||peak),tops=lane(mask,1)||peak||deck?.drums
  const low=!light&&(lane(mask,2)||peak||deck?.bass)
  const lead=lane(mask,4)||peak,reply=lane(mask,5)
  const track=sourceTrack(song)
  const ahead=j%2?(track?crates[track.group].swing*air:g.swing):0
  // Delay and pan are independent of velocity. A small variation is
  // deterministic so the same phrase is repeatable across devices.
  const hit=(row,inst,n,gain,width=0,pan=0,send=0,offset=0,bus=0)=>{
    out.push({row,inst,n,gain,sec:width?width*air:0,pan,send,at:ahead+offset,bus})
  }
  const ks=genre===2&&local%4===0?breakKicks[0]:breakKicks[genre]
  if(kick&&ks.includes(j)){
    const v=(genre===4&&j===14||j===15)?.61:1
    hit(0,'kick',g.kit,.79*v)
  }
  if(tops){
    const v=light?.52:1
    if(backbeats[genre].includes(j)){
      hit(1,'clap',g.kit,.366*v,0,-.032,0,.002)
      if(!light)hit(1,'clap',(g.kit+2)%3,.086,0,.22,.081,.017)
    }
    if(j%4===2){
      const open=genre!==3&&(j!==10||local%2)
      hit(1,open?'open':'hat',0,(.135+.021*(bar%2))*v,0,.32)
    }
    if(j%2&&(!light||j%4===3)){
      hit(1,'shaker',0,(j%4===1?.064:.114)*v,0,-.39,0,.002+.00065*((bar*3+j)%5))
    }
    if(fills[genre].includes(j)){
      const tom=j===10||j===6||j===7&&genre===5
      hit(1,tom?'tom':'rim',tom?51:70+genre,.086*v,0,j%3?.43:-.32,.12,.003)
    }
    if(end&&j>=12&&!preview||deck?.drums&&[1,3,7,10,11,14].includes(j)){
      hit(1,j<12?'rim':'tom',j<12?71:58-(j-12)*2,(j%2?.092:.145)*v,0,(j/15-.5)*.8,.14)
    }
    if(end&&j===0&&part<7&&!preview&&!opt.hook)hit(1,'rise',0,.074*v)
    if(strong&&!j&&part>0&&!preview&&!opt.hook)hit(1,'crash',0,(part===5?.187:.115)*v,0,-.18,.21)
  }
  if(low){
    const pattern=deck?.bass?[0,2,6,9,11,14]:g.bass
    if(pattern.includes(j)){
      const bump=genre===1&&[3,7,11].includes(j)||j===15||deck?.bass&&j===11
      const width=pattern.includes(j+1)||j===15?.237:j%4===2?.424:genre===4?.65:.51
      hit(2,'bass',root+(bump?12:j===13&&bar%2?7:0),(.326+(deck?.bass?.013:0))*(j%4===0?.85:1),width)
    }
  }
  const vol=light?.86:!low&&!kick?1.24:1
  if(lane(mask,3)&&voicings[genre].includes(j)){
    const wide=genre===0||genre===4
    for(let q=0;q<(genre===1||genre===5?3:4);q++){
      const pitch=root+24+c[q]-(root>=37&&q>1?12:0)
      const width=wide?4.75:genre===1?.47:genre===2?.76:j===0?2.08:1.14
      const power=wide?.075:genre===1?.099:.082
      hit(3,g.keys,pitch,vol*power,width,(q-1.45)*.46,.186,q*.004,1)
    }
  }
  if(lane(mask,3)&&!low&&!kick&&j===0&&!opt.hook){
    // Sustain a little harmony across a breakdown, even for staccato
    // guitar patches. Move the upper voicing left and right between bars.
    for(let q=0;q<3;q++){
      hit(3,g.keys==='pad'?'strings':'pad',root+36+c[q],.073,5.36,(q-1)*.64*(bar%2?1:-1),.33,.021*q,1)
    }
  }
  const step=index%riff.length
  if(lead&&riff[step]>=0){
    const width=Math.min(nextGap(riff,step)*.235,voice==='voice'?.78:1.16)
    const n=hookNote(song,riff[step],key)
    const v=(j%4===0?1.06:j%2?.86:1)*(light?.94:!low&&!kick?1.18:1)
    hit(4,voice,n,leadColor[voice]*v,width,.22*Math.sin(j*.75),genre===5?.47:.26,.001,1)
    if(part===5&&j%4===0&&voice!=='voice')hit(4,'strings',n-12,.043,width*1.33,-.25,.16,.008,1)
  }
  if(reply){
    if(guest==='ren'&&j%2===0){
      const q=(j/2+bar)%4
      hit(5,'bell',root+36+c[q],.096,1.02,.5*Math.cos(j*.5),.34,.004,1)
    }else if(guest==='zig'&&[2,5,7,10,13,15].includes(j)){
      for(let q=0;q<3;q++)hit(5,'guitar',root+24+c[q],.069,.36,(q-1)*.38,.25,q*.004,1)
    }else if(guest==='vinyl'&&[0,3,7,10,14].includes(j)){
      for(let q=0;q<3;q++)hit(5,'organ',root+36+c[q],.046,.72,(q-1)*.31,.2,q*.004,1)
    }else if(!guest&&[3,7,10,14].includes(j)){
      const k=(j+bar)%4
      hit(5,voice==='ep'?'pluck':'ep',root+36+c[k],.11,1.04,.36*Math.cos(j),.32,.011,1)
    }
  }
  // A second, harmonically related deck for the playable radio edit.
  // Its fader never duplicates the low end. W alone swaps the bass pattern.
  if(deck){
    if([0,3,6,9,14].includes(j)){
      const n=semis+36+scale[[0,2,4,6,4,3,2,1][(bar+j)%8]]
      hit(4,voice==='ep'?'pluck':'ep',n,.158,.975,-.23,.29,0,2)
    }
    if(j===0||j===7||j===12)for(const q of [1,3]){
      hit(3,'strings',root+24+c[q],.108,2.72,q===1?.25:-.25,.18,0,2)
    }
    if(deck.vocal&&[0,3,6,10,13].includes(j))hit(4,'voice',root+24+c[(bar+j)%4],.148,j===0?.97:.49,.11,.21,.007)
    if(peak&&j===0)hit(1,'crash',0,.071,0,.21)
  }
  if(track){
    const original=editBacking(track,part,local*16+j,[kick,tops,low,lane(mask,3),false,reply&&!guest],key,bpm)
    const custom=out.filter(e=>e.bus===2||e.row===4||e.row===5&&guest||
      e.row===1&&deck?.drums&&e.inst==='rim'||e.row===2&&deck?.bass)
    if(deck?.bass)return changeSounds([...original.filter(e=>e.row!==2),...custom],song)
    return changeSounds([...original,...custom],song)
  }
  return changeSounds(out,song)
}
