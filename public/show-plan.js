import {fields} from './look.js'
import {costOf} from './market.js'
export const cueNames=['Break','Groove','Peak','Accent']
export const bindings=[
  {name:'Any big move',kinds:['swap','mashup','transition','return','vocal','melody','drums']},
  {name:'Bass returns',kinds:['return']},
  {name:'Low EQ trade',kinds:['swap']},
  {name:'Stems or mashup',kinds:['vocal','melody','drums','mashup']},
  {name:'Deck change',kinds:['transition','blend']}
]
const pick=(v,choices,fallback)=>choices.includes(v)?v:fallback
const basic=[
  {mural:1,palette:0,beams:4,dimmer:65,screen:0},
  {mural:-1,palette:-1,beams:-1,dimmer:85,screen:0},
  {mural:0,palette:0,beams:0,dimmer:105,screen:0},
  {mural:1,palette:1,beams:0,dimmer:105,screen:0}
]
export const visualSlots=['mural','palette','beams']
export function cleanPlan(s,value={}){
  const cues=basic.map((sample,j)=>{
    const raw=value?.cues?.[j]||{},out={...sample}
    for(const k of visualSlots){
      const i=raw[k]
      if(i===-1||Number.isInteger(i)&&i>=0&&i<fields.stage[k][1].length&&!costOf(s,'stage',k,i))out[k]=i
    }
    out.screen=pick(raw.screen,[0,40,70,100],0)
    out.dimmer=pick(raw.dimmer,[45,65,85,105],sample.dimmer)
    return out
  })
  return {enabled:value?.enabled===true,grid:pick(value?.grid,[1,4,8,16],4),
    trigger:bindings[value?.trigger]&&Number.isInteger(value?.trigger)?value.trigger:0,cues}
}
export const readPlans=(s,value)=>Array.from({length:8},(_,i)=>cleanPlan(s,value?.[i]))
export function applyCue(base,entry){
  const result={...base,screen:0,dimmer:100}
  if(entry)for(const k of [...visualSlots,'screen','dimmer'])if(entry[k]>=0)result[k]=entry[k]
  return result
}
export class ShowPlan {
  constructor(){this.set(null)}
  set(plan){
    this.plan=plan;this.manual=-1;this.preview=-1;this.reset()
  }
  reset(){
    this.active=-1;this.energy=null;this.began=-1e3;this.last=-1e3
    this.next=-1;this.request=-1;this.hold=-1;this.accent=-1e3;this.band=1
  }
  fire(id){
    if(!this.plan||![-1,0,1,2,3].includes(id))return false
    this.manual=id;this.request=-1;this.hold=-1;this.next=-1
    return true
  }
  step(beat,e,dt,events=[],soft=false){
    const p=this.plan
    if(!p)return -1
    if(this.preview>=0)return this.preview
    if(beat<this.last-.65||beat>this.last+16)this.reset()
    this.last=beat
    this.energy=this.energy==null?e:this.energy+(e-this.energy)*(1-Math.exp(-dt/.62))
    const q=this.energy
    this.band=q<(this.band===0?.405:.315)?0:q>(this.band===2?.614:.722)?2:1
    if(this.manual<0&&!p.enabled){this.active=-1;this.request=-1;return -1}
    const grid=soft?Math.max(p.grid,8):p.grid
    const trigger=this.manual<0&&!soft&&beat-this.accent>=8&&events.some(f=>bindings[p.trigger].kinds.includes(f.kind))
    if(trigger){this.accent=beat;this.request=3;this.next=Math.ceil(beat-.0001)}
    if(this.request>=0&&beat>=this.next-.0001){
      this.active=this.request;this.began=beat;this.hold=this.active===3?beat+4:-1
      this.request=-1
    }
    const goal=this.manual>=0?this.manual:this.band
    if(this.active<0){this.active=goal;this.began=beat}
    if(this.request===3||this.manual<0&&this.hold>beat)return this.active
    if(this.manual<0&&this.active===3&&this.hold>=0){
      this.active=goal;this.began=beat;this.hold=this.request=-1
      return this.active
    }
    if(goal===this.active){this.request=-1;return this.active}
    if(this.request!==goal){
      this.request=goal
      const first=Math.max(this.began+(this.manual>=0?0:soft?8:3.75),beat-.0001)
      this.next=Math.ceil(first/grid)*grid
      if(this.next<=beat+.0001){this.active=goal;this.began=beat;this.request=-1}
    }
    return this.active
  }
}
