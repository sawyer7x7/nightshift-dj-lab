import {SleeveShow} from './sleeve-show.js'
import {orbit} from './orbit.js'
import {palettes} from './look.js'
import {applyCue,ShowPlan} from './show-plan.js'

function release(item){
  if(!item)return
  if(item.video){
    item.video.pause()
    item.video.removeAttribute('src');item.video.load()
    URL.revokeObjectURL(item.url)
  }else item.picture?.close()
}
async function loadFile(file){
  const movie=/^video\/(webm|mp4)$/i.test(file.type)||/\.(webm|mp4)$/i.test(file.name)
  if(!movie&&!/^image\/(jpeg|png|webp)$/i.test(file.type))throw Error('Use a PNG, JPEG, WebP, MP4 or WebM file.')
  const item={name:file.name}
  try{
    if(movie){
      const video=item.video=document.createElement('video')
      video.muted=video.defaultMuted=true;video.volume=0;video.loop=true;video.playsInline=true
      const url=item.url=URL.createObjectURL(file)
      await new Promise((ok,fail)=>{
        const done=success=>{
          clearTimeout(timer);video.onloadeddata=video.onerror=null
          if(success)ok()
          else fail(Error('This video couldn’t open. Try a short WebM or H.264 MP4.'))
        }
        const timer=setTimeout(()=>done(false),12000)
        video.onloadeddata=()=>done(true);video.onerror=()=>done(false)
        video.src=url;video.load()
      })
      item.w=video.videoWidth;item.h=video.videoHeight
    }else{
      if(file.size>30*1024*1024)throw Error('Use an image under 30 MB.')
      item.picture=await createImageBitmap(file)
      item.w=item.picture.width;item.h=item.picture.height
    }
    if(!(item.w&&item.h))throw Error('This file has no image frames.')
    return item
  }catch(e){release(item);throw e}
}
export class Projector{
  constructor(){
    this.controller=new ShowPlan();this.label=new SleeveShow()
    this.room=8;this.ticket=0;this.enabled=false;this.file=null;this.screen=null
  }
  enter(room,plan,editing){
    this.pause()
    this.label.set(null)
    this.room=room;this.editing=editing
    this.saved=plan
    this.controller.set(editing||room===8?null:plan)
    this.screen=null
  }
  restore(){this.controller.set(this.editing||this.room===8?null:this.saved)}
  async use(file){
    const id=++this.ticket,item=await loadFile(file)
    if(id!==this.ticket){release(item);return false}
    release(this.file);this.file=item;return true
  }
  remove(){this.ticket++;release(this.file);this.file=null}
  pause(){if(this.file?.video&&!this.file.video.paused)this.file.video.pause()}
  show(ctx,mix,soft,low){
    const f=this.file
    if(this.hideMedia||!mix||!f){this.pause();return}
    const v=f.video
    if(v){
      if(soft||document.hidden&&!this.visible?.())this.pause()
      else if(v.paused&&!f.starting&&!f.blocked){
        f.starting=true
        v.play().catch(e=>{if(e.name!=='AbortError')f.blocked=true}).finally(()=>{f.starting=false})
      }
      if(v.readyState<2)return
    }
    const w=ctx.canvas.width,h=ctx.canvas.height
    const scale=Math.max(w/f.w,h/f.h)*(soft?1:1+low*.028)
    const width=f.w*scale,height=f.h*scale
    ctx.save()
    ctx.globalAlpha=mix/100
    ctx.drawImage(v||f.picture,(w-width)/2,(h-height)/2,width,height)
    ctx.restore()
  }
}

export function stageScreen(ctx,base,seed,rack){
  const style={...base,dimmer:100,screen:0}
  const screen=ctx.canvas
  let previous='',image=null,fade=0,current=null,draw
  const programs=new Map()
  const frame=document.createElement('canvas')
  frame.width=screen.width;frame.height=screen.height
  const old=frame.getContext('2d')
  if(rack)rack.screen=screen
  function step(b,e,dt,events,soft){
    const controller=rack?.controller
    const next=controller?.step(b,e,dt,events,soft)??-1
    const cue=next>=0?controller.plan?.cues[next]:null
    if(cue!==current||!draw){
      current=cue
      Object.assign(style,applyCue(base,cue))
      const key=[style.mural,style.palette,style.screen].join('.')
      if(key!==previous){
        if(previous){old.drawImage(screen,0,0);fade=1;image=frame}
        previous=key
        const program=style.mural+'-'+style.palette
        if(!programs.has(program))programs.set(program,orbit(ctx,seed,{...style},palettes[style.palette][1]))
        draw=programs.get(program)
      }
    }
    fade=Math.max(0,fade-dt*(soft?.63:2.72))
  }
  function paint(b,e,lo,hi,lift,accent,bands,soft){
    draw(b,e,lo,hi,lift,accent,bands)
    if(!rack?.hideMedia&&!(rack?.file&&style.screen))rack?.label?.paint(ctx,e,lo,hi,bands,soft)
    rack?.show(ctx,style.screen,soft,lo)
    if(image&&fade>0){
      ctx.save();ctx.globalAlpha=fade*fade*(3-2*fade);ctx.drawImage(image,0,0);ctx.restore()
    }
  }
  return {step,paint,style}
}
