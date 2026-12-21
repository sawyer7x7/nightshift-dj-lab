import {stage} from './stage.js'
import {venues} from './career.js'
import {cues} from './audience.js'
import {getFrame,fps} from './booth-tape.js'
import {ConsoleFeed} from './console.js'
const {min,max,floor,abs,round}=Math
// This is a new audience in the same venue, driven by the recorded meter and
// events. The historical moving percentage remains separate on the timeline.
export function restage(canvas,q,profile,settings){
  const floorView=stage(canvas,{width:864,height:384})
  floorView.options({still:!!settings.still,soft:!!settings.soft})
  const room=venues[q.room]
  const hands=new ConsoleFeed()
  try{floorView.load(room,{sideStage:q.sideKey,look:profile.look,name:profile.name,seed:3741})}
  catch(e){floorView.dispose();throw e}
  const beats=new Float32Array(q.count+1)
  let pos=0,last=-1,angle=-1,rendered=false,where=0
  for(let i=0;i<q.count;i++){
    const entry=getFrame(q,i/fps)
    beats[i]=pos
    pos+=(entry?.bpm||120)/(fps*60)
  }
  beats[q.count]=pos
  const events=q.events.filter(m=>Object.hasOwn(cues,m.kind))
  function paint(t,a,camera){
    if(rendered&&abs(t-last)<1/30&&angle===camera)return
    angle=camera;floorView.view(camera)
    const jump=!rendered||t<last||t-last>.75
    if(jump){
      floorView.reset();hands.reset()
      where=0
      while(where<events.length&&events[where].t<t-.25)where++
    }
    const dt=jump?.04:min(.18,max(.001,t-last))
    const j=min(q.count,floor(t*fps)),bpm=a?.bpm||120
    let beat=beats[j]+(t-j/fps)*bpm/60
    if(a?.phase!=null&&a?.bpm){
      const drift=a.phase+(t-j/fps)*bpm/60-beat
      beat+=drift-round(drift)
    }
    const active=a?.pulse&&!a.lost,heard=[]
    while(where<events.length&&events[where].t<=t){
      const m=events[where++]
      if(active)heard.push({t:m.t,kind:m.kind,strength:1})
    }
    const ds=(a?.decks||[]).map(d=>({id:d.id,is_audible:true,volume:d.volume,eq_low:d.low,get_level:d.level}))
    const board=hands.live(t,ds)
    if(a?.cross!=null)board.x=a.cross
    const s={pulse:!!active,lost:!a||a.lost,thump:a?.thump||0,shimmer:a?.shimmer||0,melody:a?.melody??.45,rhythm:active?.91:0,board,energy:a?.energy||0}
    const v=bpm>151?beat/2:beat
    if(jump)for(let k=5;k>0;k--)floorView.listen(v-k*.08,s.energy,.04,bpm,s,[])
    floorView.draw(beat,v,s.energy,heard.length?.64:0,t,dt,bpm,s,heard)
    rendered=true;last=t
  }
  return {paint,close:()=>floorView.dispose()}
}
