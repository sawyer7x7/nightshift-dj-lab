// DDJ-FLX10 MIDI message list (deck, pads, effect section). Channel numbers
// are one-based. A bank is a physical address. VirtualDJ can repurpose pads,
// split banks and change pages, so never assert the resulting effect by name.
const deckButtons=new Map([
  [0x10,['Loop in','loop']],[0x11,['Loop out','loop']],[0x12,['Loop half','loop']],
  [0x13,['Loop double','loop']],[0x14,['4 beat loop','loop']],[0x50,['Loop switch','loop']],
  [0x5e,['Jump back','jump']],[0x5f,['Jump forward','jump']],
  [0x61,['Shift jump back','jump']],[0x62,['Shift jump forward','jump']],
  [0x58,['Sync','sync']]
])
const pads=[
  ['Hot cue pad','cue'],['Pad FX','fx'],['Jump pad','jump'],['Sampler pad','pad'],
  ['Key pad','pad'],['Roll pad','roll'],['Loop pad','loop'],['Slice pad','pad']
]
const press=(deck,label,action,pad)=>({deck,label,action,type:'button',value:1,...(pad?{pad}:{})})
export class PerformanceKeys{
  constructor(){this.target=null}
  read(ch,k){
    if(ch<=4&&deckButtons.has(k))return press(ch,...deckButtons.get(k))
    if(ch===5){
      if(k>=0x10&&k<=0x16){
        // Do not assume an assignment before the selector reports it.
        this.target=k<0x14?k-0x0f:k===0x14?0:null
      }else if(k===0x47&&this.target!=null)return press(this.target,'Beat FX','fx')
      return
    }
    if(ch<8||ch>14||ch%2!==0)return // shifted pads may erase a cue
    const bank=k>>4,slot=k&15
    if(!pads[bank])return
    return press((ch-6)/2,...pads[bank],slot+1)
  }
}
export const padLabels=[...new Set([...deckButtons.values(),...pads].map(([label])=>label)),'Beat FX']
