# Bringing Nightshift to Steam

The Windows build on this branch is an unsigned development preview. It does not require a Steam login. No app has been registered or submitted by these scripts. Start with a private Windows test. A public demo can follow once the first blend works well for new players.

## What to ship first

**A first night that teaches one real transition.** Start in the bedroom, choose **Desktop decks → Mix**, and complete **First handoff** in a two-minute slot at Sublevel. Watch two passes of the 16-beat counter, mark the swap, and open the timeline from the summary. The player should be able to leave with a recorded mix, a useful promoter note and a reason to return. Keep the shorter practice available. A ten-minute career commitment should come after the player has learned the controls.

For the first Steam demo, I would include a bedroom, one club, a focused selection from all nine crates, two controller layouts and a small selection of drills. For a larger beta, open the full 45-track set and the eight career stops with ten locations. These are proposed scopes. The local Windows preview currently contains the whole project. Use a [separate demo App ID](https://partner.steamgames.com/doc/store/application/demos) and verify which careers or practice records should move to the full game before release.

## What the publisher needs to do

1. Choose a final title, confirm the publishing entity and check distribution rights for the music, writing, art, code, fonts and dependencies. The controller designs are Nightshift's interpretation of common deck controls. Review references to hardware and third-party apps before using those names in marketing. Keep a record of the rights and credits for every shipped asset.
2. Sign the Steamworks agreements and complete the identity, banking and tax steps through [Steam Direct](https://partner.steamgames.com/steamdirect). The fee is USD 100 per product and is nonrefundable. Valve states it can be recovered after USD 1,000 in adjusted gross revenue. Never place these records, credentials or Steam Guard codes in Git.
3. Create the app entry, a Windows depot and a private test branch. Configure the Windows launch executable as `Nightshift.exe` in the root of the depot. Start with keyboard and mouse. Test real controllers before claiming support for them. Steam Deck compatibility and gamepad support need separate testing.
4. Complete the [content survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) accurately. Inventory AI-assisted content consumed by players, including scripted dialogue, generated record arrangements and visual elements. This preview plays fixed charts with local synthesis and a small bank of [CC0 recordings](public/vendor/instrument-credits.txt). It uses scripted crowd rules. It has no runtime generative AI service. Review the actual shipping assets and current form before answering.
5. Submit the store presence for review, then the playable build. [Valve's review process](https://partner.steamgames.com/doc/store/review_process) includes review of both. Budget at least seven business days for changes. Supply reviewer steps for the desktop decks so no DJ gear, third-party login or real music library is needed.
6. The current [onboarding guide](https://partner.steamgames.com/doc/gettingstarted/onboarding) specifies a 21-day interval from paying the product fee to release and at least two weeks with a public Coming Soon page. These requirements can overlap. Allow time for paperwork, store assets, feedback and re-review. Verify the live Steamworks dashboard before committing to a date. The publisher controls the [actual release](https://partner.steamgames.com/doc/store/releasing).

## Build and check

Use a clean Windows x64 checkout, recent Node.js 22.12+ and a WebGL 2 capable GPU. Install the pinned development dependencies. The first desktop run may download Electron.

```powershell
npm ci
npm test
npm run windows
```

Find the generated folder in `release`. Run the packaged executable with `--self-test` using an isolated profile. The diagnostic starts the game muted, checks WebGL and AudioWorklet, loads two tracks, makes a handoff and checks for a promoter report, tape and replay controls. Exit zero is success. Also open the executable normally. Test on another Windows PC without Node installed and while offline. Review [the controls and audio routes](Desktop.md).

- Check windowed and full screen at 1280×720, 1920×1080 and one high-DPI setup. Confirm navigation, focus, keyboard and mouse, jog controls, recording and the second-screen output.
- Check that music continues under an overlay, while changing rigs, and while a track renders in the background. Exercise audio-device changes, sleep, long sets and relaunches. Confirm no hidden input opens at startup.
- Test a real FLX10 and VirtualDJ Pro with a clean master on Windows. Play only a headphone cue, mute the master, and confirm no cue or unrelated app reaches the meter. Test ASIO separately. Keep direct hardware claims limited to paths that pass.
- Keep saves and recordings local. Test export, import and save migrations across updates before adding Steam Cloud. Keep recordings, music libraries and input configuration out of Cloud by default.
- Review the runtime licenses, unsigned binary, code signing, crash behavior, system requirements, privacy and support plan. The desktop profile uses loopback port 48283. Optional hardware ports are shared with the browser edition.

## SteamPipe staging

Only the contents of the packaged Windows game folder belong in this depot. The source checkout, WAV practice packs, local saves, QA output and SDK stay separate.

Once Valve has assigned real IDs, use `npm run steam:preview -- APP_ID DEPOT_ID WINDOWS_FOLDER_NAME`. Replace the three placeholders with the numeric app and Windows depot IDs followed by the single folder name printed by the build command. This produces a checksum manifest and a VDF inside an adjacent `release/Steam-preview-…` folder. It does not invoke SteamCMD. Review the file list and signature after packaging. Repeat from a fresh checkout if the content changes.

The VDF has `Preview` set to 1. Use Valve's [SteamPipe instructions](https://partner.steamgames.com/doc/sdk/uploading) and the partner SDK on the publisher's build computer to validate the manifest. It has no automatic branch publication. Create a separately reviewed upload configuration when a real upload is authorized. Install the private build through Steam and rerun the entire launch and save checklist. Native [Steamworks SDK](https://partner.steamgames.com/doc/sdk) features like achievements can be staged independently.

## Store page draft

**Short description**

Start in a bedroom, take your first booking and read the dance floor. Mix 45 original tracks on virtual decks, swap basslines and hear how the room responds. After the set, replay the change and get notes from the promoter.

**Gameplay shots to capture**

Use at least five genuine gameplay screenshots, including the controller, club rig, stacked waveforms, crowd reaction and one outdoor venue. [Valve's asset guide](https://partner.steamgames.com/doc/store/assets/standard) describes store artwork and screenshot requirements. Create separate capsule art and a short trailer. Show a player bringing a new track in, then a crowd reaction and a timestamped note. Check every featured screen against the version actually submitted.
