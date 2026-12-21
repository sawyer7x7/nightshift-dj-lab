// Everything in the dressing room and apartment has a visible representation.
// Values stored in a save are indices into these ordered catalogs.
export const paint=[
  ['Midnight',0x1b1a30],['Ivory',0xf1e3c4],['Poppy',0xe03555],['Mango',0xf98335],['Honey',0xf8c342],
  ['Lime',0xb9ed45],['Lagoon',0x24d8b4],['Sky',0x49bef9],['Indigo',0x4c43b8],['Orchid',0xaa78f6],
  ['Candy',0xff76be],['Mulberry',0x912761],['Moss',0x41785b],['Denim',0x354569],['Cocoa',0x683e38],['Silver',0x9ca1ae],
  ['Tar',0x29282c],['Faded black',0x454349],['Washed blue',0x687e8e],['Army olive',0x646342],
  ['Oxblood',0x72373e],['Canvas',0xc4b398],['Rail rust',0x99553b],['Patina',0x3a6461]
]
export const skins=[['Espresso',0x563025],['Sienna',0x7f462f],['Bronze',0xa8603d],['Caramel',0xbc8051],['Honey',0xd9976b],['Olive',0xe3ae77],['Peach',0xf3b998],['Sand',0xffd8b5]]
export const dyes=[['Jet',0x191521],['Chestnut',0x4e2d29],['Mahogany',0x853627],['Copper',0xd45f39],['Sunset',0xf1bb67],['Ice',0xe4d9c7],['Bubblegum',0xf95da8],['Seaglass',0x36caa9],['Grape',0x7445ab],['Slate',0x746879]]
export const liners=[['None',0x282435],['Cocoa',0x663728],['Solar gold',0xffbb38],['Sea foam',0x51efc6],['Electric blue',0x4989fe],['Hot pink',0xff4595],['Deep plum',0x9447b6],['Starlight',0xf9e8ff]]
export const lips=[['Natural',0xd39482],['Rose gloss',0xc9566c],['Fire red',0xcb1636],['Peach',0xef855f],['Berry jam',0x8b1746],['Coffee',0x783634],['Violet',0x982da4],['Ink',0x312033]]
export const palettes=[
  ['Prism',[0x3eeaff,0xff459d,0xffcf44,0x9c6bff,0x45ffaf]],['Heatwave',[0xff7134,0xff387d,0xffea98,0xaf304f,0xff9952]],
  ['Polar',[0x58f5e8,0x5d80ff,0xefedff,0xaebaff,0x45ccff]],['Acid house',[0xe8ff3e,0x26f18e,0xd5ffc5,0x5ae5a4,0x74f235]],
  ['Orchid',[0xc487ff,0xff509d,0xffeba4,0x6745f2,0xff9fe4]],['Disco chrome',[0xf6fbff,0xa4bad3,0xfff5d2,0xb2e8ff,0xe9f7fe]],
  ['Sunset surf',[0xffbb58,0x34f7b4,0xff6179,0xffe8a5,0x479fed]]
]
const list=x=>x.map(v=>Array.isArray(v)?v[0]:v)
export const fields={
  artist:{
    build:['Build',['Lean','Broad','Curved','Full','Compact','Athletic','Tall','Stocky']],
    height:['Height',['5′1″','5′4″','5′7″','5′10″','6′1″','6′4″']],
    face:['Face shape',['Oval','Angular','Round','Heart','Long']],
    skin:['Skin tone',list(skins),skins],
    eyes:['Eyes',['Almond','Round','Hooded','Upturned','Downturned','Wide set']],
    brows:['Brows',['Soft','Straight','Full','Arched','Tapered']],
    nose:['Nose',['Classic','Rounded','Narrow','Broad','Button']],
    iris:['Eye color',['Cocoa','Ocean','Silver','Fern','Violet','Amber']],
    detail:['Skin detail',['Clear','Freckles','Beauty mark','Dimples','Brow slit']],
    art:['Face paint',['Bare','Twin stripes','Prism trail','Glitter stars','Comet','Crystal tears','Solar liner']],
    liner:['Eye liner',list(liners),liners],lip:['Lip tint',list(lips),lips],
    piercing:['Piercings',['None','Silver stud','Nose ring','Septum','Brow bar','Lip hoops']],
    hair:['Hair',['Fade','High bun','Bob','Afro','Long waves','Twists','Quiff','Twin buns','Buzz','Locs','Bald','High pony','Side part','Coils','Mohawk','Braided tails','Wolf cut','Curtains','Butterfly clips','Sculpted waves','Space braids','Cloud puffs','Crown braid','Side sweep','Feathered shag']],
    dye:['Hair color',list(dyes),dyes],
    beard:['Facial hair',['Clean','Stubble','Mustache','Full beard','Goatee']],
    accessory:['Eyewear',['None','Club shades','Wire frames','Mirrored visor','Round tinted','Star lenses','Wraparound','Monocle','Heart shades','Cat-eye frames','Cycling lenses']],
    hat:['Headwear',['None','Ball cap','Bucket hat','Knit beanie','Sport band','Snapback','Sun visor','Beret','Twin stars','Wide brim','Bandana','Fisherman cap','Orbital halo']],
    ears:['Jewelry',['None','Hoops','Studs','Necklace','Hoops + chain','Disco drops','Studio chain','Pearl set']],
    phones:['Headphones',['On ears','One ear','Off']],
    outfit:['Outfit',['Crew tee','Track jacket','Tank','Varsity','Overshirt','Hoodie','Crop tee','Racing jersey','Flight suit','Sunset knit','Ringer tee','Utility vest','Bolero','Orbit puffer','One-shoulder wrap','Court jersey','Sailor jacket']],
    fabric:['Fabric print',['Solid','Pinstripe','Checker','Solar waves','Afterglow','Star map','Disco tile','Tie-dye','Prism ribbons','Flannel','Stonewash','Work jacket']],
    shirt:['Main color',list(paint),paint],trim:['Accent',list(paint),paint],
    pants:['Bottoms',['Jeans','Wide leg','Shorts','Skirt','Joggers','Cargo','Disco flares','Cuffed chinos','Pleated skirt','Parachutes','Moto pants','Court shorts']],
    trouser:['Fabric',list(paint),paint],shoe:['Sneakers',list(paint),paint],
    shoeType:['Footwear',['Low top','High top','Platforms','Runners','Court boot','Wing tops','Stripe trainers']],
    wrist:['Wristwear',['Bare','Sweatbands','Chronograph','Studded cuff','Glow bands']],
    logo:['Patch',['Plain','Two bars','Sun','Lightning','Crossfade','Heart']],
    performance:['Booth moves',['Smooth','Hands up','Deep focus','Shuffle','Salsa','Hand waves','Disco','Heel-toe']]
  },
  stage:{
    palette:['Lighting',list(palettes),palettes.map(([n,v])=>[n,v[0]])],
    mural:['LED program',['Cosmic tour','Saturn drift','Liquid vinyl','Solar tunnel','City nights','Disco bloom','Rainbow run','Star jelly','Gem reactor']],
    frame:['Stage frame',['Classic truss','Rainbow arch','Light fins','Twin planets','Disco flowers']],
    beams:['Lights',['Crossfade','Fan array','Orbit','Straight up','Soft wash']],
    booth:['Booth front',['Star screen','Marquee','Equalizer','Checker tile']],
    banner:['Artist sign',['Booth name','Tour header','Both signs','Unbranded']],
    font:['Lettering',['Speed italic','Arcade mono','Serif soul','Heavy sans']],
    mark:['Emblem',['Vinyl','Star','Lightning','Half moon','Heart']],
    vibe:['Vibe',['Groovy','After hours','Festival','Dreamy','Industrial']],
    motion:['Motion',['Smooth','Lively','Gentle']],
    floor:['Floor lights',['Disco dots','Wave lines','Orbit rings','None']]
  },
  home:{
    walls:['Walls',list(paint),paint],linen:['Bedding',list(paint),paint],accent:['Lighting',list(paint),paint],
    wood:['Floor',['Oak','Walnut','Concrete','Checkerboard','Plum carpet']],
    rug:['Rug',['Vinyl','Sunburst','Checker','Stripes','None']],
    view:['Window',['City at night','Sunset bay','Moon garden','Cosmic ocean']],
    posters:['Wall art',['Tour flyers','Planets','Gold records','Geometric prints','Bare walls']],
    shelf:['Collection',['Crates','Synths','Plants','Trophies']],
    layout:['Layout',['Bed left','Bed right','Studio island']],
    companion:['Roommate',['Ginger cat','Black cat','White cat','No cat']],
    console:['Desk',['Trestle','Smoked glass','Road case','Rainbow rails','Walnut console']],
    seat:['Seating',['Bed','Daybed','Velvet sofa','Studio couch','Modular chaise']],
    lamp:['Lamp',['Reading lamp','Opal globe','Lava lamp','Paper lantern','Ring lamp','Moon lamp']],
    plant:['Greenery',['None','Cactus','Palm','Monstera','Hanging garden','Bonsai']],
    sign:['Wall neon',['None','Moonrise','Orbit','Daisy','Lightning','Heart','Equalizer']],
    overhead:['Ceiling',['Bare','Origami stars','Paper moons','Cloud cluster','Hanging rings']],
    curtains:['Window trim',['None','Blinds','Velvet drapes','Beads','Light bars']],
    plush:['Collectible',['None','Star cushion','Toy rocket','Pocket robot','Plush bear','Tiny UFO']],
    sidecar:['Side table',['None','Magazine stack','Tea service','Fish tank','Vinyl player','Mini synth']],
    corner:['Studio extra',['None','Guitar','Arcade cabinet','Reel-to-reel','Vending machine','Console stack']],
    display:['Record wall',['Off','Three sleeves','Gold frames','Now playing','Record shop']],
    lights:['String lights',['Rainbow','Warm','Cool','Off']]
  }
}
export const defaults={
  artist:{build:5,height:3,face:1,skin:4,eyes:0,brows:0,nose:0,iris:1,detail:0,art:0,liner:0,lip:0,piercing:0,hair:6,dye:0,beard:1,accessory:1,hat:0,ears:3,phones:0,outfit:1,shirt:0,trim:5,fabric:0,pants:4,trouser:13,shoe:1,shoeType:0,wrist:0,logo:0,performance:0},
  stage:{palette:0,mural:0,frame:0,beams:0,booth:0,banner:0,font:0,mark:0,vibe:0,motion:0,floor:0},
  home:{walls:13,linen:8,accent:10,wood:1,rug:0,view:0,posters:0,shelf:0,layout:0,companion:0,lights:0,console:0,seat:0,lamp:0,plant:0,sign:0,overhead:0,curtains:0,plush:0,sidecar:0,corner:0,display:0}
}
export const categoryNames={artist:'Artist',stage:'Stage & vibe',home:'Home'}
export function normalizeLook(input){
  const out={}
  for(const [key,group] of Object.entries(fields)){
    out[key]={}
    for(const [id,[,choices]] of Object.entries(group)){
      const n=input?.[key]?.[id]
      out[key][id]=Number.isInteger(n)&&n>=0&&n<choices.length?n:defaults[key][id]
    }
  }
  return out
}
export const hex=n=>'#'+n.toString(16).padStart(6,'0')
export const color=i=>paint[i][1]
export function identity(s){
  return String(s??'').normalize('NFC').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu,'').replace(/\s+/g,' ').trim().slice(0,24).trim()||'DJ SOY'
}
export function styleFont(index,size){
  return ['italic 1000 '+size+'px "Arial Black", Arial, sans-serif','bold '+size+'px Consolas, monospace',
    'italic bold '+size+'px Georgia, serif','1000 '+size+'px "Arial Black", Arial, sans-serif'][index]
}
// Apply a coordinated style to just the open panel. Clothes have no effect
// on a player's name, body, face, complexion or hair.
export const collections=[
  ['Rainbow orbit',
    {outfit:1,shirt:0,trim:5,pants:4,trouser:13,shoe:1,accessory:1,hat:0,ears:3,phones:0},
    {...defaults.stage,banner:2,frame:1},
    {...defaults.home}],
  ['Sunset soul',
    {outfit:4,shirt:3,trim:1,pants:1,trouser:14,shoe:4,accessory:4,hat:0,ears:4,phones:1},
    {palette:6,mural:5,frame:4,beams:1,booth:1,banner:1,font:2,mark:4,vibe:0,motion:0,floor:0},
    {walls:14,linen:3,accent:4,wood:0,rug:1,view:1,posters:2,shelf:2,layout:1,lights:1}],
  ['Deep space',
    {outfit:5,shirt:8,trim:6,pants:4,trouser:0,shoe:15,accessory:3,hat:0,ears:2,phones:0},
    {palette:2,mural:1,frame:3,beams:2,booth:0,banner:0,font:3,mark:3,vibe:3,motion:2,floor:2},
    {walls:8,linen:0,accent:6,wood:4,rug:0,view:3,posters:1,shelf:1,layout:2,lights:2}],
  ['Acid warehouse',
    {outfit:7,shirt:5,trim:0,pants:2,trouser:0,shoe:5,accessory:1,hat:2,ears:3,phones:1},
    {palette:3,mural:3,frame:2,beams:3,booth:2,banner:2,font:1,mark:2,vibe:4,motion:1,floor:1},
    {walls:0,linen:5,accent:5,wood:2,rug:3,view:0,posters:3,shelf:1,layout:2,lights:3}],
  ['Chrome disco',
    {outfit:3,shirt:15,trim:0,pants:1,trouser:1,shoe:0,accessory:4,hat:0,ears:4,phones:2},
    {palette:5,mural:2,frame:1,beams:1,booth:3,banner:1,font:2,mark:0,vibe:1,motion:0,floor:0},
    {walls:0,linen:1,accent:10,wood:3,rug:0,view:0,posters:2,shelf:0,layout:1,lights:2}],
  ['Neon garden',
    {outfit:6,shirt:11,trim:10,pants:3,trouser:8,shoe:10,accessory:0,hat:4,ears:1,phones:1},
    {palette:4,mural:5,frame:4,beams:4,booth:1,banner:2,font:0,mark:1,vibe:3,motion:2,floor:2},
    {walls:12,linen:9,accent:10,wood:1,rug:1,view:2,posters:1,shelf:2,layout:0,lights:0}],
  ['First light · starter',
    {outfit:0,shirt:1,trim:5,fabric:1,pants:0,trouser:0,shoe:0,accessory:0,hat:1,ears:0,phones:2,liner:1,lip:1,wrist:1,logo:1,shoeType:0},
    {...defaults.stage,palette:1,mural:1,beams:4,font:1},
    {...defaults.home,walls:0,linen:1,accent:5,wood:0,layout:1,lamp:1,plant:1,plush:1,display:1}],
  ['Prism parade',
    {outfit:12,shirt:8,trim:5,fabric:8,pants:6,trouser:0,shoe:1,accessory:0,hat:8,ears:5,phones:1,liner:4,lip:4,wrist:4,logo:0,shoeType:2},
    {palette:0,mural:6,frame:1,beams:1,booth:0,banner:2,font:0,mark:1,vibe:2,motion:1,floor:2},
    {walls:8,linen:1,accent:10,wood:4,rug:1,view:3,posters:1,shelf:2,layout:2,lights:0,console:3,seat:2,lamp:5,plant:4,sign:2,overhead:1,curtains:3,plush:5,corner:1,sidecar:3,display:3}],
  ['Midnight diner',
    {outfit:10,shirt:2,trim:1,fabric:2,pants:7,trouser:13,shoe:0,accessory:2,hat:0,ears:2,phones:0,liner:7,lip:2,wrist:2,logo:2,shoeType:4},
    {palette:6,mural:4,frame:2,beams:4,booth:3,banner:1,font:3,mark:4,vibe:1,motion:0,floor:0},
    {walls:6,linen:2,accent:1,wood:3,rug:4,view:0,posters:0,shelf:0,layout:1,lights:1,console:1,seat:1,lamp:2,plant:1,sign:5,overhead:4,curtains:1,plush:4,corner:4,sidecar:4,display:4}],
  ['Moon patrol',
    {outfit:13,shirt:13,trim:7,fabric:5,pants:9,trouser:13,shoe:1,accessory:10,hat:11,ears:6,phones:1,wrist:4,logo:1,shoeType:5},
    {palette:2,mural:3,frame:2,booth:1,banner:1,font:1,mark:1,beams:4,vibe:1,floor:2},
    {walls:5,linen:1,accent:7,wood:4,rug:3,view:2,posters:1,shelf:2,layout:1,lights:2,console:1,seat:1,lamp:5,sign:2,overhead:1,curtains:3,plush:4,corner:3}],
  ['Peach club',
    {outfit:14,shirt:2,trim:10,fabric:4,pants:8,trouser:11,shoe:1,accessory:8,hat:12,ears:5,phones:2,wrist:1,logo:5,shoeType:2},
    {palette:1,mural:6,frame:1,beams:1,booth:0,banner:2,font:0,mark:2,vibe:2,motion:1,floor:2},
    {walls:6,linen:2,accent:10,wood:3,rug:4,view:1,posters:1,shelf:2,layout:1,lights:1,console:2,seat:1,lamp:4,plant:1,sign:5,overhead:3,curtains:1,plush:2,corner:4}],
  ['Courtside',
    {outfit:15,shirt:4,trim:1,fabric:1,pants:11,trouser:4,shoe:1,accessory:9,hat:10,ears:2,phones:0,wrist:1,logo:1,shoeType:6},
    {palette:4,mural:1,frame:1,beams:2,booth:1,banner:0,font:2,mark:3,vibe:1,motion:0,floor:1},
    {walls:2,linen:1,accent:4,wood:2,rug:3,view:2,shelf:1,layout:2,lights:0,console:1,seat:2,lamp:1,plant:2,sign:2,curtains:2,plush:3,corner:2}]
]
export function applyCollection(look,tab,index){
  const part={artist:1,stage:2,home:3}[tab]
  const item=collections[index]?.[part]
  if(!item)return false
  const roommate=look.home.companion
  if(tab==='artist')look.artist.fabric=0
  Object.assign(look[tab],item)
  look.home.companion=roommate
  return true
}
