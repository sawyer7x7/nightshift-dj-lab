import {rooms} from './engine.js'
import {campaigns,victory} from './series.js'

const palette=['#fb698b','#fe974c','#ffde6d','#93fdae','#55d9f7','#bda2ff']
export function tape(c,w,h,run){
  const style=campaigns[run.code],ink='#191827',paper='#fff6dc',color=style.color
  c.save();c.scale(w/1000,h/615)
  function box(x,y,a,b,t,r=0){
    c.fillStyle=t;c.beginPath();c.roundRect(x,y,a,b,r);c.fill()
  }
  function text(t,x,y,n,max,fill=ink,face='bold 32px Consolas',align='left'){
    c.font=face.replace('32px',n+'px');c.fillStyle=fill;c.textAlign=align;c.textBaseline='middle'
    c.fillText(t,x,y,max)
  }
  function dot(x,y,r,fill){
    c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function bolt(x,y){
    dot(x,y,16,'#100f1a');dot(x,y,11,'#736f79');dot(x,y,8,'#a99ead')
    box(x-6,y-2,12,4,ink);box(x-2,y-6,4,12,ink)
  }
  box(0,0,1000,615,color,36)
  box(5,5,990,605,'#504b62',31)
  box(9,10,982,599,ink,29)
  for(let y=31;y<592;y+=9)box(24,y,952,3,'#333144')
  box(49,32,902,454,'#090915',26)
  box(63,47,874,423,paper,18)
  box(63,47,874,112,color,18);box(63,128,874,38,color)
  box(85,66,61,70,ink,8)
  text('A',116,105,52,50,color,'italic 900 32px Arial','center')
  text(run.name.toUpperCase(),164,96,53,570,ink,'italic 900 32px Arial')
  text(run.artist+'     /     '+style.name.toUpperCase(),165,143,23,564)
  text('NS – '+String(run.number).padStart(3,'0'),911,93,28,165,ink,'bold 32px Consolas','right')
  text(victory(run)?'TOUR EDITION':'SOUVENIR',911,129,19,148,ink,'bold 32px Consolas','right')
  box(63,166,874,8,ink)
  for(let i=0;i<6;i++)box(63,190+i*25,874,25,palette[(i+run.code)%6])
  box(190,180,620,180,ink,90);box(210,197,580,146,'#333244',76)
  box(372,213,256,111,'#10101b',17)
  box(390,230,220,77,'#716879',10)
  for(let i=0;i<15;i++)box(410+i*13,240,2,i%7?11:25,ink)
  dot(361,271,98,'#24232e');dot(646,271,63,'#24232e')
  for(const x of [287,713]){
    dot(x,270,80,'#0a0913');dot(x,270,61,paper);dot(x,270,44,ink)
    for(let j=0;j<6;j++){
      c.save();c.translate(x,270);c.rotate(j*Math.PI/3+x*.018)
      box(-8,-50,16,25,paper,2);c.restore()
    }
  }
  for(const x of [114,886]){
    dot(x,268,33,ink);dot(x,268,25,paper);dot(x,268,18,color);dot(x,268,6,ink)
  }
  box(82,377,836,3,ink)
  run.stops.forEach((id,i)=>{
    const x=86+285*i
    if(i)box(x-14,388,2,66,ink)
    const show=run.shows[i]
    text('0'+(i+1)+'   '+(rooms[id]?.name||'OPEN').toUpperCase(),x,403,24,244)
    text(show?'NIGHT '+show.night+'  •  '+show.score+' PTS':'SET '+(i+1),x,437,19,240,'#504958')
  })
  c.fillStyle='#545267';c.beginPath();c.moveTo(179,610);c.lineTo(209,498);c.lineTo(791,498);c.lineTo(821,610);c.fill()
  c.fillStyle='#292735';c.beginPath();c.moveTo(187,609);c.lineTo(215,506);c.lineTo(785,506);c.lineTo(813,609);c.fill()
  for(const x of [260,740]){
    dot(x,561,26,'#747086');dot(x,561,19,ink);dot(x,561,14,'#100f18')
  }
  for(const x of [350,650])box(x-19,552,38,38,'#100f18',8)
  for(const x of [33,967])for(const y of [34,579])bolt(x,y)
  text('NIGHTSHIFT',500,545,27,226,color,'italic 900 32px Arial','center')
  text('S T E R E O',500,579,17,200,paper,'bold 32px Consolas','center')
  c.restore()
}

export function tapeCard(run,width=740){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=Math.round(width*.615)
  canvas.setAttribute('aria-label',run.name+' souvenir cassette artwork for '+run.artist)
  tape(canvas.getContext('2d'),canvas.width,canvas.height,run)
  return canvas
}
export function printTape(run){
  tapeCard(run,2000).toBlob(blob=>{
    if(!blob)return
    const url=URL.createObjectURL(blob),link=document.createElement('a')
    link.href=url;link.download='Nightshift-Tour-'+run.number+'.png'
    link.click();setTimeout(()=>URL.revokeObjectURL(url),2200)
  })
}
