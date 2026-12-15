// Personal reactions use the original hit and the guest's own timing.
// They never consume the random stream used for dancing or change a score.
const clamp=x=>Math.max(0,Math.min(1,x))
const curve=x=>{x=clamp(x);return x*x*(3-2*x)}
const lightFloor=[0,.27,.16,.09,.65,.13,.36,.51,0]
const photoMoment=new Set(['peak','vocal','mashup','melody','return','blend','swap','transition'])
export const propBudget=n=>Math.ceil(n*.18)+1
export function floorProps(moods,layout,room,now,playing,stats){
  let screens=0,lights=0,carried=0
  if(room===8)return
  const limit=propBudget(moods.length)
  // Existing actions keep their slots so a new wave cannot cut one short.
  for(const p of moods)if(p.prop)carried++
  for(let i=0;i<moods.length;i++){
    const p=moods[i],hit=p.lastHit,key=layout[i].key
    let item=p.prop
    const pause=!playing||p.route?.away||p.echo||p.restUntil>now
    if(!pause&&!item&&carried<limit&&hit&&now-hit.at<.9&&hit!==p.seenProp&&now>=(p.nextProp||0)){
      p.seenProp=hit
      const chance=(p.poseSeed*.77+p.phase*.54+hit.at*.091)%1
      const isLight=lightFloor[room]&&((p.phase*.3183+p.elastic*.115)%1)<lightFloor[room]&&key!=='zig'
      const ready=isLight?hit.a>.55&&chance<.82:photoMoment.has(hit.kind)&&
        hit.a>.64&&chance<(key==='zig'?.96:key?.52:.18+p.social*.27)
      if(ready){
        const type=isLight?'wand':'phone'
        item=p.prop={type,side:p.hand,from:now+.09+p.timing,to:now+(isLight?3.5:4.24)+p.flair,amount:0,hit}
        p.nextProp=now+(isLight?7:14)+p.phase*1.12
        carried++
      }
    }
    if(!item)continue
    if(pause)item.to=Math.min(item.to,now+.45)
    item.amount=curve((now-item.from)/.73)*curve((item.to-now)/.7)
    if(now>=item.to){p.prop=null;carried--;continue}
    if(item.amount<.7)continue
    if(item.type==='wand')lights++
    else{
      screens++
      if(key&&(!p.film||p.film.a<item.hit.a))p.film=item.hit
    }
  }
  stats.screens=screens;stats.lights=lights
}
export function raiseHand(out,p,body,beat){
  const item=p.prop
  if(!item||item.amount<=.001)return
  const v=item.amount,k=item.side,wand=item.type==='wand'
  const sweep=Math.sin(beat*Math.PI*.5+p.phase),wave=Math.cos(beat*Math.PI+p.phase)
  const aim=k*(wand?.32+.206*sweep:.16+.033*sweep)
  const h=wand?.432+.061*wave:.327+.027*wave
  const z=wand?-.195-.044*wave:-.404
  // A guest raising a phone steadies the torso and follows the screen.
  // A baton traces the beat overhead, leaving the other arm to improvise.
  const hand=out.wrist[k>0?1:0]
  hand.x+=(aim-hand.x)*v
  hand.y+=(h-hand.y)*v
  hand.z+=(z-hand.z)*v-.1*Math.sin(v*Math.PI)
  if(!wand){
    out.roll*=1-.73*v;out.pitch+=(.014-out.pitch)*v
    out.twist+=(-k*.125-out.twist)*v
    out.headYaw+=(-k*.219-out.headYaw)*v
    out.headPitch+=(.18-out.headPitch)*v
    out.headRoll*=1-.7*v
  }else out.roll-=v*k*.08*sweep
  item.turn=wand?k*sweep*.49:k*.055+.037*wave
  item.tilt=wand?.11*wave:-.047+.037*sweep
  item.color=(Math.floor(p.phase*4)+Math.floor(beat/8))%5
}
