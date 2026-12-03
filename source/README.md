# Rush Hour

> **Name.** The game is called **Rush Hour** (renamed from the working title LDN Rush on 28 November 2026). The project folder (`ldn-rush`), the save key (`ldnrush.save.v1`) and the `LDN_` asset prefix keep the old code name so nothing already saved or exported breaks.

A mobile-first 3D endless cycling game set in London. You ride a BMX down a
three-lane street that runs from Camden through The City and along the South
Bank to Soho (a tunnel between each, since 0.15.0), dodging roadworks, hopping drains and barriers,
ducking scaffolding, launching off ramps, landing tricks, grabbing power-ups
and squeezing past rush-hour traffic whose drivers lean out of their windows
to shake a fist at you. At zebra crossings people step into the road, leap
out of your way and tell you what they think.

**Status: playable prototype, version 0.15.0 (3 December 2026).** New in 0.15.0: three more districts joined to Camden in one endless ride, with a tunnel about every kilometre: The City at 8:59 AM (a coffee queue of bankers to soak, office workers sprinting across, a courier who races you, crane loads to duck), South Bank to Tower Bridge at sunset (more ramps, living statues, pigeons, and a lifting bridge to jump), and Soho and Chinatown at night in the rain (neon, pedicabs, night buses, a lion dance). Each is unlocked the first time it is reached, and the home screen then lets you start in it. The City's and the South Bank's buildings are painted art sheets; the rest of the new districts' pictures, people and props are temporary stand-ins made in code until their sheets are in (see ASSET_MANIFEST.md). 0.14.1 made the round touch buttons bigger so their words fit. New in 0.14.0: the art that was marked temporary is replaced. The street carries the painted art sheets (six named shopfronts, graffiti railway arches, the lettered bridge, tarmac and paving, an evening sky and the London skyline), and the buttons, power-up pictures and warning sign are Blender renders. There is also an Android test build (an APK that GitHub builds and checks in an emulator on every change; see "On Android" below). New in 0.13.0: a leaderboard (a top ten with three initials, kept on the device, starting with ten house scores to beat), no more slow motion when the bus queue is soaked, and warning stripes and a HOP warning sign on the potholes, missing manhole covers and open drains, so they no longer look like the street's harmless puddles. New in 0.12.0: it can be played with a controller, and it is set up for the Edge browser on an Xbox and a television (larger interface kept clear of the screen's edges, controller menus, a loading message instead of a blank page; not yet tried on a real Xbox, see "On an Xbox" below). New in 0.11.0: the angry people leaning out of the taxi, the van and the bus are character models now (generated 3D models in the rider's style, shaking their fists; cars borrow the same three), and the coin has been rebuilt in Blender as a chunky gold piece with a polished finish that catches the light as it spins. New in 0.10.0: the rider's little sister rides on the back of his bike on the home screen, standing on the pegs and waving (a generated 3D model, like the rider). 0.9.1 made the rider pedal in a straight line on the home screen. New in 0.9.0: a new title screen (the rider with a cab, a van and a bus on his tail), a red and yellow animated logo with a BMX wheel for the O, chunky yellow arcade buttons throughout, and bus stops: ride through the long puddle beside one and the queue gets soaked, for points. New in 0.8.0: a button to pedal faster (hold PEDAL, or F), and three sheets of ideas from ChatGPT for a new title screen, an animated logo and new buttons (`art/sheets/` 19 to 21; Philip chose C, 1 and B, built in 0.9.0). New in 0.7.0: smaller, angrier people on the crossings, brake and landing skids, a backflip, superman or front flip off every ramp, and a broadside skid when the last life goes. The vehicles, pedestrians, trees, street furniture, obstacles, coins, power-up tokens and the BMX are Blender models, built by script from art sheets made in ChatGPT (`art/sheets/`, `tools/blender/`, see BLENDER_PIPELINE.md). The rider, his little sister and the three angry drivers are 3D models generated from character art (see `tools/rider3d/README.md`) and the music is a generated track (`assets/audio/`).
Still temporary: the new districts' stand-ins listed above, every sound effect (made in code), and the logo, which waits for the game's name to be settled ("Rush Hour" is a registered trade mark for a traffic puzzle game; see CHANGELOG 0.14.0 for other ideas). The terraced houses have no art sheet of their own yet and are made up from the shop sheet. None of the Blender models or the new art has been approved yet, and nothing has been played on a real device.

Built with Three.js, TypeScript and Vite. Runs in a browser on phones, tablets
and desktops.

## Play it

- Playable link (Claude artifact): https://claude.ai/artifact/JzXtGSkcsXtuN8B3dmoaoW
- Installable link (GitHub Pages, once the repository `phil526/rush-hour` has
  Pages switched on): https://phil526.github.io/rush-hour/ . On an iPad or
  iPhone open it in Safari, then Share, Add to Home Screen; on Android use
  Chrome's menu, Add to Home screen. It then opens full screen from its own
  icon and works with no connection.
- Single file: `dist/index.html` after a build. It is self-contained, so it can
  be opened directly or hosted anywhere.
- The Pages version is `node scripts/pages.mjs` after a build: it writes
  `out/pages/` (the same game plus a manifest, icons and a service worker for
  offline play). `node scripts/pages-check.mjs` tests it. In the repository the
  built files sit at the top and this project is in `source/`.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install        # once
npm run dev        # development server with live reload, prints a local address
```

Open the address it prints (normally http://localhost:5173). To try it on a
phone on the same Wi-Fi, run `npm run dev -- --host` and open the "Network"
address it prints on the phone.

```bash
npm run build      # type-check, then build dist/index.html (one self-contained file)
npm run preview    # serve the built file at http://localhost:4173
npm test           # 68 headless tests (no browser needed)
npm run e2e        # 347 browser checks against dist/ (needs Playwright + Chromium)
```

## Controls

| Action | Touch | Keyboard (default) | Controller |
| --- | --- | --- | --- |
| Change lane | Swipe left or right | A / D or Left / Right | Left stick or D-pad, left and right |
| Bunny hop | Swipe up, or the HOP button | W, Up or Space | A, or up |
| Trick (in the air) | Swipe up again, tap, or the TRICK button | W / Up / Space again, or E | A again, or X |
| Flip (off a ramp) | Automatic | Automatic | Automatic |
| Duck (drop fast in the air) | Swipe down | S or Down | B, or down |
| Pedal faster (more speed, extra points) | Hold the PEDAL button | Hold F | Hold RT (or RB) |
| Brake (a skid, foot down) | Hold the BRAKE button | Hold Shift | Hold LT (or LB) |
| Pause | Pause button | Esc | Y, or Menu |

In menus a controller moves a white highlight with the stick or D-pad; A
presses the highlighted button, B goes back, the right stick scrolls. The
controller's buttons cannot be changed yet.

### On an Xbox (Edge browser)

Open https://phil526.github.io/rush-hour/ in Microsoft Edge on the console.

1. Edge starts with the controller driving a pointer, and the game cannot see
   it. **Hold the Menu button (☰) and choose "Use game controls"**. Hold it
   again to get the pointer back.
2. **Hold the View button (⧉)** for full screen.
3. If the picture has a border, or looks soft: Xbox Settings > General > TV &
   display options > Video fidelity & overscan, and untick "Apps can add a
   border".

The game notices an Xbox by the browser's name and switches to its
television layout by itself; `?tv` forces that layout anywhere. None of this
has been tried on a real console yet.

Every keyboard control can be changed in Settings. Swipe length can be set to
Short, Normal or Long. Sound, music (On, Quiet or Off) and the speed effects
have separate switches.

A run in the top ten goes on the **leaderboard** under three initials (type
them, tap the arrows, or use up, down and A on a controller). The table is
kept on the device.

Things in the road with yellow and black stripes round them and a warning
sign above (potholes, missing manhole covers, open drains) cost a heart: hop
them. Puddles are harmless.

Power-ups are collected by riding through them: **Rush** (a burst of speed
that smashes through anything), **Magnet** (pulls in coins), **Shield** (takes
one knock) and **x2** (double score).

People on zebra crossings always jump clear, so they never cost a heart.
Holding the brake through a busy crossing earns a **Gave way** bonus.

## URL switches (testing)

Add these after the address, for example `?seed=22&bot&autostart`.

| Switch | Effect |
| --- | --- |
| `?test` | Exposes the game as `window.__ldn`, shows the frame-rate readout, turns off automatic resolution changes |
| `?autostart` | Starts a run immediately |
| `?seed=123` | Always generates the same street |
| `?bot` | The scripted rider plays (soak tests, screenshots) |
| `?quality=low\|medium\|high` | Forces a graphics level |
| `?nomodels` | Uses the code-made versions even where a 3D model exists |
| `?fps` | Shows frame rate, draw calls and triangle count |
| `?tv` | The television layout (larger interface, safe margins, 1080-line picture cap), as on an Xbox |
| `?district=city\|southbank\|soho` | Starts in that district whether or not it has been reached (0.15.0) |
| `?noart` | The code-drawn street, without the painted sheets |

## Project layout

```
src/core      config, events, save system, performance manager, game state manager (main loop)
src/input     input manager (keyboard, swipes, on-screen buttons, rebinding)
src/world     the simulation: road, obstacles, traffic, player, bike, coins, scoring, collisions
src/render    Three.js views: street, rider, obstacles, camera, effects, asset manager
src/audio     audio manager (temporary synthesised sounds; plays the recorded music track)
src/ui        HUD, menus, settings, game over
tests         headless simulation tests
scripts       browser tests, screenshots (shot.mjs, scene.mjs), artifact packaging, bot debugging
tools/blender Blender Python scripts that build every model (run with the bpy module)
tools/art     joins browser screenshots of a ChatGPT sheet into one picture
tools/rider3d how the generated rider was made and repainted
assets        .blend sources, exported .glb models, music
art/reference approved concept artwork
art/sheets    art sheets made in ChatGPT on 28 November 2026 (what the models follow)
art/renders   Blender renders of every model
docs          the original brief and the art requests for the next milestone
```

## Documentation

| File | What it covers |
| --- | --- |
| `GAME_DESIGN.md` | Rules, controls, scoring, difficulty, what is and is not in the prototype |
| `ART_DIRECTION.md` | The look taken from the concept art, palette, what is temporary |
| `TECHNICAL_ARCHITECTURE.md` | Systems, data flow, coordinate conventions, performance |
| `ASSET_MANIFEST.md` | Every asset: size, pivot, materials, budgets, collision, status |
| `BLENDER_PIPELINE.md` | How to build, export and plug in a Blender asset |
| `ROADMAP.md` | The five phases and where each item stands |
| `TASKS.md` | The working task list |
| `CHANGELOG.md` | What changed in each version |
| `HANDOFF.md` | Start here when picking the project up in a new session |
| `docs/ART_REQUESTS_PHASE2.md` | Prioritised art and Blender asset list with ready-to-use ChatGPT prompts (also a Claude Doc: https://claude.ai/artifact/59noMv2YPPgpMtjSVxZxWi) |
| `docs/MASTER_PROMPT.md` | The original brief, word for word |

## What was tested, and what was not

Tested (3 December 2026 for 0.15.0, see CHANGELOG.md for exactly what was run): the simulation tests, and the browser checks in
headless Chromium at desktop (1280x720, keyboard and mouse), phone
(390x844, emulated touch) and television (1920x1080 with an Xbox's browser
name and a stand-in controller) sizes, including the artifact page under the strict
content security policy it is published with.

Not tested: any real phone, tablet, Xbox, controller or desktop GPU; real frame rates; Safari
and Firefox; the sounds and the music (the test machine has no audio
output, so nothing has been heard, only measured). See `HANDOFF.md` for the full list of known limitations.

## On Android

A test build for Android phones and tablets (Android 7 or later) is made by
GitHub on every change: `source/android` is a Capacitor shell round the same
web game. Download the latest test APK on the phone from
`https://raw.githubusercontent.com/phil526/rush-hour/android-test-output/rush-hour-test.apk`
(or, once a build from main has passed its check, from the release
`android-test`), open it and allow the install. It is signed with a test
key, so Play Protect may warn about an unknown developer. It installs as
"Rush Hour"; later test builds install over it and keep the scores.

Each build is checked in an Android 14 emulator (21 checks: it installs,
opens full screen, a tap on PLAY starts a run with sound, the Back button
pauses and closes panels, saved data survives closing the app). **It has not
been run on a real phone**, and an emulator says nothing about frame rate.
A store release needs its own signing key and a Google Play developer
account; iOS needs a Mac and an Apple developer account. Neither is started.
