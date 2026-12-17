import {contributor} from './city-listening.js'
import {keepsake} from './street-friends.js'

// Four 4-bar phrases at 120 BPM. Choices schedule layers for the next
// phrase only, so a last-second button press can't move a playing downbeat.
const bit=key=>1<<contributor[key].lane
const kick=bit('ren'),clap=bit('solis'),hat=bit('vinyl'),low=bit('nate')
const keys=bit('mila'),voice=bit('zig'),guitar=bit('ellis'),air=bit('ara')
const drums=kick|clap|hat,groove=drums|low,band=groove|keys|guitar
const call=(line,left,a,right,b)=>({line,options:[[left,a],[right,b]]})

// Each host brings a different arrangement of the eight original loops.
// The warm-up follows the story ending. The three calls are always optional.
const invitations={
  zig:{
    intro:[drums|guitar,drums|air],
    cues:[
      call('I’ve got the camera. What brings the hands up?','Bring in the bass',groove|voice,'Lead with the keys',drums|keys|air),
      call('Give me a close-up.','Cut to the vocal',voice|air|clap,'Ride the drums',drums|guitar),
      call('One frame left.','Full band',band|voice,'Soft landing',keys|air|voice)
    ],
    finish:['You got the whole block jumping. I nearly dropped the camera.','I caught the two of us in the window, singing the last line.']
  },
  vinyl:{
    intro:[hat|guitar|air,keys|kick|clap],
    cues:[
      call('June’s here. Which side first?','Hats and bass',groove|guitar,'Hats and keys',drums|keys),
      call('Her sister’s trying to sing along.','Isolate the hook',voice|air,'Keep the shuffle',hat|keys|voice|clap),
      call('One for the café?','Drop the bass back',groove|voice|keys,'Let June sing',voice|keys|hat)
    ],
    finish:['The café just emptied onto the pavement. Even the cook came out.','June and her sister just sang the whole thing. Both parts.']
  },
  ren:{
    intro:[air|guitar|clap,air|hat|keys],
    cues:[
      call('The red light’s on. You’re up.','Four on the floor',groove|keys,'Keep it weightless',hat|keys|voice|air),
      call('Time for a station break.','Kick under the voice',kick|voice|air,'Keys under the voice',keys|voice),
      call('The night bus is listening.','Drive it home',band,'Fade to the skyline',keys|air|guitar)
    ],
    finish:['Mum just texted. “Turn it up.” That’s a first.','The driver asked if you’re on air again next week.']
  },
  nate:{
    intro:[kick|clap|guitar,drums|keys],
    cues:[
      call('How much can that little speaker take?','Solo the low end',kick|low,'Keep the mids',groove|guitar),
      call('Give that speaker a breather.','Take out the kick',air|guitar|hat|low,'Take out the bass',drums|keys|voice),
      call('Bring the weight back.','Bass and keys',groove|keys,'Drums and bass only',groove)
    ],
    finish:['That chord bounced off the bridge twice. My brother’s still counting.','The whole speaker slid six inches. I measured.']
  },
  mila:{
    intro:[keys|hat|air,guitar|kick|air],
    cues:[
      call('First stop. Who gets on?','Keys over bass',groove|keys,'Guitar over keys',guitar|keys|drums),
      call('The bus is turning the corner.','Take the drums out',keys|air|voice,'Hold the pulse',kick|keys|clap),
      call('Almost at my stop.','Everyone in',band|voice,'Leave the keys',keys|air)
    ],
    finish:['A whole queue of people dancing. I know what I’m drawing tomorrow.','I missed my stop trying to sketch your hands.']
  },
  ellis:{
    intro:[guitar|clap|hat,guitar|air|keys],
    cues:[
      call('Our new friend is by the door.','Start a guitar groove',guitar|groove,'Let the hook in',guitar|voice|drums),
      call('They’re teaching me the shuffle.','Give them space',hat|guitar|clap,'Give them a kick',kick|low|guitar),
      call('Who gets the last dance?','Guitar and friends',band|voice,'One last riff',guitar|keys|air)
    ],
    finish:['They got me doing the shuffle all the way to coat check.','Nobody’s leaving. They’re all playing air guitar.']
  },
  ara:{
    intro:[air|voice|hat,air|keys|clap],
    cues:[
      call('Give me something to light.','Light the drums',drums|air|guitar,'Light the chords',keys|air|kick|low),
      call('I can make the whole street go dark.','Just the pad',air,'Keep one heartbeat',kick|air),
      call('Bring the lights back.','Big drop',band|air|voice,'Slow sunrise',guitar|air|keys|voice)
    ],
    finish:['Somebody held a rabbit up in the beam just as the bass hit.','I left the lights on for the last chord. Everyone stayed.']
  },
  solis:{
    intro:[clap|keys|kick,clap|air|voice],
    cues:[
      call('Four bars before the band comes in.','Bass with the claps',groove,'Guitar with the claps',clap|guitar|hat),
      call('I’ll count the next one.','Clap break',clap|voice,'Build with hats',clap|hat|kick|air),
      call('Last train. Make this one good.','Whole band',band,'One last chorus',clap|guitar|voice|keys)
    ],
    finish:['They let me play triangle on the last beat. Right on time.','The train doors closed and they were still singing.']
  }
}
export function setList(key,ending){
  const {intro,cues,finish}=invitations[key]
  return {intro:intro[ending],cues,finish}
}
export function intensity(mask){
  const weight=[.22,.07,.08,.22,.09,.1,.09,.04]
  return weight.reduce((value,n,i)=>value+(mask&(1<<i)?n:0),.08)
}
export function showCells(set,mix){
  return [0,0,0,0,set.intro,...set.cues.map((cue,i)=>cue.options[(mix>>i)&1][1])]
}
export function streetSlot(at){
  const beat=Math.min(63,Math.max(0,Math.floor(at*2)))
  return {phrase:beat>>4,beat:(beat%16)+1}
}
export function queueChoice(mix,phrase,choice){
  if(![0,1,2].includes(phrase)||![0,1].includes(choice))return mix
  return (mix&~(1<<phrase))|(choice<<phrase)
}
export function rememberShow(s,key,mix){
  if(!keepsake(s,key)||!Number.isInteger(mix)||mix<0||mix>7)return false
  s.bonds[key].at(-1).mix=mix
  return true
}
export function setReview(s,key){
  if(!keepsake(s,key))return null
  const {reply,mix}=s.bonds[key].at(-1)
  if(mix===undefined)return null
  return setList(key,reply).cues.map(({options},i)=>options[(mix>>i)&1][0])
}
export function savedCells(s,key){
  if(!keepsake(s,key))return null
  const {reply,mix}=s.bonds[key].at(-1)
  return mix===undefined?null:showCells(setList(key,reply),mix).slice(4)
}
