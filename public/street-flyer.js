import {portrait} from './portrait.js'
import {regulars} from './regulars.js'
import {blocks} from './city-map.js'
import {neighbors} from './street-stories.js'
import {keepsake} from './street-friends.js'

// Print the same artwork on the street, in the phone and on the saved PNG.
// Names come from this career only and are drawn as text, never as markup.
export function drawFlyer(g,w,h,s,key){
  const person=neighbors[key],name=regulars[key].name,work=keepsake(s,key)
  const district=blocks.findIndex(b=>b.people.includes(key)),block=blocks[district]
  const side=block.people.indexOf(key),accent=person.color
  const ink='#151126',paper='#fff8df',shade=['#c63278','#236b96','#df5533','#6742a4'][district]
  g.save()
  g.scale(w/640,h/896)
  g.imageSmoothingEnabled=false
  function rect(fill,x,y,width,height){
    g.fillStyle=fill;g.fillRect(x,y,width,height)
  }
  function type(line,y,size,color=ink,font='900',x=320,align='center',limit=564){
    g.font=font+' '+size+'px Arial Black, Arial, sans-serif'
    g.fillStyle=color;g.textAlign=align;g.fillText(line,x,y,limit)
  }
  const circle=(color,x,y,r)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
  }
  rect(accent,0,0,640,896)
  rect(ink,16,16,608,864)
  rect(accent,21,21,598,854)
  const number=block.route+' / '+(side?'B':'A')
  type(block.name.toUpperCase(),64,32,ink,'900',40,'left',385)
  type(number,64,30,ink,'bold',600,'right',162)
  rect(ink,32,80,576,4)
  const headline=(work?.title||name).toUpperCase()
  type(headline,191,112,shade,'italic 900',316)
  type(headline,186,112,ink,'italic 900')
  g.save()
  g.beginPath();g.rect(35,209,570,461);g.clip()
  rect(ink,35,209,570,461)
  // Each stop has its own motif: record grooves, levels, sunset or orbit.
  if(district===0){
    for(let i=0;i<16;i++)circle(i%2?ink:i%4?accent:shade,side?640:0,385,762-i*38)
  }else if(district===1){
    for(let i=0;i<18;i++)for(let j=0;j<18;j++){
      if(j>11+6*Math.cos(.77*i+side))continue
      rect(j>=12?paper:j>=8?accent:shade,38+i*32,650-j*26,26,20)
    }
  }else if(district===2){
    circle(paper,side?440:200,454,205)
    for(let i=0;i<15;i++)rect(i%2?shade:accent,0,398+19*i,640,4+i)
  }else{
    for(let i=0;i<110;i++)circle(i%2?accent:paper,35+(397*i%571),209+(3571*i%461),1+i%4)
    circle(shade,320,431,196)
    g.strokeStyle=paper;g.lineWidth=10;g.beginPath();g.ellipse(320,431,313,109,side?-.52:.52,0,Math.PI*2);g.stroke()
  }
  function stamp(id,x,y,d,angle,color){
    g.save();g.translate(x,y);g.rotate(angle)
    rect(ink,-d/2-12,-d/2-12,d+32,d+32)
    rect(paper,-d/2-9,-d/2-9,d+18,d+18)
    g.drawImage(portrait(id,s.look.artist,color),-d/2,-d/2,d,d)
    g.restore()
  }
  if(work){
    stamp(key,206,387,267,-.115,accent)
    stamp('me',433,496,267,.09,paper)
  }else stamp(key,320,439,351,side?.082:-.082,accent)
  if(work&&s.bonds[key].at(-1).mix!==undefined){
    g.save();g.translate(134,600);g.rotate(-.137)
    rect(ink,-92,-37,184,74)
    rect(paper,-86,-31,172,62)
    type('PLAYED',15,39,ink,'900',0,'center',154)
    g.restore()
  }
  g.restore()
  const subtitle=work?name+'  +  '+s.name:person.role
  type(subtitle.toUpperCase(),755,66,ink,'900')
  rect(ink,34,778,572,82)
  type('N I G H T S H I F T',832,34,paper,'italic 900')
  g.restore()
}
export function streetPrint(s,key){
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=1344
  canvas.className='streetPrint'
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',(keepsake(s,key)?.title||'Street flyer')+' · '+regulars[key].name+' + '+s.name)
  drawFlyer(canvas.getContext('2d'),canvas.width,canvas.height,s,key)
  return canvas
}
