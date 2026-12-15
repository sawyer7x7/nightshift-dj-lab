# Nightshift DJ Lab • Windows preview

This is a local, unsigned development build for Windows x64. It runs without Node, VirtualDJ, a controller or a Steam account. Keep the folder together. If you downloaded a ZIP, extract it completely first. Launch **Nightshift.exe**. If Windows blocks the build, leave the protection in place and use the browser preview.

## Your first blend

1. In the bedroom, choose **Desktop decks**. Pick **Four** for the all-in-one controller or **Link** for two club players and a separate mixer. Select the two-minute sprint and enter the booth.
2. Start the left record with **A**. Once the right deck finishes loading, press **F** to sync, then **D** to start it. With the crossfader on A, use **I** to hear the right channel locally. Press **I** again to return to the master.
3. Press **X** to remove incoming bass. Move the crossfader halfway over. Listen for a single kick through eight bars, then press **W** on beat one to trade the lows. Finish the fade to B. Keep a different track in front for two seconds to log a handoff.
4. Press **M** to alternate between detailed gear and big stacked waveforms. **R** changes the rig. **How to mix** lists more controls. **Space** pauses the whole session. **F11** toggles fullscreen.
5. Choose **End set** for promoter feedback. To hear your transitions in the recap, enable **Record master WAV** before starting. Save the WAV before closing the report. The microphone is never needed for desktop decks.

## Guided drills

Choose a drill at setup for highlighted controls and a live checklist. This loads a suggested pair. You can also free mix. The lesson watches the audio and transport and has no effect on scores or credits. In a recorded set you can listen back to the last step from the promoter report and retry the pair.

| Drill | Records | What to listen for |
| --- | --- | --- |
| First handoff | C03 / C04 | Cue the next record. Hold four bars with one bassline, swap the lows, then let the new track lead. |
| 16-bar blend | C02 / C03 | Let both melodic house records breathe together through sixteen bars. |
| Match by ear | C04 / C03 | Leave Sync off. Adjust tempo, nudge the second deck and hold the kicks together. |
| Vocal mashup | D02 / D03 | Place a synthesized vocal chop over a different instrumental, then switch the drums. |
| Double time | A01 / F04 | Take an 86 BPM groove to 172 BPM with a short echo on the way out. |

## Keyboard shortcuts

| Action | Left player | Right player |
| --- | --- | --- |
| Play or pause | **A** | **D** |
| Sync | **S** | **F** |
| Monitor in cue | **U** | **I** |
| Cut or restore the lows | **Z** | **X** |
| Nudge back or forward | **[** or **]** | **Shift** + **[** or **]** |
| Hot cues 1 to 8 | **Shift** + **Q W E R T Y U I** | **Shift** + **A S D F G H J K** |

Press **,** or **.** to move the crossfader, **/** to center it, and **W** to swap bass. **N** marks a moment. Use the mixer buttons to change the active layer or adjust the four channels individually. **H** hides the booth to see the floor. Press it again to return.

## More ways to practice

The library has five original arrangements per genre, across hip-hop, nu disco, melodic house, tech house, UK garage and drum & bass. The instruments, percussion and voice-like chops are synthesized. Select a record before the set or pause a deck and select **Load**. Preview its hook, change the sort order, or save a WAV with eight embedded cues for your DJ software. A tempo adjustment also changes pitch unless **Key** is on. Key lock uses short overlapping audio windows and can sound less natural at extreme speeds.

The top sound control adjusts local playback. **MAIN / CUE** blends headphone monitoring into the same speakers. For beatmatching in headphones, press **L** or click **Split** on the mixer. With CUE on, the left ear gets the cue mix and the right ear gets the master. Center **MAIN / CUE** for equal levels. Turn off every CUE button for normal stereo. Press **O** to hide the live tempo and waveforms. Adjust the incoming track until you hear one kick, then press **O** again or click a covered waveform to compare.

Only the master drives scoring and the saved mix. This is a software cue bus. It does not route a separate physical headphone jack.

The decks start with eight cue points. Shift-click a hot cue to replace it and Alt-click to restore the original. Shift-click a stem to solo it. Drag knobs vertically and double-click to reset. **Grid** snaps cue positions and seeks to beats. **Sync** aligns beats to a playing partner. Listen for phrases yourself.

In **Career gig**, play an unlocked room for 10, 30 or 60 minutes. Keep the music steady and finish 2, 6 or 12 handoffs respectively. Shorter takes are practice. The crowd and promoter are coaching estimates. Use your ears when deciding what sounded best.

## Live input and saves

For hardware practice, use a clean recording input or the separately built experimental Master FX bridge. Check that headphone cue and voice stay out of the master. The Windows app leaves system-wide loopback off. For isolated VirtualDJ window capture, use the browser edition in a browser that supports application audio. Running both versions at once can occupy the optional OSC and beat ports. Hardware compatibility needs a real rehearsal.

The app listens on this PC at 127.0.0.1 port 48283 and uses its own local save profile. To transfer a career between editions, use **Phone → Saves** to export and import it. Keep a backup before changing versions. Hot cues and device settings are specific to the local profile. Recordings are only kept if you save them.

For the source build, install Node.js 22.12 or newer on Windows x64, run `npm ci`, then `npm run desktop` to launch or `npm run windows` to create an unsigned folder under `release`. Run the packaged executable with `--self-test` for a muted, isolated check of the two players, mixer, recording and recap. The first run downloads the pinned Electron runtime. The browser game still works with `node server.mjs` and no npm install.
