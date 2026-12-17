import {scheduleNight} from './night-out.js'
import {meet} from './street-friends.js'

// A visit is a short, optional way to get to know someone. The moves point
// at that character's own tastes on the dance floor. Cash, promoters and
// booked challenges are deliberately outside this part of the game.
export const visits={
  zig:{
    title:'Find the hook',
    hello:'I used to hold the camera at the booth all night. Then I watched the footage. The best bit was someone in the very back singing every word.',
    ask:'What would you film tonight?',
    answer:'Your hands for the first bar. Then I’d turn around just as you bring the vocal back. Give the room a line to sing.',
    pads:['blend','vocal','mashup','return'], takeaway:'Leave a gap before the hook. A little silence makes people sing it for you.'
  },
  ren:{
    title:'Trade the decks',
    hello:'My first back-to-back was a mess. We both waited for the other person to cut the bass. Whole room sounded like a washing machine.',
    ask:'How do you call a handoff?',
    answer:'I count four bars on my fingers. When my hand goes down, my bass goes with it. Your turn.',
    pads:['drums','swap','transition','mashup'],takeaway:'Pick the handoff point together. One person owns the low end at a time.'
  },
  ara:{
    title:'Color the hook',
    hello:'I learned lights doing projections on a bedsheet. I’d dye it blue for a night, then run everything in orange for one track.',
    ask:'When do you change the color?',
    answer:'I wait for something the ear can follow. A lone vocal is perfect. Hold it for a phrase and I can make the whole room change around it.',
    pads:['vocal','blend','mashup','transition'],takeaway:'Let one element carry over the transition. It gives my lights a cue to follow.'
  },
  vinyl:{
    title:'Dig for a B-side',
    hello:'Someone traded me a scratched disco single for a coffee. The first side skips every bar. The flip has the sweetest strings I’ve ever heard.',
    ask:'How would you mix it in?',
    answer:'Loop the clean intro under something familiar. Wait for the strings to resolve, then make the bass trade. Let it sound like one long record.',
    pads:['blend','swap','drums','transition'],takeaway:'Blend the two drum grooves first. Save the bass swap until the next phrase.'
  },
  mila:{
    title:'Make some space',
    hello:'I draw most of my flyers on the last bus home. If I can still hum the quiet part of a track over the engine, it makes the sketch.',
    ask:'What makes you stay on the floor?',
    answer:'A set that leaves me room to breathe. Give me a few bars of chords and I’ll still be there when the beat comes back.',
    pads:['blend','vocal','break','return'],takeaway:'A breakdown works best when a melody or vocal keeps the phrase alive.'
  },
  nate:{
    title:'Clean low end',
    hello:'I used to think every kick needed more bass. Then a sound tech turned one channel down and suddenly I could feel the other one through my shoes.',
    ask:'What do you listen for?',
    answer:'The tail of the kick. If it gets fuzzy when the next tune arrives, I try trading the lows instead of stacking them.',
    pads:['drums','swap','break','return'],takeaway:'Listen for a single clear kick through a bass swap. More volume won’t fix a muddy blend.'
  },
  solis:{
    title:'Swing the drums',
    hello:'I know the drummer in every basement band on this block. Half the records I play came from somebody asking me to catch a late set.',
    ask:'What makes the rhythm feel live?',
    answer:'A little push on a clap, a lazy shaker. Try looping the drums for a bar before you hand the room to the next tune.',
    pads:['drums','blend','transition','drums'],takeaway:'Try a drum fill in the last bar and leave the new downbeat clear.'
  },
  ellis:{
    title:'Build the return',
    hello:'I work the door most nights. When a set gets good the whole line starts bouncing. You can feel it before you hear it.',
    ask:'When should I bring the kick back?',
    answer:'Wait until we can all count it in. Even just leaving a hi-hat running through the break helps.',
    pads:['swap','drums','break','return'],takeaway:'Make the way back easy to count. The whole room can land on the first kick together.'
  }
}
export function canVisit(s,who){
  return Object.hasOwn(visits,who)&&(!!s.bonds?.[who]?.length||s.messages.some(m=>m.from===who)||s.neighborhood?.entries.some(e=>e.key===who)===true)
}
// Unanswered invitations are previews of the next conversation. They do not
// create texts, add badges on the home screen or displace older messages.
export function friendList(s){
  const list=Object.keys(visits).filter(key=>canVisit(s,key))
  const rank=key=>{
    const m=meet(s,key)
    return m.invite?0:m.last?1:2
  }
  return list.sort((a,b)=>rank(a)-rank(b)||(s.hearts[b]||0)-(s.hearts[a]||0))
}
export function completeVisit(s,who,hits=null){
  if(!canVisit(s,who)||s.lastVisit===s.night||hits!==null&&(!Number.isInteger(hits)||hits<1||hits>4))return 0
  const prev=s.hearts[who]||0
  s.hearts[who]=Math.min(5,prev+(hits>=3?2:1))
  s.lastVisit=s.night
  s.together[who]=(s.together[who]||0)+1
  if(s.neighborhood)scheduleNight(s)
  return s.hearts[who]-prev
}
