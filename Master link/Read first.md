# Nightshift Master 0.3.0 · Windows x64 beta 2

This repository includes the C++ source and build instructions for a separate, experimental sound effect for practice on a trusted PC. It taps the stereo samples supplied by VirtualDJ and sends a mono copy to Nightshift. A separate optional link reports the playing decks. There is no installer and nothing here changes your audio settings, deck mappings or music files. Nightshift also works without the add-on.

**Test status** · Verified with an isolated host implementing the VirtualDJ 8 DSP interface and a local browser. The deck tests used simulated callback replies. A real VirtualDJ session, the FLX10, ASIO routing, the hardware mic, audio latency and the installed build's add-on policy are unverified. No DLL is distributed here. A local build is unsigned by default. Use a private rehearsal first. If Windows or VirtualDJ blocks it, leave the protection in place and use window audio or a clean recording input instead.

Build your own copy using [For developers](#for-developers) before the steps below. Normal game play does not require this add-on.

## First rehearsal

1. Close VirtualDJ. Keep this page and the source outside your plug-ins folder. If you decide to try the beta, copy **only** `NightshiftMaster.dll` into the existing `Plugins64\SoundEffect` directory under your active VirtualDJ home folder. Common locations are `%LOCALAPPDATA%\VirtualDJ` and `Documents\VirtualDJ`. If trying a previous Nightshift beta, move that copy out of the effects folder while VirtualDJ is closed. Do not overwrite another file. If in doubt about the folder or version, stay with the built-in inputs. See the [VirtualDJ plug-in folder discussion](https://virtualdj.com/forums/252769/General_Discussion/No_Plugins64_folder_showing_in_this_file_path_.html).
2. Start Nightshift and 64-bit VirtualDJ under the same Windows account. Use the [MASTER panel](https://virtualdj.com/manuals/virtualdj/interface/mixer/master.html) in the DJ app. Select **Nightshift Master** in its audio effects and turn it on once. Avoid placing it on an individual deck. It reads whichever bus hosts the effect and cannot determine your routing.
3. In Nightshift, open **Inputs → Use Master FX · beta → Check routing → Test live input**. No microphone or screen share is needed. Check the master with music, then silence the master and play only in your headphones. Verify that a private mic stays out too. If only one deck reaches the meter, check where the plug-in is placed. External mixing or hardware-only channels can differ from the software master.
4. Choose **Select source**, then start a free practice take. The music should sound unchanged. The game has no monitor for this input. Use **M** to bookmark a change. Optional short replays must be enabled in Inputs before starting. The separate deck-data and MIDI features are independent.
5. To check the separate deck link, choose **Inputs → Deck readings → Master FX · Windows beta 2**. Optionally check **Include on-air stem controls** first. Choose **Guided deck check → Connect deck data**, start one deck, blend in a second, try the low swap and fade out the first. Check the titles, tempo, faders and low positions against VirtualDJ. **Off air** requires a recent reading. **No data** can mean a missing deck or an unsupported reply.
6. For a real back-to-back practice, load one guest WAV tagged FULL or OUT in VirtualDJ. The code must survive in the title if you want automatic identification. If only a filename is available, start the guest clock manually. The audio and deck feeds can run together without OSC or Web MIDI.
7. End the take with **End set**, disconnect deck data in Inputs and turn off the VirtualDJ effect. To remove the add-on, close VirtualDJ and remove only the copy you placed in its sound effects folder.

If you hear a glitch, disable the effect and stop the check. Avoid testing new audio software during a public set. Use only one Nightshift tab for the feed. If it goes away during an active take, the game tries to reconnect to the same pipe and flags missing signal. It does not open a microphone as a fallback. Rerun the routing check after changing audio devices.

## What travels where

- While enabled, the plug-in provides two local Windows named pipes, each for one client. Only clients in the same Windows session can connect. Remote pipe connections are rejected. The header identifies the protocol and provides **no authentication**. Another local program with sufficient access could connect while the effect is enabled. Leave it off between rehearsals.
- Opening the Nightshift page alone does not request audio. A level check, routing test or live set using the chosen effect requests the feed through a same-origin endpoint at 127.0.0.1. No network host receives the audio. The engine converts the copy to mono 16-bit PCM and sends it through a short jitter buffer for analysis. Headroom and timing are approximate, especially when comparing that feed to deck or MIDI reports.
- The DSP callback never writes to the source buffer. It copies samples to a bounded queue while a listener is present. A slow consumer can lose analysis data. There are no file writes or transport commands in the plug-in. No recording is kept by default. The optional replay feature retains a few short mono excerpts in memory until dismissed.

- The separate deck connection polls `is_audible` on up to four decks. The worker requests only predefined readings for decks marked as audible, including artist and title, BPM, grid position, volume, low EQ and level. If you opted in, it also requests stem readiness and five stem controls. It uses [VirtualDJ read callbacks](https://virtualdj.com/forums/253287/VirtualDJ_Plugins/Plugin_SDK__events_from_VDJ_script_.html). There is no script input. Verify the readings against your skin and settings. [VirtualDJ describes](https://virtualdj.com/manuals/virtualdj/appendix/vdjscriptverbs.html) how the low knob can correspond to kick or low frequencies depending on EQ mode.
- Deck readings continue while connected even if the game is idle. They can appear in your current set notes and in a report you deliberately save. No titles are written to disk by the plug-in. Turning off the effect ends both streams. If the connection fails, disconnect it in Inputs before switching to OSC.

## For developers

The source uses the [official VirtualDJ developer SDK](https://virtualdj.com/wiki/developers.html) and [DSP API](https://virtualdj.com/wiki/Plugins_SDKv8_Dsp.html). SDK headers and build tools are not included. The reference build targets the Microsoft x64 ABI and uses Kernel32 with no external CRT dependency. The second worker uses only GetInfo and GetStringInfo, outside OnProcessSamples. The test host exercised start, stop, release, two rates, a stalled reader, interrupted connection, recovery and bit-identical original buffers. Browser tests used synthetic signals.

For a separate source build use an x64 Native Tools prompt and an empty build folder containing the C++ source, `vdjDsp8.h` and `vdjPlugin8.h` from the v8 SDK. One equivalent Visual Studio build command is below.

```bat
cl /nologo /std:c++17 /O2 /MT /LD /EHsc NightshiftMaster.cpp /link /OUT:NightshiftMaster.dll kernel32.lib
```
