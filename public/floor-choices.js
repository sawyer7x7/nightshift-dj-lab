// Each scene starts with the same two bars on deck A. Three original
// arrangements answer different musical intentions. A match is specific to
// the guest's request. Crowd size and applause never decide the answer.
const take=(title,note,cues,points,delay=0)=>({title,note,cues,points,delay})
const d='1111 0000',b='0000 1111',quiet='1110 0000',bare='0000 1110'
export const choices=[
  {key:'mila',room:0,pair:'cherry',skill:'drift',title:'Easy does it',start:quiet,
    request:'Let the new keys fade in for four bars. Keep a single bass and save the brass riff for bar 7.',
    clue:'Count four beats per bar. Listen for the chords changing color while the kick stays steady.',
    transfer:'Start with B’s hook and lows muted. Fade up the keys for four bars, trade the bass halfway through and open the lead on bar 7.',
    takes:[
      take('Four-bar dissolve','The guitar gives way to electric piano over four bars. The bass passes on bar 5 and the brass waits for bar 7.',
        [[8,'blend'],[16,'swap'],[24,'melody']],[[8,'1100 0010',16,[2,6]],[16,'0000 1100',0,[0,1,4,5]],[24,b]]),
      take('Early chorus','The full brass riff arrives in bar 3 over the guitar. It lifts the energy early and leaves less room for the keyboard entrance.',
        [[8,'melody'],[16,'swap']],[[8,'1110 0001'],[16,b]]),
      take('Instant change','The guitar disappears in one cut. The bass stays clean, but the change in the chords is abrupt.',
        [[8,'transition'],[24,'melody']],[[8,bare],[24,b]])
    ]},
  {key:'zig',room:1,pair:'cherry',skill:'stems',title:'One voice at a time',start:d,
    request:'Keep the first vocal over the new backing in bars 3 and 4. Let the brass answer on bar 5.',
    clue:'Follow the sung notes through the change in bass. Can you still sing along before the brass comes in?',
    transfer:'Leave A’s vocal stem up, bring in B without its lead, then trade the two leads at the next phrase boundary.',
    takes:[
      take('Call and response','The vocal gets two bars on its own over the new backing. The brass takes its place on the next downbeat.',
        [[8,'mashup'],[16,'melody']],[[8,'0001 1110'],[16,b]]),
      take('Double lead','The brass shares two bars with the vocal. It sounds busy because the two leads compete for the same space.',
        [[8,'mashup']],[[8,'0001 1111'],[16,b]]),
      take('Instrumental gap','Both leads disappear for two bars. There is space for the brass, but the vocal line ends early.',
        [[8,'transition'],[16,'melody']],[[8,bare],[16,b]])
    ]},
  {key:'nate',room:2,pair:'halo',skill:'bass',title:'One bass, one downbeat',start:d,
    request:'Blend the tops. Hand the low end over on bar 5 with no extra kick and no hole.',
    clue:'Focus on the weight under the keys. The first four bars set your reference. Check the next two against it.',
    transfer:'Bring B in with its lows down. On the first beat of bar 5, take A’s bass out as you open B’s. Check the master before adding gain.',
    takes:[
      take('Clean exchange','A carries the kick until bar 5, then B takes its place. Only one low line plays at a time.',
        [[8,'blend'],[16,'swap']],[[8,'0100 1010',8],[16,bare],[24,b]]),
      take('Stacked lows','Both low lines play in bars 5 and 6. The kick changes weight and the two patterns pile up under the same chords.',
        [[8,'blend'],[16,'texture']],[[8,'0100 1010',8],[16,'0100 1110'],[24,b]]),
      take('Missing floor','The kick body and bass drop out for two bars. It can build tension, but this brief asks for continuous weight.',
        [[8,'blend'],[16,'break'],[24,'return']],[[8,'0100 1010',8],[16,'0000 1010'],[24,b]])
    ]},
  {key:'vinyl',room:3,pair:'halo',skill:'release',title:'Keep the shoreline moving',start:d,
    request:'Lose the bass for two bars from bar 3. Keep a bright tick through the break and bring the kick back on bar 5.',
    clue:'Find the tiny hat between kicks, then keep counting while the weight disappears.',
    transfer:'Mute the bass and kick body, keep a hi-hat or shaker above the chords, and count eight beats into the return.',
    takes:[
      take('Hats across the break','The hats keep time over the sustained keys as the bass steps out. The new kick returns eight beats later.',
        [[8,'break'],[16,'return'],[24,'melody']],[[8,'1000 0010'],[16,bare],[24,b]]),
      take('Cloud of chords','The sustained pad hangs in the air alone for two bars. The count still exists, but the bright timekeeper disappears.',
        [[8,'break'],[16,'return']],[[8,'0000 0010'],[16,bare],[24,b]]),
      take('Straight through','The low end never steps out. It is a continuous mix with less contrast at the return.',
        [[8,'blend'],[16,'swap']],[[8,'1100 0010'],[16,bare],[24,b]])
    ]},
  {key:'ren',room:4,pair:'gravity',skill:'half',title:'Change the stride',start:d,
    request:'Move from 160 to an 80 BPM feel. Land the new groove on bar 5 and let the slower clap stand alone.',
    clue:'Keep counting the fast beat. Watch bar 5. B’s first kick should land on one, then the clap lands on three.',
    transfer:'Cue B at 80 BPM against A at 160. Count two fast beats per slow beat. Line up both ones before clearing A’s drums.',
    takes:[
      take('Two for one','B starts on the shared downbeat. The clap now lands every four fast beats, so the music opens into a slower stride.',
        [[16,'transition']],[[16,b]]),
      take('One beat late','B enters a fast beat after the downbeat. The slower clap lands on four instead of three, shifting the whole pocket.',
        [[17,'transition']],[[17,b]],1),
      take('Old claps hang on','B starts on time, but A’s faster claps carry through two bars. The pulse stays busier than the requested change.',
        [[16,'mashup']],[[16,'1000 1111'],[24,b]])
    ]},
  {key:'solis',room:5,pair:'metro',skill:'phrase',title:'Drums first',start:quiet,
    request:'Give me B’s skippy percussion on its own for one bar, starting at bar 3. Bring back bass and chords on bar 4.',
    clue:'Listen for an exposed rim and shaker after eight beats. Count four beats until the weight comes back.',
    transfer:'Set a one-bar drum loop from B. On bar 3 take A away, then release B’s bass and musical stems together after four beats.',
    takes:[
      take('One-bar drum bridge','The rim and shaker carry four beats alone. The bass and chords return together on bar 4.',
        [[8,'drums'],[12,'return']],[[8,'0000 1000'],[12,bare],[16,b]]),
      take('Two-bar bridge','The percussion stays exposed for eight beats. The groove returns a bar later than the request.',
        [[8,'drums'],[16,'return']],[[8,'0000 1000'],[16,b]]),
      take('Rolling underneath','The keys disappear, but A’s bass stays under the new percussion. This keeps weight instead of creating a drum solo.',
        [[8,'drums'],[12,'swap']],[[8,'0100 1000'],[12,bare],[16,b]])
    ]},
  {key:'ara',room:6,pair:'halo',skill:'stems',title:'Spotlight the singer',start:quiet,
    request:'Isolate the incoming vocal for one bar at bar 3. Let the old beat answer it for a bar, then switch the backing.',
    clue:'Listen for a completely exposed voice. When the first kick comes back, compare its bass pattern to the opening.',
    transfer:'On bar 3 solo B’s vocal. Bring A’s drums and bass under it on bar 4, then replace A with B’s backing on bar 5.',
    takes:[
      take('Floating vocal','B’s vocal gets one exposed bar. The old rhythm answers under it, then B takes the backing on bar 5.',
        [[8,'vocal'],[12,'mashup'],[16,'swap']],[[8,'0000 0001'],[12,'1100 0001'],[16,b]]),
      take('Piano and voice','The vocal enters above electric piano. The harmony stays present during the bar that called for a solo.',
        [[8,'vocal'],[12,'mashup'],[16,'swap']],[[8,'0010 0001'],[12,'1100 0001'],[16,b]]),
      take('Straight to the new beat','The solo lasts one bar, then the incoming kick takes over immediately. The old bass never answers.',
        [[8,'vocal'],[12,'return']],[[8,'0000 0001'],[12,b]])
    ]},
  {key:'ellis',room:7,pair:'metro',skill:'release',title:'Wait for the return',start:d,
    request:'Strip out the kick for four bars starting at bar 3. Save B’s lead and the full low end for bar 7.',
    clue:'Count sixteen beats without the deep kick. Do the new lead and bass arrive together after the fill?',
    transfer:'Mark the return. Work back four bars for the start of the break. Rehearse bringing kick, bass and hook back on the same one.',
    takes:[
      take('Four bars of space','The drums and chords carry sixteen beats. On bar 7 the lead and low end arrive together.',
        [[8,'break'],[24,'return']],[[8,'1010 0000'],[12,'0000 1010',8],[24,b]]),
      take('Early release','The full groove lands in bar 5 after two bars of space. The return is tight, but the build is shorter.',
        [[8,'break'],[16,'return']],[[8,'1010 0000'],[16,b]]),
      take('Lead gives it away','The kick waits four bars. The new hook arrives two bars earlier, spreading the payoff across two moments.',
        [[8,'break'],[16,'melody'],[24,'return']],[[8,'1010 0000'],[16,'0000 1011'],[24,b]])
    ]}
]

export function choiceBook(raw){
  const count=v=>Number.isInteger(v)&&v>0?Math.min(v,9999):0
  return Object.fromEntries(choices.map(r=>{
    const x=raw?.[r.key],plays=count(x?.plays)
    const heard=plays?count(x?.heard)&7:0
    return [r.key,{plays,heard,first:!!(heard&1&&x?.first===true)}]
  }))
}
export const matches=s=>choices.filter(r=>s.choices?.[r.key]?.heard&1).length
export function credit(s,r,index){
  const q=s.choices[r.key]
  if(!q.plays)q.first=index===0
  q.heard|=1<<index
  q.plays=Math.min(9999,q.plays+1)
}
export function order(random=Math.random){
  const v=[0,1,2]
  for(let n=2;n>0;n--){
    const j=Math.floor(random()*(n+1))
    ;[v[n],v[j]]=[v[j],v[n]]
  }
  return v
}
