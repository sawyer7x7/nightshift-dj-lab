// A read-only field guide. This component has no access to game sessions,
// saved careers, connected devices or the sound graph. It also works in a
// normal offline document with no module server or bundler.
;(()=>{
const systems={
  live:['VirtualDJ + FLX10','Master out','deck','Choose VirtualDJ and start a gig. The clock waits for the first music from the master. Use the FLX10 recording input or the optional Nightshift Master effect.','Check that cue-only audio stays out of the recording feed.','virtual-dj.js, audio.js, master.mjs'],
  ears:['Listen','Pulse & tone','wave','Five frequency bands describe attacks, tone and level. The listener compares several lengths of musical time to catch a gradual blend above the bass.','A competing pulse can also be a tempo ride or syncopation. Treat it as a reason to listen.','meter.js, master-analyzer.js, master-context.js, pulse-focus.js'],
  grade:['DJ score','0 to 100','meter','Energy arc contributes 30%, flow 25%, groove 25% and musical changes 20%. Each meter opens a listening note on the promoter report.','Gear, followers, MIDI activity, crowd size and flair carry no weight here.','mix-grade.js, musical-shape.js'],
  gate:['Rebooking','5 min · 70+','ticket','A career gig locks the next invitation at 70 points with five minutes of music. On desktop decks, finish one handoff as well.','An early exit after that keeps the booking and tips. Your final DJ score can still go down.','awards.js, career.js'],
  controls:['Deck data & MIDI','Optional context','sliders','Deck readings identify what is on air. The FLX10 supplies gestures. Together they can explain a change, verify two grids or locate a cue.','Pads may be reassigned. A note alone cannot show what the audience heard.','flx-input.js, flx-performance.js, deckstate.js, timing.js'],
  moves:['Mix moments','Blends & cuts','mix','An evolving tone over a steady pulse can earn a blend after 32 beats of overlap. A fast handoff can also land cleanly. Without deck data, listen for changes in the music itself.','Opening an empty fader or turning the bass up by itself cannot establish a blend.','mix-response.js, stem-watch.js, engine.js'],
  floor:['Live crowd','Dancers & lights','crowd','Guests have individual energy preferences, reaction times and favorite moves. A smooth build can keep them moving quietly. Different groups answer the same change differently.','The moving count can earn a streak. It never feeds points back into the DJ score.','audience.js, dancers.js, motion.js, stage.js'],
  flair:['Flair & tips','Outside the score','star','Steady engagement, blends, tight grids and supported creative moves earn separate points. A standout moment in a paid booking can bring a $5 or $10 tip.','Turning cheers off hides the pop-up. Earned tips still go straight to the wallet.','awards.js, award-view.js'],
  report:['Promoter','One focus first','paper','See the grade and one thing to try. Open a score meter for a short explanation or inspect the timeline and confirmed control movements.','A cue is a listening prompt. An intentional break can also look like lost energy.','results.js, review.js'],
  replay:['Booth replay','Find the handoff','play','Review time-stamped meters, deck activity and marks. Audio clips require a separate opt-in before a live set.','The booth file contains measurements. Any temporary live clips disappear when you leave the report.','booth-tape.js, listen-back.js'],
  wallet:['Wallet','Fees & tips','wallet','A ten-minute first bar gig pays $105 at five minutes once rebooked, or $240 for a successful finish. Tips are extra.','Amounts here assume standard terms and no business upgrades. Tips in the total have already been deposited.','career.js, logbook.js, market.js'],
  drills:['Practice','Try one change','repeat','Repeat a transition in Free play with all ten stages available. Compare two takes at the same gain and judge the handoff by ear.','A good next attempt might change only the point where the new hook enters.','lessons.js, workshops.js'],
  lab:['Cue Lab','Train your ear','phones','Listen for drift, phrasing, levels and competing parts. Pick the sound before seeing the answer. Workshops connect the exercise to a mentor.','Try the same idea on a real mixer or in the built-in booth.','lessons.js, workshops.js'],
  plan:['Set builder','Plan a route','map','Arrange a route between tracks, rehearse a transition and carry your plan into a set. Cues help you remember what to try.','The practice reference can guide timing without changing the musical grade.','set-desk.js, set-follow.js, set-route.js'],
  booth:['Desktop decks','Mix · controller · players','deck','Practice with 45 original tracks and your saved edits. Both beat counters run from 1 to 16. Sync, stems, EQ and cues feed the mixer.','A career booking needs a handoff. Finish all requested handoffs for the full fee.','club-live.js, club-setup.js, club-crate.js'],
  guest:['Back-to-back','Guest opener','duo','A partner opens with three short tracks. Take over from their closer in the game or from your own decks. The warm-up stays separate from your scored time.','Your partner’s opening minutes cannot unlock your next booking.','guest-ui.js, relay.js, guest-tap.js'],
  scan:['Scan a set','Local recording','wave','Map a long WAV or supported MP3 in Cue Lab. Find tempo changes, quieter sections and peaks to listen to later.','Scanning is a separate offline estimate and never settles a gig.','scan-meter.js, scan-audio.js'],
  compare:['Compare takes','Blind A/B','mix','Match levels and hide the labels before choosing between two transitions. Bring your own recording or use available short clips.','Switch level matching off when gain itself is the question.','compare-model.js, compare-player.js'],
  journal:['Mix journal','Keep or retry','paper','Keep a focused note and a take you want to beat. The journal points back to a practice task.','Original recordings stay on your device. Select them again to listen later.','journal.js, results.js'],
  deal:['Booking','Room & duration','ticket','Choose the bar or rooftop first. Pick 10, 30 or 60 minutes. The room sets an energy brief and the slot sets a fee.','Short open-decks sets can pay a small fee. They do not advance the booking ladder.','gig-plan.js, set-times.js, career.js'],
  ladder:['Career map','8 stops · 10 stages','map','Either first room can unlock Sublevel. Cellar 04 shares that promoter. Pier 19 shares Freight 9. Return three times successfully at one stop to earn residency.','The two extra stages preserve the original eight-stop saves, fees and promoter targets.','tour-book.js, side-stages.js, engine.js'],
  shop:['Shops','Style & businesses','bag','Use savings goals to plan a purchase. Clothes, home details and stage gear change the look. Business gear can also pay for itself across gigs.','Compare the expected extra fee in the store before spending.','stores.js, shop-guide.js, stock-art.js'],
  income:['Business income','Stacks per gig','wallet','Active equipment adds separate earnings. The print stand and booking desk scale with fans and venue size. The touring rig scales with venue size.','A purchase may improve the next fee. It cannot fix timing or change the room brief.','market.js, career.js, tourfx.js'],
  home:['Your place','Look & property','home','Move between themed homes. Set your name, choose your outfit, put up a sleeve and change the booth, stage or lights.','Your home is also the way back to practice, your records and the next date.','look.js, market.js, scenery.js'],
  street:['Night Line','Meet the city','map','Walk between neighborhoods, keep the radio playing and find local events. The city changes after career gigs.','Street activities are optional. You can return to practice directly.','city.js, city-night.js, city-tonight.js'],
  friends:['People','Talk & reconnect','duo','Short replies, repeat encounters and invitations build friendships. A familiar face may say hello after seeing you play.','A casual conversation never changes how the master is graded.','city-hello.js, city-chat.js, friend-phone.js'],
  phone:['Phone','Invites & posts','phone','Text friends, hear from promoters, follow invitations and share a recap. A show can become a new connection or a reason to visit again.','Check who is available before choosing help or booking a guest.','friend-phone.js, phone-goals.js, career.js'],
  helpers:['Support','Guests & helpers','crowd','Invite a partner or choose one eligible helper in Plan gig. A friend can lend equipment or turn up on the floor.','Friends affect the scene and opportunities. The musical test stays the same.','gig-plan.js, career.js'],
  streetshow:['Street sets','Clap & play','wave','Dance, play a short set with a friend and visit people between paid dates. Window lights, flyers and familiar faces tie the night together.','Street timing and activities use their own rules, separate from a live set.','city-show.js, city-party.js, city-listening.js'],
  sources:['Choose music','45 tracks · 6 starters','disc','Open Records and select Change track. Audition a starter or edit a 64-bar copy of a booth track.','The original track is still available for a fair comparison.','record-library.js, record-source.js'],
  edit:['Remix','Mix & sound','sliders','Preview a ready-made arrangement or sound. Shuffle both in one step, undo it, or open Fine tune to change the hook and sections.','Hear base switches between the edit and the source at the same tempo.','record-matrix.js, draft-tools.js'],
  sleeve:['Sleeve','Title & artwork','art','Choose a design and ink or shuffle the sleeve. Save & mix puts it on deck A with a suggested partner on B.','A sleeve can change without rewriting the musical arrangement.','record-ui.js, record-art.js'],
  shelf:['Shelf','Saved edits','disc','Keep a playable version for the booth, revisit artwork or export a local file. A release can continue across several gigs.','An editable song file carries the project separately from the career save.','record-shelf.js, record-files.js'],
  files:['Files & video','Export locally','play','Keep an editable song file, export the WAV or work on a music video. Take your mix to VirtualDJ and keep the record code in its title.','Title matching requires fresh deck data. Nothing publishes to a social network.','single-worker.js, record-transfer.js, video-plan.js'],
  spins:['On air','First spin','wave','Play your record in a qualifying career gig. With VirtualDJ, send the title code and actual music for at least eight bars.','A filename or a silent deck alone cannot give you a first spin.','label.js, club-single.js'],
  release:['Release','Sales & fans','star','After a first spin, visit your shelf to choose a route and a room. Play it there successfully, then take it to two more rooms for a gold sleeve.','Record rewards can bring money and listeners without raising your DJ grade.','label.js, career.js']
}

// Every arrow is an explicit dependency or a supported next action.
// Dashes mean optional data. The same stop can belong to several routes.
const routes=[
 {name:'Live set',accent:'#98efdc',start:'ears',
  rows:[['live','ears','grade','gate'],['controls','moves','floor','flair'],['drills','replay','report','wallet']],
  links:'live-ears live-controls? controls-moves? ears-grade grade-gate ears-moves moves-floor floor-flair moves-replay floor-report report-replay replay-drills flair-wallet gate-wallet grade-report moves-flair',
  next:'Compare the same master with and without MIDI. The grade should match. Verify a clean handoff, a slow drift and a deliberate breakdown by ear.'},
 {name:'Practice',accent:'#bed7ff',start:'drills',
  rows:[['lab','drills','booth','ears'],['guest','plan','moves','report'],['scan','compare','journal','replay']],
  links:'lab-drills drills-booth booth-ears guest-drills plan-booth booth-moves ears-moves ears-report moves-report report-replay replay-journal journal-compare scan-compare',
  next:'Turn one timestamp from the report into a repeatable 16-bar exercise with the same transition, a second attempt and a blind listen.'},
 {name:'Career',accent:'#e2f680',start:'gate',
  rows:[['deal','grade','gate','ladder'],['floor','flair','wallet','shop'],['phone','report','income','home']],
  links:'deal-grade grade-gate gate-ladder deal-floor floor-flair flair-wallet gate-wallet wallet-shop shop-income income-wallet shop-home flair-report report-phone',
  next:'Compare beginner, resident and festival earnings over a full season. Check how many successful dates each upgrade takes to pay for itself.'},
 {name:'City life',accent:'#ffba9f',start:'friends',
  rows:[['street','friends','phone','helpers'],['streetshow','guest','deal','floor']],
  links:'street-friends friends-phone phone-helpers street-streetshow friends-guest phone-deal guest-deal deal-floor helpers-floor',
  next:'Let a returning friend mention a particular transition they heard and offer a low-pressure rematch. Keep an immediate way back to practice.'},
 {name:'Records',accent:'#e0b0fa',start:'edit',
  rows:[['sources','edit','sleeve','shelf'],['files','live','spins','booth'],['home','wallet','release','phone']],
  links:'sources-edit edit-sleeve sleeve-shelf edit-files shelf-booth files-live live-spins? booth-spins spins-release release-wallet release-phone wallet-home',
  next:'Make a saved edit the starting point for a two-take blend drill. Let the player choose the take they would play at tonight’s gig.'}
]
const symbols={
 deck:'M2 5h20v14H2z M5 16h4m6 0h4M12 8v8 M10 11a3 3 0 1 0-6 0a3 3 0 1 0 6 0M20 11a3 3 0 1 0-6 0a3 3 0 1 0 6 0',
 wave:'M2 11v3M6 7v10M10 3v18M14 6v12M18 9v6M22 10v3',
 meter:'M3 20V5M3 20h18M8 15V9m5 6V4m5 11V8',
 ticket:'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2',
 sliders:'M5 3v8m0 4v6M3 11h4v4H3zM12 3v3m0 4v11M10 6h4v4h-4zM19 3v11m0 4v3M17 14h4v4h-4z',
 mix:'M2 6h3c8 0 6 12 14 12h3M2 18h3c8 0 6-12 14-12h3M19 3l3 3-3 3m0 6 3 3-3 3',
 crowd:'M8 11a4 4 0 1 0 8 0a4 4 0 1 0-8 0M5 22c0-8 14-8 14 0M5 7a3 3 0 1 0 0 6M19 7a3 3 0 1 1 0 6M2 19q0-4 4-4m16 4q0-4-4-4',
 star:'m12 2 2.8 6.8 7.2.8-5.5 4.8 1.8 7.2-6.3-3.8-6.3 3.8 1.8-7.2L2 9.6l7.2-.8Z',
 paper:'M5 2h10l4 4v16H5zM9 8h4m-4 4h6m-6 4h5',
 play:'M9 6l9 6-9 6zM3 3h18v18H3z',
 wallet:'M20 7H4a2 2 0 0 1 0-4h13v4M2 5v13q0 2 2 2h16v-4m0-9v4M21 11h-5a2.5 2.5 0 0 0 0 5h5z',
 repeat:'M20 10a8 8 0 0 0-14-3L3 10V4m0 6h6M4 14a8 8 0 0 0 14 3l3-3v6m0-6h-6',
 phones:'M3 14v-2a9 9 0 0 1 18 0v2m-18 0h4v7H5q-2 0-2-3Zm18 0h-4v7h2q2 0 2-3Z',
 map:'M3 5l6-3 6 3 6-3v16l-6 3-6-3-6 3zM9 2v16m6-13v16',
 duo:'M2 20v-2c0-5 12-5 12 0v2M4 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0m12-4c5 1 5 7 0 8m1 3c4 0 5 2 5 5',
 bag:'M4 7h16l1 14H3zM8 10V6a4 4 0 1 1 8 0v4',
 home:'M2 11 12 3l10 8M5 9v12h14V9M9 21v-8h6v8',
 phone:'M6 2h12v20H6zM10 5h4m-3 14h2',
 disc:'M2 12a10 10 0 1 1 20 0a10 10 0 1 1-20 0M9 12a3 3 0 1 1 6 0a3 3 0 1 1-6 0M5 12q0-5 6-7m8 7q0 5-6 7',
 art:'M3 3h18v18H3zM3 17l6-6 5 5 3-3 4 4M16 7h1v1h-1z'
}
const css=`
 :host{display:block;container:journey / inline-size;color:#f4f3f7;--ink:#f4f3f7;--muted:#bbbccd;--edge:#413d58;--paper:#131321;--active:#98efdc;font:15px/1.43 "Segoe UI",Arial,sans-serif;text-align:left}
 *{box-sizing:border-box}
 h1,h2,p{margin:0}
 button{font:inherit;cursor:pointer;line-height:1.25;color:inherit}
 button:focus-visible,summary:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
 button:hover,summary:hover{color:var(--active)}
 nav{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:13px}
 nav button{display:inline-flex;gap:9px;align-items:center;padding:8px 14px 8px 9px;border:1px solid var(--edge);border-radius:24px;background:transparent;font-weight:600;font-size:14px}
 nav button[aria-pressed=true]{background:var(--active);color:#14141e;border-color:transparent;font-weight:750}
 nav button[aria-pressed=false]:hover{color:var(--accent);border-color:var(--accent)}
 nav span{width:23px;height:23px;display:inline-grid;place-items:center;border-radius:50%;background:var(--accent);color:#161422;font-weight:850;font-size:12px}
 nav [aria-pressed=true] span{background:#161422;color:var(--active)}
 .scene{border-block:1px solid var(--edge);background-color:var(--paper);background-image:radial-gradient(#3e395355 .8px,transparent .8px);background-size:12px 12px}
 .diagram{position:relative;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:34px clamp(35px,4cqw,52px);padding:18px 26px 18px 10px}
 .links{position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none;color:var(--active)}
 .stop{display:flex;gap:11px;align-items:center;position:relative;min-width:0;min-height:76px;text-align:left;padding:12px;border:1px solid #585571;border-radius:9px;background:#201f31}
 .stop:where(:hover,[aria-pressed=true]){border-color:var(--active)}
 .stop[aria-pressed=true]{background:color-mix(in srgb,var(--active) 13%,#161621);box-shadow:0 0 0 1px var(--active)}
 .stop[aria-pressed=true] b{color:var(--active)}
 .glyph{display:block;flex:none;width:25px;height:25px;color:var(--active)}
 .name{display:grid;gap:4px;min-width:0;line-height:1.22}
 .stop b{font-weight:680;font-size:clamp(14px,1.58cqw,17px);letter-spacing:-.025em}
 .stop small{color:var(--muted);font-size:clamp(12px,1.27cqw,14px);font-weight:450}
 .stop .from{display:none}
 .key{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:0 10px 13px;color:var(--muted);font-size:13px}
 .key span{display:inline-flex;gap:7px;align-items:center}
 .key span:before{content:"";width:23px;border-top:2px solid var(--active)}
 .key span:nth-child(2):before{border-top-style:dashed}
 .key .hidden{display:none}
 .key em{margin-left:auto;font-style:normal}
 .detail{display:grid;grid-template-columns:1.36fr 1fr;gap:8px 34px;padding:17px 9px 10px;min-height:135px;align-content:start}
 h2{font-size:20px;line-height:1.2;font-weight:690;color:var(--active);letter-spacing:-.04em}
 .detail aside{padding:2px 0 0 22px;border-left:1px solid var(--edge)}
 .detail p{margin:6px 0 0;font-size:15px;max-width:76ch;color:#e3e3ee}
 .detail aside b{color:var(--muted);font-size:12px;letter-spacing:.08em;text-transform:uppercase}
 .more{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:0 9px 9px}
 .more span{font-size:13px;color:var(--muted)}
 .more button{padding:3px 0 4px;background:none;color:var(--active);border:0;border-bottom:1px solid var(--edge);font-weight:600;font-size:13px}
 .more button:hover{border-color:var(--active)}
 details{border-top:1px solid var(--edge);margin:8px 9px 0;padding:10px 0 0}
 summary{cursor:pointer;color:var(--muted);font-size:13px;width:fit-content}
 details p{max-width:80ch;margin:9px 0 4px}
 code{font:bold 12px/1.45 Consolas,monospace;color:var(--active);overflow-wrap:anywhere}
 @container journey (max-width:940px){
   .diagram{gap:32px;padding-left:4px;padding-right:20px}
   .stop{padding:10px;gap:8px}
   .glyph{width:20px;height:20px}
   .detail{gap:14px}
   .detail aside{padding-left:15px}
   nav button{padding:7px 9px;gap:6px;font-size:13px}
 }
 @container journey (max-width:810px){
   .glyph{display:none}
   .diagram{gap:30px}
   .stop{min-height:74px}
   nav button{padding:8px 12px}
   nav span{display:none}
 }
 @container journey (max-width:650px){
   .diagram{display:flex;flex-direction:column;gap:5px;padding:8px 0}
   .stop{min-height:50px;display:grid;grid-template-columns:22px minmax(0,1fr) minmax(0,1.02fr);padding:8px 10px}
   .stop .from{display:block;text-align:right;font-size:12px;line-height:1.2;color:#d4d5e2}
   .glyph{display:block}
   .key,.links{display:none}
   .detail{display:block;padding:12px 9px 14px;min-height:0}
   .scene .detail{background:#201f31;border-radius:6px;margin-bottom:4px}
   .detail aside{margin-top:9px;border:none;padding:0}
   .detail p{font-size:14px}
   .detail h2{font-size:17px}
   .more{margin:10px 0 0}
   nav{gap:6px}
   nav button{min-height:40px;padding:7px 11px}
 }
`
const NS='http://www.w3.org/2000/svg'
function node(tag,value,cls){
  const e=document.createElement(tag)
  if(value)e.textContent=value
  if(cls)e.className=cls
  return e
}
function svg(tag,props){
  const el=document.createElementNS(NS,tag)
  for(const [key,value] of Object.entries(props))el.setAttribute(key,value)
  return el
}
function button(label,fn,cls){
  const b=node('button',label,cls);b.type='button';b.onclick=fn
  return b
}
function wire(board,surface,edges,stops){
  const box=board.getBoundingClientRect()
  if(!box.width||!surface.getBoundingClientRect().width)return
  const rect=id=>{
    const r=stops.get(id).getBoundingClientRect()
    return {x:r.left-box.left+r.width/2,y:r.top-box.top+r.height/2,
      l:r.left-box.left,t:r.top-box.top,r:r.right-box.left,b:r.bottom-box.top}
  }
  const defs=svg('defs',{}),head=svg('marker',{id:'tip',refX:7,refY:4,markerWidth:9,markerHeight:9,markerUnits:'userSpaceOnUse',orient:'auto'})
  head.append(svg('path',{d:'M1 1L7 4L1 7',stroke:'var(--active)','stroke-width':1.6,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}))
  defs.append(head);surface.replaceChildren(defs)
  for(const [a,b,extra] of edges){
    const A=rect(a),B=rect(b),right=A.x<B.x,down=A.y<B.y
    const start=right?A.r+3:A.l-3,end=right?B.l-4:B.r+4
    let d
    if(a==='moves'&&b==='flair')d='M'+(A.r-16)+' '+(A.t-3)+'v-12H'+(B.l+16)+'V'+(B.t-4)
    else if(Math.abs(A.y-B.y)<1)d='M'+start+' '+A.y+'H'+end
    else if(Math.abs(A.x-B.x)>1){
      const mid=(A.y+B.y)/2
      const begin=A.x+(right?1:-1)*(A.r-A.x)*.58,stop=B.x+(right?-1:1)*(B.r-B.x)*.58
      d='M'+begin+' '+(down?A.b+3:A.t-3)+'V'+mid+'H'+stop+'V'+(down?B.t-4:B.b+4)
    }else if(Math.abs(A.y-B.y)>1.8*(A.b-A.t+30)){
      const lane=Math.min(box.width-6,A.r+11)
      d=a==='gate'?'M'+(A.r+2)+' '+A.y+'H'+lane+'V'+B.y+'H'+(B.r+3):
        'M'+(A.r-17)+' '+(A.b+3)+'v12H'+lane+'V'+(B.t-13)+'H'+(B.r-17)+'V'+(B.t-4)
    }else d='M'+A.x+' '+(down?A.b+3:A.t-3)+'V'+(down?B.t-4:B.b+4)
    const attrs={d,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'}
    surface.append(svg('path',{...attrs,stroke:'var(--paper)','stroke-width':6}))
    surface.append(svg('path',{...attrs,stroke:'var(--active)','stroke-width':1.8,
      'stroke-dasharray':extra?'4 4':'none','marker-end':'url(#tip)'}))
  }
}
class SystemMap extends HTMLElement{
  connectedCallback(){
    if(this.shadowRoot){this.observe.observe(this.board);return}
    const root=this.attachShadow({mode:'open'})
    const nav=node('nav'),scene=node('div',null,'scene'),board=node('div',null,'diagram')
    this.board=board
    nav.setAttribute('aria-label','Systems')
    const surface=svg('svg',{class:'links','aria-hidden':'true'})
    const key=node('div',null,'key'),opt=node('span','Optional signal')
    key.append(node('span','Connects to'),opt,node('em','Select any stop to see how it works'))
    scene.append(board,key)
    const panel=node('div',null,'detail'),more=node('div',null,'more')
    panel.setAttribute('aria-live','polite');panel.setAttribute('aria-atomic','true')
    const notes=node('details'),under=node('code'),next=node('p')
    notes.append(node('summary','Design notes & source files'),next,under)
    root.append(node('style',css),nav,scene,panel,more,notes)
    let links=[],selected='',current=0,compact=null
    const stops=new Map()
    function fit(){
      const small=!surface.getBoundingClientRect().width
      if(small!==compact){
        if(small)stops.get(selected)?.after(panel)
        else scene.after(panel)
        compact=small
      }
      if(!small)wire(board,surface,links,stops)
    }
    function show(id){
      selected=id
      const [name,,,action,caution,files]=systems[id]
      for(const [key,b] of stops)b.setAttribute('aria-pressed',String(id===key))
      const first=node('div'),second=node('aside')
      first.append(node('h2',name),node('p',action))
      second.append(node('b','Worth knowing'),node('p',caution))
      panel.replaceChildren(first,second)
      if(compact)stops.get(id).after(panel)
      under.textContent=files
      more.replaceChildren()
      for(const [index,r] of routes.entries()){
        if(index===current||!r.rows.flat().includes(id))continue
        if(!more.children.length)more.append(node('span','Also in'))
        more.append(button(r.name+' ↗',()=>{
          route(index,id)
          stops.get(id).focus()
          stops.get(id).scrollIntoView({block:'nearest'})
        }))
      }
      more.hidden=more.children.length===0
    }
    const route=(index,id=routes[index].start)=>{
      const r=routes[index]
      current=index;compact=null
      this.style.setProperty('--active',r.accent)
      for(const [i,b] of [...nav.children].entries())b.setAttribute('aria-pressed',String(i===index))
      links=r.links.split(' ').map(l=>[...l.replace('?','').split('-'),l.endsWith('?')])
      opt.classList.toggle('hidden',!links.some(([, ,optional])=>optional))
      board.replaceChildren(surface);stops.clear()
      for(const key of r.rows.flat()){
        const [title,sub,glyph]=systems[key]
        const from=links.filter(([,b])=>b===key).map(([a,,optional])=>systems[a][0]+(optional?' (optional)':''))
        const to=links.filter(([a])=>a===key).map(([,b])=>systems[b][0])
        const icon=svg('svg',{class:'glyph',viewBox:'0 0 24 24','aria-hidden':'true'})
        icon.append(svg('path',{d:symbols[glyph],stroke:'currentColor',fill:'none','stroke-width':1.7,'stroke-linejoin':'round','stroke-linecap':'round'}))
        const stop=button('',()=>{
          show(key)
          panel.scrollIntoView({block:'nearest'})
        },'stop'),name=node('span',null,'name')
        name.append(node('b',title),node('small',sub))
        stop.dataset.system=key
        stop.setAttribute('aria-label',[title,sub,from.length?'From '+from.join(', '):'',to.length?'To '+to.join(', '):''].filter(Boolean).join('. '))
        stop.append(icon,name,node('span',from.length?'From '+from.join(' + '):'Start here','from'))
        board.append(stop);stops.set(key,stop)
      }
      next.textContent='Next idea · '+r.next
      show(id);fit()
    }
    routes.forEach((r,i)=>{
      const b=button(r.name,()=>route(i))
      b.prepend(node('span',String(i+1)));b.style.setProperty('--accent',r.accent)
      nav.append(b)
    })
    route(0)
    this.observe=new ResizeObserver(fit)
    this.observe.observe(board)
  }
  disconnectedCallback(){this.observe.disconnect()}
}
customElements.define('nightshift-map',SystemMap)
})()
