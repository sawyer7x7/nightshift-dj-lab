# Nightshift soundcheck

[Play locally](http://127.0.0.1:48273/) · [Practice guide](Practice.md) · [Game guide](README.md)

**Use a private Free play session first.** Start VirtualDJ and the DDJ-FLX10 as you normally do. Leave routing, headphone levels and controller mappings in place. Use a recent Windows Chrome or Edge if the in-app preview lacks capture, MIDI, downloads or the floating mini booth.

Nightshift needs one audible master feed. Extra deck and FLX10 data help identify what happened during a mix. They do not carry the music. You can start with a saved recording and no hardware.

## Start a VirtualDJ gig

1. Connect your DDJ-FLX10 and open VirtualDJ. In a career booking choose **Source → VirtualDJ → Start gig**. In Free play use **Start practice**. You can also start directly from **Inputs → VirtualDJ** after selecting **Use VirtualDJ**.
2. Allow audio if asked. With the Windows app, the game first checks for a running Nightshift Master effect, then looks for one named DDJ-FLX10 recording input. It skips default devices and never starts Web MIDI on its own. In a browser that hides input names, use **Inputs → Music → Allow audio & list devices** first.
3. **Play your first track** means the input is open. Bring a track up on the master. The clock and scoring wait for about half a second of sustained sound. The set timer keeps running in quiet passages. The five-minute booking meter only advances when it hears music. Cancelling before music leaves your booking intact. For a B2B, the guest handoff still determines the start of your scored slot.

**Waiting for your FLX10** means the game is still looking. Check power and USB. If the port stays busy with ASIO, choose another clean input in **Music** or use the [optional Master FX bridge](#windows-master-fx-beta-2). The **Deck data** switch only adds readings. It can stay off.

The [FLX10 recording mix](https://virtualdj.com/manuals/hardware/pioneer/ddjflx10/advanced.html) may include a mic or line source. The timer listens for sound, so test your cue and mic in Free play first. See [Check isolation](#check-isolation).

## Pick one music source

| Source | How to choose it | What to verify |
| --- | --- | --- |
| VirtualDJ window | **Inputs → Music → VirtualDJ window → Check routing → Share window audio**. Choose just the VirtualDJ application window and enable its audio. | The browser must offer window audio. Nightshift stops the video track immediately. A dedicated ASIO path might be silent or include a different mix. |
| Clean master input | **Inputs → Music → Allow audio & list devices**. Choose a recording, loopback or other input that carries your master. | The Windows app can list devices without opening a microphone. The browser briefly opens the default capture device to list names. Use **Check level for 20s** and **Check routing → Test live input** to check for cue or mic audio. |
| Optional Windows Master FX | Follow **Read first.md** inside the separate Master FX beta 2 archive. If the effect is installed and active on the MASTER bus, choose **Inputs → Music → Use Master FX · beta → Check routing → Test live input**. | The effect reads the software bus it sits on. Test both decks, cue and mic. It may not match a hardware-only output. No mic request or screen share is needed for this route. |
| Local recording | **Free play → Source → Local audio file** or **More → Cue Lab → Scan a set**. | Choose an existing recording of the master. Use Scan for long sets and quick access to transitions. |

The [VirtualDJ FLX10 guide](https://virtualdj.com/manuals/hardware/pioneer/ddjflx10/advanced.html) describes a recording path. Its availability inside VirtualDJ does not guarantee a second Windows capture input. [Browser window capture](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) and [Windows loopback](https://learn.microsoft.com/en-gb/windows/win32/coreaudio/loopback-recording) depend on your actual setup.

## Check isolation

1. Play one deck on the master and measure five seconds. Confirm the meter follows it. Check that the other music deck also reaches the master.
2. Stop the master. Play only in your headphones with its channel closed and measure again. This should be quiet.
3. Leave the master quiet and speak into your mic for the third measurement, or skip the mic test if none is in use. Reject the feed for private practice if cue or speech is audible on it.
4. Choose **Select source** when satisfied. The test ends. The live set will reopen that input, with a new share prompt if it is window audio. Nightshift does not send live audio back to the speakers. The in-game volume control acts on game playback and recordings.

This checks for signal across three short passages. It cannot identify speech, prove that silence is routed correctly or establish absolute latency. Repeat after changing drivers, routing or devices. Use a clean recording when in doubt.

## Optional deck readings

With live audio and deck readings connected, every reported on-air deck has its own **1–16** count. The count uses the deck’s grid position. Click on the first beat of a phrase to align that deck to one. Shift-click to restore the source grid. The count goes blank if the grid is stale or unavailable. A shared BPM or MIDI movement alone cannot supply deck positions. Verify downbeats against your actual music before relying on them.

Choose one under **Inputs → VirtualDJ → Deck readings**. For either option, tick **Include on-air stem controls** before connecting if you want to test vocal, instrumental, kick, hi-hat and bass readings. This is experimental. Check what changes in the app when you change a stem on an audible deck. Disconnect to change methods.

### VirtualDJ Pro OSC and OS2L

[VirtualDJ's options reference](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html) documents the OSC options and Pro requirement. [VirtualDJ's OSC discussion](https://virtualdj.com/forums/266538/VirtualDJ_Technical_Support/VDJ_and_new_OSC_support.html) and [script reference](https://virtualdj.com/manuals/virtualdj/appendix/vdjscriptverbs.html) describe queries. Record your old settings first. The game never sets them for you.

| VirtualDJ option | Nightshift address | Purpose |
| --- | --- | --- |
| oscPort | 48275 | VirtualDJ receives UDP queries. |
| oscPortBack | 48276 | Nightshift receives local UDP replies. |
| os2lDirectIp | 127.0.0.1:48274 | Optional beat timing over TCP. |

Use a trusted computer and network. VirtualDJ's own OSC listener accepts control commands. Nightshift's game bridge binds to 127.0.0.1, only polls its list of read queries while connected and sends no control commands. It expects OSC replies from the configured local port. Do not open firewall or internet access for Nightshift. If you already have a lighting system, leave its OS2L target alone. See [OS2L](https://os2l.org/) and [VirtualDJ OS2L setup](https://virtualdj.com/wiki/os2l.html).

### Windows Master FX beta 2

The optional separate build provides a second, independent deck data channel. Choose **Master FX · Windows beta 2** under **Deck readings**. Enable the effect on the VirtualDJ MASTER bus as explained in its guide. No OSC settings are required for this method. You can test the deck data alone before choosing an audio source.

This unsigned Windows x64 effect is experimental. It has been tested with a simulated host, with no live VirtualDJ validation yet. It uses local named pipes that accept one client each in your Windows session. Another process with sufficient access may connect while the effect is on. Use only on a trusted PC, in rehearsal. Turn the effect off afterward. If your system blocks it, keep the protection in place and use another source. Source is included in the optional archive. See the [VirtualDJ SDK](https://virtualdj.com/wiki/developers.html) and [DSP interface](https://virtualdj.com/wiki/Plugins_SDKv8_Dsp.html).

### Check a handoff

**Inputs → VirtualDJ → Guided deck check → Connect deck data** reads controls without needing audio access. Run a short test on two decks.

1. Play one deck on air. Check its title, BPM, fader and low EQ. A cued deck with the channel closed should stay off air.
2. Bring in a second. Keep both up long enough to see both readings. For the trade, begin with the outgoing bass near center and the incoming low below one third.
3. Swap positions on a downbeat, hold for a beat, then fade out the first deck. You can skip the low step if it is unsupported. Check which values were actually observed in the recap.
4. Missing values can indicate an unsupported query, timing issue or absent deck. A missing reading is different from an explicit off-air report. If anything looks unreliable, disconnect and use audio alone.

## Optional FLX10 input

Keep VirtualDJ connected first. Choose **Inputs → FLX10 → Enable MIDI**, then **Allow MIDI** in Windows or **Allow** in your browser. Move a channel fader. Look for **Allowed · FLX10 · Live** and the fader percentage. Open **Control check & shortcuts** for the four channels.

| Status | What to do |
| --- | --- |
| Denied | Select **Try again**. In a browser, allow MIDI in the site permissions for this specific address and reload if prompted. |
| Waiting | Permission succeeded. Check power and the USB data connection. Leave the panel open while plugging in, or click **Rescan**. |
| Busy | The input is visible but could not open. If a second FLX10 input appears, try it. If VirtualDJ needs the port, select **Stop listening** and use the audio and deck link. |
| Test now | Move a fader or EQ knob. Try another FLX10 input if there’s more than one. |

Nightshift only requests [ordinary MIDI](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/requestMIDIAccess) with SysEx off. The Windows runtime can label that request as [MIDI with SysEx](https://www.electronjs.org/docs/latest/api/session). The game never sends messages to the controller. Choose **Disconnect MIDI** if VirtualDJ behaves differently. [Windows MIDI sharing notes](https://devblogs.microsoft.com/windows-music-dev/windows-midi-services-rollout-known-issues-and-workarounds/)

The decoder follows the [DDJ-FLX10 MIDI table](https://www.pioneerdj.com/-/media/pioneerdj/software-info/controller/ddj-flx10/ddj-flx10_midi_message_list_e1.pdf). It combines paired 7-bit bytes when received for supported high-resolution controls. Try one fader, EQ and tempo slider at a time. A dot indicates that VirtualDJ reports a deck on air. Dashes mean no current value. Button activity alone cannot tell us what a custom VirtualDJ mapping does.

**Check a creative move.** Play a steady track with fresh deck readings, then jump back eight beats from an audible deck. Let the groove run for a few seconds. Look under flair on the report. A matched movement should point to the original press. Try the same press with only the headphone cue open. It should produce no performance bonus. For a comparison, hold a blend and switch hats or a melody without touching bass.

The default layout gives clues about Hot Cue, Pad FX, Beat Jump, Sampler, Key Cue, Roll, Loop and Slicer, plus the deck Sync and loop keys. [VirtualDJ can switch or split pad pages](https://virtualdj.com/manuals/hardware/pioneer/ddjflx10/layout/pads.html). A mapping can repurpose the same note. A loop button can set a start point, end a loop or leave it. For a specific jump, the game checks a change in [song position in beats](https://virtualdj.com/manuals/virtualdj/appendix/vdjscriptverbs.html) against normal playback. An audible texture change without a confirmed jump can earn general flair. The game cannot identify an exact effect by ear. If device sharing is unreliable, keep the master and leave MIDI off. The 100-point grade is unchanged.

To add a live practice shortcut, choose **Learn** for Mark the mix, Set the one or Tap tempo, press an unused note button and confirm **Use button**. **VirtualDJ still receives the press and performs its assigned action.** Skip this step if you have no spare button. Assignments clear when the MIDI reader disconnects. No transport commands, controller lights or mappings are written by the game.

### Optional Sync shortcut in VirtualDJ

For a [DDJ-FLX10](https://virtualdj.com/manuals/hardware/pioneer/ddjflx10/layout/decks.html), back up your custom mapper first. Set the regular **SYNC** action in VirtualDJ to `quantize_all on & sync`. Keep the long press and Shift actions separate. [Quantize All](https://virtualdj.com/manuals/virtualdj/appendix/vdjscriptverbs.html) turns quantization on with each tap. A [globalQuantize](https://virtualdj.com/manuals/virtualdj/appendix/optionslist.html) value of **1 beat** uses beat boundaries. This mapping also applies outside Nightshift.

Rehearse with two tracks whose beat grids you’ve checked. Start one, tap **Sync** on the other, check that Quantize lights and listen in your headphones. A second Sync press should leave Quantize on. Use the separate Quantize button to turn it off, or restore the backup with VirtualDJ closed to undo the shortcut.

## Back-to-back on real decks

1. In **More → B2B**, pick Ren Vale, Zig or Bea, choose **VDJ window** or **Live input**, then **3 tracks** or **Closer only**. **Save WAV** creates one original mix. The separate Guest sets pack already contains all six WAVs and the full cue sheet.
2. Drag one FULL file onto a spare VirtualDJ deck. It contains three short distinct tracks mixed together. OUT starts at the third. Keep the NS code in the title for automatic identification. Check the first kick and grid. Cue your own music on a different deck. The game never takes control of the FLX10.
3. Choose **Follow this WAV by sound** and start listening to a clean master. Play the matching file in VirtualDJ at original speed. Give it a few seconds. A fresh deck grid takes priority. Without a grid, **WAV match** means a short slice of the master lined up repeatedly with this specific file. **Last match** holds the last known position. A seek, silence, heavy effects, pitch changes or your next record can break the match. The game makes no recording for this feature. Disable it to use deck data or manual timing alone. **Start guest clock** follows original speed from your press. **Last track now** is the manual closer cue.
4. Mix into the closer. Each recommended entry leaves 28 bars to the end. For a 32-bar blend, enter earlier or use the last 32-beat loop. Set the loop yourself in VirtualDJ. In-game **Play here** loops for you.
5. Optional rehearsal. During the closer, choose 8, 16 or 32 bars and press **B** on the first beat of your incoming record. Count at that starting tempo. Aim to trade the bass halfway through and press **M** when you do. The small **Mini** window and learned FLX10 shortcuts **Set the one** and **Mark the mix** can do this too. A lost signal pauses the drill. Press B to restart on a new downbeat.
6. Fade the guest fully out. Automatic handoff needs the closer, sound, a fresh guest-off reading and a sustained different on-air deck. With sound matching alone or manual cues, click **My mix is in** when only your track remains. The timed, scored part starts now. The guest opener gets a separate note.

| Guest | Tempo and key | Try from Practice crate | FULL entry | OUT entry | FULL loop start |
| --- | --- | --- | --- | --- | --- |
| Ren Vale | 124 BPM · C minor | Lunar Pool | 00:54.194 | 00:07.742 | 01:32.903 |
| Zig | 118 BPM · A minor | Cherry Cola | 00:56.949 | 00:08.136 | 01:37.627 |
| Bea | 128 BPM · F minor | Second Train | 00:52.500 | 00:07.500 | 01:30.000 |

Embedded WAV cue points are hints. Check your deck's actual grid and listen. In **Play here**, try Q for an eight-bar blend, W for the low swap, R to cut, or the fader to choose your own pace.

## Guestbook and optional challenges

The first choice in a Guestbook story always works with audio alone. Before a deck-specific choice, connect deck data and open **Inputs → VirtualDJ** while rehearsing. Check that both channels show as audible during a blend. The application can recognize a sustained overlap after about eight seconds. A low swap also needs a low EQ reading from each deck, via deck data or controller activity. For stem challenges, check the two decks’ stem readings or verified FLX10 presses on both decks. A mashup cue is an inference from two different stem changes on different audible decks.

When a required input is missing, the recap names the unconfirmed reading and holds that request. Verify routing before another attempt. If the evidence is present but the move is missed, retry or choose another route. In the timing game the same requests use the playable pad events. They do not evaluate your live mixing.

## Follow a planned set

1. **Prepare an export in VirtualDJ.** Right-click a list or filter folder and choose **Export**. Pick **Text → CSV** for a spreadsheet of metadata or **Playlist Only → M3U** for local file references. See the [VirtualDJ export manual](https://virtualdj.com/manuals/virtualdj/appendix/export.html). For CSV, include a Title or File Path column and the available Artist, BPM, Key and Length fields. If your headings differ, rename them in a copy. Energy from 1 to 10 is optional. Nightshift also accepts tab or semicolon separators. A [VirtualDJ playlist example](https://virtualdj.com/forums/254078/General_Discussion/EXPORT_PLAYLIST.html) illustrates the optional EXTVDJ metadata.
2. In **More → Cue Lab → Set builder**, import the list, choose tracks and edit the order. This reads only the playlist you select. It never follows links, opens files by their paths, edits your library or reads screen pixels. Streaming URLs and network shares are skipped for M3U. The list limit is 2 MB and 2,000 entries. Use **Audio** or **Attach audio** if you want to practise a transition using local files.
3. **Export** can write a plain M3U8 with local filenames. Place it beside the matching music files. To preserve a supplied local path, select **Include original paths** and keep the exported playlist private. Relative paths still depend on where the playlist lives. Saved plans omit folders, so export with paths before reloading. A playlist carries the order. Load and cue the music yourself. Check the first downbeat, EQ and levels in headphones before bringing up a deck.
4. **Play live** opens your selected room, length, source and mode. Choose **Inputs** to confirm your routing. With optional deck data, a sustained, unique title on an audible deck moves Coach to that entry. Verify the correct edit. Tracks with the same title, missing tags and inconsistent artist spellings may require a manual mark. The match starts near the first observed on-air reading. It cannot determine the track’s playhead or the exact point of the swap.
5. **Mark first / Mark next** in Coach works with just the audio. Turn **Auto off** for manual control, or use the previous button to correct a jump. The small **Mini** window also has a next-track button where available. Relative reminders reset to each matched entry. Use the real downbeat to guide your hands. A plan follows a single matching run and has no effect on scoring. To use it again, reopen **Set builder → Play live**.

### Rehearse without touching your live rig

**Play here** runs a local two-deck player with its own clock, fader and record queue. **Cue both** and **Next only** switch the computer playback signal. They cannot direct a controller’s private headphone bus. Keep this practice output off any live loudspeakers or stream. The optional WAV contains the internal stereo mix before listening volume. It records neither the microphone nor VirtualDJ. [Controls and a first practice set](Practice.md#play-here)

## Perform a Nightshift record

1. In **Records → Shelf**, choose a demo and open **Export**. Leave **Full mix** selected. Save the WAV and cue sheet, or unzip the **Studio ZIP** and use the files under **Release**. Load the 64-bar file in VirtualDJ, check the original tempo and place cues by ear against the printed bar times. The file includes cue points. Whether your decks display them depends on the reader.
2. To layer the parts, export **Drums**, **Bass**, **Chords** and **Hook** separately. Drums includes the kick, Hook includes Reply, and Instrumental contains everything except Hook. The four files share the same start sample and gain. Turn off any independent gain correction for a reconstruction test, start them together and keep their gains equal with headroom on the master. Leave the full mix muted for that test. These are ordinary WAV files, with no special controller mapping.
3. To earn a career spin on a real deck, keep the **NSLP** code and eight hexadecimal characters in the exposed deck title. Check Inputs for a working master and OSC or Master FX deck data. Use **VirtualDJ window** or **Live input** for an eligible paid gig. Start the WAV yourself after any guest introduction. The game never loads a file onto your actual deck.
4. The game looks for a matching audible deck and a real master signal for at least eight bars’ worth of time at the record’s original BPM. Keep it on air a few bars longer for a margin. This is a title and signal check. If your software strips the title code or cannot supply on-air status, the music can still drive a live set. Use **Playable decks** for career spins if deck data is unavailable.

Use the two separate **Exercise** WAVs in [your record's Mix room](Practice.md#play-your-own-hook) for measured transitions. They are different from the release files and cannot trigger a release.

## Take a request onto the decks

In **More → Cue Lab → Read the floor**, finish a request and use **Hear both** to compare the same two bars. **Save WAV** gives you a short reference. Use **Mix room** for the full A and B exercise files. On your FLX10, listen to the mix before and after one change. Keep it in the headphones until you are confident of the cue. **VirtualDJ window** and **Live input** open a practice gig in the same room. The game’s private preview routes only its own sounds. It cannot route VirtualDJ’s headphone output.

## Record the short exercise

For **More → Cue Lab → Mix room → Check my mix**, first check master isolation in Inputs. Then choose **Use live audio** inside that exercise. **Record selected input** uses the specific input you picked in Inputs, including the optional Windows effect. **Share & record window** opens the browser picker. Choose VirtualDJ with audio. Leave out private cue, talkback and microphones.

This short exercise has its own recording action, separate from set replays. It holds up to 2 minutes 50 seconds of mono sound (3 minutes 30 seconds for personal exercises below 96 BPM) from the chosen feed in memory. Recording starts when you open that feed. Start A from the beginning after the meter is ready. The visual bar guide starts on a strong signal. If it started early, choose **Count A from now** on A's first beat. Use **Mini** if supported. This guide is an approximate timer and can include capture delay. Keep counting the music. The checker uses the sound, so resetting the guide does not alter the measurement.

Follow the [drill](Practice.md#check-my-mix). Choose **Stop & check** when you have played the solo bars on B. The input closes before the notes appear. Leave the exercise or choose Try again to release the recording. No recording is added to a save or uploaded. If the game cannot hear the correct master, make a short recording in VirtualDJ and use the file option.

For full gigs on a busy laptop, try **Inputs → Game → Limit → 30 fps · DJ** and **Low load · 55%**. Test the combination with your regular performance software before using it at a show.

## A first real take

Play 60 to 90 seconds in Free play. Try a 16-bar blend, low swap and one stem move, then a short break with a rhythmic pulse. Press B at the first phrase, M for the handoff and C to check the coach. Use the mini booth when available. **End set** opens promoter notes. Look for your handoff, listen again and compare the sound to the timestamps. A possible layered stem move does not establish whether the notes or lyrics worked together.

**Optional replays.** Before the set, select **Inputs → Music → Keep short replays**. This keeps short mono excerpts from the actual chosen feed, including any mic on it. They cover M marks and early highlights, up to 12 seconds each and 18 total. The Replays on button discards them mid-set. Closing the report clears them. The text export can contain song titles. To keep a full set, record separately in your DJ software. In the report, choose **Match a recording** to review it with imported marks.

After practice, disconnect deck data and MIDI in Inputs. Turn off the optional effect or restore any VirtualDJ options you manually changed. Closing the game ends its requests but leaves your VirtualDJ settings as you set them.

## Review the booth

**For short live clips**, enable **Inputs → Music → Keep short replays for my next live set** before starting. Check that the input is your master and contains only what you want to keep. Use **M** to mark a passage. End the set and choose **Booth replay** in the promoter report. Select a ▶ marker and press **Play clip**. Each temporary clip has at most five seconds before and seven after its trigger. The setting is for one set. The clips are cleared when the report closes.

**For a full set**, make a separate master recording in your DJ software. Choose **Add recording**. **Find start** compares the two level histories and may suggest an offset. A positive offset means the file starts before the set clock. Choose **Use** only after checking the suggestion. Listen to the first and last changes and adjust by 0.1 seconds or type a precise offset. Check the guest handoff separately in a back-to-back. The personal clock starts when you take over.

Automatic matching supports mono or stereo PCM WAV and MP3 up to four hours. MP3 matching needs a browser with WebCodecs. Very short recordings, repeated loops, long silence, severe clipping, clock drift, edited sections and a different feed can defeat the match. Manual alignment remains available. The offset is a fixed time shift. It does not correct drift.

**To revisit the set**, choose **Save replay**, then reopen it from **Mix journal → Booth replay → Open replay** and reattach your audio. Added tags, activity markers, the file offset and measurements for up to four hours stay in that export. The history samples up to eight times per second. Missing or stale data is left blank. It records selected FLX10 movements on audible decks, plus crossfader moves while at least one deck is audible. Consecutive fast knob moves may be combined. No raw MIDI stream, library, file path or audio is included. Track titles and artists are omitted unless you check **Include track names**. A separately saved text report can include titles. The **Moments · CSV** export uses the same name checkbox as the replay.

**Listen first** is available with audio and enough room around an eligible change. The exercise does not grade you. Suggestions and simulated dancing cannot replace listening to the audio. The floor camera creates a different simulation using the energy, beat readings and events. It does not reproduce a real audience or the original dancers frame by frame.

## What is verified

Generated music, local files, simulated MIDI, OSC, OS2L and a simulated Windows DSP host exercised the software paths. The tests covered handoffs, swaps, stems, cue-only filtering, missing data, browser playback, hidden-tab analysis and 10, 30 and 60 minute sessions. The simulated host also checked that outgoing stereo samples were unchanged. These tests cannot verify real controller sharing, source isolation, actual OSC reply formats, physical controls, ASIO behavior, real-world latency or the loaded plug-in in VirtualDJ. Verify those during rehearsal before trusting a live score.

Run `npm run test:mixes` from the source folder to compare aligned and deliberately drifting overlaps in the built-in music. This checks reproducibility. A successful trial with a real rig is the best reason to preserve its routing. Recheck on a quiet channel after a driver, USB or mapper change.
