# Rush Hour: handoff

> **Name.** The game is called **Rush Hour** (renamed from the working title LDN Rush on 28 November 2026). The project folder (`ldn-rush`), the save key (`ldnrush.save.v1`) and the `LDN_` asset prefix keep the old code name so nothing already saved or exported breaks.

Read this first when picking the project up in a new session.

## Where things stand (3 December 2026)

Version 0.15.0 is the first of two batches Philip approved on 3 December
(17:15, "yeah go ahead with your recommendation": all six stage ideas, three
at a time). It adds the district system and three districts: The City,
South Bank and Soho. Batch two (Notting Hill carnival, Westminster and the
royal parks, Docklands) must wait until he has played this one and says go.

- **Read first:** "Districts" in `GAME_DESIGN.md` (the rules) and "Added in
  0.15.0" in `TECHNICAL_ARCHITECTURE.md` (how the changeover works).
- **Files:** `src/world/districts.ts` (where everything is),
  `src/world/StreetLife.ts` (couriers, pigeons),
  `src/render/DistrictDirector.ts` (the changeover),
  `src/render/districtLooks.ts` (light), `districtArt.ts` (pictures and
  stand-ins), `districtStreets.ts` (the streets, the bridge, the gate, the
  tunnel).
- **Art:** two of nine sheets are in (27 City fronts, 28 South Bank fronts).
  The other seven could not be fetched: ChatGPT is only reachable through
  Philip's Chrome and the extension was not connected at any point during
  this work. Everything standing in for them is marked temporary in
  `ASSET_MANIFEST.md`. When Chrome is back: capture sheet 29 from his chat
  "Endless Runner Games", send requests 25 to 30, save the screenshots under
  the names in `DISTRICT_SHEETS`, run `tools/art/make_sheet_art.py`.
- **Size:** the Claude link page is at 15.53 of 16 MB. More sheets need the
  lighter build described under "Size" in `TECHNICAL_ARCHITECTURE.md`.
- **To see a district quickly:** `QUERY=district=soho NAME=soho AT=300 node
  scripts/scene.mjs atFast`, or open the game with `?district=southbank`.
- **Do not** add a way for a pedestrian, a pigeon or a courier to cost a
  heart. The river under the lifting bridge is the only new hazard, and
  riding straight off the leaf must always clear it (a test holds this).
- No Higgsfield credits were spent. Ask before spending any on models for
  the new characters.

### Before that (30 November 2026)

Version 0.14.1 (the same evening, 22:51) made the round touch buttons bigger
at Philip's request, because BRAKE and HOP did not fit their buttons on his
phone: 100 px across, 84 px on a phone held sideways (`.tbtn` in
`src/ui/ui.css`), with a browser check that measures each word against the
yellow face.

Version 0.14.0 answers two requests from Philip on the evening of
30 November: (18:13) "Yeah, make the Android test build." and (18:14)
"Replace the art still marked as temporary, and give me some other name
suggestions which aren't trademarked or might have an issue."

- **Street art.** The painted ChatGPT sheets are on the street. Pipeline:
  `tools/art/make_sheet_art.py` (needs Pillow; reads `art/sheets/`, writes
  `assets/art/`), `src/render/sheetArt.ts`, `Renderer.applyArt()`,
  `FacadeAtlas.paint()` and `RoadTextures.paint()` in `textures.ts`. See
  "Added in 0.14.0" in `TECHNICAL_ARCHITECTURE.md`. Pictures of each kind
  of street: `node scripts/scene.mjs street-highstreet` (and `-lock`,
  `-terrace`, `-canal`, `-market`, `street-bridge`), best at `1280 720`
  with `WAIT=240000`. `?noart` shows the old code-drawn street.
- **Interface art.** `.venv/bin/python tools/blender/make_ui.py` renders the
  buttons, the power-up pictures and the HOP sign into `assets/ui/` (about a
  minute and a half). How they are fitted to the page is in the same
  architecture section; read it before touching `.btn` in `ui.css`.
- **Terraces have no art sheet.** They are made up from the shop sheet. The
  request for a proper sheet is in `docs/ART_REQUESTS_PHASE2.md`.
- **Still temporary:** all sound effects, and the logo (it says RUSH HOUR
  and waits for the name).
- **The name.** "Rush Hour" is a registered trade mark for a traffic puzzle
  game. Philip was given seven other ideas (CHANGELOG, 0.14.0) and has not
  chosen. The App Store and the trade mark registers were not checked.
- **Android.** `android/` is a Capacitor 8.6.3 shell. The Android SDK cannot
  be downloaded in a cloud container (`dl.google.com` is blocked; do not
  work round it), so GitHub builds and checks the app:
  `.github/workflows/android.yml`, whose master copy is
  `tools/android/github-workflow.yml` (the sync step copies it across).
  Every push that touches `source/` builds an APK, runs
  `scripts/android-check.mjs` against it in an Android 14 emulator, and
  force-pushes the APK, screenshots and `results.json` to the branch
  `android-test-output`. Read a run with
  `gh api repos/phil526/rush-hour/actions/runs` and
  `.../actions/jobs/<id>/logs`; fetch the results with
  `git fetch origin android-test-output`. A build from main that passes also
  goes on the release `android-test`. The emulator must use
  `-gpu swangle_indirect`: with `swiftshader_indirect` it died while the
  game drew. **Nobody has run the app on a real phone yet.** iOS is not
  started: it needs a Mac and an Apple developer account.
- **Higgsfield licence.** Its help page says outputs are the user's to use
  commercially; the full terms and the music model's terms were not
  readable automatically. Still to be read by a person before selling.
- The full browser suite for 0.14.0 was run in the cloud: Philip's PC was
  asked first (his choice of 29 November for long runs) and the request was
  not answered within a few minutes.

Before that, version 0.13.0 (29 November) was built, tested in emulation and
published (Claude link and GitHub Pages). It answered three requests from Philip on the evening of
29 November: (19:37) "This game needs a leaderboard." (card pick, 19:48: "On
each device for now") and (19:49) "Two other changes. One, when riding past
the water to splash pedestrians, it doesn't slow you down. And two, regular
puddles which cause you to lose a life, they need to be better telegraphed or
a better image to be used for them to make them not look like ordinary in the
pavement."

- Leaderboard: rules in `SaveSystem.ts` (`board`, `HOUSE_SCORES`,
  `rankFor`, `addScore`, `leaderboard`), screens in `UIManager.ts`
  (`renderBoard`, `renderOver`, the `entry*` methods), styles at the end of
  `ui.css`. Pictures: `node scripts/board.mjs`. The house scores are a
  first guess from the scripted rider's scores (about 5,000 at 500 m,
  15,000 to 23,000 at 1 km, 50,000 at 2 km); a person scores less.
- The splash: I read his sentence as "it should not slow you down" and took
  out the slow motion (`CFG.busStops.slowTime = 0`). He has not confirmed
  that reading.
- The puddles: no puddle costs a heart. I took him to mean the pothole (its
  model is tarmac full of water), the manhole and the drain, and marked all
  three (`EntityViews.makeHazard`, `HAZARD`, textures in `extras.ts`).
  Pictures: `node scripts/scene.mjs hazards` and `hazardsFar`. He has not
  confirmed that reading either.
- Long test runs: Philip chose (29 November) to have them run on his own
  computer, DESKTOP-0HVPDEM, through Remote Control. See project memory.

Before that, version 0.12.0 answered Philip's request of 29 November (12:50):
"optimise all my games to work on the edge browser on my xbox as well".

- What Edge on an Xbox does (read on the web, NOT seen on a console): the
  controller drives a pointer and B is Back until the player holds Menu and
  chooses "Use game controls"; holding View is full screen; the Xbox setting
  "Apps can add a border" (TV & display options > Video fidelity &
  overscan) adds a border. The user agent is assumed to contain "Xbox"
  ("Xbox One" on the old generation): if Philip says the television layout
  did not appear, that assumption is wrong, and `?tv` is the way round it.
- Controller: `InputManager.pollPad()` (buttons in `PAD`), menus in
  `UIManager.padNav()`. Television: `GameOptions.tv`, `UIManager.setTv()`,
  `.ui.tv` in `ui.css`, `Renderer.maxLines`. Back button:
  `GameStateManager.guardBack()`. Loading message: `index.html` between the
  `<!--preboot-->` marks, moved-script plugin `scriptLast` in
  `vite.config.ts`. See "Added in 0.12.0" in `TECHNICAL_ARCHITECTURE.md`.
- Tested only with a stand-in controller (`navigator.getGamepads` replaced)
  in headless Chromium at 1920x1080 with an Xbox user agent: the e2e section
  "Controller and television layout". The test browser draws a few frames a
  second there, which is why the menu repeat counts frames as well as time.
- The Elevens thread was chasing a white screen at the same time (cause not
  known when this was written); a 14 MB script in the page's head, blank
  until it has all arrived, is one way to get one, and is fixed here.
- Waiting on Philip: to try it on the Xbox and say what he sees.

Before that, version 0.11.0 answered two requests from Philip on 28 November: (17:08)
"We need character models for the angry passengers hanging outside the car.
So the guys outside the van or the taxi both need, and also the bus driver,
all need character models." (his card pick, 17:10: "The three you named,
like the rider") and (17:29) "Make the collectible coins in Blender as well.
I want it to have that nice polished look."

- The drivers are `assets/models/ldn_character_driver_{taxi,van,bus}.glb` +
  `.jpg` (optional files, found with `import.meta.glob`; `assets.driver()`).
  `makeDriver()` / `poseCharacter()` in `src/render/extras.ts` pose them at
  the window; tune with the `DRIVER` constants. Cars borrow one of the
  three. The code-made driver (`addCodeDriver`) is the fallback.
- Home screen: `TrafficManager.addChasers()` now spreads the pack (`wide`)
  and brings the bus to 17.5 m, and the van's shouter leans from the
  passenger window (`mate` in `EntityViews`), all so the three can be seen.
  Where the rider sits was not touched: Philip said no to moving him.
- Cost: 111 Higgsfield credits (2 + 35 each), exactly what he approved. How
  they were made, including the lesson about open hands, is in
  `tools/rider3d/README.md`, section "The drivers". Sheets 24 to 26. Ask
  Philip before any further spend (a driver for cars would be 37 credits).
- The coin: `tools/blender/make_pickups.py` (`coin()`) and the new
  `tools/blender/make_matcap.py`; in the game `EntityViews.polishCoins()`
  and `COIN_TINTS`. See "The polished coin" in BLENDER_PIPELINE.md. A first
  version had a star on it; it now has the bicycle from sheet 07.
- `tools/rider3d/pack_glb.py` halves a character GLB. Run it on every new
  character: the page is 13.99 MB and the Claude link's limit is 16 MB.
- Pictures: `node scripts/drivers.mjs`, `node scripts/scene.mjs coins`,
  `node scripts/title.mjs`.
- Philip has not yet said what he thinks of the drivers or the coin.

0.10.0 added the passenger Philip asked for at 16:06 on 28
November ("there's a character sitting on the back of the bike as well...
can we make a model for that?": he had seen the taxi driver leaning out
behind the rider). His choices on three decision cards: "Passenger, detailed
like the rider" (16:12), "Draw them with Higgsfield now" (16:30; ChatGPT was
out of pictures until 10:13 PM) and "A, little sister" (16:35).

- She is `assets/models/ldn_character_passenger.glb` + `.jpg`, loaded as
  `LDN_Character_Passenger` (optional files: `AssetManager` finds them with
  `import.meta.glob`, and without them nobody rides on the back).
- `CyclistView.setPassenger()` / `ridePassenger()` pose her as a second
  `RiderModel`: feet on the rear axle pegs, hands just behind the rider's
  shoulders (on his backpack: her arms are too short to reach over them),
  leaning out to the camera's side, waving every nine seconds. Tune with the
  `PASSENGER` constants and `PASSENGER_LEG` (0.54 = about 1.4 m, a little
  taller than life so her face clears his shoulder). Pictures:
  `DUO=1 node scripts/rider.mjs 520` and `node scripts/title.mjs`.
- Home screen only. `EntityViews` moves the kerb-lane taxi driver's bubble
  over his own roof there so it does not cover the pair.
- How she was made, and what it cost (38.75 Higgsfield credits):
  `tools/rider3d/README.md`, section "The passenger". Art sheets 22 (ideas)
  and 23 (turnaround). Ask Philip before any further spend.
- 0.9.1 (16:05): on the home screen the rider pedals in a straight line
  towards the camera (the 0.9.0 sideways skid, `bike.showOff`, is gone).
  Do not change where the rider sits: he said no to that.

0.9.0: Philip answered
the idea sheets (28 November, 14:12): "i agree with your recommendations"
(title screen C, logo animation 1, buttons B), then (14:23): "also i want to
be able to run over a puddle and spalsh pedestians waiting at a bus stop".
Both are done:

- Logo: `src/ui/logo.ts` builds it as an SVG from `src/ui/logoGlyphs.ts`
  (made by `tools/art/logo_paths.py` from the Bungee font, OFL, in
  `tools/art/fonts/`; run it with `.venv/bin/python`). The entrance is CSS in
  `src/ui/ui.css` (keyframes `lg-*`), started by the class `play`, which
  `UIManager.playLogo()` sets each time the menu is shown;
  `AudioManager.logoSting()` is its sound.
- Title screen: `World.reset(seed, 'attract')` calls `traffic.addChasers()`
  (0.9.0 also held a skid with `bike.showOff`; removed in 0.9.1); `TrafficManager.follow()` keeps the
  cab, van and bus behind him; the menu camera is in `CameraController`.
- Buttons: `.btn` and `.tbtn` in `ui.css`, icons in `src/ui/icons.ts`.
- Bus stops: `ObstacleManager` turns some puddles into the long `gutter`
  puddle and hands their positions to `World.placeStops()`, which calls
  `PedestrianManager.addBusStop()`. The soak is triggered in
  `PedestrianManager.update()` when the bike is on the ground inside the
  puddle in the left-hand lane; it emits `soak`, which `World` scores
  (`ScoreSystem.addSoak`) and `GameStateManager` turns into water
  (`Effects.water`) and a camera glance (and, until 0.13.0, slow motion:
  `slow`, now off). Tuning is
  `CFG.busStops`.

He has not seen any of this move yet. Nothing is waiting on a choice from him
for 0.9.0.

0.8.0 before that: Philip asked
(28 November, 14:01): "i also want a button to peddle faster". Done: hold
PEDAL (touch, above BRAKE) or F to ride 30% faster with the rider out of the
saddle and half as many points again for the distance (`CFG.speed.pedalFactor`,
`pedalAccel`, `coastDecel`, `CFG.score.pedalBonus`; `PlayerController.sprinting`,
`BicycleController.sprint`). A minute earlier (13:59) he asked: "i want a better
title screen an animated logo and different buttons create some ideas in
chatgpt for me". Done as ideas only: sheets 19 (title screens A to D), 20
(logo animations 1 to 3) and 21 (button styles A to D) in `art/sheets/`.
He picked C, 1 and B (built in 0.9.0, above).

0.7.0 before that: Philip asked
(28 November, 13:23): "i want the npcs to be a bit smaller, i want them to
shout angrily at the player, and i also want some more animations for the
player like skidding, doing a flip or a trick when jumping of a ramp, and
skidding when landing or losing every life". Done, all in code: pedestrians
a fifth smaller and visibly furious, a brake skid with a foot down, a landing
skid, an automatic backflip, superman or front flip off every ramp, and a
broadside slide when the last life goes. He has not seen any of it move yet.

0.6.0 before that: Philip asked
(28 November): "create all the assets in chat gpt and use blender to render
3D assets and put them in the game including all the people cars and trees".
Done: thirteen art sheets were made in his ChatGPT chat (`art/sheets/`), and
sixteen GLB files were built in Blender by script (`tools/blender/`) and put
in the game: four vehicles, eight pedestrians, three trees, eleven pieces of
street furniture, twelve obstacles, the coin, four power-up tokens and the
BMX. No credits were spent. **Philip has not seen or approved the models
yet**, and they are scripted approximations of the sheets, not sculpted
copies. Still code-made: road, buildings, bridge, sky, skyline, drivers,
shout bubbles, logo, HUD, sound effects. Read BLENDER_PIPELINE.md before
touching a model.

0.5.0 before that added the music: Philip asked for Higgsfield to generate it (28 November; **17.44
credits spent** on one track from ElevenLabs Music v2.5).
The file is `assets/audio/ldn_music_camden_theme.mp3`; `AudioManager` loops
it on a bar line and keeps the old synthesised beat only as a fallback.
Nobody has listened to it in the game yet. 0.4.0 before that changed
the rider: he is now a real 3D model generated from the ChatGPT character
sheet with Higgsfield (Philip approved it on 28 November; **35 credits spent,
ask again before spending more**), with his face, cap and backpack flag
repainted on the texture, posed on the bike by IK. Read
`tools/rider3d/README.md` before touching him. The story so far: 0.3.0 gave
the code-made rider a face and put people on the zebra crossings; Philip was
not happy with that rider ("the hair is not done properly and the face doesn't
look right. Refer back to the ChatGPT images"); 0.3.1 rebuilt the head in code
against the sheet; 0.4.0 replaced him with the generated model. **Any further
work on the rider must be checked side by side with
`art/reference/ldnrush_concept_04_design_board.jpg`.** 0.2.0 before that added speed, power-ups, angry drivers and the name
Rush Hour. Phase 1 of the roadmap is complete, parts of Phase 2 are in, and
power-ups were brought forward from Phase 4.
Nothing has been confirmed on a real device yet.

- Playable link: https://claude.ai/artifact/JzXtGSkcsXtuN8B3dmoaoW
- Art requests for Philip (Claude Doc, 20 ChatGPT prompts): https://claude.ai/artifact/59noMv2YPPgpMtjSVxZxWi
  (same content as `docs/ART_REQUESTS_PHASE2.md`; keep the two in step)
- Source: `/mnt/project-files/ldn-rush/` (this folder)
- Single-file build: `/mnt/project-files/ldn-rush/builds/rush-hour-0.13.0.html`
  (earlier builds are kept beside it)
- GitHub: Philip asked (28 November, 15:37) to push the game to GitHub. The
  repository is `phil526/rush-hour` (he created it at 15:53; pull request 1 with
  version 0.9.0 was merged at 15:56), Pages from
  `main` / root, giving https://phil526.github.io/rush-hour/ . Layout: the
  Pages build (`node scripts/pages.mjs`, `out/pages/`) at the top, this
  project under `source/`. Keep Pages in step with the artifact link at
  every release.

## How the work is divided

Claude builds the game. ChatGPT does art direction and concept art (Philip
runs the prompts). Blender is for production 3D assets, exported as GLB.
When art is needed, write a ready-to-use ChatGPT prompt and a Blender
specification, and use a clearly marked placeholder meanwhile.

## Rules from the brief that are easy to forget

- UK English everywhere.
- Mark temporary assets as temporary.
- Never say something was tested unless it was. Say how.
- Keep the game playable at every milestone.
- No unnecessary dependencies. Do not rewrite working systems.
- Keep all ten documents current in the same change as the work.
- Ask Philip only when a decision is material; otherwise decide and say so.
- Never spend Higgsfield credits without asking Philip first.

## Getting going

```bash
cd /mnt/project-files/ldn-rush      # copy to local disk first; do not run npm on the mount
npm install
npm test                            # 68 tests
npm run build                       # dist/index.html
npm run e2e                         # 347 browser checks, 12 to 23 minutes in the cloud, 29 on Philip's PC (set CHROMIUM_PATH if Playwright cannot find a browser)
```

To publish: `npm run build`, then
`node scripts/artifact.mjs out/ldn-rush-artifact.html`, then publish that file
to the artifact link above (pass the link as the artifact to update, so the
address stays the same). Check the page first with
`E2E_CSP=1 node scripts/e2e.mjs out/ldn-rush-artifact.html`.

Screenshots: `node scripts/shot.mjs <name> "<query>" <width> <height> <waitMs>`
writes `shots/<name>.png`, for example
`node scripts/shot.mjs run "seed=22&bot&autostart" 390 844 15000`.
For one particular moment use `node scripts/scene.mjs <scene> [width] [height]`
(rush, fast, pickup, oncoming, oncomingFar, stopped, all, smash, crossing, crossingFar, and since 0.7.0 brakeSkid, flip, superman, landSkid, crashSkid, angry, since 0.8.0 pedal, and since 0.9.0 busStop, soak0, soak and soak2 (use `WAIT=200000`, and `HOLD=1 SETTLE=500` on soak0 to catch the water in the air); the first crossing is 290 m in, so give `angry` and the crossing scenes `WAIT=160000`): it lets the scripted rider
play until the moment arrives, freezes the game and writes
`shots/scene-<scene>.png`. Run two or three at a time at most; more and they
time out. `node scripts/rider.mjs` photographs the rider from seven sides (`MODELS=0` for the old code-made rider, `POSE=crouch|stand|tuck|crash` to hold a pose)
(`shots/rider-sheet.png`), which is the way to check any change to his model.

Blender: there is no Blender application in the cloud container, but
`python3 -m venv .venv && .venv/bin/pip install bpy` gives Blender 5.3 as a
Python module, and every script in `tools/blender/` runs with it
(`.venv/bin/python tools/blender/make_street.py --render`). Renders use
Cycles on the processor, about five seconds each.

ChatGPT: Philip's chat "Endless Runner Games" can only be reached through
his own Chrome (the Claude in Chrome tools). Pictures cannot be downloaded
from there, so a sheet is saved by showing the picture full-width on the page
and taking a screenshot (two for a 3:1 picture, joined with
`tools/art/stitch.py`). One picture takes about a minute. Send one prompt at
a time, as a single paragraph.

## How the code is organised

`TECHNICAL_ARCHITECTURE.md` has the full picture. The short version:

- `src/world` is the game, with no graphics. Change rules here and run
  `npm test`.
- `src/render` draws it. `src/ui` is the HUD and menus. `src/audio` is sound.
- `src/core/GameStateManager.ts` is the loop and the only file that touches
  everything.
- `src/core/config.ts` holds every tuning number.
- Gameplay works in track space (`s` along the road, `x` across, `y` up).

## Things that will catch you out

- The test browser renders in software at about 10 frames a second. A tap can
  take over a second to arrive. Test moves by counting events, not by polling
  whether the rider is in the air (see `scripts/e2e.mjs`).
- The trick event fires when a trick **finishes**, 0.44 s after it starts.
- One swipe is one move. Carrying on in the same direction does not repeat it;
  turning the finger chains a second move.
- A Blender model reaches the game through `AssetManager.baked(id, object,
  tints)`: one geometry with the materials' colours as vertex colours, or
  `null` when models are off or the file failed. Every caller keeps its
  code-made version for the `null` case, so never delete those.
- Model materials must be flat colours with no texture. Three material names
  are recoloured by the game: `LDN_MAT_CarPaint`, `LDN_MAT_VanStripe`,
  `LDN_MAT_Awning`.
- Pedestrian files hold five objects (body, two legs, two arms) whose origins
  are the hip and shoulder joints; the BMX holds four (frame, steer, crank,
  wheel). Moving an origin in Blender moves the joint in the game.
- Switching Settings > 3D models rebuilds the street, the pools, the coins
  and the bike (`applySettings` in `GameStateManager.ts`).
- The windows the drivers lean out of are placed by the `WINDOW_MODEL` table
  in `src/render/extras.ts`; change it if a vehicle's cab moves.
- Skids, flips and the superman change nothing in the rules: they are
  numbers on `BicycleController` (`slide`, `skid`, `footDown`, `flip`,
  `superman`) that the view reads. Ramp tricks start in
  `PlayerController.launch()`; the list is `CFG.tricks.ramp`.
- The size of the people is `LOOKS[type].size` in `render/pedestrians.ts`
  (1.0 to 1.24). Philip asked for "a bit smaller" once; they were cut by a
  fifth.
- Stopped vehicles are obstacles that reuse the traffic meshes
  (`AssetManager.createObstacle`). Those flagged `angry` are wrapped in a group
  with a driver rig by `EntityViews.makeStopped`.
- A knock slows the bike only while protection is above 1.2 s, so any grace
  period that should not slow the rider (end of a Rush, broken shield) must be
  1.2 s or less (`CFG.powerups.rushGrace`).
- The rider on screen is the generated model (`assets/models/ldn_character_rider.glb`
  plus `.jpg`), posed by `src/render/RiderModel.ts`. It has no animation
  clips: `CyclistView.update` works out where the hips, pedals and grips are
  and `RiderModel.pose` bends the skeleton to fit. The model's left is the
  game's -X. The texture is a separate file on purpose: inside a Claude
  artifact the GLTF loader cannot read textures embedded in a GLB.
- To change his face, cap or backpack, edit `tools/rider3d/paint.py` and
  re-run the steps in `tools/rider3d/README.md`; do not edit the JPEG by hand.
- The code-made rider is still there (Settings > 3D models > Off, and as the
  fallback). Its head is built in `src/render/riderHead.ts`. The face is on the
  -Z side (the bike's front): the start screen looks at it, the chase camera
  sees the back of the cap and the curls. `CyclistView.update` takes a `menu`
  flag that turns his head to the camera. `onFace(x, y)` gives the skin
  surface at a point, which is how features are placed; every curl is a
  `lock()`. The hair uses fixed pseudo-random numbers, so it is the same on
  every build.
- The cap faces FORWARDS with the peak tipped up, as on the character sheet.
  The brief's words were once misread as a backwards cap.
- Pedestrians are not obstacles and are not in the collision system. They use
  their own random numbers, so they did not change any street. Their leap
  targets are the lane lines, gutters and kerbs (`SAFE` in
  `PedestrianManager.ts`), which no lane centre runs through.
- Power-up pickups count at any height, on purpose: a reward is never missed
  by jumping.
- Changing how often the obstacle manager draws random numbers changes every
  street for a given seed. The scene and test seeds assume the current order.
- The artifact host blocks `fetch()` of data URLs, so inlined GLBs are decoded
  by hand in `AssetManager`. Test loader changes with `E2E_CSP=1`.
- After a ramp the generator leaves landing room. If jump height, gravity or
  ramp launch speed change, run `npm test`: the scripted rider will find any
  unfair row.
- `npx tsx scripts/debug-bot.ts 11,22,33` prints where the scripted rider gets
  hit, if it does.

## Known limitations of 0.9.0

The Xbox work (0.12.0) has never run on an Xbox. Unknowns: whether the
browser's name really contains "Xbox" (the television layout depends on it;
`?tv` forces it); whether Edge sends controller presses as keys as well
(guarded against, untested for real); whether a 14 MB page loads within the
console browser's memory; the frame rate; how much of the picture the
television cuts off (the margin is about 3%); whether pressing View takes
the controller away from the page, as some players report. The controller's
buttons cannot be changed, Settings still lists only keyboard controls, and
there is no rumble.

The title screen, the logo's entrance, the arcade buttons and the bus stop
soaking (0.9.0) have only been seen in still screenshots and as numbers. The
logo sting and the soaking sound are unheard. The slow motion at a soaking
was removed in 0.13.0 at Philip's request (`CFG.busStops.slowTime`). The points pop-up can overlap the queue's speech bubbles. The logo,
the buttons and their icons are code-made stand-ins for production artwork.

The pedal button (0.8.0) has no stamina limit and has only been checked as
numbers and in one still picture; 30% may be too much or too little, and the
PEDAL button's place under the left thumb is untried on a real phone.

Not verified:
- **Frame rate with the Blender models.** A frame is now 140,000 to 190,000
  triangles (it was 30,000 to 80,000), above the 150,000 target for a
  mid-range phone. Draw calls are unchanged (74 to 93). Nothing has been
  measured on a device; if the iPad or the phone struggles, Settings > 3D
  models > Off is the quick answer and thinner trees and people the proper
  one.
- The models have been looked at in Blender renders and in six game
  screenshots, not in motion at full frame rate.
- The 0.7.0 skids, flips and angry people have been checked as numbers and
  in seven still screenshots only. Whether a brake skid on every touch of the
  brake is fun or tiresome, and whether the flips read well from the chase
  camera, needs a real play. The squeal and the new shouting have never been
  heard.
- No real device has run it. Touch feel, swipe length, frame rate, safe areas
  on notched phones and iPad Safari behaviour are all unconfirmed.
- Sounds have not been heard. Volumes are guesses. That includes the music
  track: it was measured (140 beats a minute, level, a clean loop point) but
  not listened to, so whether the tune suits the game, and its level against
  the effects, are unknown until Philip listens. Settings > Music has On,
  Quiet and Off. `TRACK_RUN` and `TRACK_IDLE` in `AudioManager.ts` set the
  levels.
- The page is now about 10.4 MB (the Blender models are 2.8 MB, the rider 1.5 MB plus his texture, the track 1.9 MB, all before encoding) and the
  decoded track takes about 40 MB of memory. Not measured on a phone.
- The speed effects (wider view, camera tremble, speed lines, flickering
  screen-edge lines in a Rush) have only been seen at 10 frames a second in the
  test browser. Whether they feel fast or just busy at 60 needs a real device.
  Settings > Speed effects turns the lines, tremble and flicker off.
- Safari and Firefox have not been tried.
- Mouse-drag swipes on desktop should work (same code as touch) but are
  untested.
- The Blender scripts were run with the `bpy` module, not inside Blender itself.
- `AnimationManager.bindClips` has never run with a real rig.

Not built:
- Blender buildings, shopfronts, bridge, arches, road and skyline (sheets 09,
  10, 12 and 17 are in `art/sheets/`, unused). Blender drivers (sheet 18).
  The logo and app icon (sheet 15). Textures of any kind on the models.
- Pedestrians away from zebra crossings, junctions, sharp corners,
  same-direction traffic, cyclists.
- Wheelie, manual, 180 spin, slow-motion power-up, challenges, unlock screens.
- Recorded sound effects. Separate music for the menu and for a Rush
  (prompts were given to Philip on 28 November).
- Moving traffic going the rider's way (the stopped vehicles stand in for a
  queue).
- Lost WebGL context recovery, PWA install, landscape lock.

Rough edges:
- The models are chunky and toy-like by construction. The taxi and hatchback
  are the weakest against their sheets (rounder, simpler grilles and lights);
  the hatchback's glass is hard to tell from its blue paint.
- Faces on the pedestrians are modelled dots and bars, not painted.
- Several obstacles stand taller than their collision boxes (skip rubble,
  roadworks sign, loose manhole cover, stall roof); see ASSET_MANIFEST.md.
- The power-up tokens follow sheet 02 (green helmet for Shield, blue magnet),
  but the HUD icons still use the old colours and shapes.
- The trees are the heaviest thing in a frame (about 1,500 triangles for a
  plane tree, with several in view).
- Vehicle wheels do not turn.
- In the last-life slide the rider stays on the bike, hands on the bars.
- Tyre marks are mostly hidden behind the bike from the chase camera.
- Skid smoke is drawn with the same glowing particles as the sparks, so it
  reads as a pale puff, not thick smoke.
- The app icon on sheet 15 shows the rider's cap backwards; on the character
  sheet it faces forwards with the peak tipped up. Ask ChatGPT to redraw it
  before the icon is used.
- Auto quality only changes resolution, never the level.
- Stopped vehicles on the right face the same way as those on the left.
- Drivers are six looks and six shouts; in heavy traffic they repeat.
- A very late lane change can pass through the edge of a pedestrian who has
  just jumped to a lane line (visual only; about one crossing in ninety for
  the scripted rider).
- Oncoming vehicles do not stop for people on a crossing; the people get out
  of their way instead.
- The rider's face has one expression (a smile). He does not blink or react to
  knocks, and his fingers lie over the grips rather than closing round them.
- His hair is the generator's: spikier at the front than the sheet's curls.
- A smashed bus tumbles away like a toy. It is funny, but it is not physics.
- Puddles reflect the sky only.
- The scripted rider sometimes keeps to one lane for a long time, so `?bot`
  footage undersells lane changes.
- Phone vibration on knocks works on Android only.

## What to do next

See `TASKS.md`. For the districts: the missing art sheets, then batch two
once Philip has played batch one. Otherwise the first thing is Philip's verdict on the Blender models and
his device pass (frame rate above all); most tuning should wait for it. The
art requests, and which sheets now exist, are in
`docs/ART_REQUESTS_PHASE2.md`.
