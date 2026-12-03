# Rush Hour: technical architecture

Three.js 0.170, TypeScript 5 (strict), Vite 5. One runtime dependency (three).
The build is a single self-contained `dist/index.html` (about 760 KB, 210 KB
gzipped) made with vite-plugin-singlefile.

## The one rule

**The simulation does not know about the screen.** Everything in `src/world`
is plain TypeScript with no Three.js, DOM or audio, and runs headless in the
tests. Everything in `src/render`, `src/ui` and `src/audio` only reads the
simulation state or listens to events. Input is translated into one
`InputFrame` per step before gameplay sees it.

```
 InputManager ──InputFrame──▶ World.step(dt) ──state──▶ RoadView, EntityViews, CyclistView, CameraController
 (keys, swipes, buttons)        │                                   │
                                └──EventBus──▶ AudioManager, UIManager, Effects, SaveSystem
                 GameStateManager owns the loop and the menu / playing / paused / game-over states
```

## Systems (as asked for in the brief)

| System | File | Notes |
| --- | --- | --- |
| Game state manager | `core/GameStateManager.ts` | Main loop, state machine, wiring. The only file that knows every system |
| Input manager | `input/InputManager.ts` | Keyboard, swipes, on-screen buttons. Bindings are data |
| Player controller | `world/PlayerController.ts` | Lanes, hop, duck, brake, ramps, tricks, knocks |
| Bicycle controller | `world/BicycleController.ts` | Wheel spin, cranks, steer, lean, pitch, trick rotations, and (0.7.0) `flip`, `superman`, and the skid: `slide` (how far the bike has turned across its path), `skid` (0..1 for smoke, marks and sound), `footDown`, `rearAngle` (the back wheel locks) |
| Camera controller | `render/CameraController.ts` | Chase view and menu view. Field of view, height and a fine tremble follow speed; extra during a Rush |
| Procedural road generator | `world/RoadGenerator.ts`, `world/RoadPath.ts` | 40 m pieces, straights and bends, themes, set pieces |
| Traffic manager | `world/TrafficManager.ts` | Oncoming vehicles in reserved stretches. `shouted` and `bumped` flags per vehicle |
| Power-up manager | `world/PowerUpManager.ts` | Pickups on the road and the four timed effects. The obstacle manager offers it each clear gap; `World` applies the effects (speed, smashes, shield, magnet reach, score bonus) |
| Pedestrian manager | `world/PedestrianManager.ts` | People at zebra crossings: wait, walk, leap to a safe spot, shout. Never collide. Own random stream. Emits `pedShout` and `crossing` |
| Obstacle manager | `world/ObstacleManager.ts`, `world/obstacleDefs.ts` | Row patterns, fairness rules, coin lines |
| Collision detection | `world/CollisionSystem.ts` | Boxes in track space |
| Collectable manager | `world/CollectableManager.ts` | Pooled coins |
| Difficulty manager | `world/DifficultyManager.ts` | Speed, spacing, pattern tier, traffic rate |
| Score | `world/ScoreSystem.ts` | Score, combo, multiplier |
| Animation manager | `render/AnimationManager.ts` | Animation states. Drives the placeholder by code today; `bindClips()` is ready for a rigged GLB but has **not been exercised** |
| Audio manager | `audio/AudioManager.ts` | One method per game event, synthesised placeholders. Music: `setTrack()` takes the MP3's bytes, decodes them after the first touch, finds the first beat and loops a buffer source from there for 64 bars; level by state (menu, run, Quiet), playback 6% faster in a Rush. A 16-step sequencer for the old beat is the fallback |
| Effects | `render/Effects.ts` | Leaves, particle bursts, and the speed lines (one mesh of 72 streaks, two crossed quads each, additive) |
| Extras | `render/extras.ts` | **Temporary art in code:** power-up icons (canvas, shared with the HUD), shout bubbles, the angry driver rig (`makeDriver`, `poseDriver`) |
| Asset manager | `render/AssetManager.ts` | Loads the GLB files; `baked()` turns a model (or one named object in a kit) into a single vertex-coloured geometry; code-made version otherwise |
| UI manager | `ui/UIManager.ts`, `ui/ui.css` | HUD, menus, hints, touch buttons |
| Performance manager | `core/PerformanceManager.ts` | Frame timing, automatic resolution |
| Save and progression | `core/SaveSystem.ts` | Versioned localStorage, guarded |
| Scripted rider | `world/Bot.ts` | Proves fairness in tests; `?bot` in the browser |

## Coordinates

**Track space** is what gameplay uses: `s` metres along the road, `x` metres
sideways (negative is left), `y` metres up. Lanes are at x = -2.6, 0, +2.6.
Obstacles, coins, vehicles and the rider all live in track space, so bends cost
gameplay nothing.

**World space** is what Three.js draws. `RoadPath.pose(s, x, y)` converts.
Heading 0 faces -Z; positive heading turns right; forward is
(sin h, 0, -cos h); an object's `rotation.y` is `-heading`.

The road is a chain of 40 m chunks, each straight or an arc of 115 m radius.
Seven chunks are kept ahead and one behind. The heading is limited so the
street never doubles back on itself.

## Road generation and fairness

`ObstacleManager` builds rows from pattern strings such as `LHF`
(L low, G ground, H overhead, F full block, R ramp, `.` empty), picked by
difficulty tier. Then it applies the rules: keep a passable lane, keep the
reserved oncoming lane optional, keep zebra crossings clear, leave landing
room after ramps, lay coins through the safe lane. `tests/sim.test.ts` checks
the rules on generated streets and makes the scripted rider ride 6 km on eight
seeds without a knock.

## Rendering

- Street chunks are built once per (shape, theme, variant) as **two merged
  meshes** (vertex-coloured and atlas-textured) and reused from a pool.
- Coins and blob shadows are instanced: one draw call each.
- Obstacles and vehicles are pooled per type.
- Leaves and bursts are two point clouds.
- Textures are painted to canvases at start-up (façade atlas 2048 px, road
  1024x2048 with a roughness map for the wet look, sky, skyline). Since
  0.14.0 the painted art sheets are then laid over those canvases (see
  "Added in 0.14.0"); the code-drawn pictures are what is left if a sheet
  cannot be read.
- Wet road: `MeshStandardMaterial` with a roughness map and a sky environment
  map. On Low it becomes a plain Lambert material.
- Fog hides the far end of the street (70 m to 265 m).

Measured in the test browser: 50 to 85 draw calls and 30,000 to 80,000
triangles per frame. Frame rates in the test browser are meaningless (software
rendering); **real device frame rates have not been measured.**

## Graphics levels

| Level | Resolution cap | Shadows | Road |
| --- | --- | --- | --- |
| Low | 1.0x | Blob only | Simple |
| Medium (touch default) | 1.5x | Blob only | Wet |
| High (desktop default) | 2.0x | Real-time sun shadows | Wet |

On Auto the performance manager lowers the render resolution by 0.15 after two
slow seconds (above 21 ms a frame) and raises it by 0.1 after six fast ones.

## Timing

Variable time step, clamped to 0.1 s and split into sub-steps of at most
1/60 s. Motion uses exponential smoothing that is independent of frame rate.
The game pauses itself when the tab is hidden or the window loses focus.

## Assets

`AssetManager` holds a manifest of GLB files. A GLB is parsed with
`GLTFLoader.parse`. In the single-file build the GLB is inlined as a data URL
and decoded directly, because the artifact host blocks `fetch()` of data URLs.
If a model is missing or fails, the code placeholder is used and the error is
recorded in `assets.errors`.

### Blender models (0.6.0)

Sixteen GLB files (vehicles, pedestrians, street kit, obstacle kit, pickup
kit, BMX) hold meshes with flat-colour materials and no textures.
`AssetManager.baked(id, object?, tints?)` walks the model once, writes each
material's colour into a vertex `color` attribute, merges the primitives into
one `BufferGeometry` in the object's own coordinates and caches it; it also
returns the object's origin, which is the joint for a part that moves.
`tints` replaces the colour of named materials (car paint, van stripe, stall
awning), each tint cached separately. It returns `null` when
`assets.useModels` is false or the file did not load, and every caller then
builds its code-made version, so the two looks share all gameplay code.

Who calls it: `createVehicle` and `createObstacle` (AssetManager),
`RoadView`'s `layout.prop()` for trees and street furniture (copied into the
merged mesh of each 40 m street piece, so they cost no draw calls),
`pedestrians.ts` (five parts per person on the existing rig),
`EntityViews` (the coin's instanced mesh and the power-up tokens) and
`GameStateManager.applyBike()` (frame, steering assembly, crank and wheel
handed to `CyclistView.setBike`). Baked meshes use the game's shared
vertex-colour materials (`prop`, `paint`).

Cost, measured in the test browser on six scenes: 74 to 93 draw calls and
140,000 to 190,000 triangles a frame, against 30,000 to 80,000 with the
code-made art. The single file is 10.4 MB. Real frame rates are unknown.

## Saving

One JSON object under `ldnrush.save.v1`: bests, totals, coin wallet, the
leaderboard (0.13.0), unlock lists (groundwork), settings (with the last
initials) and key bindings. Loading merges over defaults, so
new fields can be added without breaking old saves. If storage is unavailable
the game still runs and Settings says so.

## Tests

| Command | What it covers |
| --- | --- |
| `npm test` | 68 tests. 17 for the districts (0.15.0: the order and the tunnels, Camden's first kilometre unchanged, the title screen, the set pieces, nothing in a tunnel or on the lifting bridge, district events and bonus, starting elsewhere, the bridge jump and the river, the lion, the City's people, the courier race, pigeons, statues, 3 km scripted rides from each new district). 8 for the leaderboard's rules (0.13.0, `tests/board.test.ts`). 5 for bus stops and the title screen (0.9.0). 3 for the pedal button (0.8.0). 5 for skids and ramp tricks (0.7.0). 5 for the 3D rider's posing maths (scale, hands and feet on their targets, limb lengths, knees forward, out-of-reach targets). 25 simulation tests: road continuity, every move, every obstacle response, coins, three knocks, oncoming traffic, each power-up, pickup placement, angry drivers, pedestrians (placement, leaping clear, the give-way bonus, keeping out from under traffic), row fairness, the 6 km scripted rides |
| `npm run e2e` | 347 browser checks (23 for the districts, 0.15.0: the tunnel, the repaint, the banner and unlock, the "Start in" button and its saving, the bridge jump, the lion dance, `?district=`; 1 for the words fitting their touch buttons, 0.14.1; 10 for the painted street and the Blender interface pictures, 0.14.0; 7 for the phone's Back button, 0.13.1; 44 for the leaderboard and 6 for the marked holes in the road, 0.13.0; 50 for the controller, the television layout and the Xbox page, 0.12.0; 14 for the driver characters and the polished coin, 0.11.0; 13 for the passenger on the home screen): the drawn logo and its entrance, the title scene with its three chasers, the arcade buttons, and a bus stop from shelter to soaking, points, slow motion and water (0.9.0), the pedal button by key and by touch (0.8.0), brake skid (bike turned and tipped, foot down, squeal, tyre marks), a backflip, superman and front flip off three ramps with a landing skid after each, the last-life slide, smaller people who lose their temper and turn to face the bike; all sixteen Blender files load, every object the game asks for exists, the bike, coins, vehicles, obstacles, pedestrians and tokens on the road are the models, 3D models can be switched off and on mid-run with no errors; the music track decodes, loops after 64 bars, plays at the right level in a run, on the menu and on Quiet, stops on Off and silences the fallback beat; the 3D rider loads with its texture, his hands and feet are on their targets, his head turns on the start screen, Settings can switch back to the code-made rider (which blinks), pedestrians and their bubbles, power-ups, speedometer, speed lines, smashes, shield, angry drivers, menus, every key, rebinding, pause, auto-pause, game over, saving, restart, swipes, touch buttons, hints, a scripted run in portrait and landscape, no console errors |
| `ONLY="title screen" npm run e2e` | Since 0.9.0: runs only the sections whose title contains the text, for re-running what failed without the whole run (12 to 23 minutes in the cloud) |
| `node scripts/pages.mjs && node scripts/pages-check.mjs` | The GitHub Pages build: 9 checks, served from a `/rush-hour/` sub-folder like the real site. It boots, has a manifest and icons, registers its service worker, and starts a run again with the network off |
| `E2E_CSP=1 node scripts/e2e.mjs out/ldn-rush-artifact.html` | The same checks on the artifact page under a strict content security policy |

## Added in 0.15.0: districts

**The simulation's side** is `src/world/districts.ts`: the order
(`DISTRICT_ORDER`), the sizes (`DISTRICT_CHUNKS` 22, `TUNNEL_CHUNKS` 3), and
pure functions from a road segment's number to where it is (`placeOf`,
`tunnelSpan`, `inTunnel`, `basculeAt`, `setPiece`, `clearSpans`). Nothing
looks ahead: every manager can ask where the tunnels and set pieces are
from the distance alone. A `Chunk` carries `district`, `tunnel` (-1, or 0 to
2) and `lap` (how many districts into the ride).

- `RoadGenerator.reset(seed, start, single)`. `single` is the title screen:
  one district for ever, no tunnels or set pieces. The first district of a
  ride draws exactly the random numbers the whole road drew before 0.15.0.
- `ObstacleManager`: rows are built from `DISTRICT_POOLS` (obstacleDefs.ts);
  a tunnel and the lifting bridge are each laid as one special row (coins
  only; the two leaves) and the cursor jumps past them.
- `TrafficManager`: oncoming zones are clipped with `clearSpans` (20 m
  before, 115 m after, pieces under 110 m dropped). `buses` is the share of
  buses (0.5 in Soho).
- `PedestrianManager`: `CASTS` per district for crossings; `addBusStop`
  takes the district and theme and returns a `bus`, `bankers` or `theatre`
  queue; `addLion`; `extras()` adds the City's sprinters and the South
  Bank's statues after the obstacles are down, where the road is clear.
- `StreetLife` (new): couriers and pigeons. Its random numbers are its own,
  so it changes no street. A courier's race speed is set from the street's
  cruising speed, not the rider's, so pedalling hard beats them.
- `World`: `changeDistrict()` raises `lap` 24 m before the end of a tunnel
  and emits `district`; `river()` pays the bridge bonus and handles a
  landing in the gap (`PlayerController.bounce`).
- Events added: `district {id, lap, points}`, `bridgeJump {points}`,
  `flock {s, x}`, `courier {points}`; `soak` gained `kind`.
- Save: `unlocked.districts`, `settings.district`, `SaveSystem.startDistrict`
  and `unlockDistrict`. Same key, older saves load unchanged.

**The picture's side.** All districts share one façade atlas, one road
texture, one sky and one skyline, so only one district's pictures are in
memory. They are repainted in the dark of the tunnel:

1. 320 m before a tunnel, `DistrictDirector` (new, `src/render/`) starts
   loading the next district's pictures (`districtArt.ts`, found with
   `import.meta.glob`, so a sheet that is not in the build simply has no
   picture and its place is drawn in code) and has `RoadView.prepare` build
   that district's street templates, one a frame.
2. 35 m into the tunnel it calls `Renderer.paintDistrict(id, art, step)` once
   a frame for `PAINT_STEPS` (4) frames: façades, road, sky and reflections,
   skyline. If the pictures are late it waits until 62 m in, then paints the
   stand-ins.
3. Then `RoadView.showLap` lets the road beyond the tunnel be drawn, and
   `EntityViews.limitS` (set every frame) stops hiding what is on it.
   Until then two flat "veil" planes at the tunnel's ends hide the join, in
   the haze colour of the district beyond (the light at the end of the
   tunnel).

Light and haze are `DistrictLook`s (`districtLooks.ts`), blended by
`mixLook` and set by `Renderer.applyLook` every frame. The inside of the
tunnel is unlit (`MeshBasicMaterial`, colours darkened by hand) so it looks
the same under any district's sun. Street templates for the new districts
are built in `districtStreets.ts`; they come to 2,000 to 12,000 triangles a
segment against Camden's 9,000 to 17,000.

**Order in a frame** (`GameStateManager.tick`): simulation, then
`director.update(world)`, then `entities.limitS = director.limitS`, then
`road.sync(world)`.

**Testing hooks.** `?district=city|southbank|soho`; `window.__ldn.director`
(`lap`, `repaints`, `district`); scenes in `scripts/scene.mjs`: `at` and
`atFast` (`AT=metres`), `bridgeJump`, `lion`, `courier`, `pigeons`,
`bankers`, `dasher`, `statue`, `load`, `loadUnder`, `loadPast`, `pedicab`,
with `QUERY=district=soho` and `NAME=suffix`.

**Size.** The single file is 15.53 MB with two of the nine district sheets.
The Claude link's page limit is 16 MB, so the remaining seven (about 1 MB)
need a lighter build for that page: the plan is a Vite `load` hook, switched
on by an environment variable in `scripts/artifact.mjs`, that returns an
empty module for chosen `ldn_art_<district>_*` files so those fall back to
their stand-ins there. Not built yet, because no further sheet is in.

## Added in 0.14.0: painted street art, Blender interface art

**Painted street art.** `tools/art/make_sheet_art.py` cuts the ChatGPT sheets
into five pictures in `assets/art/` (shops, arches, girder, surfaces,
skyline) and makes the surface tiles repeat without a seam.
`src/render/sheetArt.ts` loads them (`loadSheetArt()`, null if any fails).
`GameStateManager.boot()` calls `Renderer.applyArt(art)` after the models
are loaded and before the street is prewarmed. `applyArt` does four things:

- `FacadeAtlas.paint(art)` (`textures.ts`) draws the sheets into the atlas
  cells the street already uses: each `shopN` cell becomes a pair of sheet
  shops, `terrace0/1` a row of houses made from shop upper floors and
  doors, `girder` the bridge lettering, `brick` and `brickYellow` the
  sheet's brick. It adds one new cell, `arches`, across the old `arch0` and
  `arch1`, and sets `atlas.art = true`.
- `RoadTextures.paint(art)` redraws the road canvas with the tarmac and
  paving tiles under the same code-drawn lines, kerbs and damp patches.
- `paintSky()` repaints the sky dome to the sheets' evening colours, and the
  environment map (reflections on the wet road) is rebuilt from it.
- The far landmarks plane becomes the skyline sheet (`makeBackdropTexture`,
  `BACKDROP` gives its distance, height and where its horizon sits).

`RoadView` reads `atlas.art` in two places: the arches kit lays three
lengths of the `arches` cell at 6.9 m (the code-drawn kit is five 8 m bays
at 8.6 m), and the bridge's lettered panel is wider. Nothing in `src/world`
knows about any of this. `?noart` (or `GameOptions.art = false`) skips
`applyArt`.

**Blender interface art.** `tools/blender/make_ui.py` renders, on a
transparent background with a soft shadow: the menu plate (yellow, red), the
round button (yellow, red, orange), the four power-up tokens and the HOP
sign. They are WebP files in `assets/ui/`, inlined into the page like every
other asset.

- Menu buttons (`.btn` in `ui.css`): the plate is a `border-image` with
  `fill`, sliced so that only its middle stretches. `--k` scales the 512 x
  200 picture to the button's height. The older `.btn` rule sets `border`
  with `!important`, which also resets `border-image`, so the new
  declarations carry `!important` too. The plate picture leans by itself, so
  the button is no longer skewed (a skewed, sliced picture shows hairlines);
  its children are.
- Round buttons (`.tbtn`, `.pause-btn`): the picture is on a pseudo-element
  that overhangs the button, so the shadow is not clipped.
- Power-up pictures: `powerUpIconUrl()` in `extras.ts` returns the render.
- The sign: `makeHazardSignTexture()` starts as the code-drawn sign and
  swaps in the render when it has loaded (`texture.userData.art`).

**Shout bubbles near the camera.** `poseDriver()` multiplies the bubble by
`smooth(3, 13, gap)`: full size while the vehicle is 13 m or more ahead of
the rider, gone at 3 m.

## Added in 0.13.1: the Android app shell

`android/` is a Capacitor 8.6.3 project (`capacitor.config.json` at the
root; web code in `dist/`, copied in by `npx cap sync android`).
`MainActivity.java` keeps the screen on, hides the system bars, draws under
a camera cut-out, and passes the Back button to `window.rushHourBack()`
(`GameStateManager.back()`): true means the game dealt with it, false sends
the app to the background. `ui.css` reads the safe area from
`--safe-area-inset-*` (set by Capacitor on WebView 140 and later) and falls
back to `env()`. A WebView older than 140 cannot pass the cut-out to the
page, so there Capacitor keeps the whole page below it.

The Android SDK cannot be downloaded in the cloud container this was
written in, so the build and its check run on GitHub
(`.github/workflows/android.yml`; master copy
`tools/android/github-workflow.yml`): build, `gradlew assembleDebug`, start
an Android 14 emulator (`default` image, `-gpu swangle_indirect`), run
`scripts/android-check.mjs`, push the APK, screenshots and `results.json` to
the branch `android-test-output`, and on main put the APK on the release
`android-test`. The check talks to the game through the WebView's debugging
socket. A debug build accepts `--es rushHourQuery "test&seed=5"` on its
start intent, which opens the page with those switches; a release build
ignores it.

## Added in 0.13.0: leaderboard, marked holes

**Leaderboard.** `SaveData.board` holds the player's own lines only
(`BoardEntry`: name, score, distance, time), best first, ten at most.
`HOUSE_SCORES` in `SaveSystem.ts` are constants, merged in when the table is
shown (`leaderboard()`), so they can be retuned without touching anyone's
save. `rankFor(score)` says where a score would come (a player's score level
with a house score goes above it; level with one of the player's own goes
below it). `GameStateManager.endRun()` asks for the rank and, if there is
one, calls `addScore()` at once under `settings.name` (or AAA), then hands
the line to `UIManager.gameOver()`. The initials screen edits that same
object and saves again. `load()` drops malformed lines and, for a save with
no `board`, turns `best` into one line named YOU.

**Initials.** `UIManager.entry` (`chars`, `slot`; slot 3 is the OK button)
exists while the game over screen is asking. Three ways in, one state:
`InputManager.typing` (a new hook: while it is set every key press goes to
it and none steers, pauses or starts a run) feeds `entryKey`; clicks and
taps on the arrows go to `entryClick`; `padNav` hands the controller to
`entryNav` before any menu highlight logic. The Enter that keeps the
initials is `preventDefault`ed, which is how the game's own Enter handler
knows not to start the next run with the same press.

**Marked holes.** `EntityViews.makeHazard()` wraps the model of a ground
obstacle (`GROUND_IDS`) in a group with a flat frame of warning stripes
(`THREE.ShapeGeometry`, a rectangle with a hole, texture coordinates in
metres; one geometry per kind, one unlit material) and a sprite
(`makeHazardSignTexture()` in `extras.ts`). The update loop fades the sprite
in from `HAZARD.from` metres and out by `HAZARD.gone`, and bobs it. A hole
smashed during a Rush leaves its paint and sign behind (hidden).

## Added in 0.12.0: controller, television, Xbox

**Controller.** `InputManager.pollPad(now)` is called at the top of every
frame by `GameStateManager.tick()`. It reads the first connected controller
(a `standard` mapping is preferred) through `navigator.getGamepads()`; there
are no gamepad events to rely on. Button numbers are in `PAD`. In a run
(`enabled`) it sets the same one-shot `edge` flags the keyboard sets, and
`padHold` (duck, brake, pedal), which `frame()` ORs into the held inputs, so
the simulation knows nothing about controllers. Out of a run it sends
`onPadNav('up' | 'down' | 'left' | 'right' | 'accept' | 'back')` and
`onPadScroll(pixels)` to the interface. Details that matter:

- The stick is a direction past 0.6 and lets go under 0.35 (no chatter).
- The first touch (`woke`) only switches to controller mode; it moves nothing.
- A held direction repeats in menus after 420 ms and then every 150 ms, but
  only if it was also seen held on 8 (then 3) frames, so a slow machine does
  not turn one press into two.
- `padActive` is true from the first controller input until a key, the mouse
  or a touch (`notPad()`); `onDevice` tells the interface either way.
- Echo guard: if a mapped key arrived within 120 ms of the same controller
  press (a browser turning the D-pad into arrow keys), the controller press
  is ignored (`padDoubles` then stops the highlight flickering), and a key
  within 120 ms of a controller action is ignored (`padJustActed`).
- Held state is read after acting, so the A that starts a run is not a hop.

**Controller menus** (`UIManager`). `padScope` is the screen in front
(panel, else menu, pause or game over). `padNav` picks the next button
spatially from the buttons' rectangles: it must lie in the pressed
direction; the score is distance along plus a penalty for being off to the
side (going up or down, a button that spans the current column has no
penalty). With nothing further up or down, a long panel scrolls instead.
The highlight is the class `padfocus`; `syncFocus()` restores it after a
screen is redrawn, by the button's `data-` key, else on the primary button.

**Television mode** (`GameOptions.tv`, on when the user agent contains
"Xbox" or with `?tv`). `UIManager.setTv` adds the class `tv`: `.ui.tv` sets
`zoom: var(--tv)` with `--tv` = page height / 720, between 1 and 2, and
wider safe-area margins (the same `--sat` and friends the notch uses), and
shows the note about "Use game controls". `Renderer.maxLines = 1080` caps
the drawing buffer through `ratioCap`. Automatic graphics: Low when the
user agent says "Xbox One", High on other televisions. `guardBack()` pushes
a history entry and, on `popstate`, pushes it again and pauses (or sends
`back` to the menus), so B in the browser's own controls cannot leave the
page.

**Loading message.** `index.html` holds, between `<!--preboot-->` marks, a
styled "LOADING RUSH HOUR…" block, a small classic script that replaces it
with the error text if the game throws while starting, and a `nomodule`
script for browsers too old for the game. The `scriptLast` plugin in
`vite.config.ts` moves the inlined game script from the head to the end of
the body, so the message is painted before the 14 MB script has arrived.
`scripts/artifact.mjs` copies the same block into the artifact page.
`main.ts` removes `#preboot` once the game exists.

## Added in 0.9.0

**GitHub Pages build.** `scripts/pages.mjs` takes `dist/index.html` and writes
`out/pages/`: the same page with a manifest link, home-screen icon and title
tags and a service-worker registration added, plus `manifest.webmanifest`
(full screen, any orientation, relative `start_url` so it works under
`/rush-hour/`), `sw.js` (network first so a new release arrives at once, the
saved copy when offline; the cache is named after the version in
`package.json`, so bump that for every release) and the icons. The icons are
drawn by `scripts/icon.ts` (`npx tsx scripts/icon.ts`, temporary artwork made
in code after sheet 15) into `assets/ui/icons/`. The artifact page has none of
this. The repository holds the built files at its top level, because Pages
serves the branch root, and this project under `source/`.

**Logo.** `src/ui/logo.ts` returns the logo as one inline SVG. The letter
outlines are in `src/ui/logoGlyphs.ts`, generated by `tools/art/logo_paths.py`
(fontTools, from `tools/art/fonts/Bungee-Regular.ttf`, SIL OFL 1.1); nothing
is loaded at run time and no font is shipped. Each part sits in its own group
(`lg-skid`, `lg-rush`, `lg-smoke`, `lg-hour`, `lg-wheel`, `lg-burst`,
`lg-dust`, `lg-london`, `lg-sky`, `lg-glint`) and the entrance is plain CSS
keyframes in `ui.css`, started by adding the class `play`
(`UIManager.playLogo()`, on every return to the menu). Without the class, or
with reduced motion, the finished logo is shown. `src/ui/icons.ts` holds the
button icons as inline SVG strings.

**Title scene.** `World.reset(seed, 'attract')` calls
`TrafficManager.addChasers()` (in 0.9.0 it also set `BicycleController.showOff`
to hold a skid; 0.9.1 removed that, so he simply pedals straight): a taxi, a van and a bus flagged `chaser` with a
fixed distance `back`, kept behind the rider by `TrafficManager.follow()`
(attract mode returns from `World.step` straight after it, so nothing else
spawns). The menu camera in `CameraController` sits ahead of the rider and
looks back. `EntityViews` draws their drivers with smaller shout bubbles
(and, since 0.10.0, moves the kerb-lane driver's bubble over his own roof).

**Driver characters (0.11.0).** `AssetManager` finds
`ldn_character_driver_{taxi,van,bus}.glb` and `.jpg` with `import.meta.glob`
(optional files; `DRIVER_KINDS` lists the ones present) and
`assets.driver(kind, seed)` hands out a copy with its own skeleton
(`SkeletonUtils.clone`) and the shared picture; a car gets one of the three
by its seed. `makeDriver()` in `extras.ts` wraps it in a `RiderModel` scaled
by the length of the back (`fit: 'spine'`), tucks the legs away
(`hideLegs()`, the pose's `legs: false` skips the leg solver) and turns it to
face the way the old code-made head did. Each frame `poseCharacter()` sets
the hips inside and below the sill, a lean forward and a roll out of the
window, the outside fist pumping (`wave`), the inside hand on the door and
the head shaking; the constants are in `DRIVER`. No model, or 3D models Off:
`addCodeDriver()` builds the old spheres and tubes. On the title screen
`TrafficManager.addChasers()` gives each chaser a sideways offset (`wide`)
and `EntityViews` asks for the van's rig at the passenger window (`side`
-1), because its driver's window faces away from the menu camera.
`node scripts/drivers.mjs` photographs each chaser's driver from four sides.

**Polished coin (0.11.0).** `assets.goldMatcap()` loads
`assets/textures/ldn_matcap_gold.jpg` (see BLENDER_PIPELINE.md) and
`EntityViews.polishCoins()` swaps the coins' instanced mesh to a
`MeshMatcapMaterial` with the coin's three materials baked as light tints
(`COIN_TINTS`). Until the picture loads, or if it fails, the coin keeps its
old standard material. A matcap needs no lights and no environment map, so
the cost per coin is one texture look-up.

**Smaller character files (0.11.0).** `tools/rider3d/pack_glb.py` rewrites a
character GLB with glTF's `KHR_mesh_quantization`: 16-bit positions, 8-bit
normals, 16-bit texture coordinates, 8-bit weights. The scale and offset
that undo the whole-number positions are folded into the inverse bind
matrices, because three.js draws a skinned mesh from its bones and ignores
the mesh's own transform. Three.js reads the result as it is.

**Passenger (0.10.0).** `CyclistView.setPassenger()` makes a second
`RiderModel` from `LDN_Character_Passenger` (scaled by `PASSENGER_LEG`), and
`ridePassenger()` poses it each frame after the rider: ankles on the rear
axle pegs, hips behind and above them, a forward lean, a sideways `roll`
towards the camera's side, hands on targets just behind the rider's shoulder
joints (read back from his pose with `joint()`), and a `wave` that lifts the
outside arm every nine seconds. The constants are in `PASSENGER`. She is
shown only when the menu is up and the 3D rider is on screen. `RiderPose`
gained the optional `roll` and `wave` for this; the rider does not use them.
`AssetManager` finds her two files with `import.meta.glob`, so a build
without them still works (nobody rides on the back) and
`assets.expects(id)` tells the browser test which case it is in.

**Bus stops.** `ObstacleManager` already placed a harmless puddle in some
gaps; when the gap is long enough and the last stop is far enough back it
places the long `gutter` puddle in lane 0 instead (no extra random numbers are
drawn, so existing streets are otherwise unchanged) and remembers its middle.
`World.placeStops()` passes those to `PedestrianManager.addBusStop(s)`, which
makes a `BusStop { s, queueS, x, soaked }` and three or four pedestrians in
the new state `queue`. `PedestrianManager.update()` soaks a stop when the
player is alive, within the puddle's length, at most 0.15 m off the ground and
in the left-hand lane: the queue goes to `soaked` (a jump, then shouting) and
the event `soak { s, x, count, from }` is emitted. `World` scores it
(`ScoreSystem.addSoak`), and `GameStateManager` throws the water
(`Effects.water`, an instanced mesh of 64 drops on ballistic arcs), sets
`slow` (the simulation step is scaled by `CFG.busStops.slowScale` for
`slowTime` seconds; since 0.13.0 `slowTime` is 0, so there is no slow
motion, and the water's flight time is `CFG.busStops.wave`) and calls
`CameraController.glance(-1, …)`. `EntityViews` draws one shelter per stop
(`LDN_Kit_Street` / `LDN_Prop_BusStop`, or a code-made stand-in with models
off).

## Added in 0.8.0

The pedal button is one more held flag in `InputFrame` (`pedal`), bound like
the others in `InputManager` (action `pedal`, default F, touch button wired by
the UI through `setPedal`). `PlayerController.sprinting` is true while it is
held, the brake is not, and no Rush is running; it multiplies the target speed
by `CFG.speed.pedalFactor` and the acceleration by `pedalAccel`, and a private
`coasting` flag makes the speed ease back at `coastDecel` afterwards instead
of at the braking rate. `World` pays `CFG.score.pedalBonus` on the distance
while sprinting on the ground (`ScoreSystem.update(dt, metres, travelled)`).
`BicycleController.sprint` (0 to 1) speeds the cranks, and the view uses it to
stand the rider up and rock the bike in time with the cranks.

## Added in 0.7.0

Skids and flips are pure presentation on top of unchanged rules.
`PlayerController.launch()` starts the next trick from `CFG.tricks.ramp`
whenever the launch is off a ramp; each trick carries its own duration
(`trickDuration`), and a fast drop runs it 2.6 times faster so it completes.
`BicycleController.update()` derives everything else from the player's state:
a brake skid while `braking` above 5 m/s, a decaying wag (`kick`) after each
landing, and a 1.3 radian broadside slide once `alive` is false.
`CyclistView.update()` turns the bike about its front wheel for `slide`
(the offset is worked out so the front contact patch stays put), tips it into
the slide, and turns it about a point 0.78 m up for `flip`. The rider's
ankle targets are moved for the foot on the road and for the superman, so
the generated model and the code-made rider both do it.
`GameStateManager.skidTrail()` lays `Effects.skidMark()` strips (a ring of
150 quads, one draw call) at the back wheel, puffs smoke and drives
`AudioManager.setSkid()`.

Pedestrians: `posePedestrian()` now takes the bike's position and turns a
shouting person towards it; `rig.fury` eases in the lean, the second arm, the
stamping and the hop, and shows `rig.anger` (one shared canvas texture from
`makeAngerTexture()`). Sizes are in `LOOKS` in `render/pedestrians.ts`.

## Added in 0.3.0

Events: `pedShout` (the first shout at a crossing, with how many are shouting)
and `crossing` (the rider has passed a crossing that had people in the road;
`gaveWay` is true if the brake was held and nobody had shouted).

`PedestrianManager.update(dt, player, path, vehicles)` spawns a group for each
new zebra chunk and runs a small state machine per person: `wait` on the
pavement, `walk`, `dodge` (the leap), `stand` (shouting), then `walk` again and
`done`. Leap targets come from `SAFE`: both kerbs, both gutters and both lane
lines, filtered so the spot is clear of the bike, of nearby vehicles and of
anyone else in the group. Because no lane centre passes through a safe spot,
no collision test is needed and none is made.

`render/pedestrians.ts` builds the eight placeholder characters (one body, one
leg and two arm geometries each, cached; since 0.6.0 the fallback for the Blender people) and `posePedestrian` animates them
from the simulation state. `EntityViews` pools them like vehicles. A visible
pedestrian is 6 draw calls and about 1,500 triangles (2,600 to 3,900 as a Blender model).

`render/CyclistView.ts` was rebuilt. `update()` takes `menu`, `time` and `dt`
so the head can turn to the start-screen camera. `GeoBuilder.ell()` (an
ellipsoid with three radii and a rotation) was added for this.

**The 3D rider (0.4.0).** `render/RiderModel.ts` wraps the generated skinned
model (`assets/models/ldn_character_rider.glb`, 20,768 triangles, 24 bones;
texture loaded separately by `AssetManager.loadTexture`). It has no clips.
Each frame `CyclistView.update` fills a `RiderPose` (hip position, forward
lean, two ankle targets, two wrist targets, head turn) from the same bike and
animation numbers as before, and `RiderModel.pose` resets the bones to their
rest pose, leans the pelvis and spine, moves the hips, levels the head, then
solves each leg and arm as a two-bone chain. The bone matrices are walked by
hand in the bike's own space, so nothing depends on when Three.js updates
world matrices. `tests/rider.test.ts` checks the maths on a stand-in skeleton.
The model replaces the code-made rider once loaded; Settings > 3D models > Off
(or a load failure) shows the old one, described next.

The code-made head (0.3.1) is `render/riderHead.ts`, five meshes: the skin (one sphere
whose vertices are pushed out and in by a short list of soft bumps, with
painted vertex colours), the features, the hair, the cap (its own tilted
group) and the eyelids shown for a blink. `onFace(x, y)` returns the skin
surface for placing features; `lock()` makes one tapered curl from three
points. The code-made rider and bike are about 27,000 triangles in 24 meshes;
the 3D rider with the bike is about 23,000 in far fewer. A crossing with four
pedestrians and traffic reaches about 95,000, which is over the 80,000 target
in `ASSET_MANIFEST.md` and wants watching on a real phone.

`node scripts/rider.mjs` photographs the rider from seven sides (`DUO=1`: the rider and his passenger, four views);
`node scripts/drivers.mjs` photographs the angry drivers on the home screen's chasers (`KINDS=taxi,van,bus`, `MODELS=0` for the code-made ones);
`node scripts/modelview.mjs <file.glb>` photographs any GLB on its own.

## Events added in 0.2.0

`powerup`, `powerupEnd`, `smash`, `shieldBreak`, `angry` (a driver within
34 m ahead, once per vehicle) and `whoosh` (something large just passed). As
with every other event, the simulation only emits; sound, particles, camera
jolts and the HUD listen in `GameStateManager.wireEvents`.

Drivers are views only (since 0.11.0 character models where the files exist, see "Driver characters"). `EntityViews` adds a rig to every oncoming vehicle and
to stopped vehicles flagged `angry` by the obstacle manager, and `poseDriver`
animates it from the distance to the rider. Objects smashed by a Rush leave the
obstacle view map and tumble for 0.9 s in `EntityViews.flying` before going back
to the pool.

`node scripts/scene.mjs <scene>` freezes the simulation at a chosen moment
(rush, fast, pickup, oncoming, stopped, all, smash, crossing) and saves a screenshot,
which is the quick way to look at any of these.

## Known technical debt

- `AnimationManager.bindClips` is untested until a rigged model exists.
- No interpolation between sub-steps (not needed with a variable step).
- Auto quality changes resolution only; it never changes the level.
- The game does not handle a lost WebGL context.
- Not a PWA: no manifest or offline cache yet.
