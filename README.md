# Nightshift · DJ Lab

Practice a real DJ set in a fictional New York. Bring up the master in VirtualDJ or mix 45 original tracks with a mouse and keyboard. Watch the floor respond to a long blend, a change of pace or a clean cut. Replay the handoff with the promoter’s notes, then take the next booking.

[Download 0.25.0 preview source](https://github.com/sawyer7x7/nightshift-dj-lab/archive/refs/heads/desktop/decks.zip) · [Windows and controls](Desktop.md) · [Practice sessions](Practice.md) · [VirtualDJ and FLX10](Soundcheck.md) · [Steam release plan](Steam.md) · [How it works](docs/Practice-plan.md)

![Nightshift desktop decks with two melodic house tracks and a live view of the dance floor](docs/booth.png)

**Already playing VirtualDJ?** Choose **Source → VirtualDJ → Start gig**. Bring a track up on the master when you see **Play your first track**. The clock waits for music. Check [the signal path](Soundcheck.md#start-a-virtualdj-gig) if you need help. Use **? → Systems** or open [public/systems.html](public/systems.html) locally to follow the connections between the booth, crowd and career.

## Play on your computer

This is the **desktop/decks** development branch. It also includes Booth Replay and the Night Line city. The [stable 0.12 game](https://github.com/sawyer7x7/nightshift-dj-lab/tree/main) is available separately. Back up your career in **Phone → Saves** before switching versions.

1. Install **Node.js 22.12 or later**. Download the preview source above and extract the entire folder. The browser edition includes its libraries and needs no npm install.
2. Double-click **Start Nightshift.cmd** on Windows or run `node server.mjs` from the extracted folder.
3. Open [Nightshift on this PC](http://127.0.0.1:48273/) in a WebGL 2 browser with hardware acceleration. Keep the server running while you play. Press **Ctrl+C** in the terminal to stop it.

For the **Windows app**, run `npm ci` and `npm run windows` on Windows x64. Launch **Nightshift.exe** in the resulting folder under `release`. This preview is unsigned. Keep the entire folder together. See [the desktop guide](Desktop.md) for controls, sound routing and save locations.

## Your first night

Choose **Desktop decks → Mix** in the bedroom. Select **First handoff** under **Practice**, check **Record WAV** for a replay and enter the booth. Follow the highlighted controls. Each deck counts 1–16 in four groups of four. Two passes give you eight bars of 4/4.

- Start the left deck with **A**. Press **F** to sync the right deck, then **D** to launch it on the next beat. **Sync** also turns on **Grid**. You choose where the phrases meet.
- **M** switches between Mix and the last detailed setup. **R** changes between Controller and Club players. **Shift + V** leaves just waves, beat counters and the fader. Click the stage or press **Esc** to return. **H** shows the crowd alone.
- **K** shows three suggested records based on the lead deck’s tempo, key and energy. A card names the paused deck it will load.
- Click the **pin** to keep favorite controls on both sides. Right-click a stem, bass swap, Echo, Dub or Roll to pin it. **Tab** or **Tools** brings back the toolbars during playback.
- Open **FX** on either deck. **Roll** starts at half a beat. **Echo**, **Dub** and **Gate** start at a quarter beat. Tap **Brake** for a two-beat slip that returns in time. See [Deck effects](Desktop.md#deck-effects).
- **L** splits cue and master in headphones. **O** covers BPM, counts and waveforms to practice by ear. **N** marks a moment.
- **End set** opens a summary. Select the graph to explore the timeline, **Mix** for handoffs and **Notes** for all feedback. Save the WAV before closing the report.

Click the cover of a paused deck to swap records. Search by track, sound, key or BPM. Click a cover to listen privately and switch between **Intro** and **Hook**. Search **jazz** for 15 instrumental house tracks. The **Solo** pad controls the featured instrument. Choose **WAV** to export one track with cues.

**Taking the music to VirtualDJ** · Run `npm run music` to render 45 desktop tracks, six guest tracks and eight practice tracks. Allow about 1.5 GB. In `release/Nightshift Music 0.25.0/Desktop crate`, open `Nightshift.m3u8` for the full library or `Jazz House.m3u8` for the 15 instrumentals in tempo order. That folder also contains cue sheets. To start with just two records, run `npm run club -- --fresh C03 C04`. Without `--fresh`, the individual print commands use their original folders and keep existing WAVs.

**Set length** · Free mixes start at 10 minutes, drills at 2 and career gigs at 30. Pick a length once and the game remembers it separately for each mode on this device. A saved set plan keeps its own length.

**Try an edit** · Choose **Records → Remix → Change track**. Pick **Glass Horizon**, tap **Double drop** and **Deep**, then **Save & mix**. You get a copy on deck A and a different song on B. The original stays in the library. You can play the entire career without editing a record.

**Quick tour** · Open **Free play → 32s soundcheck** to watch the crowd. To try the guided set builder, open **Free play → Set builder → Try a short set → Play here**.

**Live hardware** · VirtualDJ and DDJ-FLX10 inputs are optional. The integration has been tested with simulated signals. Verify routing, headphone isolation and latency in a private rehearsal before using it at a show. The experimental [Windows Master FX source and build notes](Master%20link/Read%20first.md) are included separately. No compiled plug-in ships in this repository.

**Playing through a DDJ-FLX10?** Open VirtualDJ, then choose **Source → VirtualDJ → Start gig** at your booking. Allow audio if asked. The clock stays at **00:00** until your first track reaches the master. Use **Start practice** for Free play. [Check your audio path](Soundcheck.md#start-a-virtualdj-gig).

Deck data and MIDI are optional. To see controller activity, choose **Inputs → FLX10 → Enable MIDI**. Move a fader and check for **Live**. [Troubleshoot MIDI](Soundcheck.md#optional-flx10-input).

## Find your way

**City**, **Phone**, **Shop** and **Records** live on the home dock. Use **More** for Customize, Calendar, B2B and Cue Lab. At a booking, **Change venue** opens the gallery. **Mix options** shows settings for that source. **Plan gig** has separate tabs for payment terms, support and challenges.

**Phone → Goals** shows your next booking, tour stop or venue unlock. The green button opens setup without starting the set. On your first night it opens the career map. Tap **Collections**, **People & crowd** or **Venues** for the full lists.

## Explore Night Line

![Second Spin, The Walkups and Side A on East Line](docs/east-line.png)

Choose **City** from home. Walk with **WASD** or the arrow keys, hold **Shift** to run and press **E** to talk or enter. Click a destination or press **M** for the map. At a venue, choose **Practice**, **Career booking** if unlocked, **Guestbook** or **Back outside**.

**Map → Places** shows the signs from the street. Look for Second Spin’s vinyl crates on East Line, the truss lights at Prism Works on Factory Row, the miniature homes at Night Keys on Coral Point and the On Tour merch trailer at Station 09. Click anywhere on the shopfront to walk to the door. Your latest saved sleeve appears in Second Spin’s window. A residency adds your artist name to the venue entrance.

**R** starts the street radio. Press **X** or tap **Skip** for the next track. Your song follows you on the train, into shops and back home. Sets, lessons and music activities pause it and leave your place in the song. Press **R** again to stop. **G** dances, **C** changes the camera and **T** opens your tape.

![Nate walking up to ask about a set at Sublevel](docs/walk-up.png)

Pause on the sidewalk for a few seconds. Someone may come over, especially if they caught a recent set. Tap a reply or press **1** or **2**. Pick **Keep talking** for a longer chat, or just walk away. **Esc** waves goodbye. A quick hello is optional and leaves your friendship and gig score alone.

Look for **Tonight** in City or at the top of your texts. There’s at most one plan per career night. Choose **Maybe later** to tuck it away on the map. You can ignore it with no penalty. Your first outing earns up to one heart. A replay is just for fun.

- **Photo walk** lets you choose a pose with a friend. Save a PNG or keep a shot in **Phone → Pulse → Photo roll**. A full roll keeps all eight photos safe.
- **Walk to a gig** takes you and a friend to an unlocked venue. They might remember a moment from your last set. Decide at the door whether to play.
- **Street parties** rotate every third career night. Listen for four beats, then repeat the lit beats under **You** with **Space** or **Clap**. Both halves stay visible. Watch the dot and the underline on your next clap. You can also just dance. The exercise has no effect on the promoter’s grade.

![A clap and response round with Nate in the street](docs/echo.png)

Look for a friend’s name above the venue. Tap their hello when the music starts to see them on **Fan Cam**. Open **Phone → Friends** and pick a portrait to see **Nights together**. When a dancer reacts to a mix move, the visit can include its timestamp.

![A souvenir with Nate outside Moonwax on Factory Row](docs/night-photo.png)

Tap a name or pick **Map → People**. Reply with **1** or **2**, then ask a follow-up or say **See you**. Either reply counts. **Hang out** lets you learn a dance, invite someone over or ask for help.

Open **Phone → Friends** to catch up after a career gig. Tap a portrait to check an invitation or revisit a conversation. Friends can also introduce you to someone new.

![Chatting with Zig about last night’s photos on East Line](docs/zig.png)

Chat with the same person on three different nights to unlock a flyer and a **32-second street show**. Choose what comes in on the next 16-count or leave your friend in charge. Finish the last phrase to save your arrangement. Open the flyer to export a PNG and a stereo WAV with four cue markers. [Play a street show](Desktop.md#street-friendships)

![A street show with two upcoming mix choices](docs/street-show.png)

**City tape** is a separate listening game. Compare two short takes, earn a loop from each neighbor and arrange all eight parts. Choose a column to hear the mix from that point. **Mix WAV** exports your 64-second arrangement. **Loop pack** includes the collected parts and a cue sheet.

![Night Line pedestrians and the Canal Jam marquee in Factory Row](docs/canal-jam.png)

For a set review, open **Mix journal → Booth replay → Try Trade places**. Practice identifying the bass handoff by ear, then compare the deck and crowd timelines.


| I want to… | Start here |
| --- | --- |
| Mix without a controller | **Desktop decks → First handoff**. Press **A** to start the left record. Use **?** in the booth for the full key guide. |
| Practice beatmatching | **Desktop decks → Match by ear**. Try **L** on headphones and **O** to cover the beat grids. Check your timing before you mix out. |
| See the crowd in under a minute | **Free play → 32s soundcheck**. Choose a venue and press Play. Try 7 then V to watch someone dance. |
| Learn on headphones | **More → Cue Lab → Warm-up**. After four short listens, work on the suggested skill. |
| Read a guest’s request | **More → Cue Lab → Read the floor → Nate**. Choose between three mixes, watch the floor and [compare the exchange](Practice.md#read-the-floor). |
| Check my bass swap on the FLX10 | **More → Cue Lab → Mix room → Check my mix**. Choose **Afterglow** and try the [two-deck drill](Practice.md#check-my-mix). |
| Mix a whole set on headphones | **More → Cue Lab → Set builder → Try a short set → Play here**. [Use both decks](Practice.md#play-here), then inspect the fader, bass exchange and grid timing. |
| See what I did on two decks | **Mix journal → Booth replay**. Try **Trade places** for a [listening challenge](Practice.md#booth-replay), then open a replay from a live set. |
| Train my ears on a whole handoff | Choose **Mystery mix** in the same drill. Listen to the example before calling the timing and low end. |
| Rehearse a ten-minute slot | **More → Cue Lab → Set builder → One more sunrise → Listen**. [Build a reference mix](Practice.md#plan-a-set) or take the seven tracks to VirtualDJ. |
| Use my own music right now | **More → Cue Lab → Scan a set** for a recording, or **Inputs → Music → Check routing** for a live master. |
| Put your own spin on a track | **Records → Remix → Save & mix**. [Try a longer blend](Practice.md#play-your-own-hook) |
| Play through the story | **Artist → Save look → Play bedroom mix**. Your first paid booking is a small bar. |
| Trade records with another DJ | **More → B2B**. Try the in-game decks first, or let the game follow a guest WAV from your VirtualDJ master. Use B on the first beat of your blend and M on the low swap. [Handoff instructions](Soundcheck.md#back-to-back-on-real-decks) |
| Run visuals on another screen | **Camera ⌄ → Open output**. Move that window to the second display. Double-click for fullscreen. |
| See keys or find a feature | Click the **Nightshift** name or press **?**. The field guide has a practice path and VirtualDJ checklist. |

## Life in the bedroom

1. Open **More → Customize** to choose an artist name. DJ SOY is the default for new careers. Drag your character to rotate. Open **Face** or **Hair & makeup** for a close-up. **Shuffle** changes only the open group and uses owned choices. **See eyes** hides eyewear in the preview while leaving it equipped. Try fabric prints in **Tops**. The **First light** collection uses only starter items. Try a look and check the cost before committing. Appearance, motion preferences and purchases have no input into the audio grade.
2. **Crowd → Lead the room** opens during soundcheck, freestyle, timing games, recordings and live sets. The next dance beat starts an eight-count call. Very fast sets use half-time. Look at your character on camera 6, then the room on 2. Some guests keep doing their own thing. Watch for phones, pair dances and rests. Voluntary stage calls have a separate count in the report. They do not add points or change the dance simulation. **Auto** starts off each night. Enabling it lets your character cue an occasional gesture on a detected musical change. Optional crowd sound adds two return claps and cheers in generated gigs only. No controls go to VirtualDJ. See [an eight-count exercise](Practice.md#lead-the-room).

**More → Customize → Artist → Try moves…** lets you see how an outfit moves without buying anything. Rotate the model, set a dance, then try the four calls. **My groove** uses your selected booth style. The dance preview resets on close. **Moon patrol**, **Peach club** and **Courtside** include matching artist, stage and room styles. Each tab applies separately. Preview freely and check the itemized price before saving. New hats, shoes, eyewear, tops and bottoms are in Side A. Hair, build and signature moves are free.

In **More → Customize → Stage & vibe**, preview the booth, room, emblem, lighting and LED program at any venue. In **More → Customize → Home**, try furniture, sky views, fabrics, lights, displays and a pet. Three presets can hold complete looks. New careers start with $40 and one or two basics per paid category. Cash is shown in whole in-game dollars. Earlier saves keep their exact balance and purchases. There are no real-money transactions. You can change physical traits for free.
3. **Bedroom mix** teaches Q, W, D and F over 32 seconds. Finish, attempt at least two cues in their windows, and match at least one to earn $50 once. **Career** leaves the lesson available.
4. **Phone → Friends → Zig → Invite over** starts a conversation or a practice routine. One visit each night can gain hearts. Try three correct cues for two hearts. Mentor workshops offer a longer path and collectible slipmats.
5. Open the **Career map** at home to see the next room, its requirements and expected pay. Choose **Play career** to book a set. Take the standard fee, choose a challenge, or plan the gig with a helper. **More → Calendar** offers competing dates. Take one or play a normal gig. Check the terms before agreeing to a battle, a split fee or an upfront cost.
6. Afterward, read the promoter's notes and look at **Read the room**. A regular may remember a record or favorite move on another night. Open **Post recap** for a fan highlight, thank-you or gear feature. Attach a picture from the gig. Pulse and texts are fictional and stay in the game.

## Eight bookings, ten locations

Velvet Room and Skyline FM are open from the start. Earn a rebooking at either one to play Sublevel. After that, get rebooked at your newest stop and collect the REP shown below. The two alternative stages share the same date, guest list and progress as their parent room. Try any location in Free play.

| Stop | Location | Promoter | Room | Total REP for next stop |
| --- | --- | --- | --- | ---: |
| 1 | Velvet Room | Jo | Small bar | 70 |
| 2 | Skyline FM | Lux | Rooftop | 70 |
| 3 | Sublevel or Cellar 04 | Mika | Club or Essex Cut basement | 140 |
| 4 | Sunbreak | Sol | Beach | 210 |
| 5 | Greenline | Dev | Park | 280 |
| 6 | Freight 9 or Pier 19 | Kit | Freight hall or waterfront warehouse | 350 |
| 7 | Lunar Bowl | Nico | Amphitheater | 420 |
| 8 | High Voltage | Rae | Festival | Encore |

Play **five minutes of music** and reach **70/100** to lock in a rebooking. On the in-game decks, make a handoff too. End the set after the lock and you keep the date, tips and at least 70 REP. The final score still reflects your whole performance. Three rebookings at one stop earn residency and add $60 to future base fees there. Four hearts with its promoter add $25.

Each rebooked stop earns a poster. Rebook at **Cellar 04** and **Pier 19** to collect two additional prints. Open the tour map, choose an edition and select **Hang at home** or save its PNG. Each home remembers its own wall.

### Life between sets

- **Shop → Picks** shows three items at a time. **More picks** switches shelves. Choose **Can afford** to browse everything in reach. Pin an item to see how much more to save and the estimated number of successful gigs. Change the length to compare pay at the suggested venue. **Money → Ledger** lists transactions. **Booth** groups decks, records and stage equipment. **Home** groups decor and properties. You can win every venue with the starter rig.
- **Deck upgrades** give a single discount of 40% of the list price of the most expensive cheaper deck you own, rounded to the nearest dollar. For example, Link 4 costs $295. Once you own it, Vision 4 costs $592. You keep both. Changing gear never buys a higher grade.
- **Night Keys** lets you move freely among owned addresses. Each has its own decor. Start in the bedroom, then save for the Canal loft ($620), Sunset bungalow ($1,150), Pine lodge ($1,800), Orbital studio ($2,950) or The Glasshouse ($4,800). Display signed records, a poster, a picture from a set or your tour cassettes.
- **Gig pay** for a successful standard 10, 30 or 60 minute finish is **$240, $535 or $1,015** at Velvet Room and **$541, $990 or $1,715** at High Voltage. This includes a finish bonus. A locked early exit pays for music played and skips the finish bonus. An eligible miss earns 65% of the base fee plus the time and finish bonuses. Short arcade showcases can earn spending money without consuming a booking.
- **Business** income stacks. A Print stand brings $35–$95 per full gig, a Booking desk brings $42–$120 and a Touring rig brings $65–$128. See the props at home or onstage. A purchase cannot change your score.
- **More → Calendar → My tours** unlocks after rebookings at three different venues. Choose a name and three stops in order. Try Hometown, Double bill, Prime time or Festival return as they open up. Only the next matching paid gig advances the route. DIY is free. Print shop costs $60 up front and returns $30 per rebooking. Merch truck costs $150 and returns $70. Both add fans. Win each challenge for its cassette.
- **Tour films.** Open a winning tour, play its three-scene film, or export the soundtrack as a WAV. **Make video** runs the reel in real time for a 720p WebM. Keep the tab visible while rendering. The reel uses an original track and recreated scenes. Your live mix, private backdrop and camera feed stay out of the film.

### The Guestbook

Find the **Guestbook** in Phone, Calendar, the field guide or the receipt after a paid set. Each of the eight regulars has a two-night story in a different room. Finish a career set there to get the invitation. A tough first night can start a story too. Existing careers with a booking in their history or a rebooking in that room can start right away.

1. Pick someone and read their invitation. Try **Rehearse** to hear three arrangements in Cue Lab before you reply. Practice stays outside the calendar.
2. Select how you expect to play. The metric labels reflect that mode, including how many prompts to hit on a guided pattern. Choose a reply. One option uses the score or a mix rating. The other calls for a move or a crowd reaction. The reply goes into the character’s in-game thread. Pick it again to pause that request, or switch to the other answer.
3. **Set up this gig** opens the room. Your input can still be changed. Finish a qualifying set at that venue. A date and a story can progress together. Check any held booking before playing a different room. Only the story waits indefinitely. Early endings and free play leave it open.
4. Guided patterns include two prompts for a requested sequence. On Freestyle or live input you pick your own moment. For deck and stem requests, [check readings](Soundcheck.md#guestbook-and-optional-challenges) first. A recording can confirm an energy change but cannot supply deck or stem positions.
5. Meet the first goal for **$15 and 5 fans**, then choose your finale. The finale also requires a rebooking. Its first answer earns **$35 and 8 fans**, its second **$15 and 24 fans**. Each first-time chapter adds one heart, up to five. All rewards are separate from the promoter grade. After a miss, the Guestbook shows what was measured and a specific thing to try.
6. Finish both returns to earn a signed postcard. **Pin at home** clips a favorite to the booth at the current property. **Save PNG** includes your current artist name. **Try a different ending** preserves your collection. Each regular has four possible endings. Replays still earn ordinary gig pay and REP. Story bonuses are paid once per chapter.

## Make and release a record

![Kite Parade in Remix with Long blend and Disco selected](docs/quick-edit.png)

1. Open **Records → Remix** at home. Play the current track or use **Change track** to find a starter or one of the 45 booth tracks. A booth edit keeps the song’s hook, tempo and key in a 64-bar arrangement. The editor works with built-in tracks and Nightshift song files.
2. Tap a **Mix** or **Sound** for an eight-bar listen. Try **Long blend** to make room for a handoff. **Hear base** and **Hear edit** switch versions in time at your chosen tempo. Try **Shuffle edit** and **Undo** for another take. Click the cover for six sleeve styles and six palettes. **Save & mix** opens Free play. **Save to shelf** keeps a copy for later.
3. For finer control, open **Fine tune → Hook grid**. Each column is a sixteenth note. In **Sections & sounds**, toggle six parts across eight sections, change instruments or invite a guest after two hearts. **Fill gaps** can repair an incomplete draft.
4. The draft autosaves separately from the twelve free shelf slots. **Shelf → Edit sleeve** changes the title and art until release. **Frame here** hangs it at home. **LEDs** shows it onstage. **Remix** copies the music into your draft. Removing a record also removes its history. Back up your career first.
5. Try [a practice pair](Practice.md#play-your-own-hook) in **Mix room** or use **Export** for the full stereo WAV, isolated parts, an instrumental, a cue sheet or a cover PNG. To try the example, choose **Files → Open song** and select [Midnight Skyline](Examples/Midnight%20Skyline.nightshift.json). Save your current draft before replacing it.
6. To meet Bea, finish an eligible paid gig with the record audible for at least eight bars. Use **Shelf → Desktop decks → Career gig**, play a short **Arcade pads** version or [use the WAV in VirtualDJ](Soundcheck.md#perform-a-nightshift-record). On **Shelf**, choose a route and an unlocked venue. **Plan release** keeps the party there until you change it or earn a repeat booking with the record.

| Fictional deal | Release party | Each of two more venues | Total possible |
| --- | --- | --- | --- |
| Self-release with Zig | $20 · 9 fans | $36 · 9 fans | $92 · 27 fans |
| Lunar Radio with Bea | $55 · 28 fans | $10 · 16 fans | $75 · 60 fans |

Get rebooked with the record at three different venues, starting with the release party, to earn a gold sleeve. These bonuses affect cash and fans only. You can earn one record bonus per gig. All deals, messages and radio plays stay inside the game.

### One download for the decks

Choose **Export → Studio ZIP**. You get a custom practice sheet, a small editable .nightshift.json file, the sleeve, a section cue sheet, the 64-bar release and instrumental, every nonempty stem and both 40-bar exercise WAVs. The button estimates the download size. Leave the Records window open until it finishes. **Cancel ZIP** stops the render. You can save one part at a time on a lower-memory computer.

**Song file ↓** works even on an unfinished draft. On another computer unzip the pack and choose **Records → Open song**. Preview the file, save the existing draft if you want it, then choose **Replace draft**. Your other demos, messages and cash stay where they are. A guest contribution still needs two hearts with that musician. The editable file contains notes, arrangement, tempo, title, design settings and any video shot list. The filenames, WAV tags, guide and cover use the artist name. Check those before sharing.

### Direct a music video

The repository includes two ready-to-edit music video examples under **Examples**. Choose **Records → Files → Open song**. Use **Four rooms** for a 62-second wide cut or **Beach to festival** for a 31-second vertical cut. Save any existing draft before replacing it. Open **Video**.

1. In **Records**, open a draft or select a saved record on the shelf. Click **Video ↗**. Try the **Bedroom to headline** shot list. Press **Play**, listen for the next change, then pause or scrub. The volume slider changes what you hear while editing. The video uses the full stereo print.
2. Set **Start** and **Length** to choose 8–64 bars. Select a section on the timeline to jump there. A **+** brings that section and the intervening bars into the cut. Each cell shows six lights in the order used in Arrange. Hover for the instrument names.
3. Set one location, camera and featured fan per section. **Director** changes shots every two bars in a venue or four at home. Try **Face cam** and **Footwork**. Your current home, artist, gear and lights appear. Camera motion and gentle-light preferences carry over. Personal images, videos, desktop, live inputs and microphones stay out.
4. Choose landscape, vertical or square. Add titles or a music channel graphic, or choose **Clean**. **Sleeve on LEDs** is separate. **Save still** makes a PNG. **Make video** writes a locally rendered 30 fps movie with 48 kHz stereo audio. **Auto** tries MP4, then WebM. Use an up-to-date desktop browser with WebCodecs. Video encoding and format availability depend on the browser and system.
5. Leave the editor open until the download starts. **Cancel export** or Esc stops the render. **Save again** retrieves the last finished video until you close the editor or finish another movie. Use **Undo** and **Redo** to restore cuts within a session. A long movie uses more memory. Try an eight-bar cut first.
6. Shot lists save with your career and travel in **Song file ↓** and **Studio ZIP**. A file carries the shot choices only. Opening it uses your current rooms, cast, look and lights. Saving to the shelf copies the draft’s shots. The movies themselves live in your downloads. The editor changes no scores, currency or friendships.

## Playable decks

Use **Free play** for all ten locations with no reputation change. The soundcheck is a hands-off house loop with a bass swap, break and return. **Playable decks** starts with Orbit house at 120 BPM and supports seven additional original records across disco, house, breaks, hip-hop and dub. A quick gig lasts 128 beats, about 44 to 94 seconds including your own records. A guest warm-up comes first in a back-to-back set.

| Key | Move | Freestyle behavior |
| --- | --- | --- |
| Q | Blend | Bring keys and plucks together over eight beats. Drag the crossfader or use comma and period to change their balance manually. |
| W | Bass swap | Switch the active bass line while the two melodic parts keep their balance. |
| E | Drum fill | Toggle extra percussion. |
| R | Deck cut | Cut to the other side and take its bass. |
| A | Vocal chop | Toggle a pitched, wordless synthesized hook. |
| S | Mashup | Layer both melodies with the vocal. |
| D | Break | Drop the kick and bass for up to 16 beats. |
| F | Drop | Bring the rhythm and lead back early. |
| Space | Echo | With Link 4 or better, send one beat to an echo. Allow four beats between throws. |

**Warm-up, Club and Rush** give 8, 16 or 24 cues. Tap the highlighted pad just before the downbeat. The score combines timing, matching and longest streak. Attempt half the cues within their windows and match at least one. The bedroom routine uses four prompts.

**Freestyle** has no prescribed move. Aim for the venue's changing energy target, time moves to the beat, let them breathe, and vary your choices. The score combines energy arc (31%), timing (29%), phrases played (22%) and variety (18%). Work in at least four of the eight phrases to qualify. A sustained manual blend or a full crossfader handoff also counts. All these controls operate on Nightshift’s own music only.

## Set builder

Open **More → Cue Lab → Set builder**. You can also use **Mix options → Set builder** with a supported source at a venue. Pick **One more sunrise** for a full ten-minute example. The timeline compares your energy ratings to the venue brief. Select a track, then **Transition** to see when to cue it. Try the move by hand on the two practice decks. **Side streets** changes pace and **Last call** is a three-record warm-up. The plans in **Examples** open with **Open plan**.

Use **Import playlist** for local M3U or CSV exports and **Add audio** to attach your own records. **Play live** takes the plan to the next matching gig. Mark entries in Coach or Mini, or connect deck readings for automatic on-air title matches. The report lets you inspect each entry. There is no penalty for changing course. [Plan a set](Practice.md#plan-a-set) · [Use it with VirtualDJ](Soundcheck.md#follow-a-planned-set)

### Play here with two decks

Choose **Try a short set**, then **Play here**. Keep **Match & cue** for the first pass. Press **Q** and **W** before the entry to ride the blend and trade the bass at the midpoint. Press both again after the first record finishes. Add **E** for an outgoing hook and release it with **E** at the swap. Turn on **Keep WAV** before the run to listen back. The report’s **Inspect moves** view follows both channels in quarter beats. [First set and keyboard controls](Practice.md#play-here)

A set can use your own attached music, Nightshift songs and Practice crate tracks together. Speed changes pitch and only the built-in records have isolated hooks. Cue uses the same playback output as the master. It lets you listen to a different signal from the one the game measures. Use headphones, especially if the computer output feeds speakers. Use **Play live** for VirtualDJ and physical hardware.

## Live and recorded sets

Choose **VirtualDJ**, **Live input** or **Local audio file**. The browser edition also offers compatible application audio capture. Follow [Soundcheck](Soundcheck.md) to test whether private cue and speech stay out. Free play uses your actual time to judge the opening, middle and close. Stop early for a review. Select one of the four score bars for a listening tip. [See the weights and flair rules](Practice.md#how-live-and-recorded-grades-work).

### Booth replay

After a live set, local recording or Set builder performance, choose **Booth replay** in Promoter notes. Scrub the meters, inspect the low EQ and stem controls where reported, and compare movement on either side of a marker. Use **Floor view** to animate a new audience in that venue. The percentages above it represent the original simulated room. **Listen first** hides the evidence and lets you tap when you hear a change.

A replay file keeps the measurements, tags and selected controller movements. Track names are optional. Audio is separate. Keep a VirtualDJ master recording if you want full playback. **Find start** compares level changes to suggest a file offset. Verify the result with your ears. [Try the example](Practice.md#booth-replay) · [Using live clips and matching recordings](Soundcheck.md#review-the-booth)

## Show controls

| Key | During a set |
| --- | --- |
| 0 | Automatic director. |
| 1–4 | Stage, booth, floor and crane. At home, try the room, booth, bed and records. |
| 5 / 6 | Front row and artist close-up. |
| 7, arrows, V | Follow a guest, change guests or see their footwork. |
| 8 / 9 | Back floor and decks. Watch who takes a break and which deck is in the mix. |
| L, Shift + 1–4, Shift + 0 | Lighting desk, hold a cue, resume the plan. |
| J, Shift + 5–8 | Lead an eight-count gesture. Try claps, a wave, a hook or a crouch and lift. |
| P / H | Take a picture or hide controls. Escape restores the controls. |
| C / B / M / T | On live audio and recordings, coach, set bar one, mark a moment or tap the pulse. Mix room has different keys. |
| Volume | Game audio, previews and file playback. Live master and headphone volume stay under your control. Enable crowd cheers in **Inputs → Game** for soundcheck or playable gigs. |

Each dancer has a build, timing, stamina, musical preferences and a movement style. Guests draw from 38 steps and eight quieter listening poses. **Fan cam** shows how much of that guest’s knee, hand and shoulder movement comes from the low, mid and high frequencies. The meters show animation accents. A synth, guitar and vocal can all occupy the midrange. Friends can trade looks or steps, touch hands or wave lights. The camera follows the same people counted in the room. Guests off the dance floor can return for a favorite moment. A strong response to a favorite sound can start a 16-count dance circle. Each group has two solo routines. Press **5** or click the invitation to see the solo. Fan cam looks over a guest’s shoulder when they turn to clap. The same recording can move different groups in different rooms. None of the dance moves award points.

In **Stage & vibe**, save a lighting plan for each venue. Choose the sounds that move the LEDs, a beat interval and four looks for different moments. Bring in your own image or looping silent video for a session. A photograph of the game may include it. Use Gentle lights and Steady camera if you prefer less motion. The output window can show the whole stage or only the LEDs. With that window focused, press W to switch, Space for blackout and 0–9 to switch cameras. In **Inputs → Game**, try **30 fps · DJ** alongside a live set. You can also lower the resolution. This limits the stage display and keeps the analysis running. The game draws fewer frames behind idle menus. The film, Mix room and bedroom practice use their own pacing. If VirtualDJ covers the game, try **Mini** in a supporting browser. Avoid letting the computer sleep or the browser suspend the tab.

## Saves and privacy

Your browser profile stores this career at the local address above. Use **Phone → Saves** to download a JSON copy before changing browser, address or machine. **Choose save file** previews an import. **Load career** replaces the current career. **Previous career** keeps one local recovery point. The save can include your artist, friends, posts, looks, purchases, game photos, journal notes, songs, cover designs, shot lists, conversations, Guestbook postcards and progress. Keep files private if you include personal details.

Listening, analysis, the social simulation and music generation run locally. The game never uploads your songs. Live clips are opt-in for the next live set and discarded on closing the report. **Check my mix** has a separate Record action for a short supervised drill. It can hold up to 170 seconds of the selected signal (210 for exercises below 96 BPM) in memory until you leave the drill. Only the exercise results and mystery streaks persist from that audio. Saved text reports and cue sheets may include track names and notes. Set builder keeps an open plan, file handles and its undo list in this tab until **New** or reload. Its optional JSON export includes artist, title, filename, notes and any included Nightshift song patterns. Only the optional playlist path switch adds the original file locations to the M3U8 export. Background audio permission, playable audio files, video backdrops, live replay clips, mappings and volume settings are outside the career export.

## Local development

- `npm start` runs the local server. `npm test` runs the Node tests. Three.js and its license are bundled in `public/vendor`. Run `npm run test:mixes` for paired audio checks on the original tracks. Try `-- --all`, `-- --subtle`, `-- --cross` and `-- --rides` for the [four comparison runs](docs/Practice-plan.md#listen-twice-before-changing-the-rules).
- `npm run records` renders six guest WAVs and a cue sheet under **Guest sets**. `npm run practice` renders eight practice WAVs and a guide under **Practice crate**. `npm run requests` writes 24 short blind listening takes and an offline player under **Floor reads**. `npm run sets` writes seven tracks in a ZIP, their editable plan, the 10-minute reference WAV and a cue sheet to **Practice sets**. Pass `npm run sets -- 2`, `npm run sets -- 3` or `npm run sets -- 4` for Side streets, Last call or Three in a row. All four commands keep existing files. The packs are generated locally. The optional Master FX source is in `Master link`.
- The arrangements combine synthesis with 62 recorded samples of instruments, percussion and sung vowels. The [recording credits and licenses](public/vendor/instrument-credits.txt) list the CC0 sources from Versilian Studios and Karoryfer Samples. Playback works offline. To rebuild the bundled bank from those checkouts, run `node prepare-instruments.mjs "<VCSL>" "<legato_vocal_tutorial>"`.
- `server.mjs`, `protocol.mjs` and `master.mjs` provide the local bridge. `public/audio.js`, `engine.js`, `musical-shape.js` and `deckstate.js` handle audio, analysis, feedback and deck readings. `review.js` and `journal.js` build the recap. See [the practice architecture](docs/Practice-plan.md) for the master listener, the musical grade and separate flair rewards.
- `floor-choices.js` describes the listening requests. `choice-music.js` renders the stem automation and comparison clips. `choice-player.js` splits private previews from the floor meter. `pocket.js`, `gestures.js`, `patterns.js` and `contact.js` drive the musical and physical response.
- `crate-match.js`, `crate-read.js`, `crate-worker.js` and `listening-call.js` compare short exercises to copies of the original Practice crate or the paired exercise for a record you made. The match runs locally.
- `set-model.js`, `set-import.js`, `set-route.js`, `set-render.js` and `set-follow.js` cover planning, playlist metadata, transition clocks, reference audio and live matching.
- `club-crate.js` lists all 45 tracks. `club-score.js` and `club-vocals.js` arrange the first 30. `jazz-charts.js` and `jazz-score.js` cover the three jazz house crates. `club-press.js` renders the four parts. `club-mixer.js`, `club-deck.js` and `club-worklet.js` handle playback, effects and cue monitoring. `club-board.js` controls the three views. `club-lessons.js` and `club-notes.js` watch the mix for practice milestones and feedback.
- `set-mixer.js` runs the two-deck player on an AudioWorklet clock. `run-sound.js` feeds it stereo audio and isolated hooks. `run-trace.js` collects the handoff timeline. `run-board.js` and `run-chart.js` show the performance and the report.
- `booth-tape.js`, `booth-match.js` and `booth-panel.js` capture, line up and display the optional measurement history. `booth-stage.js` creates a separate simulation. `booth-example.js` plays the example through the same two-deck mixer.
- `storylines.js`, `guestbook.js` and `guestbook-ui.js` contain the return dates. `portrait.js` and `postcard.js` draw the cast and collectibles. `trials.js` tracks confirmed moves and unavailable deck readings.
- `composition.js`, `arrange-track.js` and `single-print.js` create and export songs. `label.js` handles saved records and deals.
- `film-sound.js` measures the studio print. `video-scene.js` drives a separate 3D scene. `film-export.js` uses [WebCodecs](https://www.w3.org/TR/webcodecs/) with [Mediabunny](https://mediabunny.dev/guide/writing-media-files) to write a movie frame by frame. The library loads from `public/vendor` on export. Its MPL 2.0 license, version and source link are alongside it.
- `stage.js`, `audience.js`, `dancers.js`, `motion.js`, `footwork.js` and `lights.js` run the scene. `career.js`, `market.js`, `dates.js`, `series.js` and `savefile.js` handle life between shows.

## What informed the design

- [Headliner overview](https://jrt-studios.itch.io/headliner) and [development history](https://jrt-studios.itch.io/headliner/devlog) describe an early-access tool with audio and controller input, venues, animated crowds, reports and lighting. Its setup guide is described as in-app. This research covered public materials only. The exact scoring model and latency are unknown.
- [Release 58](https://jrt-studios.itch.io/headliner/devlog/1752887/headliner-v58-your-hands-now-move-the-festival) discusses filter and bass cuts as context for anticipation, including limitations of the initial tests. [Release 63](https://jrt-studios.itch.io/headliner/devlog/1771463/headliner-r63-your-slot-your-dj-grade-a-cruise-ship-and-a-lot-more) separates the booking's expectations from crowd excitement. [Release 68](https://jrt-studios.itch.io/headliner/devlog/1837169/headliner-r68-play-the-lights-live-with-an-akai-lpd8) adds manual show control.
- [DJ Life Simulator](https://djlifesimulator.com/) describes individual tastes, live reactions and a post-set grade. The useful idea here is that different parts of the room can disagree.
- [Holodancer](https://github.com/Zighhi/holodancer) describes choosing movements from a library by energy, timing them to the beat and saving major effects for selected moments. Apply this to groups with different movement styles.
- [DMXControl's OS2L plugin](https://github.com/DMXControl/OS2L-dmxc3-Plugin) shows how to receive VirtualDJ beat events outside the DJ application. A common clock can coordinate the entire stage.
