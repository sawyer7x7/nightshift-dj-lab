// One band's pocket follows it into the booth, radio and record editor.
// Time offsets here are fractions of a beat. The caller owns the tempo.
const kickPower=[0,0,0,.63,.661,.458,.531,.636,.519,.578,.504]
const snarePower={snap:.365,brush:.454,stick:.335,kitSnare:.351,crowdClap:.455,gated:.168,whip:.243,skin:.274}
const handPower={block:.125,drop:.124,congaHit:.208,bongoHit:.238,darbuka:.167,guiro:.188,
  grain:.106,claves:.108,cowbell:.097,handTamb:.144,stick:.12}
const topPower={grain:.174,chick:.178,hiHat:.25,ride:.104,handTamb:.163}
const loose=[.004,.009,.002,.007,.005,0,.011,.003]

// A lesson or handoff may need a full beat from the first bar, even
// when the corresponding extended arrangement has a gradual intro.
export function fullKit(band,half=false){
  return {...band,enter:0,hatIn:0,backIn:0,back:half?[[8],[8]]:band.back}
}

export function playKit(send,band,bar,j,kick,level=1,{light=false,fill=false,final=false,ghost=false}={}){
  const odd=bar%2,turn=bar%4,lane=(j+bar*3)%8
  const count=bar<band.enter
  if(!light&&(count?band.pulse[odd].includes(j):kick)){
    const velocity=(j%4?.82:1)*(count?(band.enter===1?.73:band.enter===2?.54:.31):1)
    send('kick',band.kick,kickPower[band.kick]*velocity)
  }
  const back=band.snare
  if(!light&&!final&&bar>=band.backIn&&band.back[odd].includes(j)){
    const accent=j===12?1:j===4?.94:.72
    const gain=snarePower[back]*accent*level
    const hit=(bar+(j>>3))%2,offset=loose[lane]
    send(back,hit,gain,.044,.087,offset)
    if(back==='crowdClap')send('clap',1,.188*level,-.22,.164,.013+offset)
    if(back==='brush'||back==='snap')send('stick',0,.122*level,-.31,.071,.017+offset)
  }
  const top=band.hat
  const off=j%4===2,late=loose[(lane+2)%8]
  if(bar>=band.hatIn&&band.tops[odd].includes(j)&&(!light||off)){
    const velocity=(off?1:j%2?.55:.47)*(.94+.044*((j*3+bar)%5))*level
    const open=off&&turn>0&&(j===14||turn===3&&j===6)
    const sound=open&&top==='chick'?'open':top
    const take=top==='hiHat'?(open?2:(j+turn)%2):lane
    send(sound,take,topPower[top]*velocity*(open?.7:1),.26,open?.131:.04,late)
  }
  if(band.hands[odd].includes(j)&&(!light||turn===2)&&!(fill&&j>11)){
    const hand=band.hand
    const take=(lane+(j>>1))%3
    const accent=(j%4===3?.92:.82)*(turn===3?1.13:1)
    send(hand,take,handPower[hand]*level*accent,j%3?-.361:.32,.156,.004+loose[lane])
  }
  // The drummer leads into the next bar with a much quieter grace note.
  if(ghost&&bar>=4&&!light&&!fill&&(j===7&&odd||j===15&&turn===2||j===3&&turn===3))
    send(back==='kitSnare'?'kitSnare':'skin',0,.069*level,-.21,.065,.013)
}

// Fills rotate between a descending pair, hand percussion, an extra
// snare pickup and a deliberate gap. The next downbeat always stays put.
export function turnaround(send,band,bar,j,lift){
  const pick=(band.kick+(bar>>3))%4
  const snare=band.snare
  if(lift&&bar%4>=2){
    if(pick===3&&j>=12)return
    if((j%2===0||bar%4===3&&j>=8)&&j<15){
      const v=.19+.36*((bar%4-2)+j/16)*.5
      if(pick===1)send('bongoHit',j%3,.16*v+.056,j%2?.19:-.21,.17)
      else send(snare,j%2,snarePower[snare]*v,j%3?.13:-.16,.16)
    }
  }else if(bar%8===7&&j>=10){
    if(pick===0&&[10,12,14].includes(j))send('tom',62-(j-10)*3,.17,(j-12)*.15,.14)
    if(pick===1&&[11,13,14,15].includes(j))send(band.hand,j%3,.128,(j-13)*.21,.24)
    if(pick===2&&[10,13,15].includes(j))send('kitSnare',j%2,j===13?.163:.113,.224,.17)
  }
}
