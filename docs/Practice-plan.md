# What Nightshift should build on

**Ship the practice game on the current Windows stack.** Put the next engineering effort into measuring real handoffs, keeping analysis time independent of the picture and teaching the player what the crowd heard. Assess another engine with one room and one recorded test before committing the whole game.

Open **? → Systems** in the game to trace a mix through the floor, feedback and career. The same [interactive map](../public/systems.html) is available from a local checkout. [Practice drills](../Practice.md#how-live-and-recorded-grades-work) and [a controller soundcheck](../Soundcheck.md) cover the player-facing side.

## What runs today

| Part | Current implementation | Responsibility |
| --- | --- | --- |
| Windows app | JavaScript modules, [Electron](https://www.electronjs.org/docs/latest/tutorial/process-model) 45.7.0, [desktop entry point](../nightshift-desktop.mjs) | A packaged app with its own Chromium renderer and Node runtime. Players start Nightshift.exe. The local browser preview can also run from Node 22+ via npm start. |
| Interface and world | HTML, CSS, JavaScript, Canvas, Three.js r180, WebGL and shaders | Decks, menus, lights, materials, camera, animation and the walkable city. Streetfronts and venue sets use shared meshes and painted textures. |
| Music | Web Audio, AudioWorklet processors and workers | Playback, timers, deck mixing, chart rendering, optional recordings and file analysis. The local music generator follows authored patterns. |
| Inputs | [Local bridge](../server.mjs), [deck state](../public/deckstate.js), Web MIDI and audio capture | Take the master from the chosen audio route. Optional VirtualDJ OSC, OS2L, MIDI and an experimental Windows [Master FX plug-in](../Master%20link/Read%20first.md) provide different evidence. The C++ plug-in is a separate build. |
| Decisions | [MasterAnalyzer](../public/master-analyzer.js), [MixResponse](../public/mix-response.js), [SetLog](../public/engine.js), [mixGrade](../public/mix-grade.js) and [SetAwards](../public/awards.js) | Measure what came through the master, then interpret the overlap, calculate the grade and validate extra moves. The math can run without a browser. |
| Progress | [Career](../public/career.js), [shops](../public/market.js), [stories](../public/street-stories.js) and local saves | The club brief can ask for a particular energy curve. Money, friends, skins and equipment cannot increase the musical grade. |

Three.js draws the club. The audio listener can still grade the same input when there is no scene at all. The shipped game makes no language-model calls. A long gig costs **zero model tokens** to play.

## What a listener can know

1. **Start from the audience's signal.** Select VirtualDJ, start the gig and bring a track onto the master. The clock waits for the first music. Use the working capture route. Verify it with the master down and headphone cue up, then the reverse. A capture that leaks the cue will make a perfectly good practice mix sound crowded.
2. **Measure the sound.** A frame contains elapsed seconds, sample spacing, overall level and energy in five frequency ranges. The current listener tracks a repeated beat across low, middle and high accents. It compares the texture above 155 Hz over roughly 2, 4, 8 and 16 seconds. A sustained exchange of percussion or melody can move the crowd while the bass stays level. An isolated bass cut gets about a bar of patience.
3. **Check the context.** When two decks report that they are audible, [MixResponse](../public/mix-response.js) can credit a changing blend after 32 measured beats, then listen again after the exit. It checks for competing pulses on short and long windows, including whether the peaks persist across time. A shared tempo ride can stay smooth. A contradictory beat grid can withhold a named compliment. The numerical grade uses the audio alone for the chosen brief. When deck data drops out, a change can still be heard as a new layer.
4. **Show a reason.** Arc, flow, groove and longer musical changes carry 30, 25, 25 and 20 points respectively. Choose any score bar in the recap for a listening suggestion. Standout moments are separated by at least 55 seconds. Advice stays in the report. Flair and occasional career tips have their own ledger.
5. **Reflect it in the world.** The same transition can win over one group while another keeps stepping in place. Long-term goals reward practice. Save a sleeve to see it at Second Spin, get booked back three times to see your name on a resident door, or earn a location print and hang it at home. The city can remember a set without influencing its grade.

The groove design takes a cue from [Witek and colleagues' listening study](https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0094446), in which intermediate syncopation often prompted the most movement. Its conditions and participants cannot validate a scoring formula for a real club. Swing, polyrhythm, key clashes, deliberate silence, live drums and vocal crowding still require ears. Timing estimates describe evidence, never artistic intent.

### What the FLX10 contributes

Use [Pioneer's DDJ-FLX10 message list](https://www.pioneerdj.com/-/media/pioneerdj/software-info/controller/ddj-flx10/ddj-flx10_midi_message_list_e1.pdf) to identify a physical note and channel. Use [VirtualDJ's pad pages](https://virtualdj.com/manuals/hardware/pioneer/ddjflx10/layout/pads.html) to interpret the likely action. The page can be reassigned or split. A driver version cannot establish what a remapped button did. The hardware reader ignores shifted pad actions that may delete a cue.

| Observed | Extra evidence | Reasonable feedback |
| --- | --- | --- |
| Two decks report matching grids | Fresh moving beat positions and a steady master for eight seconds | Tight beatmatch. If Sync was observed, Sync held. |
| Hot cue, loop or beat jump | An on-air press, a plausible jump relative to normal [beat-position progression](https://virtualdj.com/manuals/virtualdj/appendix/vdjscriptverbs.html) and a clean recovery | Name the move only to the extent supported. A free-running pad label alone earns nothing. |
| Pad FX, stem or filter move | The relevant deck is audible and the master changes while the pulse survives | Recognize the audible change. The exact effect or isolated vocal cannot be reconstructed from a stereo mix. |
| Test in headphones or a busy MIDI port | No audible consequence, or no fresh evidence about the deck | No controller bonus. Continue grading the master. |

Use the source adapter in [flx-performance.js](../public/flx-performance.js) when adding another controller. A useful future control is a short optional learn mode that shows the raw note, on-air deck and observed result side by side. Leave the DJ application's own mapping in place.

## Listen twice before changing the rules

[master-bench.mjs](../master-bench.mjs) renders two original records, mixes their stereo output down to mono, computes an approximation of the browser analyser and runs the same downstream listener as the game. A 96-beat pass contains a 56-beat crossfade. The only deck hints are two on-air flags. No BPM, grid, title or simulated fader is supplied. Praise means the listener recognized a blend or a transition, independent of whether a toast was on screen.

| Run from a checkout | Matched take praised | Changed take praised | Higher score for matched take |
| --- | ---: | ---: | ---: |
| `npm run test:mixes -- --all` with 6% drift | 25/27 | 0/27 | 27/27 |
| `npm run test:mixes -- --subtle` with 2% drift | 11/12 | 2/12 | 10/12 |
| `npm run test:mixes -- --cross` between styles with 2% drift | 11/12 | 2/12 | 11/12 |
| `npm run test:mixes -- --rides` with both decks ramping together | 22/24 | 22/24 | No preference expected |

These 0.24 checks use the refreshed arrangements and the same scoring rules as 0.23. Matched takes scored higher in 48 of 51 drift comparisons. All three misses were at 2% drift. The checks reuse tracks. The listener was tuned on synthetic material. These counts measure behavior on these examples and do not establish accuracy on a live set or on unfamiliar recordings. The numerical grade includes energy and dynamics, so two timing grades alone will never explain the whole result.

**Best next investment** — use a small blind listening set from the actual rig. Keep captures private. Use only material you can use for this test.

1. Record a clean shared beat, long bass-free blend, bass swap, two overlapping vocals, intentional tempo ramp, open-format cut and a drifting blend that you rescue. Include the quiet lead-in and 8–16 beats after each change. Repeat at two levels.
2. Before looking at the report, have listeners mark when a groove feels steady, starts to wobble, recovers or needs space. Include a second opinion. Keep a separate group of unfamiliar mixes for the final check.
3. Replay an identical master with telemetry absent, present and deliberately late. The score must match. Compare compliments and missed transitions against listener timestamps, measure how late reactions are and check false tips per hour. Report results by genre, including the disagreements.
4. Track the cost of a mistake. Unfair criticism is worse for learning than missing a compliment. When evidence is weak, keep the dancers moving naturally and offer a replay marker for later. A small head nod, a friend staying on the floor or a few raised hands often communicates more than another banner.

## Architecture to add in order

1. **Capture time.** Keep one monotonic timeline for audio frames, on-air state and controller moves. The game already has a [worklet clock](../public/analysis-clock.js), separate audio processors and rendering workers. Next, timestamp the five band powers at the source, cache a bounded history, estimate per-source delay in soundcheck and move the heavier periodicity checks off the render thread. [AudioWorklet](https://developer.mozilla.org/en-US/docs/Web/API/AudioWorklet) can handle short, predictable capture operations. Use a [worker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API) for analysis. Drop stale visual updates before ever blocking audio.
2. **Portable practice session.** Version a local test format with feature frames, source health, optional deck events and listener annotations. Store the listener version with the report. Keep song names, full recordings and device IDs out of shared fixtures. Play those frames through a second implementation before replacing any part of the original.
3. **Content packs.** Keep the first extension point narrow. Let a pack supply venue art, crowd preferences, practice briefs and original tracks with stable IDs. Validate the content and budget the number of draw calls. Add a Blender to glTF pipeline for jointed dancers, consistent skeletons and a small library of weight shifts, steps and hand gestures. Use fewer bones and less detail farther from the camera. The same animation should change timing and intensity by listener and by musical section.
4. **Feedback.** Show confidence and a short reason in review, let the DJ flag a bad call and replay the same passage. Test whether the change helps a second attempt. Keep shop income, social memories and performance awards on the receiving end of the practice system.

## Alternative engines

| Path | Pilot | Decision |
| --- | --- | --- |
| Current JavaScript + Electron | Measure the packaged build at the smallest bar and largest festival, during a transfer and a one-hour set. Compare frame timing, audio gaps and review accuracy. | **Release here first.** All original charts, Windows input routes, practice tests, UI and saves already work in this stack. |
| Godot 4 | Import one [glTF room](https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/available_formats.html) with 24 dancers. Use [AnimationTree](https://docs.godotengine.org/en/stable/tutorials/animation/animation_tree.html), [MIDI events](https://docs.godotengine.org/en/stable/classes/class_inputeventmidi.html) and [AudioEffectCapture](https://docs.godotengine.org/en/stable/classes/class_audioeffectcapture.html) on an audio bus. Feed the same measured frames into the room before porting a listener with [GDExtension](https://docs.godotengine.org/en/stable/classes/class_gdextension.html) if needed. | First engine to try if building rooms, animation and physical interaction becomes the bottleneck. Capturing a Godot bus still needs a source for VirtualDJ's external output. Budget for rebuilding the UI, save adapters and controller permissions. |
| [Unreal 5.9](https://www.unrealengine.com/news/unreal-engine-5-9-is-now-available) | Build the same room and camera. Expose timestamped events from C++ to Blueprints. Prototype [MIDI](https://dev.epicgames.com/documentation/en-us/unreal-engine/midi-in-unreal-engine) and profile [Mass Gameplay](https://dev.epicgames.com/documentation/unreal-engine/overview-of-mass-gameplay-in-unreal-engine) with a second, larger crowd. Keep live master analysis separate from offline [Audio Synesthesia NRT](https://dev.epicgames.com/documentation/en-us/unreal-engine/audio-synesthesia-in-unreal-engine) assets. | Reconsider for a dedicated 3D art team and much larger crowds. The first proof is reliable audio alongside VirtualDJ on the intended DJ laptop, including weak GPUs. |

For either pilot, first export one scene, one dancer skeleton and a fixed timestamped sequence. Match the reaction timing and replay markers. Next connect the original bridge, test device loss and recovery, then compare performance and authoring time. Require grade parity, no new audio interruptions, usable input latency and a successful save round trip before expanding beyond one room. Keep the existing build playable throughout.

### Estimating development tokens

A checkout measurement near 0.23 counted **344 top-level JavaScript modules** in public, around 2.2 million characters. The nine files for the listener, mix response, grade and controller awards take about 41,300 characters. The test folder is about 424,000 characters. Vendor code, images, Windows binaries and editor assets are outside the first figure.

Using four characters per token for rough planning gives about 550,000 tokens to read every top-level game module once, or about 10,300 for those nine focused files. Source code, model and tokenizer vary. These are context sizes, not a quote for a port. A pilot with six iterations each reading 12,000 tokens and writing 3,000 would use about 90,000 input plus output tokens in total. Measure the first room's actual usage before pricing more work. Animation editing, listening sessions, binary assets and package testing consume human or machine time that a token estimate cannot capture.

## Release path

From a clean Windows x64 checkout, run `npm ci`, `npm test`, the paired checks above and `npm run windows`. Launch the executable in the new folder with `--self-test`. Keep the whole folder together for distribution. The preview is unsigned. Add [code signing](https://www.electronjs.org/docs/latest/tutorial/code-signing), check licenses, test a clean offline Windows machine, verify the physical controller with VirtualDJ running and exercise save migration before a public launch.

Follow the [Steam checklist](../Steam.md). Valve's [onboarding guide](https://partner.steamgames.com/doc/gettingstarted/onboarding) lists a US$100 product fee, a 21-day interval after paying it and at least two weeks of public Coming Soon visibility. Confirm the current dashboard before setting dates. Register the app and Windows depot, prepare artwork and disclosures, stage an offline [SteamPipe](https://partner.steamgames.com/doc/sdk/uploading) preview, then install a private build through Steam. Include a no-hardware test path in [review](https://partner.steamgames.com/doc/store/review_process). The local preview command creates scripts and a file inventory. It cannot create an app, upload a depot or publish a game.
