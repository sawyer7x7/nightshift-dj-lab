// VirtualDJ reports control positions, not the presence of a voice or a clean
// stem separation in the audio. Require fresh readouts across two polls.
export const components=[
  ['stemVoice','Vocal','vocal'],['stemInstru','Instrument','melody'],
  ['stemKick','Kick','drums'],['stemHats','Hi-hat','drums'],['stemBass','Bass','melody']
]
export const partKeys=components.map(c=>c[0])
// Instrumental desktop tracks put the soloist on the fourth pad. Retain
// the five meter slots on tape without inferring vocals from that pad.
const withSolo=[['stemVoice','Solo','melody'],...components.slice(1)]
const lanes=deck=>deck.instrumental?withSolo:components
export function partsSummary(deck){
  if(deck.stemReady===false)return 'Stems not ready at this position'
  if(deck.stemReady!==true)return 'Waiting for stem status'
  const marks=lanes(deck).map(([key,part])=>part+' '+(deck.parts?.[key]?Math.round(deck.parts[key].value*100)+'%':'–'))
  return 'Stem controls  ·  '+marks.join('  /  ')
}
export class StemWatch {
  constructor(){this.active=new Map()}
  clear(){this.active.clear()}
  sample(t,decks){
    const changes=[]
    for(const id of this.active.keys())if(!decks.some(d=>d.id===id&&d.stemReady&&d.parts))this.active.delete(id)
    for(const d of decks){
      if(!d.stemReady||!d.parts)continue
      let record=this.active.get(d.id)
      const identity=d.get_title
      if(!record||record.song&&identity&&record.song!==identity||t-record.at>.8){
        record={values:{},song:identity,last:-1};this.active.set(d.id,record)
      }
      record.at=t
      if(identity)record.song=identity
      let change=null
      for(const [key,name,kind] of lanes(d)){
        const reading=d.parts[key]
        if(!reading){delete record.values[key];continue}
        const {value,at}=reading
        let x=record.values[key]
        if(!x||at-x.seen>.61||at<x.seen){
          record.values[key]={base:value,seen:at,dir:0}
          continue
        }
        if(at===x.seen)continue
        x.seen=at
        const delta=value-x.base
        if(Math.abs(delta)<.29){x.dir=0;continue}
        const direction=Math.sign(delta)
        if(x.dir!==direction){x.dir=direction;x.first=at;continue}
        if(at-x.first<.06)continue
        if(t-record.last>.42&&(!change||Math.abs(delta)>Math.abs(change.delta))){
          change={t,deck:d.id,kind,label:name+' stem',via:'osc',from:x.base,to:value,delta}
        }
        x.base=value;x.dir=0
      }
      if(change){record.last=t;changes.push(change)}
    }
    return changes
  }
}
