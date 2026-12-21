import {arrangements} from './club-cuts.js'
import {playKit,fullKit,turnaround} from './club-rhythm.js'

// Each of the eight gig records keeps its original chord progression,
// melody and swap points. Sixteenth positions set the feel of each part.
function band(ref,low,comp,stabs,length,gain,lead,calls,level,reply,half=false){
  return {kit:fullKit(arrangements[ref].band,half),low,comp,stabs,length,gain,lead,calls,level,reply}
}
export const gigBands=[
  band('C03','round','ep',[0,6,11],1.64,.106,'kalimba',[2,5,8,11,14],.187,'tines'),
  band('B01','picked','wah',[2,5,7,10,13,15],.41,.113,'sax',[0,3,7,10,14],.187,'clav'),
  band('F04','reese','saw',[0,10],.93,.076,'pulse',[3,6,10,12,15],.143,'dub'),
  band('A01','upright','felt',[0,9,14],1.97,.142,'harmonica',[0,6,9,13],.191,'vibes',true),
  band('C02','fmBass','halo',[0],3.94,.109,'prism',[0,4,7,10,14],.14,'tape'),
  band('B03','rubber','clav',[2,5,6,10,13],.43,.117,'balafon',[0,3,7,11,15],.227,'brass'),
  band('E02','square','organ',[0,3,7,10,14],.58,.113,'tines',[2,5,8,11,14],.143,'pulse'),
  band('D01','bend','dub',[2,6,10,14],.53,.092,'nylon',[0,3,6,11],.213,'marimba')
]

export function gigDrums(send,record,bar,j,{breakdown,dropKeys,peak,xtra}){
  const band=gigBands[record].kit
  const broken=record===2||record===6&&bar%4===2
  const kick=broken?[0,6,10].includes(j):record===7?[0,7,8].includes(j):
    record===3?[0,3,10,14].includes(j):j%4===0
  const hit=(name,n,v,pan,echo,lag)=>{
    if(name==='kick')send(name,n,v*1.19)
    else if(!dropKeys)send(name,n,v,pan,echo,lag)
  }
  playKit(hit,band,bar,j,kick&&(!dropKeys||j===0),breakdown?.47:peak?1.1:.94,
    {light:breakdown,ghost:peak||broken,fill:bar%8===7})
  if(!breakdown&&!dropKeys)turnaround(hit,band,bar,j,peak||xtra)
}

// Sustain the chord across a breakdown. Reintroduce the short attacks
// on the downbeat so a bass return has a distinct harmonic landing.
export function gigChords(play,record,bar,j,c,breakdown){
  const {comp,stabs,length,gain}=gigBands[record]
  if(breakdown?j===0||j===8:stabs.includes(j)){
    const width=breakdown?2.12:length*(j===0||length<1?1:.61)
    const reverse=(record===1||record===5)&&j%2===1
    for(let i=0;i<c.length;i++){
      const k=reverse?3-i:i
      const v=gain*(k===3?.79:1)*(j%2?.88:1)
      play(comp,c[k],v,width,(k-1.5)*.262,record===7?.92:.27,i*(reverse?.019:.009))
    }
  }
  if(record===4&&j%2===0){
    play('harp',c[((j>>1)+bar)%4]+12,.097,.97,(j/8-1)*.5,.78)
  }else if(record===1&&j===0&&bar%2===0){
    for(let k=1;k<4;k++)play('strings',c[k]+12,.051,5.7,.43*(k-2),.35)
  }else if(record===5&&[3,7,14].includes(j)){
    play('wah',c[(j+bar)%4],.123,.32,-.33,.23)
  }else if(record===7&&j===0&&bar%4===3){
    play('velvetVox',c[1],.074,1.47,-.14,.34)
  }
}
