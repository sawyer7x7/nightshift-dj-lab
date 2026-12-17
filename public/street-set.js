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
// The opening follows the flyer. The three calls are always optional.
const invitations={
  zig:{
    intro:[drums|guitar,drums|air],
    cues:[
      call('What gets people dancing?','Bring in the bass',groove|voice,'Lead with the keys',drums|keys|air),
      call('What should stand out here?','Cut to the vocal',voice|air|clap,'Ride the drums',drums|guitar),
      call('One last shot. How do we finish?','Full band',band|voice,'Soft landing',keys|air|voice)
    ],
    finish:['Now that’s a good crowd shot.','I like hearing that voice over the keys.']
  },
  vinyl:{
    intro:[hat|guitar|air,keys|kick|clap],
    cues:[
      call('What goes with those hats?','Hats and bass',groove|guitar,'Hats and keys',drums|keys),
      call('Here comes the hook.','Isolate the hook',voice|air,'Keep the shuffle',hat|keys|voice|clap),
      call('Want the bass back?','Bring the bass back',groove|voice|keys,'Keep it light',voice|keys|hat)
    ],
    finish:['That bass sounds good with the keys.','I’d play this on a Sunday.']
  },
  ren:{
    intro:[air|guitar|clap,air|hat|keys],
    cues:[
      call('You’re up. Kick or no kick?','Four on the floor',groove|keys,'Keep it light',hat|keys|voice|air),
      call('What goes under the vocal?','Kick under the voice',kick|voice|air,'Keys under the voice',keys|voice),
      call('How would you close it out?','Full band',band,'Drop the drums',keys|air|guitar)
    ],
    finish:['I might borrow that ending for the radio.','Good call leaving that guitar in.']
  },
  nate:{
    intro:[kick|clap|guitar,drums|keys],
    cues:[
      call('Want to hear just the low end?','Kick and bass',kick|low,'Keep the guitar',groove|guitar),
      call('Which part should we cut?','Take out the kick',air|guitar|hat|low,'Take out the bass',drums|keys|voice),
      call('Let’s bring the bass and kick together.','Bass and keys',groove|keys,'Drums and bass only',groove)
    ],
    finish:['Those chords sound good over the bass.','I could listen to just the drums and bass all night.']
  },
  mila:{
    intro:[keys|hat|air,guitar|kick|air],
    cues:[
      call('What should go with the keys?','Keys over bass',groove|keys,'Guitar over keys',guitar|keys|drums),
      call('How about a little break?','Take the drums out',keys|air|voice,'Keep the beat',kick|keys|clap),
      call('Big finish or a quiet one?','Everyone in',band|voice,'Leave the keys',keys|air)
    ],
    finish:['I wish I’d brought my sketchbook.','I like how the keys sound on their own.']
  },
  ellis:{
    intro:[guitar|clap|hat,guitar|air|keys],
    cues:[
      call('Think we should bring the hook in?','Start a guitar groove',guitar|groove,'Let the hook in',guitar|voice|drums),
      call('What would you dance to?','Hats and claps',hat|guitar|clap,'Kick and bass',kick|low|guitar),
      call('One last dance?','Full band',band|voice,'One last riff',guitar|keys|air)
    ],
    finish:['Glad I took a break for this.','I’m gonna have that riff stuck in my head.']
  },
  ara:{
    intro:[air|voice|hat,air|keys|clap],
    cues:[
      call('What should the lights follow?','Light the drums',drums|air|guitar,'Light the chords',keys|air|kick|low),
      call('Want to keep the kick going?','Just the pad',air,'Kick and pad',kick|air),
      call('How should we bring it back?','Big drop',band|air|voice,'Soft return',guitar|air|keys|voice)
    ],
    finish:['That’s my cue to bring the lights up.','I love that last chord.']
  },
  solis:{
    intro:[clap|keys|kick,clap|air|voice],
    cues:[
      call('What goes with the claps?','Bass with the claps',groove,'Guitar with the claps',clap|guitar|hat),
      call('Ready for a break?','Clap break',clap|voice,'Build with hats',clap|hat|kick|air),
      call('Got time for one more chorus?','Whole band',band,'One last chorus',clap|guitar|voice|keys)
    ],
    finish:['That bass makes me want to stay out longer.','Now I’ve got something to sing on the way home.']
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
