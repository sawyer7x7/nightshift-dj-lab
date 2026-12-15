// Progress is evidence of practice, not a proxy for musical ability.
// Each signed slipmat needs one corrected ear test, one applied exercise
// and a listening decision. No gear, promoter points or purchases required.
export const workshops=[
  {id:'phase',mentor:'ren',pair:'halo',name:'Double vision',colors:['#ff635c','#ffaa5c','#481349'],
    intro:'I could ride a pitch fader all night and still hear two kicks. The trick was learning when to leave it alone.',
    ask:'The second kick stays the same distance behind the first for eight bars. Their tempos match. What would you try first?',
    choices:['Nudge the incoming beat forward and listen again.','Keep raising the incoming tempo.'],answer:0,
    why:'A fixed time gap calls for a position adjustment. A speed change can turn it into a moving gap.',
    reply:'That’s the one. Bring that little nudge to our next back-to-back. I signed both mats, so pick a side.'},
  {id:'drift',mentor:'vinyl',pair:'halo',name:'Long way home',colors:['#aa89ff','#fed6fb','#0e1646'],
    intro:'I like to hear a blend take the long way around. Count eight bars with me before you touch the jog.',
    ask:'The kicks line up at first. Every bar, B arrives a little earlier. Which adjustment addresses the cause?',
    choices:['Nudge B forward at the start of each bar.','Slow B slightly, realign it and check again in eight bars.'],answer:1,
    why:'An increasing lead is evidence of a faster rate. Try a small pitch correction, then listen over a longer stretch.',
    reply:'I kept a pair of these behind the counter for you. Play something long enough to finish a cup of coffee.'},
  {id:'phrase',mentor:'ellis',pair:'cherry',name:'Side door',colors:['#f4dd43','#97f4de','#314182'],
    intro:'From the door I can see the whole floor turn together. The first beat after a fill is my favorite moment.',
    ask:'B has a 16-bar intro. You want its hook to land when A’s chorus ends, 16 bars from now. Both run at the same rate.',
    choices:['Wait eight bars to start B at its first beat.','Start B on this phrase downbeat.'],answer:1,
    why:'Count backward from the meeting point. With equal rates and a 16-bar intro, you need all 16 bars.',
    reply:'I saw people mouth the first line before the singer came in. That felt good. Here’s the Side door set.'},
  {id:'bass',mentor:'nate',pair:'metro',name:'Sub club',colors:['#47fff1','#ff8650','#12324c'],
    intro:'I check the bottom from the middle of the room. If the bass loses its shape, I listen to each side on its own.',
    ask:'Both solo bass lines sound full, but they turn muddy together. What would help isolate the problem?',
    choices:['Keep one low end dominant and trade on a downbeat.','Raise both low EQs and pull the master down.'],answer:0,
    why:'Trading lows lets you hear each line clearly. Then decide how much overlap suits those two records.',
    reply:'The subs can breathe again. I printed a pair of mats to match the lights on my rack.'},
  {id:'level',mentor:'mila',pair:'cherry',name:'Paper moon',colors:['#f983c2','#ffd082','#612b67'],
    intro:'I was halfway through a stack of flyers when that next chorus jumped out at me. Let’s compare the same parts of both records.',
    ask:'One track opens quietly and gets very loud at the hook. How would you prepare a level match?',
    choices:['Match the quiet intro to the other track’s chorus.','Compare similarly full sections in cue and check the meters.'],answer:1,
    why:'Compare like with like. A sparse intro can leave a lot of room for a later hook to jump in level.',
    reply:'I cut the art for these out of our first flyer. Take a picture with them the next time you play.'},
  {id:'stems',mentor:'zig',pair:'metro',name:'Two voices',colors:['#fc67af','#81fdff','#4a2156'],
    intro:'When I cut a recap, I’m looking for one line people will sing back. Give each voice its own space.',
    ask:'You want B’s hook to answer A’s vocal. Both lines are fighting for attention. What can you try?',
    choices:['Leave a space in A’s vocal and bring B into the gap.','Start both choruses together and raise both vocal stems.'],answer:0,
    why:'Call and response leaves room to understand each line. A deliberate harmony can work too, so check it in cue.',
    reply:'I’m still singing the answer. These look great under the booth lights. Get a shot from above.'},
  {id:'release',mentor:'ara',pair:'halo',name:'Afterimage',colors:['#82fcd4','#ec78fc','#142052'],
    intro:'I can pull the beams back before a drop. Give me a little rhythm to follow while the kick is out.',
    ask:'You want a long break without losing the audience’s count. What would you audition first?',
    choices:['Keep a quiet shaker or another pulse through the break.','Stop every rhythmic part for the entire break.'],answer:0,
    why:'A soft pulse can keep the count clear. Silence can be effective when losing that pulse is part of the tension you want.',
    reply:'I knew exactly when to bring the lights back. I put the same color change on these mats.'},
  {id:'half',mentor:'solis',pair:'gravity',name:'Twin suns',colors:['#ff9249','#9cff49','#4c2045'],
    intro:'I take people from the fast room to the slow one. Sometimes their feet keep the same pace the whole way.',
    ask:'You are moving from 160 to 80 BPM. How many fast beats fit into four slow beats?',
    choices:['Two fast beats.','Eight fast beats.'],answer:1,
    why:'Two fast pulses fit in each slow beat. Check how the accents line up before you change the feel.',
    reply:'Same crowd, two speeds. Save these for the night you take us from the main floor to the afters.'}
]
export const teachers=Object.fromEntries(workshops.map(w=>[w.id,w]))
export const byMentor=Object.fromEntries(workshops.map(w=>[w.mentor,w]))
export function studyRoom(raw){
  const saved={practice:{},signed:[],mat:''}
  for(const w of workshops){
    if(['pads','window','live','file','crate'].includes(raw?.practice?.[w.id]))saved.practice[w.id]=raw.practice[w.id]
    if(Array.isArray(raw?.signed)&&raw.signed.includes(w.id))saved.signed.push(w.id)
  }
  if(saved.signed.includes(raw?.mat))saved.mat=raw.mat
  return saved
}
export function markRehearsal(s,skill,src,{complete,hits,pulse,marks}){
  if(!Object.hasOwn(teachers,skill))return false
  const ok=src==='arcade'?complete&&hits>=3:['window','live','file'].includes(src)&&pulse>=16&&marks>=1
  if(!ok)return false
  s.study.practice[skill]=src==='arcade'?'pads':src
  return true
}
export function status(s,id){
  const w=teachers[id]
  const ear=!!s.ears.units[id].fixed
  const booth=s.study.practice[id]||(s.pairBadges.includes(w.pair)?'pair':'')
  return {ear,booth,ready:!!(ear&&booth),signed:s.study.signed.includes(id),playing:s.study.mat===id}
}
export function signRecord(s,id,answer){
  if(!Object.hasOwn(teachers,id))return false
  const w=teachers[id],part=status(s,id)
  if(answer!==w.answer||!part.ready||part.signed)return false
  s.study.signed.push(id)
  s.hearts[w.mentor]=Math.min(5,(s.hearts[w.mentor]||0)+1)
  return true
}
export function fitMat(s,id){
  if(id!==''&&!s.study.signed.includes(id))return false
  s.study.mat=id
  return true
}
