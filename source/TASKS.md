# Rush Hour: tasks

Working list. Newest state at the top of each section. Update this file in the
same change as the work.

## Waiting on Philip

- [ ] Play the three new districts (0.15.0) and say what he thinks: is a
      kilometre the right length for each, is the tunnel a good breather or
      too long, are the bridge jump and the lion dance fun, is Soho too dark
      on his screens, is anything unfair? Then say go for batch two (Notting
      Hill carnival, Westminster and the royal parks, Docklands).
- [ ] Open Chrome with the Claude extension signed in, so the seven art
      sheets still missing for the new districts can be asked for in his
      ChatGPT chat and captured (requests 24 to 30). Until then those
      pictures are stand-ins drawn in code.
- [ ] Does he want generated character models (Higgsfield, credits, ask
      first) or Blender models for the banker, living statue, lion,
      drummers, courier and pedicab? They are code-made placeholders now.
- [ ] The touch buttons are bigger in 0.14.1 (100 px, were 86): do PEDAL,
      BRAKE and HOP fit on your phone now, and is the size right?
- [ ] Install the Android test build (0.14.1) on a real phone and say what
      happens: does it install, is it full screen, is it smooth, does the
      Back button behave, is anything cut off by the camera cut-out? Which
      phone is it?
- [ ] Look at the painted street and the Blender buttons (0.14.0): right
      look? Too busy at speed? Is St Paul's too big at the end of the street
      on a phone?
- [ ] Choose a name. "Rush Hour" is a registered trade mark for a traffic
      puzzle game. Ideas given: On Yer Bike, Wheelie Late, Peg It, Kerb
      Hopper, Big Smoke BMX, Bus Lane Bandit, Back Pegs (or the working
      title LDN Rush). The logo, the bridge lettering and the app's name
      follow from it. The App Store and trade mark registers still need a
      person to check them.
- [ ] Sound effects are the last temporary thing. Replace them from a free
      library he picks, or with generated sounds (credits, ask first)?
- [ ] A ChatGPT sheet of terraced house fronts (request in
      `docs/ART_REQUESTS_PHASE2.md`), to replace the terraces made up from
      the shop sheet.
- [ ] Read Higgsfield's full terms and the music model's terms before
      anything made with it is sold (the help page says commercial use is
      allowed; the terms page could not be read automatically).
- [ ] Try the leaderboard (0.13.0): are the house scores (1,000 to 50,000)
      the right height, are three initials right, and should it go online
      (one shared table) later? That needs a small free database service he
      signs up for.
- [ ] Look at the marked holes (0.13.0): are the stripes and the HOP sign
      clear enough, too much, or would he rather have a new pothole model
      that does not look like water (a ChatGPT sheet, then Blender)?
- [ ] The bus stop splash (0.13.0): I read "it doesn't slow you down" as
      "remove the slow motion". Say if he meant the opposite.
- [ ] Try 0.12.0 on the Xbox (Edge, https://phil526.github.io/rush-hour/):
      hold Menu and choose "Use game controls", hold View for full screen.
      Does it load, does the controller work in the menus and in a run, is
      anything cut off at the edges of the television, is it smooth? If it
      does not start, what does the screen say (it now shows the error)?
      Which Xbox is it (Series X, Series S or an Xbox One)?
- [ ] Look at the three driver characters (0.11.0) on the home screen and
      in a run: are they angry and funny enough, the right size at the
      window, and is it right that the van's mate (not its driver) leans out
      on the home screen? Should cars get a driver of their own (37 credits)?
- [ ] Look at the polished coin (0.11.0): is the gold right, and does the
      bicycle on its face read at speed?
- [ ] Look at the little sister on the home screen (0.10.0): is she the
      right size, can you see her face well enough, should she do more than
      wave, and should she appear anywhere else (game over screen, a run)?
- [ ] Look at 0.9.0: the new title screen and logo animation, the arcade
      buttons, and the bus stop soaking (its slow motion was removed in
      0.13.0). Are bus stops too rare or too common?
- [ ] Try the pedal button (0.8.0): is 30% faster right, should it cost
      stamina, and does PEDAL sit well under the thumb?
- [ ] Play 0.7.0 and say whether the people are small enough and angry enough,
      and how the skids, the ramp flips and the last-life slide look in
      motion (they have only been seen in still pictures).
- [ ] Look at the Blender models (0.6.0) in the game and in `art/renders/`
      and say which are right and which need another go: vehicles, people,
      trees, street furniture, obstacles, coin, tokens, BMX.
- [ ] Say how 0.6.0 runs on the iPad, the Samsung phone and the PC. A frame is
      about twice as heavy as before; adding `?fps` to the address shows the
      frame rate, and Settings > 3D models > Off is the comparison.
- [ ] Approve or redo the ChatGPT sheets in `art/sheets/` (they were made
      without him watching). For any sheet that should become a texture
      (shopfronts, skyline, road, logo), download the full-size picture from
      ChatGPT into the project.
- [ ] Listen to the music (0.5.0) and say whether the tune and its level are
      right. Another take, or separate menu and Rush tracks, cost about 17
      credits each and need a yes first.
- [ ] Say whether the new 3D rider (0.4.0) is right, and what is not: face,
      hair, size on screen, how he sits.
- [ ] A larger turnaround of the rider from ChatGPT (art request 1), if the
      hair and face should match the sheet more closely: one more generation
      would cost about 35 credits and needs a yes first.
- [ ] Play it on the iPad, the Samsung phone and the Windows PC and say what
      feels wrong (speed, swipe length, camera, difficulty), and what the new
      sounds are like: nobody has heard them yet.
- [ ] Create a public GitHub repository for Rush Hour (for an installable
      GitHub Pages link) and add it to the project.
- [ ] Answer the three open design questions at the end of `GAME_DESIGN.md`.

## Next (milestone 0.4)

- [ ] Fix whatever the device pass finds; record real frame rates in
      `TECHNICAL_ARCHITECTURE.md`.
- [ ] Traffic travelling the same way in the left and centre lanes (slow queues
      to filter through would suit the name).
- [ ] Buildings and shopfronts from sheet 10 (Blender fronts with depth, or
      the sheet as a texture once the full-size picture is in the project).
- [ ] The Camden bridge and arches from sheet 12 in Blender.
- [ ] The skyline from sheet 17 and the road surface from sheet 09.
- [ ] Blender drivers from sheet 18; shout bubbles and logo from sheets 18
      and 15.
- [ ] HUD power-up icons to match the new tokens (green helmet, blue magnet).
- [ ] Trim the obstacles that stand taller than their collision boxes, or
      raise the boxes, after a play-test.
- [ ] Lighter trees and people for the Low graphics level if phones need it.
- [ ] Turning wheels on the vehicles.
- [ ] A `startle` clip for the pedestrians' leap.
- [ ] Rider expressions: a wince on a knock, a cheer on a trick; a blink.
- [ ] The rider coming off the bike in the last-life slide (a tumble), and a
      get-up animation.
- [ ] Pedestrians on the pavements who shout as the bike passes, not only at
      crossings.
- [ ] Recorded angry voices for the people and drivers (Higgsfield speech
      would cost credits: ask first).
- [ ] Fingers that close round the grips (the generated skeleton has no finger bones).
- [ ] Vehicles that stop for people on a crossing.
- [ ] Sharp corner and T-junction road pieces.
- [ ] Wheelie and manual (hold to balance, score per metre).
- [ ] A Blender pass on the rider (curlier hair
      at the front, finger bones, a lighter mesh for phones); first use of
      `AnimationManager.bindClips` if he gets real clips.
- [ ] Lost WebGL context handling.
- [ ] PWA manifest and offline cache once the game has its own hosting.

## Later

- [ ] Make the 17 time-based browser checks steadier on a slow machine: on
      Philip's PC (29 November 2026, 0.13.0) they failed while passing in the
      cloud (Desktop knocks 3, landscape scripted rider 1, rush/shield/driver
      shout 3, placeholder blink and crossing shouts 4, vehicles are Blender
      models 1, music placeholder beat 1, driver fist/sister wave/hopped off
      3, controller held duck 1). Wait on event counters, not on time.

- [ ] An online leaderboard, if Philip wants one (he chose the device for
      now): a small hosted database, signed scores, the same table screen.
- [ ] A painted warning sign and a pothole model that does not read as a
      puddle, to replace the code-made sign and stripes.

- [ ] Let the controller's buttons be changed in Settings, and show the
      controller's buttons there on a television instead of the keyboard's.
- [ ] Controller rumble on a knock (`vibrationActuator`), once the game has
      been played on the Xbox.

- [ ] Slow-motion power-up.
- [ ] Bike garage and character customisation.
- [ ] Daily challenges.
- [ ] Recorded sound effects.
- [ ] Separate music for the menu and for a Rush.
- [ ] Puddle reflections of buildings and rider (planar or screen-space).
- [ ] Haptics on iOS (navigator.vibrate is Android only).

## Next for the districts

- [ ] Capture sheet 29 (Soho fronts) and ask for sheets 30 to 35; run
      `tools/art/make_sheet_art.py`; look at each district again.
- [ ] Build the lighter page for the Claude link once more sheets are in
      (it is at 15.53 of 16 MB): see TECHNICAL_ARCHITECTURE.md, "Size".
- [ ] Models for the new people and props, once Philip says which way.
- [ ] Trees and street furniture of their own for each district (they share
      Camden's now).
- [ ] The speed lines are stark in the dark of the tunnel at high speed:
      dim them there, or leave them.
- [ ] Batch two, after Philip has played batch one: Notting Hill carnival,
      Westminster and the royal parks, Docklands.

## Done in 0.15.0

- [x] Philip (3 December, 17:15): "yeah go ahead with your recommendation".
      District system: fixed order, 880 m of street and a 120 m tunnel,
      pictures repainted in the tunnel, banner, bonus, unlock, "Start in"
      button, `?district=`.
- [x] The City: bankers' coffee queue, sprinting office workers, courier
      race, crane load, painted fronts (sheet 27).
- [x] South Bank: extra ramps, living statues, pigeons, the lifting bridge
      and the river, painted fronts (sheet 28).
- [x] Soho: night and neon, night buses, pedicabs, theatre queue, Chinatown
      and the lion dance (all stand-in art).
- [x] Fixed: a courier could never be beaten.
- [x] 17 new simulation tests, 23 new browser checks.

## Done in 0.14.1

- [x] Philip (30 November, 22:51): "Can we make the buttons a little bit
      bigger? They don't fit the letters of break and jump". Round touch
      buttons 100 px (84 px sideways), words measured against the yellow
      face by a new browser check.

## Done in 0.14.0

- [x] Philip (30 November, 18:13): "Yeah, make the Android test build."
      Capacitor shell, GitHub workflow, emulator check of 21 points, APK on
      the `android-test-output` branch. Not on a real phone yet.
- [x] Philip (18:14): "Replace the art still marked as temporary". Painted
      sheets on the street (shops, arches, bridge, road, sky, skyline);
      Blender renders for the buttons, power-up pictures and HOP sign. 10 new
      browser checks.
- [x] Philip (18:14): other name suggestions. Seven given, none chosen.
- [x] Philip (18:14): "What's the Higgsfield issue?" Answered: the licence
      had not been checked; its help page allows commercial use.
- [x] A driver's shout bubble no longer fills the screen as his vehicle
      passes the camera.

## Done in 0.13.0

- [x] Philip (29 November, 19:37): "This game needs a leaderboard." Top ten
      on the device, initials by keys, touch or controller, house scores,
      shown from the home screen and on game over. 45 browser checks, 8
      rule tests.
- [x] Philip (19:49): the splash "doesn't slow you down": slow motion at the
      bus stop removed.
- [x] Philip (19:49): the puddles that cost a life "need to be better
      telegraphed": warning stripes and a HOP sign on the pothole, the
      manhole and the drain. 7 browser checks.

## Done in 0.12.0

- [x] Philip's request (29 November, 12:50): "optimise all my games to work
      on the edge browser on my xbox as well". Controller play and
      controller menus, the television layout, the 1080-line cap, Low
      graphics on an Xbox One, Back pauses, the loading message and start-up
      error on the page. 50 new browser checks. Not tried on a console.

## Done in 0.11.0

- [x] Philip's request (28 November, 17:08): character models for the angry
      people hanging out of the taxi, the van and the bus. His pick: "The
      three you named, like the rider". Three generated models, 111 credits.
      Cars borrow them. All three can be seen on the home screen.
- [x] Philip's request (17:29): the coin made in Blender with a polished
      look. New coin model and a polished-gold finish rendered in Blender.
- [x] Character files packed to about half their size (`pack_glb.py`).
- [x] Published to the Claude link and GitHub.

## Done in 0.10.0

- [x] Philip's request (28 November): a model for the character on the back
      of the bike. His picks: a passenger detailed like the rider, drawn with
      Higgsfield, idea A the little sister. She rides on the back pegs on the
      home screen. 38.75 credits. Published to the Claude link and GitHub.

## Done in 0.9.1

- [x] Philip's fix (28 November): on the home screen the rider pedals in a
      straight line, not sideways. Published to the Claude link and GitHub.

## Done in 0.9.0

- [x] Philip's pick (28 November): title screen C, logo animation 1, button
      style B, with the red and yellow wheel-O logo. All built in code.
- [x] Philip's request (28 November): ride through a puddle and splash the
      people waiting at a bus stop. Bus stops with a queue and a long gutter
      puddle; soaking them scores 60 each.
- [x] 5 new game tests, 25 new browser checks; documents updated.

## Done in 0.8.0

- [x] Philip's request (28 November): a button to pedal faster. Hold PEDAL
      or F: 30% faster, out of the saddle, half as many points again.
- [x] Philip's request (28 November): ideas from ChatGPT for a better title
      screen, an animated logo and different buttons (sheets 19, 20, 21).
      Ideas only; building waits for his pick.
- [x] 3 new game tests, 9 new browser checks; documents updated.

## Done in 0.7.0

- [x] Philip's request (28 November): smaller NPCs that shout angrily; skids
      (brake, landing, last life); a flip or trick off every ramp.
- [x] Pedestrians a fifth smaller, drivers a sixth; fury animation, temper
      mark, angrier lines, earlier and louder shouting.
- [x] Brake skid with a foot down, landing skid, last-life broadside slide,
      smoke, tyre marks, squeal.
- [x] Automatic backflip, superman and front flip off ramps.
- [x] 5 new game tests, 23 new browser checks; documents updated.

## Done in 0.6.0

- [x] Philip's request (28 November): "create all the assets in chat gpt and
      use blender to render 3D assets and put them in the game including all
      the people cars and trees".
- [x] Thirteen art sheets made in his ChatGPT chat and saved in `art/sheets/`.
- [x] Sixteen GLB files built in Blender by script, with `.blend` sources and
      renders: bus, taxi, van, hatchback, eight pedestrians, street kit (three
      trees, eleven props), obstacle kit (twelve), pickup kit (coin, four
      tokens), BMX.
- [x] All of them in the game through `AssetManager.baked`, with the code-made
      versions as the fallback and a mid-run switch in Settings.
- [x] 13 new browser checks; all ten documents updated.

## Done in 0.5.0

- [x] Philip's request (28 November): background music generated with
      Higgsfield (ElevenLabs Music v2.5, 17.44 credits), two minutes, 140
      beats a minute, instrumental.
- [x] In the game: loops on a bar line after 64 bars, quiet on the menus,
      full in a run, 6% faster in a Rush; Settings > Music On, Quiet or Off;
      the synthesised beat stays as the fallback.
- [x] 10 new browser checks for the music.

## Done in 0.4.0

- [x] Philip's go-ahead (28 November): rider generated as a 3D model from the
      character sheet with Higgsfield, 35 credits.
- [x] Face, cap and backpack flag repainted on the texture to match the sheet.
- [x] Model posed on the bike by IK (pedalling, steering, ducking, jumps,
      tricks, crash, start-screen look); old rider kept as the fallback.
- [x] HUD portrait from the model; closer start-screen camera.
- [x] 5 new game tests and 6 new browser checks; tools to redo all of it.

## Done in 0.3.1

- [x] Rider's head rebuilt against the ChatGPT character sheet: forward cap,
      loose black curls, smooth round face, closed lopsided smile.
- [x] Sheet details on the clothes: big grey hood, white cuffs, wristbands,
      rolled trouser cuffs.

## Done in 0.3.0

- [x] Rider: a face with distinct features, hair, a shaped cap and rounded
      clothes; he looks at the camera on the start screen and blinks.
- [x] Start-screen camera moved closer to him.
- [x] Pedestrians at every zebra crossing: they step out, leap clear and shout
      in speech bubbles; eight characters, ten lines.
- [x] "Gave way" bonus for braking through a busy crossing.
- [x] 25 simulation tests and 91 browser checks, all passing.

## Done in 0.2.0

- [x] Renamed to Rush Hour (title, logo, menus, documents, art prompts).
- [x] Faster: 14 to 34 m/s, speedometer in mph, top speed on the game-over screen.
- [x] Speed lines, wider and lower camera at speed, vignette, camera tremble.
- [x] Whoosh when traffic and solid obstacles go past; synthesised beat that
      follows the speed; Music switch in Settings.
- [x] Power-ups: Rush, Magnet, Shield, x2, with pickups, HUD timers and sounds.
- [x] Angry drivers in oncoming and stopped traffic, with shout bubbles and horns.
- [x] Settings > Speed effects switch for a calmer picture.
- [x] 21 simulation tests and 81 browser checks, all passing.

## Done in 0.1.0

- [x] Concept art fetched from ChatGPT and saved in `art/reference/`.
- [x] Architecture with the simulation separate from rendering.
- [x] Road generator: straights, bends, five street styles, bridge, zebra.
- [x] Player, bicycle, camera, input, obstacle, traffic, collision,
      collectable, difficulty, score, animation, audio, asset, UI,
      performance and save systems (pedestrians as a stub).
- [x] 18 obstacle kinds, ramps, three tricks, combo and multiplier.
- [x] Oncoming traffic with a reserved lane, warning and horn.
- [x] HUD, menus, settings with key rebinding, first-run hints, touch buttons.
- [x] Blender pipeline proven with a scripted traffic cone.
- [x] 14 simulation tests and 61 browser checks, all passing.
- [x] Ten documents, the art request list, and a published playable link.
