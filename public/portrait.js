import {regulars} from './regulars.js'
import {skins,dyes,hex,paint,lips,liners} from './look.js'

const blend=(a,b,f)=>hex([0,8,16].reduce((r,d)=>r|(Math.round(((a>>d)&255)*(1-f)+((b>>d)&255)*f)<<d),0))
const promoters=[
  [1,0,9,7,2,1,3],[5,4,17,9,0,4,0],[0,2,6,2,4,1,2],[4,1,3,5,0,2,1],
  [3,0,8,13,1,3,4],[6,6,14,14,0,4,0],[2,5,12,8,2,1,3],[7,3,11,11,4,1,0]
]
const host=i=>{
  const [skin,dye,hair,shirt,accessory,ears,beard]=promoters[i]||promoters[0]
  return {skin,dye,hair,shirt,accessory,ears,beard,trim:(i+3)%16}
}
// Pixel portraits use the same complexion, haircut, glasses and outfit
// palette as the corresponding person on the 3D floor.
export function portrait(who,artist,tint='#83e6d4'){
  const me=who==='me',actor=me?artist:regulars[who]||host(+who.slice(4))
  const canvas=document.createElement('canvas');canvas.width=canvas.height=48
  canvas.className='avatar'
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  const ink='#171226',white='#fff4d8',gold='#ffda7a'
  const sc=skins[actor.skin][1],hc=dyes[actor.dye][1]
  const cc=paint[actor.shirt][1],detail=hex(paint[actor.trim][1])
  const skin=hex(sc),shadow=blend(sc,0x32172e,.37),rim=blend(sc,0xffe7a8,.46)
  const h=hex(hc),hl=blend(hc,0xffaad5,.34),hs=blend(hc,0x190926,.55)
  const hair=actor.hair,top=hex(cc),shirtDark=blend(cc,0x0d1031,.45)
  const dot=(color,x,y,w=1,n=w)=>{c.fillStyle=color;c.fillRect(x,y,w,n)}
  const round=(color,x,y,w,n,d=2)=>{
    dot(color,x+d,y,w-d*2,n)
    dot(color,x,y+d,w,n-2*d)
    if(d>1)dot(color,x+1,y+1,w-2,n-2)
  }
  const glint=(x,y)=>{dot(white,x,y-2,1,5);dot(white,x-1,y,3,1)}
  dot(tint,0,0,48);dot('#21194725',0,30,48,18)
  for(let n=0;n<13;n++)dot('#19163526',0,2+n*4,48,1)
  glint(42,13);glint(6,24)
  const long=[2,4,5,9,11,15,16,17,18,20,22,24].includes(hair)
  if(long){
    if([5,9,15,20].includes(hair)){
      for(let i=0;i<9;i++){
        const x=9+3*i,y=12+((3*i)%5)
        round(hs,x,y,5,20+(i%3)*3)
        for(let j=0;j<5;j++)dot(i%2?h:hl,x+1+(j%2),y+j*4+2,2,2)
      }
    }else{
      round(hs,9,10,30,hair===2?21:32,4)
      for(let side of [10,35])for(let i=0;i<3;i++)dot(h,side+(i%2),16+6*i,3,5)
      if(hair===4||hair===11)for(let side of [7,32])round(hs,side,22,9,17,3)
    }
  }
  if(hair===1||hair===11)round(h,16,1,16,12,4)
  if(hair===21)for(const x of [4,31]){round(hs,x,2,13,14,4);round(h,x+1,3,10,10,4);dot(hl,x+3,4,4,2)}
  if(hair===7||hair===18){
    for(let x of [5,30]){
      round(hs,x,2,13,13,4);round(h,x+1,3,10,9,3);dot(hl,x+3,4,5,2)
    }
  }
  if(hair===3||hair===13){
    for(let k=0;k<14;k++){
      const x=Math.round(17+12*Math.cos(k*.45)),y=Math.round(11+9*Math.sin(k*.45))
      round(k%4?h:hs,x,y,14,13,4)
      dot(hl,x+3,y+1,4,1)
    }
  }
  round(ink,4,36,40,21,5);round(shirtDark,5,37,38,20,5)
  round(top,8,37,34,18,5)
  dot(detail,6,42,3,6);dot(detail,39,42,3,6)
  dot(shadow,18,27,12,13);dot(skin,19,30,9,10)
  round(shadow,10,20,27,7)
  round(shadow,12,10,23,21,4)
  dot(shadow,16,28,16,5);round(shadow,18,30,12,5)
  round(skin,13,10,20,21,4)
  dot(skin,16,27,16,5);dot(skin,19,30,10,3)
  dot(rim,13,17,1,7);dot(rim,14,25,1,3)
  if(hair!==10){
    round(hs,11,7,25,12,3);round(h,11,6,24,10,4)
    dot(h,11,11,3,10);dot(hs,32,11,3,10)
    if([6,12,16,19,23,24].includes(hair)){
      round(h,14,3,21,10,3);dot(h,10,7,10,7);dot(hl,17,4,11,1);dot(hl,12,8,9,2)
      dot(skin,17,14,13,3);dot(skin,21,12,11,4)
    }else if(hair===8||hair===0){dot(skin,14,13,18,4);dot(hl,14,8,15,1)}
    else if(hair===14)round(h,19,1,10,14,4)
    else{dot(hl,15,8,10,1);dot(h,14,14,6,4);dot(h,26,13,5,4)}
  }
  if(hair===22)for(let j=0;j<8;j++)round(j%2?h:hl,10+j*3,10+Math.round(Math.abs(j-3.5)),5,4,1)
  if(actor.hat===12){dot(detail,8,3,31,1);dot(detail,6,4,3,1);dot(detail,38,4,3,1);dot(detail,9,5,29,1);dot(white,15,5,12,1)}
  else if(actor.hat===10){dot(top,9,12,29,4);dot(detail,15,13,5,1);dot(detail,25,14,3,1);dot(top,34,16,6,6)}
  else if(actor.hat&&actor.hat!==8){
    round(shirtDark,9,5,29,12,4);round(top,10,6,23,9,4)
    dot(detail,19,7,6,5);dot(ink,8,14,29,2)
    dot(top,[2,9].includes(actor.hat)?4:6,13,[2,9].includes(actor.hat)?39:25,2)
  }
  const beard=actor.beard
  if(beard===1||beard===3){
    const facial=beard===1?blend(sc,hc,.42):hs
    dot(facial,13,25,3,5);dot(facial,31,25,3,5);dot(facial,15,29,17,4)
    round(facial,17,31,14,5)
  }
  if(beard===4)round(hs,19,30,10,5)
  if(beard>1){dot(hs,18,27,11,2);dot(hs,17,28,2,2);dot(hs,28,28,2,2)}
  const eyelid=actor.liner?hex(liners[actor.liner][1]):ink
  for(const x of [15,26]){
    dot(hs,x,18,5,2)
    dot(white,x,21,5,3);dot(ink,x+1,21,3,3);dot(white,x+1,21)
    dot(eyelid,x-1,20,6,1)
  }
  dot(shadow,22,23,2,4);dot(shadow,23,26,2,1)
  dot(rim,21,25,1,2)
  const specs=actor.accessory
  if(specs){
    dot(ink,12,20,23,2)
    if(specs===3||specs===6||specs===10){round(ink,12,18,23,7);dot(detail,13,20,19,2)}
    else for(const x of specs===7?[24]:[13,24]){
      round(ink,x,19,10,7)
      if(specs===2||specs===9){round(skin,x+1,20,8,5);dot(white,x+2,21,5,3);dot(ink,x+3,21,3,3)}
      else{round(specs===4?'#7c3c68':'#2a2540',x+1,20,8,5);dot(specs===4?'#ff9acc':detail,x+2,21,4,1)}
      if(specs===8){dot('#ff6487',x,22,10,2);dot('#ff6487',x+3,24,4,2);dot(skin,x+4,19,2,2)}
      if(specs===9)dot(detail,x===13?10:31,18,6,2)
      dot(white,x+2,21,2,1)
    }
  }
  const mouth=actor.lip?hex(lips[actor.lip][1]):ink
  const grin=['zig','ara','mila','host2','host3','host7'].includes(who)
  const smirk=['nate','ren','vinyl','host1','host5'].includes(who)
  if(grin){
    round(mouth,19,28,9,4,1);dot(white,20,28,7,2);dot('#cc566c',22,31,3,1)
  }else if(smirk){
    dot(mouth,20,29,7,1);dot(mouth,26,28,2,1);dot(rim,21,30,4,1)
  }else{
    dot(beard===3?rim:mouth,20,29,7,2)
    dot(white,21,29,5,1)
    dot(mouth,19,28,2,1);dot(mouth,26,28,2,1)
  }
  if(who==='ellis'||who==='ara'||actor.art===3){
    dot(gold,16,26,2,1);dot(white,29,26,1,2);dot(white,28,26,3,1)
  }
  if(who==='vinyl'||who==='host3')for(const [x,y] of [[14,26],[17,25],[28,25],[30,26]])dot(shadow,x,y)
  if(actor.detail===1)for(let x of [16,18,27,30])dot(shadow,x,x%3?25:26)
  for(let x of [10,35]){
    if([1,4,5,7].includes(actor.ears)){dot(gold,x-1,26,4,5);dot(hs,x,27,2,3);dot(white,x-1,26)}
    if(actor.ears===2)dot(gold,x,26,2)
    if(me&&(actor.phones===0||actor.phones===1&&x===35)){
      round(ink,x-3,17,7,12)
      dot(detail,x-2,20,3,6)
    }
  }
  if([3,4,6,7].includes(actor.ears)){
    for(let i=0;i<7;i++)for(let k of [-1,1])dot(i%2?white:gold,23+k*(9-i),37+i,2)
    dot(gold,21,42,6,2);dot(gold,22,44,4,3)
  }
  return canvas
}
