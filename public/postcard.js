import {venueScene,inks} from './flyers.js'
import {rooms} from './engine.js'
import {chapters} from './storylines.js'
import {regulars} from './regulars.js'
import {portrait} from './portrait.js'

const ink='#1c1834',paper='#fff1d1'
const marker=['A','B','C','D']
export function postcard(g,w,h,i,artist,take){
  const story=chapters[i],room=rooms[i],face=story.person
  const [deep,,light,bright]=inks[i],color=story.color
  const done=!!take?.steps?.[1],code=done?take.code:0
  const first=done?take.steps[0].pick:0,last=done?take.steps[1].pick:0
  const date=done?take.steps[1].night:0
  g.save();g.scale(w/960,h/600)
  const box=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const dot=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
  const text=(v,x,y,size,c,max,face='Consolas,monospace',align='left',style='800')=>{
    g.textAlign=align;g.fillStyle=c;g.font=style+' '+size+'px '+face
    g.fillText(v,x,y,max)
  }
  box(paper,0,0,960,600);box(deep,18,18,924,431)
  g.save();g.translate(18,18)
  venueScene(g,924,431,i);g.restore()
  const shade=g.createLinearGradient(0,20,0,225)
  shade.addColorStop(0,'#0d0a25c0');shade.addColorStop(1,'#12153300')
  box(shade,18,18,924,206)
  if(done){
    // Each route changes the case sticker, dedication and personal stamp.
    const tag=first?bright:color
    box(tag,44,46,364,38)
    text('NIGHTSHIFT  /  0'+(i+1)+'     CUT '+marker[code],58,74,22,ink,338)
    text(story.sign[last].toUpperCase(),42,153,72,'#100b34',611,'Arial Black,Arial','left','italic 900')
    text(story.sign[last].toUpperCase(),40,149,72,paper,611,'Arial Black,Arial','left','italic 900')
    g.save();g.translate(834,112);g.rotate(first?.098:-.094)
    box('#18133669',-64,-62,146,145)
    box(paper,-72,-70,144,144)
    for(let k=-65;k<=70;k+=13){
      dot(paper,k,-70,4);dot(paper,k,74,4)
      dot(paper,-72,k,4);dot(paper,72,k,4)
    }
    g.imageSmoothingEnabled=false
    g.drawImage(portrait(face,null,tag),-64,-62,128,128)
    box(ink,-64,43,128,23)
    text(regulars[face].name.toUpperCase(),0,61,17,paper,114,'Arial','center')
    g.restore()
    g.save();g.translate(719,177);g.rotate(-.17)
    g.lineWidth=3;g.strokeStyle='#fff3d591'
    for(const r of [36,42]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke()}
    for(let j=0;j<4;j++){
      const y=-17+11*j
      g.beginPath();g.moveTo(39,y);g.bezierCurveTo(73,y-9,82,y+14,126,y-3);g.stroke()
    }
    text('N°'+date,0,8,24,paper,57,'Consolas,monospace','center');g.restore()
  }else{
    text('FROM   /   '+room.city.toUpperCase(),46,76,26,paper,600)
  }
  box(done&&last?light:color,18,450,924,9)
  const name=room.name.toUpperCase()
  text(name,34,518,55,ink,596,'Arial Black,Arial','left','italic 1000')
  text(done?story.close[first]:'A story with '+regulars[face].name,37,560,26,deep,594,'Segoe UI,Arial','left','600')
  box('#534468',643,482,3,89)
  text(done?'PLAYED BY':'TO',672,509,19,deep,230)
  text(artist.toUpperCase(),671,555,39,ink,250,'Arial Black,Arial','left','italic 1000')
  g.restore()
}
export function makePostcard(i,artist,take,width=960){
  const c=document.createElement('canvas')
  c.width=width;c.height=Math.round(width*600/960)
  c.className='gbPrint'
  c.setAttribute('role','img')
  c.setAttribute('aria-label',rooms[i].name+' postcard for '+artist+(take?' · '+chapters[i].sign[take.code%2]:''))
  postcard(c.getContext('2d'),c.width,c.height,i,artist,take)
  return c
}
