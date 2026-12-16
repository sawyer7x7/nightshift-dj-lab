import {el,group,button} from './ui.js'
import {tracks,cueLabels} from './club-crate.js'
import {tint,lamps} from './club-controls.js'

const {max,min,floor,ceil,round}=Math
function viewport(canvas){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const scale=min(window.devicePixelRatio||1,2)
  if(canvas.width!==round(w*scale)||canvas.height!==round(h*scale)){
    canvas.width=round(w*scale);canvas.height=round(h*scale)
  }
  const pen=canvas.getContext('2d',{alpha:false})
  pen.setTransform(scale,0,0,scale,0,0)
  pen.fillStyle='#080e19';pen.fillRect(0,0,w,h)
  return {w,h,pen}
}
function draw(canvas,deck,traces,span,color,wide){
  const view=viewport(canvas),song=tracks[deck.cut]
  if(!view)return
  const {w,h,pen:c}=view
  if(!traces||!song){
    c.fillStyle=color+'44'
    c.fillRect(0,floor(h/2),w,1);return
  }
  const {beat,loop,loopIn,hot,mask}=deck
  const per=span||song.beats,first=span?beat-per*.33:0
  const px=b=>(b-first)*w/per
  const cursor=round(px(beat))
  const top=wide?14:0
  const center=round(top+(h-top)*.5)
  if(loop){
    c.fillStyle='#ffc94249';c.fillRect(px(loopIn),0,loop*w/per,h)
  }
  if(!span){
    c.fillStyle=color+'26';c.fillRect(0,0,cursor,h)
  }
  if(span){
    c.font='bold 10px Consolas, monospace'
    for(let b=max(0,ceil(first));b<=min(song.beats,first+span);b++){
      const x=round(px(b))
      c.fillStyle=b%4===0?'#f2faff68':'#a1dfff34';c.fillRect(x,0,1,h)
      if(wide&&b%4===0){
        c.fillStyle='#dbeeffbc';c.fillText(String(1+b/4),x+4,10)
      }
    }
  }
  const hues=['#e4f3fa',color,'#a5a5fe','#ff8c78']
  const amp=(h-top)*.47
  const k=per*24/w
  for(let x=0;x<w;x++){
    const at=first*24+x*k,idx=floor(at)
    if(at<0||idx>=traces[0].length)continue
    let d=0,b=0,m=0,v=0
    for(let j=idx;j<min(traces[0].length,ceil(at+k));j++){
      if(mask&1)d=max(d,traces[0][j])
      if(mask&2)b=max(b,traces[1][j])
      if(mask&4)m=max(m,traces[2][j])
      if(mask&8)v=max(v,traces[3][j])
    }
    const height=max(1,round(min(1,(d+b*1.45+m*1.3+v*1.2)/356)*amp))
    const base=max(1,round(amp*min(.85,(d*.48+b*1.66)/310)))
    c.fillStyle=v>42?hues[3]:m>d*.62?hues[2]:hues[0]
    c.fillRect(x,center-height,1,height*2)
    c.fillStyle=hues[1]
    c.fillRect(x,center-base,1,base*2)
  }
  c.font='bold 10px Consolas, monospace'
  for(const [i,b]of hot.entries()){
    const left=round(px(b))
    if(left<-60||left>w)continue
    c.fillStyle=tint[i];c.fillRect(left,0,1,h)
    if(span){
      const text=wide?(i+1)+' '+(song.labels||cueLabels)[i]:String(i+1)
      c.fillRect(left,0,c.measureText(text).width+7,12)
      c.fillStyle='#121425';c.fillText(text,left+3,10)
    }else c.fillRect(left,0,4,3)
  }
  c.fillStyle='#01030a';c.fillRect(cursor-2,0,4,h)
  c.fillStyle='#fff';c.fillRect(cursor-1,0,2,h)
  if(span){
    c.beginPath();c.moveTo(cursor-5,0);c.lineTo(cursor+5,0);c.lineTo(cursor,6);c.closePath();c.fill()
  }
}
export function waves(ctx,id,wide=false){
  const main=el('canvas','','dbWave'),strip=el('canvas','','dbStrip')
  main.title='Drag the waveform to move through the beat grid'
  strip.title='Seek in the entire track'
  main.setAttribute('aria-label','Deck '+(id+1)+' moving waveform')
  strip.setAttribute('aria-label','Deck '+(id+1)+' track position')
  const box=group('dbWaves'+(wide?' wide':''),main,strip)
  const reveal=button('BY EAR    /    Reveal grid',ctx.toggleEar,'dbReveal')
  reveal.setAttribute('aria-label','Reveal deck waveforms and tempo · O')
  box.append(reveal)
  let grab=null,previous='',stamp=-1
  main.onpointerdown=e=>{
    if(e.button||ctx.bus.state.decks[id].cut<0)return
    e.preventDefault();main.setPointerCapture(e.pointerId)
    grab={x:e.clientX,beat:ctx.bus.state.decks[id].beat}
  }
  main.onpointermove=e=>{
    if(grab)ctx.bus.send('seek',id,grab.beat+(grab.x-e.clientX)*ctx.span/main.clientWidth)
  }
  main.onlostpointercapture=()=>{grab=null}
  strip.onpointerdown=e=>{
    const song=tracks[ctx.bus.state.decks[id].cut]
    if(!song||e.button)return
    const bounds=strip.getBoundingClientRect()
    ctx.bus.send('seek',id,min(song.beats-.5,(e.clientX-bounds.left)*song.beats/bounds.width))
  }
  ctx.paint.push(now=>{
    if(ctx.bus.byEar){previous='';return}
    const deck=ctx.bus.state.decks[id],traces=ctx.bus.traces[id],color=lamps[id]
    const key=[deck.cut,deck.mask,deck.loop,deck.hot.join(','),ctx.span,main.clientWidth,main.clientHeight].join('/')
    const time=round(deck.beat*240)
    if(key===previous&&time===stamp)return
    draw(main,deck,traces,ctx.span,color,wide)
    if(key!==previous||round(time/40)!==round(stamp/40))draw(strip,deck,traces,0,color,false)
    previous=key;stamp=time
  })
  return box
}
