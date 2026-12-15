// Original guest mixes. These beat numbers also define the exported WAV cue sheet.
export const acts={
  ren:{name:'Ren Vale',tag:'RV124',style:'Melodic house',bpm:124,key:'C minor',code:'5A',color:'#ff8a69',
    intro:'I’ll hold the lows. Let your chords settle before you trade the bass.',
    tracks:['Parallel Lines','Cold Signal','Night Ferry'],story:'Long chords, a syncopated lead and a rolling low end.'},
  zig:{name:'Zig',tag:'ZG118',style:'Disco house',bpm:118,key:'A minor',code:'8A',color:'#fb8acc',
    intro:'My last record has a little swing. Catch the claps and let your hats sit on top.',
    tracks:['Velvet Juice','Window Seat','Mango Radio'],story:'Muted guitar, octave bass and a chopped vocal hook.'},
  vinyl:{name:'Bea',tag:'BE128',style:'Garage house',bpm:128,key:'F minor',code:'4A',color:'#84ede4',
    intro:'I’m leaving a pocket after the last organ line. Bring your track in there.',
    tracks:['Slipmat','Late Arrival','Glass Arcade'],story:'Swung shakers, organ stabs and a two-step break.'}
}
export const starts=[0,48,96],handover=112,totalBeats=224,loopIn=192,loopOut=224
export const labelFor=(key,short=false)=>'NS'+acts[key].tag+' '+(short?'OUT':'FULL')
export const mixName=(key,short=false)=>labelFor(key,short)+' - '+acts[key].name+' - '+(short?acts[key].tracks[2]:'Guest mix')+' - '+acts[key].bpm+' BPM '+acts[key].code+'.wav'
export const timelineAt=b=>b>=96?2:b>=48?1:0
export const printedBeats=short=>short?totalBeats-starts[2]:totalBeats
export function partnerCode(title=''){
  const s=String(title).toUpperCase().replace(/[^A-Z0-9]/g,'')
  for(const key of Object.keys(acts)){
    const code='NS'+acts[key].tag
    for(const suffix of ['OUT','FULL'])if(s.includes(code+suffix))return {key,short:suffix==='OUT'}
  }
}
export const catalog=[
  {name:'Orbit house',bpm:120,swing:.018,cover:['#fb7ad9','#4748a9'],style:'House',id:'orbit',fee:0},
  {name:'Mirror disco',bpm:112,swing:.023,cover:['#84fde3','#1b4958'],style:'Disco',id:'mirrorlp',fee:75},
  {name:'Night breaks',bpm:168,swing:.006,cover:['#ff684a','#742864'],style:'Breakbeat',id:'breakslp',fee:75},
  {name:'After-hours hip-hop',bpm:94,swing:.027,cover:['#ffe58e','#5c3e64'],style:'Hip-hop',id:'hiplp',fee:75},
  {name:'Polaris',bpm:124,swing:.011,cover:['#95c7ff','#322479'],style:'Melodic house',id:'polaris',fee:115},
  {name:'Papaya Club',bpm:118,swing:.022,cover:['#ffc942','#dc3761'],style:'Disco funk',id:'papaya',fee:105},
  {name:'Crystal Garage',bpm:128,swing:.033,cover:['#c6fd49','#237878'],style:'Garage',id:'crystal',fee:135},
  {name:'Low Tide',bpm:108,swing:.027,cover:['#fb9a69','#256791'],style:'Sunset dub',id:'tide',fee:90}
]
