// Recurring cast. The same clothes and gestures show up at different venues.
export const regulars={
zig:{name:'Zig',role:'Friend',taste:6,hair:7,dye:7,skin:2,shirt:20,trim:10,pants:1,build:2,outfit:1,ears:1,accessory:0,hat:0,beard:0},
  ren:{name:'Ren Vale',role:'Rival DJ',taste:3,hair:6,dye:0,skin:5,shirt:0,trim:22,pants:4,build:5,outfit:3,ears:3,accessory:1,hat:0,beard:2},
  ara:{name:'Ara',role:'Visual artist',taste:7,hair:2,dye:6,skin:0,shirt:17,trim:7,pants:1,build:0,outfit:4,ears:4,accessory:4,hat:0,beard:0},
  vinyl:{name:'Bea',role:'Record buyer',taste:1,hair:3,dye:3,skin:3,shirt:21,trim:20,pants:0,build:3,outfit:7,ears:2,accessory:2,hat:0,beard:0},
  mila:{name:'Mila',role:'Regular',taste:0,hair:4,dye:0,skin:3,shirt:21,trim:20,pants:1,build:0,outfit:4,ears:1,accessory:4,hat:0,beard:0},
  nate:{name:'Nate',role:'Regular',taste:2,hair:0,dye:0,skin:1,shirt:20,trim:16,pants:4,build:1,outfit:3,ears:3,accessory:0,hat:1,beard:1},
  solis:{name:'Solis',role:'Regular',taste:4,hair:5,dye:4,skin:4,shirt:13,trim:22,pants:2,build:7,outfit:2,ears:3,accessory:1,hat:0,beard:4},
  ellis:{name:'Ellis',role:'Regular',taste:5,hair:1,dye:8,skin:6,shirt:23,trim:10,pants:1,build:4,outfit:6,ears:1,accessory:4,hat:0,beard:0}
}
export const dances={boxRock:'Box rock',heelDig:'Heel dig',triple:'Triple step',offbeat:'Offbeat kick',fans:'Fan hands',swivel:'Knee swivel',hitStop:'Hit and hold',lace:'Hook behind',liquid:'Liquid hands',strut:'Disco strut',backStep:'Back step',upRock:'Double bounce',charleston:'Charleston',pony:'Pony step',glide:'Side glide',tut:'Tutting',bassDip:'Bass dip',runner:'Running man',salsa:'Salsa rock',vStep:'V-step',funk:'Funk groove',disco:'Disco point',vogue:'Vogue hands',wave:'Body wave',pivot:'Heel pivot',shoulders:'Shoulder groove',heelToe:'Heel and toe',crossStep:'Cross step',kickStep:'Kick step',twoStep:'Two-step',sway:'Slow sway',rock:'Rock step',shuffle:'Shuffle',skate:'Skate',roll:'Body roll',stomp:'Stomp',bounce:'Bounce',jack:'House jack'}
export const gestureName={wheel:'Circling both hands',pull:'Pulling the bass',salute:'Saluting the DJ',snap:'Finger snaps',wind:'Rolling forearms',heart:'Heart hands',float:'Hands floating',jump:'Jumping',clap:'Clapping',point:'Pointing to the booth',sing:'Singing along',wave:'Waving overhead',trace:'Following the melody',punch:'Pumping a fist'}
const first=['Tasha','Luka','Taylor','Kai','Zora','Paz','Ezra','Mikael','Hana','Sage','Vin','Lola','Robin','Sasha','Isla','Devon','Inez','Pia','Em','Rory','Luna','Drew']
export function castFloor(layout,room,guests=[],performer='',locals=['nate','mila','ellis','solis']){
  const row=layout.filter(v=>v.row===0)
  const valid=k=>Object.hasOwn(regulars,k)&&k!==performer
  const booked=new Set(guests.filter(valid))
  const names=[...new Set([...booked,...locals.filter(valid)])]
  const center=(a,b)=>Math.abs(a.x)-Math.abs(b.x)
  const front=[...row].sort(center)
  // Small bars can have more promises than seats by the rail. Keep the
  // announced friends up front and seat other invited guests just behind them.
  if(booked.size>row.length){
    const overflow=layout.filter(v=>v.row===1).sort(center).slice(0,booked.size-row.length)
    front.push(...overflow);row.push(...overflow)
  }
  for(let i=0;i<front.length;i++){
    const key=names[i],p=front[i]
    p.name=first[(i+room*3)%first.length];p.role='Guest'
    if(key){
      p.key=key;p.name=regulars[key].name;p.role=regulars[key].role;p.tasteId=regulars[key].taste
    }
  }
  for(const [i,p] of layout.entries())if(p.row===1&&!p.key)p.name=first[(i+room*3)%first.length]
  return row.map(p=>layout.indexOf(p))
}
// Return a snapshot from the actual dancer state, including delayed actions.
export function describe(where,guest,t,scale){
  const activity=guest.prop?.amount>.65?(guest.prop.type==='wand'?'Waving a light stick':'Holding up a phone'):guest.echo?(guest.echo.leader?'Leading a friend':'Following a friend'):guest.restUntil>t?'Catching a breath':guest.reaction>.31?gestureName[guest.gesture]:
    guest.a<.15?'Listening':guest.a<.28?'Nodding along':dances[guest.style]
  const f=guest.pocket
  const accents=f?[f.bend*1.9,f.reach*1.62,f.pop*2]:[0,0,0]
  return {accents,name:where.name,role:where.role,x:where.x,z:where.z,angle:where.angle,height:scale,activity,
    recognition:guest.recognized&&t-guest.recognizedAt<6?guest.recognized.copy:null,favorites:guest.taste.favorites,kind:guest.lastHit&&t-guest.lastHit.at<4?guest.lastHit.kind:null,
    taste:guest.taste.name,energy:Math.round(guest.a*100),ideal:guest.ideal,half:guest.half}
}
