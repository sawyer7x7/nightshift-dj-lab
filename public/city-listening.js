// Everyone in town contributed one four-bar part. The comparison keys
// describe a specific audible edit rather than a taste in music.
export const sessions=[
  {key:'ren',skill:'phase',loop:'Underpass',kind:'Kick',tint:'#ff9488',
    story:'I nudged one deck back a bit. See if you can hear it.',
    ask:'Where does the second kick stay a little late the whole time?',
    cues:['Both kicks land together.','The second kick trails every beat by the same gap.'],
    hint:'Listen for two attacks like a quick da-dum. Does the space between them change?',
    tip:'Match speed first. When the spacing stays fixed, a small nudge forward can bring the incoming kick in line.',
    note:'Here’s the kick loop we listened to.'},
  {key:'solis',skill:'half',loop:'Ticket punch',kind:'Clap',tint:'#ffcc73',
    story:'Same tempo in both. Listen to how the claps change the feel.',
    ask:'Where does the clap switch to half-time halfway through?',
    cues:['The clap keeps landing on two and four.','The clap moves to beat three once per bar. The kick stays steady.'],
    hint:'Count four kicks to a bar. Listen for one clap per bar in the last two bars.',
    tip:'Try counting at the original speed while opening up the backbeat. That gives the crowd a slower feel and keeps both grids related.',
    note:'I sent you the clap loop. Try it over a steady kick.'},
  {key:'vinyl',skill:'drift',loop:'Market rain',kind:'Hats',tint:'#91e6ff',
    story:'One of my turntables runs a little fast. It sounds like this.',
    ask:'In which take does the sharp tick gradually pull ahead of the kick?',
    cues:['The bright tick stays on the kick.','The tick starts together with the kick and gets earlier on each beat.'],
    hint:'The first beat is together either way. Listen closely to the last four beats.',
    tip:'A widening gap means a speed correction. Slow the faster deck slightly, then align the beat and check again over several bars.',
    note:'Here are those hi-hats. I like them in a long blend.'},
  {key:'nate',skill:'bass',loop:'Canal lights',kind:'Bass',tint:'#b4ed80',
    story:'Listen to the bass when the second track comes in.',
    ask:'Which take has both bass lines together during bar three?',
    cues:['Only one bass line plays during the swap.','A second bass line hangs over the first four kicks after the change.'],
    hint:'Focus on the change at four seconds. Listen for two low notes moving against each other.',
    tip:'Try trading the lows at a phrase boundary. Use headphones or monitors that reproduce the low notes, then check the master at a comfortable level.',
    note:'Sent you the bass line from Canal lights.'},
  {key:'mila',skill:'level',loop:'Sun porch',kind:'Keys',tint:'#ff92c1',
    story:'I turned the keys down in one mix. Can you tell?',
    ask:'In which take do the keys get quieter after two bars while the kick stays steady?',
    cues:['The electric piano keeps its level.','Only the electric piano gets quieter halfway through.'],
    hint:'Use the kick as your reference. Listen for the warm chords behind it.',
    tip:'If one part falls away, check its stem and EQ before you raise the whole channel. A louder kick can hide the detail you wanted.',
    note:'Here’s that piano loop from Sun porch.'},
  {key:'zig',skill:'stems',loop:'Sidewalk choir',kind:'Voice',tint:'#ffc155',
    story:'I tried the vocal with and without the guitar.',
    ask:'Which take has the voice and guitar playing together in the second half?',
    cues:['The synth voice clears when the guitar starts.','The synth voice carries across the guitar entrance.'],
    hint:'The plucked guitar starts after eight kicks. Can you still hear the vowel sound over it?',
    tip:'Decide which hook leads. Rehearse muting one part for a phrase, then bring it back as an answer. Sometimes overlap is exactly what you want.',
    note:'Here’s the vocal. Try it with the guitar sometime.'},
  {key:'ellis',skill:'phrase',loop:'Pier guitar',kind:'Guitar',tint:'#71f1ca',
    story:'I tried bringing the guitar in at two different spots.',
    ask:'Where does the guitar start right on the first kick of bar three?',
    cues:['The guitar comes in after the first kick of bar three.','The guitar starts with the ninth kick.'],
    hint:'Count two groups of four kicks. Say “one” on kick nine and line it up with the first pluck.',
    tip:'Cue the first meaningful chord. Make sure the waveform marker agrees with your ears. Rehearse the entrance against the outgoing record for a full phrase.',
    note:'Sent you the guitar part. I love that last chord.'},
  {key:'ara',skill:'release',loop:'Aurora rail',kind:'Air',tint:'#c9a4ff',
    story:'I time the lights to the kick coming back in.',
    ask:'Which take pulls the kick out, then brings it back for the final bar?',
    cues:['The kick stays underneath the swell.','There is a gap in the kick right before bar four.'],
    hint:'Follow the low thump through the rising sound. Listen for a space before the thirteenth kick.',
    tip:'Hold the count during a breakdown. A clean return at the next one can feel bigger without turning up the master.',
    note:'Here’s the pad from Aurora rail. Try it in a breakdown.'}
]
export const contributor=Object.fromEntries(sessions.map((v,i)=>[v.key,{...v,lane:i}]))
export const countStamps=bits=>sessions.filter((_,i)=>bits&1<<i).length
export const sceneNames=['Boarding','Depart','Rush','Glide','Float','Rise','Return','Last call']
export const patterns=[7,15,31,51,176,150,223,23]
export const streetBonus=25
export function suggest(parts){
  // A partially collected tape must still make music on the first beat.
  // Use the available loops as a fallback only for empty sections.
  return patterns.map(mask=>(mask&parts)||parts)
}
const word=n=>Number.isInteger(n)&&n>=0&&n<256?n:0
export function ticket(raw={}){
  const parts=word(raw?.parts)
  const cells=sceneNames.map((_,i)=>word(raw?.cells?.[i])&parts)
  return {parts,foil:word(raw?.foil)&parts,cells,display:raw?.display!==false}
}
export function setSquare(book,row,col){
  if(!Number.isInteger(row)||!Number.isInteger(col)||!sceneNames[col]||!sessions[row]||!(book.parts&1<<row))return false
  book.cells[col]^=1<<row
  return true
}
export function writePart(book,key,expert){
  const take=Object.hasOwn(contributor,key)?contributor[key]:null
  if(!take)return null
  const bit=1<<take.lane,field=expert?'foil':'parts'
  if((book[field]&bit)||(expert&&!(book.parts&bit)))return null
  const following=suggest(book.parts).every((v,i)=>v===book.cells[i])
  book[field]|=bit
  if(!expert){
    if(following)book.cells=suggest(book.parts)
    else for(let i=0;i<patterns.length;i++)if(patterns[i]&bit)book.cells[i]|=bit
  }
  return {take,bonus:book[field]===255?streetBonus:0}
}
