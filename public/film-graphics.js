import {palettes,cutId} from './composition.js'
import {rooms} from './engine.js'
import {recordCover} from './record-art.js'
const {min,max,round,sin,PI}=Math
const ease=t=>{const v=min(1,max(0,t));return v*v*(3-2*v)}
const font='Segoe UI,Arial,sans-serif',mono='Consolas,monospace'

export function broadcast(film){
  const {song,artist,edit,at,end}=film
  const colors=palettes[song.palette]
  const cover=recordCover(song,560)
  const record=cutId(song).slice(4)
  return function overlay(c,shot,levels,still){
    const w=c.canvas.width,h=c.canvas.height,tall=h>w
    const k=min(w,h)/720
    c.save()
    c.scale(k,k)
    const W=w/k,H=h/k
    const title=song.title.toUpperCase()||'UNTITLED'
    const who=artist.toUpperCase()
    const beat=shot.beat-at,remain=end-shot.beat
    const station=edit.titles===1,art=edit.titles===2,clean=edit.titles===3
    const opacity=station?1:ease((13-beat)/2)*ease((beat+.2)/1.21)
    const out=station?0:ease((6-remain)/1.8)
    const location=shot.home?'HOME STUDIO':rooms[shot.scene.venue].name.toUpperCase()
    if(!clean){
      const header=c.createLinearGradient(0,H-300,0,H)
      header.addColorStop(0,'#0c091d00');header.addColorStop(1,'#0b051bdf')
      c.globalAlpha=.78*max(opacity,out)
      c.fillStyle=header;c.fillRect(0,H-300,W,300);c.globalAlpha=1
      if(station){
        // A station bug and a short place caption on each new phrase.
        const x=W-172,y=tall?88:38
        c.fillStyle='#120e25d4';c.fillRect(x-12,y-8,145,45)
        c.save();c.translate(x,y);c.transform(1,0,-.25,1,0,0)
        for(let j=0;j<4;j++){c.fillStyle=colors[j+1];c.fillRect(5+8*j,3,6,20+(j===1?7:0))}
        c.fillStyle='#fffcf5';c.font='1000 25px '+font;c.fillText('NS TV',46,23);c.restore()
        const alpha=ease((8-shot.pos)/1.5)*ease((shot.pos+.7)/1.4)
        c.globalAlpha=alpha;c.font='800 18px '+mono
        const width=c.measureText(location).width+63
        c.fillStyle='#100e22d9';c.fillRect(37,y-8,width,45)
        c.fillStyle=colors[3];c.fillRect(37,y-8,8,45)
        c.fillStyle='#fffbea';c.fillText(location,66,y+20);c.globalAlpha=1
      }
      const show=max(opacity,out)
      if(show>.002){
        c.save()
        const edge=44,base=H-(tall?144:50),offset=still?0:56*(1-show)
        c.translate(edge-offset,base);c.globalAlpha=show
        let start=16
        if(art||station){
          const size=tall?117:134
          c.shadowColor='#0603158f';c.shadowBlur=k*20
          c.drawImage(cover,0,-size,size,size)
          c.shadowBlur=0
          start=size+24
        }else{
          c.fillStyle=colors[3];c.fillRect(0,-113,6,113);start=25
        }
        const available=W-2*edge-start
        const len=min(available,tall?525:955)
        c.translate(start,0)
        c.shadowColor='#0d021ccf';c.shadowBlur=k*9;c.shadowOffsetY=2*k
        c.font='bold '+(tall?18:19)+'px '+mono
        c.fillStyle=colors[4]
        const tag=out>.25?'NIGHTSHIFT   /   '+record:station?'ON ROTATION   /   '+record:art?'NIGHTSHIFT RECORDS   /   '+record:location+'    /    '+song.bpm+' BPM'
        c.fillText(tag,0,tall?-94:-105,len)
        const size=tall?50:64
        c.fillStyle='#fff8ed'
        c.save()
        c.translate(-3,-39)
        c.transform(1,0,-.212,1,0,0)
        c.font='1000 '+size+'px "Arial Black",'+font
        c.fillText(title,0,0,len)
        c.restore()
        c.fillStyle='#fef9f0';c.font='800 '+(tall?23:25)+'px '+font
        c.fillText(who,0,-3,len)
        c.shadowBlur=0;c.shadowOffsetY=0
        if(!tall){
          const v=levels.bands
          for(let i=0;i<16;i++){
            const value=still?.55+.28*sin(PI*i/9):v[i+3]
            c.fillStyle=colors[2+i%3]
            const height=round(4+value**3*65)
            c.fillRect(W-start-2*edge-125+i*8,-height,5,height)
          }
        }
        c.restore()
      }
    }
    c.restore()
  }
}
