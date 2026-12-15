import {palettes} from './composition.js'
import {recordCover} from './record-art.js'
import {titleCode,recordById} from './label.js'

const {sin,cos,PI,min,max}=Math,turn=2*PI
const smooth=x=>{const v=min(1,max(0,x));return v*v*(3-2*v)}
export function recordOnAir(s,q,decks,signal){
  if(!q||q.warmup||q.waiting||!s.label?.items.length)return null
  if(q.game?.single)return q.game.single.led===false?null:q.game.single
  if(!q.live||!signal)return null
  let pick=null,level=-1
  for(const d of decks){
    if(!d.is_audible||d.volume<=.015)continue
    const r=recordById(s,titleCode(d.get_title))
    if(r&&r.led!==false&&(d.volume??.5)>level){pick=r;level=d.volume??.5}
  }
  return pick
}
export function maskAt(b,soft=false){
  if(b<0)return 0
  const at=b%64,fade=soft?3.5:1.6
  return smooth(at/fade)*smooth((16-at)/fade)
}

// Brief, on-beat ident at the start of a 16-bar phrase. The rack's normal
// program continues underneath, including between visits from the cover.
export class SleeveShow{
  set(record,beat){
    if(!record){this.song=null;this.cover=null;return}
    if(record!==this.song){
      this.song=record;this.cover=recordCover(record,416)
      this.from=beat
    }
    this.position=max(0,beat-this.from)
  }
  paint(c,e,lo,hi,bands,soft){
    if(!this.song)return
    const b=this.position,opacity=maskAt(b,soft)
    if(!opacity)return
    const s=this.song,[,ink,base,lit,paper]=palettes[s.palette]
    const t=soft?0:b,hit=soft?.14:lo
    c.save()
    c.setTransform(c.canvas.width/672,0,0,c.canvas.height/256,0,0)
    c.globalCompositeOperation='source-over'
    c.globalAlpha=opacity*.89
    const g=c.createLinearGradient(0,256,672,0)
    g.addColorStop(0,ink);g.addColorStop(.69,base);g.addColorStop(1,ink)
    c.fillStyle=g;c.fillRect(0,0,672,256)
    c.globalAlpha=opacity*(.3+e*.28)
    for(let j=0;j<28;j++){
      const x=12+24*j
      c.strokeStyle=j%4===0?paper:lit
      c.lineWidth=j%4===0?1.8:1.15
      c.beginPath();c.moveTo(x,0)
      c.bezierCurveTo(x+96*sin(t*.37+x*.03),102,x+96*cos(t*.33+j*.08),132,x+18,256)
      c.stroke()
    }
    c.save();c.translate(201,129);c.rotate(t*.28)
    c.globalAlpha=opacity
    c.fillStyle=ink;c.beginPath();c.arc(0,0,96+hit*7,0,turn);c.fill()
    c.lineWidth=1.5
    for(let j=1;j<14;j++){
      c.globalAlpha=opacity*(.13+(j%4===0?.4:0))
      c.strokeStyle=paper;c.beginPath();c.arc(0,0,30+4.75*j,0,turn);c.stroke()
    }
    c.globalAlpha=opacity;c.fillStyle=lit;c.beginPath();c.arc(0,0,38,0,turn);c.fill()
    for(const off of [0,PI]){
      c.globalAlpha=opacity*.37;c.lineWidth=50;c.strokeStyle=paper
      c.beginPath();c.arc(0,0,69,.38+off,.77+off);c.stroke()
    }
    c.restore()
    c.save();c.globalAlpha=opacity;c.translate(115,128)
    c.rotate(-.09+(soft?0:.038*sin(t*.64)))
    const size=185+6*hit
    c.fillStyle=ink;c.fillRect(-size*.5-3,-size*.5+2,size+8,size+5)
    c.drawImage(this.cover,-size*.5,-size*.5,size,size)
    c.restore()
    const x=466,y=116
    c.textAlign='center';c.textBaseline='middle'
    c.globalAlpha=opacity;c.font='900 22px Consolas,monospace'
    c.fillStyle=ink;c.fillText(s.artist.toUpperCase(),x+2,y-51,290)
    c.fillStyle=paper;c.fillText(s.artist.toUpperCase(),x,y-53,290)
    c.font='italic 900 '+(54+5*hit)+'px "Arial Black",sans-serif'
    const str=s.title.toUpperCase()
    c.fillStyle=ink;c.fillText(str,x+3,y+3,353)
    c.fillStyle=paper;c.fillText(str,x,y,353)
    for(let j=0;j<38;j++){
      const v=j/38
      const level=soft?.09+.09*cos(v*turn*3):bands?.[Math.floor(v*bands.length)]??(.24+.47*hi)*(.63+.36*sin(t*1.55+j*.26))
      c.fillStyle=j%5===0?paper:lit
      c.fillRect(310+j*8.25,193,5.6,-3-26*min(1,max(0,level)))
    }
    c.restore()
  }
}
