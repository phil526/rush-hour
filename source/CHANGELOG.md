# Rush Hour: changelog

Newest first. Dates are UK dates.

## 0.15.0 (3 December 2026): three new districts, joined into one ride

Philip said (17:11): "id like to build out 3 more stages , what ideas do you
have", then (17:14) "would it be possible to do all 6 , what would be the
downside ?" and (17:15) "yeah go ahead with your recommendation". The
recommendation was all six stages in two batches. This is the first batch:
the way districts are joined up, and stages 1 to 3. Stages 4 to 6 (Notting
Hill carnival, Westminster and the royal parks, Docklands) follow once he
has played these.

**One ride, district after district**

- The ride is still one endless road, but it now passes through four
  districts in a fixed order: Camden, The City, South Bank, Soho, and round
  to Camden again. Each is 880 m of street, then a 120 m tunnel to the next
  (1,000 m in all).
- Nothing is in the way in a tunnel: no obstacles, no traffic, only a line of
  coins that weaves across the lanes. Ramps stop 70 m short of it.
- Coming out of a tunnel the district's name comes up across the screen with
  a line under it ("THE CITY / 8:59 AM. Everyone is late"), with a bonus of
  500 points times the multiplier. The first time a district is reached it
  also says "New district unlocked", and that is saved.
- Once two districts have been reached, the home screen has a "Start in
  Camden" button above PLAY. Pressing it steps through the districts reached
  so far, and the street behind the menu changes to match. The choice is
  remembered.
- The first kilometre of a ride from Camden is exactly the street it was in
  0.14.1 (a test compares the two).
- Every district has its own light, haze, sky, road markings and puddles.
  The picture fades into the dark of the tunnel and out into the next
  district's light.

**1. The City, 8:59 AM** (cold blue morning, glass towers, double yellow
lines)

- A queue of bankers waiting at a coffee cart instead of a bus queue (one
  more person in it). Soak them: "Soaked 5 bankers!".
- Office workers sprint across the road wherever they happen to be, coffee
  in hand, not only at crossings. Like everyone on foot, they always leap
  clear.
- A bike courier rides in the left-hand gutter, outside every lane, so
  nobody can run into them. Draw level and they race you for a few seconds,
  staying just ahead. Pedal hard (or use a Rush) to get past: "Beat the
  courier", 80 points times the multiplier.
- The thing to duck under here is a bundle of steel beams swinging on a
  crane's hook. Once the rider is through, the crane whips it up out of the
  camera's way.
- More taxis and vans at the kerb, no market stalls.

**2. South Bank to Tower Bridge, sunset** (warm orange light, the river)

- The trick stage: when a row leaves two lanes free, one of them often gets
  a ramp.
- Living statues stand dead still on the pavement, then step out.
- Flocks of pigeons on the road go up in the rider's face. They cost
  nothing.
- Tourists and joggers on the crossings.
- The set piece, always in the same place (about 490 m in): the road
  crosses the river on a bridge that is lifting. Ride up the leaf and the
  bike flies the gap: "Jumped the bridge", 300 points times the multiplier.
  Riding straight off the leaf always clears it. The only way into the
  water is to hop early or come down short on purpose: that is a splash, a
  heart, and the river throws the rider out onto the far side. This is the
  one new way to lose a heart in 0.15.0.

**3. Soho and Chinatown, midnight in the rain** (night, neon lying on a wet
road)

- Neon shopfronts, more puddles, and shop lights reflected in the tarmac.
- Half of the oncoming traffic is night buses (a quarter elsewhere).
- Pedicabs, all fur and fairy lights, parked at the kerb.
- Outside a theatre the queue is the audience, behind a rope on a red
  carpet.
- The set piece (about 280 to 480 m in): Chinatown, with a gate at each end
  and lanterns strung across the street. In the middle a lion dance weaves
  across the road with a drummer on each pavement. The lion only ever jumps
  to a pavement and never hurts anyone.

**What is painted and what is still temporary**

- Painted (from Philip's ChatGPT sheets 27 and 28): the building fronts of
  The City and the South Bank.
- Temporary, drawn or built in code, and marked so in ASSET_MANIFEST.md:
  Soho's building fronts; the lettering over the road, the wall tiles, the
  sky and the skyline of all three districts; the banker, the living
  statue, the lion, the drummers, the courier, the pigeons, the crane's
  load, the pedicab, the coffee cart and the theatre rope; the tunnel; and
  two new sounds (pigeons going up, arriving in a district).
- Why: the art sheets are made in ChatGPT, which is reached through Philip's
  Chrome, and Chrome was not connected for the whole of this work. Sheets
  29 to 35 are listed in docs/ART_REQUESTS_PHASE2.md, ready to ask for.
- No Higgsfield credits were spent.

**Fixed on the way**

- A courier could never be beaten: they matched whatever speed the rider
  was doing, pedalling or not. They now race at the street's own speed, so
  pedalling hard wins. Found by the new tests.

**Size.** The page for the Claude link is 15.53 MB of its 16 MB. The two
painted sheets fit; the seven still to come will not, so the Claude link
will then carry some districts with their stand-in pictures and the full
set will be on GitHub Pages and in the Android app.

**How it was tested.** In the cloud, in headless Chromium drawing
in software (Philip's PC, where long runs normally go, was offline). 68 of
68 simulation tests, 17 of them new: the order of the districts and the
tunnels, Camden's first kilometre unchanged, the title screen, the set
pieces in their places, nothing solid and no traffic in a tunnel or on the
lifting bridge, the district bonus, starting elsewhere, the bridge jump and
a landing in the river, the lion, the City's people, the courier race,
pigeons, statues, and a scripted rider covering 3 km from each new district
without a knock (as well as the old 6 km rides, which now pass through
every district). 347 of 347 browser checks, 23 of them new: a ride from
Camden through the tunnel into The City (the repaint happens once, the
banner, the unlock, no vehicle in the tunnel), the City's people, the
"Start in" button appearing, stepping, moving the title street and being
remembered, the bridge jump with no heart lost, Soho's gate, lion and
drummers, and an unknown `?district=`. The whole suite passed twice: on
the build, and on the page for the Claude link under its strict content
security policy. Pictures of every district and set piece were looked at.
In the browser checks the rider is the scripted one, riding at up to 76 mph
with collisions off to reach each place quickly, so they show that things
appear and work, not how they feel to play.
Not tried on a real phone, tablet, Xbox or controller. The frame rate in
the test browser (about 15 a second, drawn in software) says nothing about
a phone: the repaint in the tunnel is split over four frames so it should
not be felt, but only a real device can show that. Nothing has been heard:
the test machine has no sound.

## 0.14.1 (30 November 2026): bigger touch buttons

Philip said (22:51): "Can we make the buttons a little bit bigger? They
don't fit the letters of break and jump, so make them a little bit bigger."

- The round PEDAL, BRAKE and HOP buttons are 100 px across on a phone (were
  86) and 84 px on a phone held sideways (were 70). The words are the same
  size as before, so they now sit well inside the yellow face.
- Why it happened: the yellow face of the Blender button is smaller than
  the old flat button, and its centre is a little above the middle. At 86 px
  the corners of BRAKE reached the very edge of the face (101% of its
  radius, measured in the test browser); a phone with a wider font pushed
  them over. They now reach 83%, and TRICK 79%.
- The gap between PEDAL and BRAKE went from 12 to 16 px, so the two do not
  crowd each other.
- "Jump" is read as the HOP button (it says TRICK in the air). The menu
  buttons were not changed.

**How it was tested.** In the cloud, in headless Chromium: 51 of 51
simulation tests; one new browser check that measures all four words
against the face of their button (324 checks in the suite now); the
sections that touch the buttons were run again and passed (the phone
section, the title screen and arcade buttons section, and the art section),
on the build and on the page for the Claude link under its strict content
security policy. The full suite was not run again for a change to three
lines of the style sheet. Measured at 390 x 844, 360 x 640 and 844 x 390.
Not tried on a real phone: the test browser's font is not the same as a
phone's, which is why the words were given room to spare.

## 0.14.0 (30 November 2026): the temporary art replaced, and an Android test build

Philip said (18:13): "Yeah, make the Android test build." and (18:14):
"Replace the art still marked as temporary, and give me some other name
suggestions which aren't trademarked or might have an issue."

**The street (painted art sheets in place of code-drawn stand-ins)**

- **Shopfronts.** The six shops of sheet 10 (fish and chips, The Lock Inn,
  Camden Vintage, Vinyl Junkies, Camden Ink and Boot Box, all made-up names)
  are on the high street and the market, in pairs, with their own upper
  floors.
- **Railway arches.** The graffiti arches of sheet 12 are the viaduct on the
  lock streets: three lengths of three arches, a little lower than before,
  which is the shape they were painted in, on yellow London brick.
- **The bridge.** The girder carries the sheet's CAMDEN RUSH lettering, on
  yellow brick abutments. (If the game is renamed the lettering still reads
  as a place name.)
- **Terraces.** There is no sheet for the terraced houses, so they are put
  together from the shop sheet: its upper floors over its own front doors,
  in four colours of brick. They read as terraces at speed; a painted
  terrace sheet would still be better and is asked for in the art requests.
- **Road and pavement.** The tarmac and the paving slabs are the tiles of
  sheet 9, with the lane lines, red lines, kerbs and damp patches still
  laid over them in code.
- **Sky and skyline.** The sky is the pink and blue evening of the sheets,
  and the far end of every street is the skyline of sheet 17 (the Gherkin,
  Tower Bridge, St Paul's and the BT Tower among it) in the haze.
- **Fall-back.** If any sheet cannot be read the street is drawn in code as
  before; `?noart` shows that street on purpose.

**The interface (Blender renders in place of CSS and canvas stand-ins)**

- **Menu buttons.** Every yellow button is now a glossy plate modelled and
  rendered in Blender after sheet 21, set B (red when pressed), stretched
  from its middle to fit. The words and icons are still set by the page.
- **Touch buttons.** PEDAL, BRAKE, HOP and pause are a domed arcade button
  in a navy surround: yellow, red when pressed, orange for a trick in the
  air.
- **Power-up pictures.** The HUD and How to play show the four Blender
  tokens themselves (rocket, magnet, helmet, x2).
- **Warning sign.** The sign that floats over a hole in the road is a
  Blender model: red triangle, exclamation mark, HOP plate.
- All of it comes from one script, `tools/blender/make_ui.py`.

**Fixed on the way**

- A driver's shout bubble grew to fill a phone's screen as his vehicle
  passed between the rider and the camera. It now shrinks away as the
  vehicle comes alongside.

**Kept as they are, and no longer called temporary**

- The speech bubbles and the temper mark are drawn in code after sheet 18,
  because their words change. The gutter splash, the water drops, the
  warning stripes painted round a hole, the lane markings and the Union flag
  are drawn in code and are meant to be.
- **Still temporary:** every sound effect (synthesised in code), and the
  logo, which waits for the name to be settled. The home screen now says
  "Sound effects are still temporary".

**Android test build (0.13.1, the same day)**

- The game in an Android app shell (Capacitor 8.6.3, `source/android`):
  full screen, the screen kept awake, the phone's Back button pauses a run,
  closes a panel and, on the home screen, puts the app in the background.
- GitHub builds a test APK on every change, installs it in an Android 14
  emulator and runs 21 checks on the real app (`scripts/android-check.mjs`).
  The latest APK is on the branch `android-test-output`; a build from main
  that passes its check also goes on the release `android-test`.
- Signed with a test key kept in the repository, never for a store.
- The emulator needed software drawing through ANGLE (`swangle_indirect`);
  with the usual `swiftshader_indirect` the emulator itself stopped while
  the game was drawing.

**Names.** "Rush Hour" is a registered trade mark for a traffic puzzle game.
Seven other ideas, each clear in a Steam search on 30 November (the App
Store and the trade mark registers were not checked): On Yer Bike, Wheelie
Late, Peg It, Kerb Hopper, Big Smoke BMX, Bus Lane Bandit, Back Pegs. The
working title LDN Rush was clear too.

**Higgsfield.** Its help page "Who owns my generations and can I use them
commercially" (2 August 2026) says the user owns what they generate and may
use it commercially on any plan, without credit. The full terms page and
the terms of the music model behind it could not be read automatically and
are still to be checked by a person before anything is sold.

**How it was tested.** In the cloud, on 30 November: 51 of 51
simulation tests, and the full browser suite, 323 of 323 checks in 23
minutes (10 of them new for the painted street and the interface pictures,
7 for the phone's Back button). Philip's PC was asked first, as he chose
for long runs; the request was not answered within a few minutes, so it was
withdrawn and the run was done in the cloud. The page for the Claude link
was checked again under its strict content security policy. On GitHub, the
Android app built from this version passed 21 of 21 checks in an Android 14
emulator. Two older checks that wait for something to happen on the title
screen (the taxi driver's fist, the passenger's wave) were given longer to
wait, because the painted scene draws more slowly in the test browser; what
they check did not change. Nothing here has been tried on a real phone,
tablet or Xbox, and the emulator draws in software, so it says nothing
about how smooth the game is.

## 0.13.0 (29 November 2026): a leaderboard, no slow-down at the splash, marked holes

Philip said (19:37): "This game needs a leaderboard." Asked whether it should
be shared online or kept on each device, he chose "On each device for now"
(19:48). Then (19:49): "Two other changes. One, when riding past the water to
splash pedestrians, it doesn't slow you down. And two, regular puddles which
cause you to lose a life, they need to be better telegraphed or a better image
to be used for them to make them not look like ordinary in the pavement."

- **Leaderboard.** A top ten, kept on the device. A new LEADERBOARD button
  on the home screen (How to play and Settings now share the row under it)
  opens it, and the game over screen shows it beside the run's figures, with
  the run just finished picked out in gold.
- **Initials.** A run that makes the top ten asks for three initials, arcade
  style: type them on a keyboard, tap the arrows above and below each letter
  on a touch screen, or use up, down and A on a controller. They are
  remembered, so next time OK is already chosen and one press keeps them.
  The run goes on the table the moment it ends (under the last initials
  used), so it is not lost if the page is closed at that screen.
- **House scores.** The table starts with ten scores to knock off, named
  after the game's cast: BUS 50,000, CAB 35,000, VAN 25,000, SIS 18,000,
  NAN 12,000, FOX 8,000, COP 5,500, TEA 3,500, DOG 2,000 and CAT 1,000. A
  first run of a couple of hundred metres gets on at the bottom; the
  scripted rider reaches the top at about two kilometres. These numbers are
  a first guess. A run short of the table is told what score gets on.
- **Old saves.** A best score from before this version goes on the table as
  YOU. Reset progress clears the player's lines and keeps the initials.
- **How I read "it doesn't slow you down".** As a change to make: until now
  the game dropped into slow motion for 0.6 s as the water landed on the bus
  queue. That is gone. The water, the points, the shouting and a half
  second glance of the camera are as before, at full speed. (If he meant the
  opposite, that the puddle should slow the rider, it is one number:
  `CFG.busStops.slowTime`.)
- **How I read the puddles.** A puddle never costs a heart. What does are
  the three things to hop: the pothole (whose Blender model is broken tarmac
  full of water, so it looks just like a puddle), the missing manhole cover
  and the open drain. Each now has a frame of yellow and black warning
  stripes painted on the road round it and a red warning triangle with a HOP
  plate floating over it, seen from 120 m away and fading as the rider
  reaches it. Harmless puddles have neither. The sign and stripes are made
  in code and are TEMPORARY: a painted sign, or a new pothole model that
  does not look like water, can replace them.
- Tests: 51 simulation tests (8 new, the rules of the table); 306 browser
  checks (44 new for the leaderboard at desktop, phone and television sizes,
  6 for the marked holes; the bus stop checks now prove nothing slows down).
- How it was tested: the whole suite was run once on Philip's Windows PC
  (his choice for long runs): 51 of 51 simulation tests and 289 of 306
  browser checks in 29 minutes. The 17 that failed there are all checks of
  things that happen over time (knocks, shouts, waves, a held duck), and
  every section they are in passes in full on the cloud machine, on the same
  build. That points to the slow software drawing on the PC, not to the
  game, but it is a reading, not a proof. Nothing has been tried on a phone,
  a tablet or the Xbox.

## 0.12.0 (29 November 2026): the Xbox, a controller and a television

Philip said (12:50): "optimise all my games to work on the edge browser on
my xbox as well".

Nothing here has been tried on a real Xbox. It was built from what Microsoft
and players have written about the Edge browser on the console, and tested
in a desktop browser pretending to be one (an Xbox's browser name, a 1920 x
1080 page and a stand-in controller).

- **How Edge on an Xbox treats a controller.** By default the controller
  drives a mouse pointer and B means "go back a page", so a web game gets no
  controller at all. The player has to **hold the Menu button and choose
  "Use game controls"** (Edge may offer the same in a pop-up). Holding the
  View button switches full screen. The home screen and How to play now say
  so whenever the game is on an Xbox.
- **Controller play.** Any standard controller, on any device: left stick or
  D-pad left and right change lane, A or up hops (and tricks in the air), B
  or down ducks, X tricks, the right trigger or bumper pedals faster, the
  left trigger or bumper brakes, Y or Menu pauses. A push of the stick is
  one lane however long it is held.
- **Controller menus.** A white ring marks the highlighted button. The stick
  or D-pad moves it, A presses it, B goes back (closes Settings or How to
  play, resumes from pause), the right stick scrolls a long page. A held
  direction repeats. The first touch of the controller only brings the
  highlight up; using the mouse, a key or the screen again puts it away.
- **Reminders.** With a controller in use the strip at the bottom of a run
  shows the controller's buttons in their colours, the first-run hints speak
  of the stick and A and B, and How to play starts with the controller.
- **Television layout.** On an Xbox (or with `?tv`) the whole interface is
  drawn larger, by the page height over 720 (one and a half times at 1080
  lines), and kept about 3% clear of every edge, since many televisions cut
  the edges off. No touch buttons are shown unless the screen is touched.
- **Picture.** On a television the picture is never drawn with more than
  1080 lines, even when the console says the screen is 4K. Graphics start on
  High on a Series console and on Low on an Xbox One, whose browser is known
  to struggle with 3D; Settings still overrides it.
- **The Back button.** If the browser is still in its own controls and B (or
  Back) is pressed, the game no longer leaves the page: it pauses instead.
- **Never a blank page.** The game is one 14 MB file, and the whole of it
  used to sit in the page's head, so a slow machine showed a blank page
  until every byte had arrived. The page now paints "LOADING RUSH HOUR…"
  first and loads the game after it. If the game cannot start, the page
  says so and shows the error, instead of staying blank; a browser too old
  for the game is told that.
- **Keys and buttons together.** If a browser sends a controller press as
  an arrow key as well, the press counts once.
- Tests: 43 simulation tests; 254 browser checks (50 new: the Xbox page,
  the controller in menus and in a run, the television layout, the Back
  button, 4K, an Xbox One).

## 0.11.0 (28 November 2026): the angry drivers are characters, and a polished coin

Philip said (17:08): "We need character models for the angry passengers
hanging outside the car. So the guys outside the van or the taxi both need,
and also the bus driver, all need character models." On the decision card he
chose "The three you named, like the rider" (17:10). Then (17:29): "Make the
collectible coins in Blender as well. I want it to have that nice polished
look."

- **Three driver characters.** The taxi driver (flat cap, check shirt, dark
  jacket), the van driver (bald, beard, hi-vis vest over a hoodie) and the
  bus driver (peaked cap with a gold band, navy jumper, shirt and tie) are
  now generated 3D models in the rider's style, taken from the drivers on
  sheet 18. They lean out of the window from the waist up, pump one fist in
  the air, hold the door with the other hand and shake their heads at the
  rider. They appear wherever the code-made drivers did: on the home
  screen's three chasers, on oncoming traffic and on stopped vehicles.
- **Cars borrow them.** The hatchback has no driver of its own, so each car
  is driven by one of the three.
- **Home screen.** The pack is spread a little wider and the bus rides
  closer, so all three can be seen past the rider and his sister. The van is
  in the far lane, where its driver's window faces away from the camera, so
  there it is the mate in the passenger seat who leans out, on the rider's
  side. Where the rider sits has not changed.
- **How they were made.** One turnaround picture each (sheets 24 to 26,
  Higgsfield, 2 credits each) and one Meshy model each (35 credits each):
  111 credits, the amount Philip approved. Each is about 12,450 triangles
  with 24 bones and a 1024 pixel picture. The taxi driver came back with
  open hands (asking the service for an "A-pose" re-poses the hands), so
  `tools/rider3d/make_fists.py` rolls his fingers into fists on the mesh;
  the other two were made without that option and kept their drawn fists.
- **Fallback.** With Settings > 3D models Off, or in a build without the
  files, the code-made drivers are back.
- **The coin.** Rebuilt in Blender (`make_pickups.py`): a chunky gold piece
  with a rounded raised rim, a slightly domed field and the bicycle from
  sheet 07 standing out of each face in ridged relief (1,104 triangles;
  the old coin was 388). A first version had a
  star; the bicycle is what the art sheet shows.
- **The polished look.** A new script, `tools/blender/make_matcap.py`,
  photographs a polished gold ball in a small studio in Blender (Cycles): a
  soft box, two strip lights, a warm floor. The game looks each point of the
  coin up on that ball by the way it faces the camera, so the studio's
  highlights slide across the coin as it spins, at almost no cost on a
  phone. `art/renders/coin.png` is the same coin in the same studio.
- **Smaller files.** `tools/rider3d/pack_glb.py` stores a character's mesh
  as small whole numbers (glTF's standard quantisation), which halves the
  file with no visible change: the rider went from 1.55 MB to 0.79 MB and
  his sister from 1.59 MB to 0.81 MB. The page is 13.99 MB with all three
  drivers (13.68 MB at 0.10.0), inside the 16 MB limit of the Claude link.
- **New tools.** `node scripts/drivers.mjs` photographs each driver from
  four sides; `node scripts/scene.mjs coins` photographs a line of coins.

## 0.10.0 (28 November 2026): a little sister on the back of the bike

Philip said (16:06) of the home screen: "there's a character sitting on the
back of the bike as well... can we make a model for that?" (he had seen the
taxi driver leaning out behind the rider). He then chose, on decision cards:
"Passenger, detailed like the rider" (16:12), "Draw them with Higgsfield now"
(16:30, because ChatGPT had run out of pictures until 10:13 PM) and, from
three ideas, "A, little sister" (16:35).

- **The passenger.** On the home screen the rider's little sister now rides
  on the back of his BMX: standing on the back wheel pegs, holding on to the
  top of his backpack just behind his shoulders, leaning out to one side so
  her face shows past him, and waving every nine seconds. Afro puffs, yellow
  puffer jacket, purple leggings, big white trainers.
- **Home screen only.** She hops off when a run starts (in a run she would
  stand between the camera and the rider) and is back when you return to the
  menu. With Settings > 3D models Off nobody rides on the back.
- **How she was made.** Idea sheet 22 (three ideas) and sheet 23 (her
  turnaround, four views in A-pose) were drawn with Higgsfield in the rider's
  style; the turnaround went through the same image-to-3D step as the rider
  (`tools/rider3d/README.md`). Her face needed no repainting. The tick-shaped
  marks the picture model drew on her trainers were painted out before the 3D
  step, because they looked like a real brand's mark; the trainers on idea
  sheet 22 are blurred in the saved copy for the same reason.
  **Higgsfield credits spent: 38.75** (1.75 ideas, 2 turnaround, 35 model),
  all approved by Philip's choices above. Status: generated, not
  Blender-made, like the rider. Check the Higgsfield licence before selling.
- **Taxi driver's bubble.** On the home screen the kerb-lane driver's speech
  bubble now sits over his own cab, so it no longer covers the pair.
- **Not changed.** Where the rider sits (Philip said no to moving him).
- **Size.** The single-file game grew from 10.4 MB to 13.7 MB (her model is
  1.6 MB and her picture 0.9 MB, before encoding). 20,831 more triangles on
  the home screen only.
- **Tests.** 43 game tests. Browser checks: 190 (13 new: she is on the
  back, her picture loaded, feet on the pegs, standing behind him, smaller
  than him, each hand holding on, face clear of his, the wave, the rider's
  own hands and feet unchanged, gone in a run, back on the menu, gone with
  3D models off). Seen in still pictures from the emulated phone and desktop
  only; not seen moving on a real device.

## 0.9.1 (28 November 2026): the rider rides straight on the home screen

Philip said (16:05): "fix the home screen. The player's not cycling in a
straight line. It's kind of like they're to the side."

- **Home screen.** The rider no longer holds a sideways skid there. He pedals
  in a straight line down the middle of the road, both feet on the pedals,
  with the cab, the van and the bus still on his tail, and the camera sits
  almost dead ahead of him so he is seen coming straight on. (Sheet 19's
  design C shows a skid; this is Philip's correction to it.)
- **Not changed.** Where the rider sits on the bike. Philip first seemed to
  ask for him to sit further back, then said no: what he had seen was the taxi
  driver leaning out of the cab right behind the rider, which looks like a
  passenger on the back of the bike. He has asked whether a model can be made
  for that; the choice (a passenger, proper driver models, or just moving the
  taxi) is with him.
- **Tests.** 43 game tests (the title screen test now checks a straight line)
  and 177 browser checks (1 new: the camera is ahead of the rider, not to the
  side). Only the sections that touch the home screen were re-run for this
  release (43 checks on the build, and again on the artifact page); the other
  sections passed on 0.9.0 and their code is unchanged.

## 0.9.0 (28 November 2026): new title screen, animated logo, arcade buttons; soak the bus queue

Philip answered the three idea sheets (14:12): "i agree with your
recommendations", which were title screen C, logo animation 1 and button
style B. Then (14:23): "also i want to be able to run over a puddle and spalsh
pedestians waiting at a bus stop". No credits were spent.

- **New logo.** The red and yellow logo from sheets 19 to 21: slanted red
  RUSH HOUR with a yellow edge and a navy outline, yellow speed lines, a BMX
  wheel for the O, a white LONDON banner and a skyline behind. It is drawn in
  code as an SVG (`src/ui/logo.ts`) so every part can move; the letter shapes
  come from the open-source Bungee typeface (SIL Open Font License 1.1,
  `tools/art/fonts/`), turned into outlines by `tools/art/logo_paths.py`.
  Temporary: built from the sheets, not exported production artwork. The
  skyline is generic shapes, not real artwork.
- **Animated logo (storyboard 1, "skid in").** Two tyre marks are drawn
  across the screen, RUSH skids in from the left with tyre smoke, HOUR slams
  down with a flash and dust, the wheel spins up, the LONDON banner pops in, a
  glint runs across the letters, and the whole thing settles into a gentle
  bob with the wheel turning slowly. A tyre squeal, a thump and two bell
  notes go with it. It replays each time the title screen comes back, and
  stays still for anyone whose device asks for reduced motion.
- **Title screen C, "rush hour chaos".** The camera now sits low in the road
  ahead of the rider and looks back at him: he holds a skid with a foot down,
  tyre smoke off the back wheel, and a black cab, a white van and a red bus
  are right on his tail with their drivers leaning out shaking a fist and
  shouting. The logo is at the top, a coin wallet top left, your best score
  top right once there is one, and "Beat the London traffic" above the
  buttons. The chasing traffic is only on the title screen; a run starts
  without it.
- **Arcade buttons (style B).** Every button is now a chunky slanted yellow
  one with a navy outline, a shine across the top and an icon; it turns red
  while pressed, and PLAY is the big one and pulses. PEDAL, BRAKE and HOP are
  round yellow buttons with a picture each, and the pause button matches.
- **Soak the bus queue.** Every so often (first after 130 m, then at least
  150 m apart) there is a bus stop on the left-hand pavement: a shelter, three
  or four people waiting at the kerb, and a long puddle in the gutter beside
  them. Ride through that puddle in the left-hand lane and a sheet of water
  flies off the wheel over the queue. They jump, turn on you and shout (NOT
  AGAIN!, MY HAIR!, THIS IS A NEW SUIT!), time slows for half a second so you
  can see it, the camera glances their way, and it scores 60 points a person
  (times the multiplier) and counts towards the combo. A puddle never costs a
  heart. Pass in another lane, or hop the whole puddle, and they stay dry.
  The shelter is the Blender bus stop model; the stop's sign is a plain red
  disc, not a real transport symbol.
- **Water you can see.** Splashes now throw solid pale-blue drops as well as
  sparkle, so they show up against a light pavement; ordinary puddles get a
  few too.
- **Tests.** 43 game tests (5 new: stops appear on the street with their
  puddle and queue; soaking once, for points; the jump and the shouting; the
  other lane or a hop leaves them dry; the title screen skid and the three
  chasers) and 176 browser checks (25 new: the logo and its entrance, the
  title scene, the arcade buttons, the bus stop from shelter to slow motion),
  also on the artifact page under its content security policy. New tools:
  `node scripts/title.mjs [width] [height]` photographs the title screen and
  six frozen frames of the logo's entrance, and `HOLD=n` on `scripts/scene.mjs`
  stops the picture n frames after a moment so short-lived water and pop-ups
  can be photographed (scenes `busStop`, `soak0`, `soak`, `soak2`).
- **Installable web version (added the same afternoon).** Philip asked
  (15:37): "push rush hour to github". `node scripts/pages.mjs` makes a
  GitHub Pages build with a home-screen icon (drawn in code, temporary), a
  manifest and a service worker so the game opens full screen and works
  offline; `node scripts/pages-check.mjs` checks it (9 checks, including a
  restart with the network off). Not yet tried on a real iPad or phone.
- **Honest limits.** All of it has been seen in still screenshots and as
  numbers, not in motion at full frame rate, and not on a real device. The new
  sounds (logo sting, the soaking) have not been heard by anyone. Whether the
  half second of slow motion feels good or gets in the way is a guess. In the
  screenshots the points pop-up can sit on top of the queue's speech bubbles.
  The puddle is 9 m long, so hopping it clean needs a hop from its near edge
  at about 30 mph or more.

## 0.8.0 (28 November 2026): a button to pedal faster; title screen ideas

Philip asked (14:01): "i also want a button to peddle faster", and just before
it (13:59): "i want a better title screen an animated logo and different
buttons create some ideas in chatgpt for me". No credits were spent.

- **Pedal faster.** A new held control: the round PEDAL button on touch
  screens (above BRAKE, bottom left) and F on a keyboard (it can be changed in
  Settings like the others). While it is held the bike rides 30% faster than
  the street's own pace and picks up speed more than twice as quickly; the
  rider gets out of the saddle, the cranks spin faster and the bike rocks from
  side to side under him. Distance is worth half as many points again while
  pedalling hard. Letting go eases the speed back (7 m/s2, not the brakes).
  The brake wins if both are held, and it adds nothing on top of a Rush, which
  is faster still. There is no stamina limit yet: the cost is that everything
  arrives sooner. Top speed with the pedals at the end of the speed curve is
  44 m/s.
- **Ideas from ChatGPT (not built yet).** Three new sheets in `art/sheets/`,
  made in Philip's chat: 19 title screens (four designs, A to D), 20 animated
  logo storyboards (three, numbered 1 to 3) and 21 button styles (four sets,
  A to D, each with PLAY, HOW TO PLAY, SETTINGS, RIDE AGAIN, PEDAL, BRAKE, HOP
  and pause). All three use a new red and yellow logo with a BMX wheel for the
  O and a LONDON banner. Claude's suggestion was title C, logo 1, buttons B;
  the choice is Philip's and nothing in the game's menus has changed yet.
- **Key strip.** The reminder strip of keys on desktop now wraps on a narrow
  window instead of running off the side (it gained a seventh entry).
- **Tests.** 38 game tests (3 new: the sprint and easing back, the extra
  points and the brake winning, nothing on top of a Rush) and 151 browser
  checks (9 new: F on the keyboard, the PEDAL button by touch), also on the
  artifact page under its content security policy.
- **Honest limits.** Seen in one still screenshot and as numbers only. Whether
  30% is the right amount, whether it should cost stamina, and whether PEDAL
  sits well under the left thumb on a real phone are untested.

## 0.7.0 (28 November 2026): smaller, angrier people; skids and flips

Philip asked: "i want the npcs to be a bit smaller, i want them to shout
angrily at the player, and i also want some more animations for the player
like skidding, doing a flip or a trick when jumping of a ramp, and skidding
when landing or losing every life". No credits were spent.

- **Smaller people.** Every pedestrian is a fifth smaller: they now stand
  1.8 to 2.5 m (they were 2.3 to 3.1 m; the rider is 1.64 m). The drivers
  leaning out of the windows are about a sixth smaller too.
- **Angry people.** Once someone on a crossing starts shouting they turn to
  face the bike and keep turning as it goes by, lean at it, throw both arms
  up (the free fist shakes, the other waves the briefcase, bags or ladle),
  stamp and jump up and down, with a throbbing red temper mark by the head.
  The bubbles are bigger, shake harder and say angrier things (OI! YOU!, ARE
  YOU BLIND?!, MANIAC!, GET OFF THE ROAD!, YOU LITTLE...!, I'LL HAVE YOU!, and
  comic swearing symbols). They start half a second earlier (2.4 s away), and
  each voice now barks three times, overlapping the others. Holding the brake
  through a crossing still keeps them quiet and earns Gave way.
- **Brake skid.** Holding the brake locks the back wheel: the bike swings
  sideways about its front wheel, tips into the slide, and the rider puts his
  inside foot down. Each skid goes the opposite way to the last.
- **Landing skid.** After every landing the back end steps out and wags back
  into line, further after a ramp than after a hop.
- **Ramp tricks.** Riding off a ramp now starts a trick by itself, a
  different one each time: a backflip (300), a superman with both legs thrown
  out wide behind (200), then a front flip (350). They take about 0.75 s, a
  ramp gives about a second of air, and ducking to drop fast hurries the trick
  round, so they always land. There is still time for one trick of your own
  after it.
- **Last life.** The final knock is no longer a topple: the bike goes down
  broadside and slides to a stop on its side, throwing sparks.
- **Smoke, marks and sound.** Any skid puffs smoke off the back tyre, lays a
  dark line on the road and squeals (a new looping sound whose pitch follows
  the speed). A flip has a rising swish.
- **Tests.** 35 game tests (5 new: each ramp trick lands, a ducked flip still
  lands, the brake skid and its foot, the landing skid, the last-life slide)
  and 142 browser checks (23 new), also on the artifact page under its
  content security policy.
- **Honest limits.** All of it is posed by code, not animated by hand, and
  has only been seen in still screenshots at ten frames a second: how the
  skids and flips feel in motion needs Philip's eyes. Nobody has heard the
  squeal or the new shouting. The tyre marks are mostly hidden behind the
  bike from the chase camera. The rider keeps hold of the bars and stays on
  the bike in the last-life slide; he does not tumble off.

## 0.6.0 (28 November 2026): ChatGPT art sheets, Blender models

Philip asked: "create all the assets in chat gpt and use blender to render 3D
assets and put them in the game including all the people cars and trees".
No Higgsfield credits were spent.

- **Art sheets from ChatGPT.** Thirteen sheets were made in Philip's chat
  "Endless Runner Games" and saved in `art/sheets/`: bus (04), taxi (05), van
  and hatchback (06), obstacles (07), BMX and power-ups (02), shopfronts (10),
  street furniture and trees (11), bridge, arches and lock (12), pedestrians
  (13), skyline (17), angry drivers and shout bubbles (18), road surfaces (09)
  and logo with app icon (15). They are screenshots of the pictures as shown
  in his browser (about 1374 x 687), not the full-size files.
- **Modelled in Blender, by script.** Sixteen GLB files built with Blender
  5.3 running as a Python module (`tools/blender/make_*.py`, `.blend` files
  in `assets/blender/`, renders in `art/renders/`): the double-decker, black
  taxi, delivery van and hatchback; eight pedestrians (commuter, shopper,
  tourist, jogger, granny, builder, student, chef); three trees and eleven
  pieces of street furniture (lamp, phone box, pillar box, bollard, bin,
  bench, bus stop, bike rack, traffic light, belisha pole, planter); twelve
  obstacles (cone, barrier, branch, crates, drain, manhole, pothole,
  scaffold, skip, roadworks, market stall, ramp); the coin and four power-up
  tokens; and the BMX in four moving parts.
- **In the game.** All of them replace the code-made versions. The game bakes
  each model's flat colours into one mesh (`AssetManager.baked`), so draw
  calls did not rise. Pedestrians still walk, leap and shake a fist, drivers
  still lean out of the new windows, wheels, cranks and bars still turn, cars
  and vans still come in three colours. A traffic light is a new street
  piece. Coins now spin all the way round and carry a bicycle, as on the
  sheet; power-ups are solid tokens: orange rocket (Rush), blue magnet,
  green helmet (Shield), purple x2.
- **Fallback.** Settings > 3D models > Off (or `?nomodels`) brings back every
  code-made version, mid-run if need be, and so does any file that fails to
  load.
- **Not used yet.** The shopfront, bridge, skyline, road, drivers and logo
  sheets are saved but not in the game: buildings, bridge, sky, road, the
  drivers themselves, shout bubbles and logo are still code-made.
- **Removed.** The 0.1.0 blockout traffic cone (GLB, `.blend` and script); the
  cone now comes from the obstacle kit.
- **Size.** The single-file build grew from 6.6 MB to 10.4 MB.
- **Tests.** 30 game tests and 119 browser checks (13 new, for the models:
  every object the game asks for exists, models are on the road, switching
  them off and on mid-run), also on the artifact page under its content
  security policy.
- **Honest limits.** The models are scripted, chunky approximations of the
  sheets, not hand-sculpted copies, and Philip has not approved any of them.
  They have no textures, so faces and lettering are modelled shapes. A frame
  now has 140,000 to 190,000 triangles (30,000 to 80,000 before), over the
  150,000 target in busy scenes, and **the frame rate has not been measured
  on any real device**. Several obstacles stand taller than their collision
  boxes. Sheet 02's tokens differ from the old icons (Shield is now a green
  helmet, Magnet is blue); the HUD icons were not changed to match.

## 0.5.0 (28 November 2026): music

Philip asked for Higgsfield to generate the background music. **17.44 credits
were spent** on one track (ElevenLabs Music v2.5 through Higgsfield).

- **The track.** `assets/audio/ldn_music_camden_theme.mp3`: two minutes,
  instrumental, bright UK garage and ska arcade style. The prompt is in
  ASSET_MANIFEST.md. Measured, not listened to: exactly 140 beats a minute, at
  full level from the first beat to the last, no fade, a cymbal crash every
  eight bars.
- **Looping.** It repeats after 64 bars (109.7 seconds), counted from the
  first beat, which the game finds in the decoded sound because browsers
  disagree about the silence at the start of an MP3. The join was checked by
  cutting it out and measuring it: no jump in the waveform, and what follows
  the join matches what follows the start.
- **In the game.** Quiet on the menus (after the first touch, as browsers
  require), full level in a run, 6% faster during a Rush. Pausing stops it
  with everything else.
- **Settings.** Music is now On, Quiet or Off.
- **Fallback.** The old synthesised beat plays only until the track has
  decoded, or if it cannot be.
- **Size.** The single-file build grew from 4.1 MB to 6.6 MB.
- **Tests.** 30 game tests and 106 browser checks (10 new, for the music),
  also on the artifact page under its content security policy.
- **Honest limits.** Nobody has heard it in the game. Its level against the
  sound effects is a guess. One track serves the menu, the run and the Rush.

## 0.4.0 (28 November 2026): a real 3D rider, generated from the character sheet

Philip approved spending Higgsfield credits to turn the ChatGPT character
sheet into a 3D model ("Yes, generate him from the sheet"). **35 credits were
spent** (one generation; 1,756 left). How it was done, and how to redo it, is
in `tools/rider3d/README.md`.

- **The model.** The four turnaround figures were cut from the design board
  and given to Higgsfield's Meshy "Multi-Image to 3D" (textured, rigged,
  A-pose). It returned a 20,768 triangle character with a 24 bone skeleton and
  one 2048 texture. Hoodie, hood, cargo trousers with pockets and rolled
  cuffs, trainers, wristbands, backpack, cap and proportions all follow the
  sheet.
- **Repainted, free.** Each figure on the sheet is only about 80 pixels wide,
  so three small things came out wrong and were painted again on the texture
  (`tools/rider3d/paint.py`): the face (it was frowning with small red eyes;
  now big dark eyes, thick arched brows and a closed lopsided smile), the cap
  (the front was orange with a smudge; now red with an oval badge) and the
  backpack (the flag was red and green blocks; now navy with the Union flag).
- **Riding.** `src/render/RiderModel.ts` poses the skeleton every frame with
  two-bone IK: feet on the pedals, hands draped over the grips, spine leaning
  forward, head level. Ducking, standing for jumps, tailwhips, steering, the
  crash and the start-screen look at the camera all work as before, because
  the model is driven by the same numbers as the old rider.
- **Start screen.** The camera sits closer so that he fills more of it.
- **HUD.** The portrait in the corner is now his face.
- **Settings.** "Blender models" is now "3D models"; Off brings back the
  code-made rider, which is also the fallback if the model fails to load.
- **Size.** The single-file build grew from 0.8 MB to 4.1 MB (the model is
  1.5 MB and its texture 0.9 MB before encoding).
- **Tools.** `scripts/modelview.mjs` photographs any GLB from several sides;
  `scripts/menushot.mjs` photographs the start screen; `scripts/rider.mjs`
  gained `MODELS=0` and `POSE=crouch|stand|tuck|crash`.
- **Tests.** 30 game tests (5 new, for the posing maths) and 96 browser checks
  (the model loads with its texture, hands and feet are on their targets, the
  head turns, and Settings can switch back to the old rider, which still
  blinks).

Still true, and said plainly: the bike, street, vehicles and pedestrians are
temporary code-made art. The rider is a generated model, not a Blender one.
His hair is spikier at the front than the sheet's curls, he has one
expression, he does not blink, and his fingers do not close round the grips.
Nothing has been run on a real phone or tablet, where a 20,000 triangle
skinned model is the thing to watch. No sound has been heard.

## 0.3.1 (28 November 2026): the rider, redone from the character sheet

Philip was not happy with the 0.3.0 rider: "the hair is not done properly and
the face doesn't look right. Refer back to the ChatGPT images and be more
detailed." The head was rebuilt from scratch against the character sheet
(`art/reference/ldnrush_concept_04_design_board.jpg`).

- **What 0.3.0 had wrong.** The cap was on backwards; on the sheet it faces
  forwards with the peak tipped up. The hair was a row of beads; on the sheet
  it is loose black curls. The face was a pile of separate balls with a wide
  open grin; on the sheet it is round and smooth with a closed, lopsided smile.
- **Face.** One smooth skin surface shaped with cheeks, chin, brow and eye
  sockets, with painted light and a little blush. Big dark eyes with brown
  irises, two glints and a fine lash line; thick, softly arched eyebrows; a
  small button nose; a closed lopsided smile; ears.
- **Hair.** About a hundred tapered, hooked curls in three shades of black
  and dark brown: a fringe spilling out under the peak and swept to one side,
  curls in front of the ears, and four rows round the sides and back down to
  the nape.
- **Cap.** Faces forwards, pushed back and slightly askew: tall crown with six
  seams, eyelets and a button, a rounded peak that is dark underneath, an oval
  badge on the front, and the opening with its strap and buckle at the back,
  which is what the chase camera sees.
- **Clothes.** A bigger soft grey hood round the neck, longer drawstrings with
  toggles, white cuffs, black wristbands, a longer white T-shirt hem and
  rolled trouser cuffs, all as on the sheet.
- Lighter, warmer skin tone to match the art. Head a little larger again.
- The rider and bike are now about 27,000 triangles (15,000 in 0.3.0).
- Tested: 25 simulation tests and 91 browser checks pass. Looked at from five
  sides beside the sheet (`node scripts/rider.mjs`).
- Still a temporary model made in code. He has one expression.

## 0.3.0 (28 November 2026): a face, and people on the crossings

Philip's second round of feedback: the rider had no face on the start screen
and should be more artistic with distinct features; and there should be
pedestrians walking onto the zebra crossings who get out of the way and shout
at the rider in a speech bubble.

**The rider**
- A proper face: large eyes with lids, brown irises and a glint, thick
  eyebrows (one cocked), a nose, a wide grin with teeth, ears, cheeks and a
  chin. He blinks.
- Short twists all round under the cap and a fringe across the forehead; the
  red cap has a button and a curved brim over the neck.
- Soft shapes in place of boxes: rounded hoodie with a ribbed hem, front
  pocket, drawstrings and a grey hood collar; tapered arms and legs with
  rounded joints, cargo pockets and gathered cuffs; shaped red and white
  trainers; fists with knuckles on the grips; a rucksack with rounded ends,
  zip, side pockets, buckles and a grab handle.
- On the start screen the camera is closer and he turns his head to look at
  it. The head is a little larger than life so the face reads on a phone.
- Still a temporary model made in code; the Blender character replaces it.

**Pedestrians**
- Two to four people wait at every zebra crossing and step out as the bike
  approaches. The first one off each pavement walks into the rider's lane and
  stops there.
- At the last moment everyone in the road leaps to a spot between the lanes
  (or back to the kerb), arms in the air, then turns on the rider, shakes a
  fist and shouts in a comic bubble: "OI!", "WATCH IT!", "MIND OUT!",
  "IT'S A ZEBRA!", "SLOW DOWN!", "USE YOUR BELL!", "HOOLIGAN!",
  "WELL I NEVER!", "CHEEKY!", "MY SHOPPING!". Nobody in a group shares a line.
- Eight characters: commuter, shopper, tourist, jogger, granny, builder,
  student and chef, each carrying something.
- They can never be hit and never cost a heart. They also keep out from under
  oncoming traffic.
- Hold the brake through a busy crossing and nobody shouts; the rider gets a
  "Gave way" bonus (40 points times the multiplier, and it builds the combo).
- A burst of shouting voices (synthesised, unheard like every other sound).

**Tested**
- 25 simulation tests (4 new) and 91 browser checks (10 new), all passing.
  The scripted rider still completes 6 km on eight streets without a knock.

**Known limitations**
- Still not played on a real device.
- A rider who changes lane in the last quarter of a second can pass through
  the edge of someone who has just jumped to a lane line. Nothing happens; it
  is a visual overlap only (seen once in about ninety crossings).
- Pedestrians are larger than life (1.25 to 1.55 times) so they read at speed.
- People only appear at zebra crossings, about one every 450 m.

## 0.2.0 (28 November 2026): Rush Hour

Philip's first feedback: more of a rush, more speed, power-ups, and angry car
drivers waving their fists. And a new name.

**Name**
- The game is now **Rush Hour** (was LDN Rush): page title, logo, menus,
  documents and art prompts. The folder name, the save key and the `LDN_`
  asset prefix are unchanged, so existing saves carry over.

**Speed**
- Faster from the first second: 14 m/s (31 mph) rising towards 34 m/s (76 mph),
  was 12.5 to 30. Rows of obstacles are spaced by time, so there is the same
  time to react.
- Speedometer in mph next to the distance. Top speed on the game-over screen.
- Speed lines that thicken with pace, a wider view (up to 14 degrees), a camera
  that drops towards the road and trembles at speed, darkened screen edges.
- A whoosh when a vehicle or anything solid passes close by.
- A driving beat (kick, snare, hat, bass, a lead line at speed) whose tempo
  follows the bike. Settings has a separate Music switch.
- Settings > Speed effects turns off the speed lines, camera tremble and
  flickering screen edges for a calmer picture.

**Power-ups**
- Rush: 4.5 s at 1.42 times the speed, smashing through obstacles and traffic
  for points. Magnet: pulls in coins for 10 s. Shield: takes one knock.
  x2: double score for 12 s.
- Pickups float in a beam of light in a safe lane every 240 to 400 m; the first
  of each run is always a Rush. Timer chips in the HUD. How to play explains them.

**Angry drivers**
- Oncoming drivers lean out of the window, shake a fist and shout in a comic
  bubble, with two blasts of the horn. Most stopped cars, taxis, vans and buses
  at the kerb do the same as you squeeze past.
- Oncoming traffic now starts at 260 m (was 330 m).

**Tested**
- 21 simulation tests (7 new: each power-up, pickup placement, the drivers) and
  81 browser checks (20 new), all passing. The scripted rider still completes
  6 km on eight streets without a knock at the new speeds.

**Known limitations**
- Still not played on a real device. None of the sounds, and none of the beat,
  has been heard by anyone: volumes and the tune are guesses.
- Drivers, power-up icons and shout bubbles are temporary art made in code.
- The driver animation is a simple code-driven shake, not a rigged character.

## 0.1.0 (28 November 2026): first playable prototype

First build. Phase 1 of the roadmap, with some of Phase 2 brought forward so
the architecture would not need reworking.

**Game**
- Three-lane BMX riding with automatic forward movement that speeds up from
  12.5 to 30 m/s over the first 1,500 m.
- Bunny hop, duck, fast drop, brake, ramp launches.
- Three air tricks (barspin, tailwhip, 360 spin), combo and a multiplier up
  to x5. Clean hops and close calls with traffic score too.
- 18 obstacle kinds in four difficulty tiers, generated in rows that always
  leave a safe route.
- Oncoming buses, taxis, vans and cars in the right-hand lane, with a warning
  and a horn.
- Coins along the safe lines; three hearts; game over and instant restart.
- Scores, distance, coins and settings saved on the device.

**Street**
- Procedural Camden test street in 40 m pieces with gentle bends, five street
  styles, a railway bridge and a zebra crossing with flashing Belisha beacons.
- Wet road with sky reflections, puddles, autumn trees and drifting leaves,
  London skyline in the distance.

**Controls and interface**
- Swipes, on-screen BRAKE and HOP/TRICK buttons, and keyboard.
- Every key can be changed. Swipe length can be changed.
- HUD laid out after the concept board. Main menu, how to play, settings,
  pause, game over. First-run hints for the three basic moves.
- Portrait first; landscape, tablet and desktop layouts.

**Technology**
- Three.js, TypeScript, Vite; single self-contained HTML file.
- Simulation separated from rendering and tested headless.
- Asset manager that loads Blender GLB files and falls back to code
  placeholders. First Blender asset: traffic cone, built by script.
- Automatic render-resolution scaling; three graphics levels.

**Tested**
- 14 simulation tests, 61 browser checks (desktop and emulated phone), and the
  published page under its content security policy.

**Known limitations**
- Not yet played on a real phone, tablet or desktop GPU. Frame rates unknown.
- Sounds are synthesised placeholders and have not been listened to.
- All art except the cone is temporary and built in code.
- No pedestrians, junctions, same-direction traffic, power-ups or unlock
  screens.
