// The two melodic parts use one harmonic grid. The low end belongs to
// exactly one side, independently of the equal-power melodic crossfader.
const unit=n=>Math.min(1,Math.max(0,n))
export function deckMix(g,b){
  let to=0,from=0,at=-20,length=0,bass=0,drums=false,vocal=false,breakAt=-32,dropAt=-32
  const position=beat=>{
    if(g.manual&&g.manual.at>=at&&g.manual.at<=beat)return g.manual.x
    return !length?to:from+(to-from)*unit((beat-at)/length)
  }
  for(const e of g.events){
    if(e.at>b)continue
    const k=e.kind
    if(k==='blend'||k==='mashup'||k==='transition'){
      from=e.from??position(e.at);at=e.at
      to=k==='transition'?(from<.5?1:0):.5
      length=k==='blend'?8:0
    }
    if(k==='transition')bass=to
    if(k==='swap')bass=1-bass
    if(k==='vocal')vocal=!vocal
    if(k==='drums')drums=!drums
    if(k==='mashup')vocal=true
    if(k==='break'){breakAt=e.at;dropAt=-32}
    if(k==='return'){dropAt=e.at;breakAt=-32}
  }
  const x=position(b),breaking=b-breakAt<16
  return {x,bass,drums,vocal,breaking,peak:b-dropAt<12,
    blend:x>.13&&x<.87,active:breaking?'Break':bass?'Bass B':'Bass A'}
}
export function setFader(g,x,t){
  if(!g?.free||t<0||t>=g.duration||!Number.isFinite(x))return
  const b=g.beat(t),v=unit(x)
  g.manual={x:v,at:b}
  g.applyFade?.(v)
}
export function equalPower(x){
  return [Math.cos(unit(x)*Math.PI/2),Math.sin(unit(x)*Math.PI/2)]
}
// Holding two parts together and moving between opposite endpoints are
// gestures in their own right. Small scrubs don't make the room cheer.
export function manualCues(g,state,b){
  if(!g.manual||g.events.some(e=>e.at<=b&&e.at>g.manual.at&&['blend','transition','mashup'].includes(e.kind))){
    g.inBlend=null;g.faderSide=state.x>=.8?1:state.x<=.2?0:g.faderSide??0
    return []
  }
  const cues=[]
  const add=kind=>{
    if(b-(g.lastGesture??-20)<3)return
    g.lastGesture=b
    g.slots.add(Math.min(7,Math.floor(b/16)))
    g.freeActions.push({id:kind,b,quality:.85})
    cues.push({kind,at:b,strength:.87})
  }
  if(state.blend){
    g.inBlend??=b
    if(b-g.inBlend>=8){add('blend');g.inBlend=Infinity}
  }else{
    g.inBlend=null
    const side=state.x>=.87?1:0
    if((g.faderSide??0)!==side)add('transition')
    g.faderSide=side
  }
  return cues
}
