// Everyone in town contributed one four-bar part. The comparison keys
// describe a specific audible edit rather than a taste in music.
export const sessions=[
  {key:'ren',skill:'phase',loop:'Underpass',kind:'Kick',tint:'#ff9488',
    story:'I left the second deck on in the underpass. That made two kicks, or maybe three if you count the wall.',
    ask:'Where does the second kick stay a little late the whole time?',
    cues:['Both kicks land together.','The second kick trails every beat by the same gap.'],
    hint:'Listen for two attacks like a quick da-dum. Does the space between them change?',
    tip:'Match speed first. When the spacing stays fixed, a small nudge forward can bring the incoming kick in line.',
    note:'A clean four on the floor, no tunnel echo. You’re on the next one with me.'},
  {key:'solis',skill:'half',loop:'Ticket punch',kind:'Clap',tint:'#ffcc73',
    story:'The conductor clips tickets exactly on two and four. I tried opening up the rhythm without touching the tempo.',
    ask:'Where does the clap switch to half-time halfway through?',
    cues:['The clap keeps landing on two and four.','The clap moves to beat three once per bar. The kick stays steady.'],
    hint:'Count four kicks to a bar. Listen for one clap per bar in the last two bars.',
    tip:'Try counting at the original speed while opening up the backbeat. That gives the crowd a slower feel and keeps both grids related.',
    note:'Listen for my ticket punch in the clap. Nobody taps in quietly on this line.'},
  {key:'vinyl',skill:'drift',loop:'Market rain',kind:'Hats',tint:'#91e6ff',
    story:'One of the shop turntables speeds up when it gets warm. I made a tick you can compare against the kick.',
    ask:'In which take does the sharp tick gradually pull ahead of the kick?',
    cues:['The bright tick stays on the kick.','The tick starts together with the kick and gets earlier on each beat.'],
    hint:'The first beat is together either way. Listen closely to the last four beats.',
    tip:'A widening gap means a speed correction. Slow the faster deck slightly, then align the beat and check again over several bars.',
    note:'A splash of hats for your track. See if you can ride them through a longer blend.'},
  {key:'nate',skill:'bass',loop:'Canal lights',kind:'Bass',tint:'#b4ed80',
    story:'Standing by this speaker, I can tell when two records are both trying to own the bottom.',
    ask:'Which take has both bass lines together during bar three?',
    cues:['Only one bass line plays during the swap.','A second bass line hangs over the first four kicks after the change.'],
    hint:'Focus on the change at four seconds. Listen for two low notes moving against each other.',
    tip:'Try trading the lows at a phrase boundary. Use headphones or monitors that reproduce the low notes, then check the master at a comfortable level.',
    note:'Canal lights is yours. Give that bass a little room around the kick.'},
  {key:'mila',skill:'level',loop:'Sun porch',kind:'Keys',tint:'#ff92c1',
    story:'My friend kept asking if the keyboard player went home. I had the drums right and the keys too far down.',
    ask:'In which take do the keys get quieter after two bars while the kick stays steady?',
    cues:['The electric piano keeps its level.','Only the electric piano gets quieter halfway through.'],
    hint:'Use the kick as your reference. Listen for the warm chords behind it.',
    tip:'If one part falls away, check its stem and EQ before you raise the whole channel. A louder kick can hide the detail you wanted.',
    note:'Those porch chords always make me get up. I saved you the clean take.'},
  {key:'zig',skill:'stems',loop:'Sidewalk choir',kind:'Voice',tint:'#ffc155',
    story:'I sang a little answer to a guitar riff. In one take we both kept going. It got pretty busy.',
    ask:'Which take has the voice and guitar playing together in the second half?',
    cues:['The synth voice clears when the guitar starts.','The synth voice carries across the guitar entrance.'],
    hint:'The plucked guitar starts after eight kicks. Can you still hear the vowel sound over it?',
    tip:'Decide which hook leads. Rehearse muting one part for a phrase, then bring it back as an answer. Sometimes overlap is exactly what you want.',
    note:'That little “ah” is yours. I want to hear it come back right when I least expect it.'},
  {key:'ellis',skill:'phrase',loop:'Pier guitar',kind:'Guitar',tint:'#71f1ca',
    story:'The band gave me a two-bar count. I tried the guitar on the next one and then a little later.',
    ask:'Where does the guitar start right on the first kick of bar three?',
    cues:['The guitar comes in after the first kick of bar three.','The guitar starts with the ninth kick.'],
    hint:'Count two groups of four kicks. Say “one” on kick nine and line it up with the first pluck.',
    tip:'Cue the first meaningful chord. Make sure the waveform marker agrees with your ears. Rehearse the entrance against the outgoing record for a full phrase.',
    note:'I tucked a little extra chord at the end of Pier guitar. See where it leads.'},
  {key:'ara',skill:'release',loop:'Aurora rail',kind:'Air',tint:'#c9a4ff',
    story:'I’m programming the light show for the return. One arrangement gives the floor a breath right before it.',
    ask:'Which take pulls the kick out, then brings it back for the final bar?',
    cues:['The kick stays underneath the swell.','There is a gap in the kick right before bar four.'],
    hint:'Follow the low thump through the rising sound. Listen for a space before the thirteenth kick.',
    tip:'Hold the count during a breakdown. A clean return at the next one can feel bigger without turning up the master.',
    note:'Aurora rail was the color of the sky when the kick came back. Keep that one.'}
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
