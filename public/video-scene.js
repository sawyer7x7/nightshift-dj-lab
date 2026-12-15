import {pinnedCard} from './guestbook.js'
import {stage} from './stage.js'
import {venues,gear} from './career.js'
import {Projector} from './projector.js'
import {boothFeed} from './console.js'
import {casting,shotAt} from './video-plan.js'
import {composeFilm,viewNumber} from './film-lens.js'
import {dataAt} from './film-sound.js'
import {broadcast} from './film-graphics.js'

// A dedicated scene never sees the user's image, screen, webcam, live mix,
// device handles, or the photo saved for the bedroom's projector.
export class FilmStage{
  constructor(canvas,s,settings={}){
    this.canvas=canvas
    this.ctx=canvas.getContext('2d',{alpha:false})
    this.gl=document.createElement('canvas')
    this.size={width:canvas.width,height:canvas.height}
    this.stage=stage(this.gl,this.size)
    this.rack=new Projector()
    this.opts={look:structuredClone(s.look),gear:gear(s),shows:s.shows.slice(),
      property:s.address,card:pinnedCard(s),records:s.records.slice(),souvenirs:s.souvenirs.slice(),mat:s.study.mat,
      trophies:s.shows.filter(n=>n>0).length}
    this.lighting=structuredClone(s.lighting)
    this.still=!!settings.still;this.soft=!!settings.soft
    this.stage.options({still:this.still,soft:this.soft,
      compose:(camera,space)=>composeFilm(camera,space,this.shot,this.still)})
    this.id=-1
  }
  reset(film,sound){
    this.film=film;this.sound=sound
    this.last=null;this.id=-1;this.camera=-1;this.overlay=broadcast(film)
  }
  resize(w,h){
    if(w===this.size.width&&h===this.size.height)return
    this.canvas.width=this.size.width=w
    this.canvas.height=this.size.height=h
    this.stage.resize()
  }
  venue(shot,t,levels){
    this.id=shot.scene.venue
    this.camera=-1
    const {song,edit}=this.film
    this.rack.enter(this.id,this.lighting[this.id],false)
    const guests=edit.scenes.filter(x=>x.venue===this.id).map(x=>casting[x.guest])
    this.stage.load(shot.home?8:venues[this.id],{...this.opts,seed:7731+this.id*184,
      name:song.artist,rack:this.rack,guests,personalCover:edit.sleeve?song:null})
    if(!shot.home&&edit.sleeve)this.rack.label.set(song,shot.beat-shot.pos)
    // Warm up the audience privately before a cut. The new room starts
    // moving with the track, even when its first shot is a tight portrait.
    if(!shot.home){
      const rate=song.bpm/60,div=rate>151/60?2:1
      for(let j=32;j>0;j--){
        const sec=j/20
        this.stage.listen((shot.beat-sec*rate)/div,levels.energy,.05,song.bpm,levels,[])
      }
    }
  }
  draw(t,seek=false){
    const {film,sound,stage,ctx,canvas}=this
    t=Math.min(film.duration-.00001,Math.max(0,t))
    const shot=this.shot=shotAt(film,t,this.still)
    const bpm=film.song.bpm,beat=shot.beat,levels=dataAt(sound,t)
    const reset=seek||this.last===null||this.last>t+.0001||t-this.last>.65
    const dt=reset?1/30:Math.min(.2,Math.max(0,t-this.last))
    const start=reset?t-1/30:this.last
    if(reset||shot.scene.venue!==this.id)this.venue(shot,t,levels)
    if(this.id!==8&&film.edit.sleeve)this.rack.label.set(film.song,beat)
    if(this.camera!==shot.key){
      this.camera=shot.key
      if(!shot.home)stage.followGuest(casting[shot.scene.guest])
      stage.view(viewNumber(shot))
      stage.fanFrame(!shot.home&&shot.cam===5)
    }
    const events=[]
    let lift=0
    for(const event of sound.events){
      if(event.t>t)break
      if(event.t>start&&levels.pulse)events.push(event)
      lift=Math.max(lift,event.strength*Math.exp(-2.12*(t-event.t)))
    }
    const mask=film.song.parts[shot.block],bass=!!(mask&5)
    levels.board=boothFeed(.5-.5*Math.cos(beat*Math.PI/32),bass&&beat%64<32,bass&&beat%64>=32)
    const stats=stage.draw(beat,bpm>151?beat*.5:beat,levels.energy,lift,t,dt,bpm,levels,events,events,dt)
    this.last=t
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(this.gl,0,0)
    this.overlay(ctx,shot,levels,this.still||this.soft)
    return stats
  }
  close(){
    this.rack.remove();this.stage.dispose()
    this.overlay=null;this.sound=null
  }
}
