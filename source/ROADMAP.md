# Rush Hour: roadmap

Status as of version 0.14.1 (30 November 2026). The game was renamed Rush Hour
in version 0.2.0.
Done = built and covered by a test. Part = built in a simple form. Not started
= nothing in the game.

## Phase 1: playable prototype (complete)

| Item | Status |
| --- | --- |
| Three-lane movement | Done |
| Placeholder cyclist and bicycle | Done |
| Automatic forward movement | Done |
| Chase camera | Done |
| Jumping | Done (plus ducking, braking, ramps) |
| Basic obstacles | Done (18 kinds) |
| Coin collection | Done |
| Progressive speed | Done |
| Collision detection | Done |
| Score tracking | Done (plus combo, multiplier, saved bests) |
| Game-over and restart | Done |
| Mobile and desktop controls | Done in emulation. **Not yet tried on a real phone or tablet** |

## Phase 2: dynamic London streets (started early)

| Item | Status |
| --- | --- |
| Procedural road segments | Done (40 m pieces, five street styles) |
| Road bends | Done (gentle bends). Sharp corners not started |
| Junctions (T-junctions, crossroads) | Not started |
| Oncoming traffic | Part: bus, taxi, van and car in the right-hand lane, with warnings. Drivers lean out and shake a fist (0.2.0); since 0.11.0 they are character models (taxi, van and bus drivers; cars borrow them) |
| Traffic going the same way, turning, stopping, changing lane | Not started |
| Other cyclists | Not started |
| Zebra crossings | Done: drawn, with flashing beacons, kept clear of obstacles, with people crossing (0.3.0) |
| Moving pedestrians | Part (0.3.0): two to four people at each zebra crossing step out, leap clear and shout; braking earns a bonus. None elsewhere, and vehicles do not stop for them |
| Improved obstacle generation | Part: row patterns in four tiers with fairness rules |
| Underpasses, housing estates | Not started |

## Phase 3: visual production

| Item | Status |
| --- | --- |
| Blender character and bicycle | Part: the rider is a 3D model generated from the character sheet (0.4.0, not Blender-made), with a skeleton, posed by code. The BMX is a Blender model in four moving parts (0.6.0) |
| Character animations | Part: the 3D rider is posed by IK for every move, including (0.7.0) brake skids with a foot down, landing skids, flips, the superman and the last-life slide; no authored clips yet |
| Replace placeholder vehicles | Done in a first pass (0.6.0): bus, taxi, van and hatchback are Blender models built by script from ChatGPT sheets. Not yet approved; wheels do not turn |
| Replace placeholder people, street furniture and obstacles | Done in a first pass (0.6.0): eight pedestrians, three trees, eleven pieces of street furniture, twelve obstacles, coin and four power-up tokens. Drivers are still code-made |
| Modular London architecture | Part (0.14.0): the painted sheets for the shopfronts, the arches, the bridge, the road and the skyline are on the street, on flat fronts built in code. Modelled buildings are not started; terraces have no sheet |
| Lighting, reflections, shadows, effects | Part: sun, sky reflections on wet road, shadows on High, leaves, splashes |
| Match the approved concept artwork | Part: layout, palette, HUD and street dressing follow it; models do not |
| Asset pipeline | Done: ChatGPT sheet to Blender script to GLB to game, used for sixteen files (0.6.0) |

## Phase 4: expanded gameplay

| Item | Status |
| --- | --- |
| Bicycle tricks | Part: barspin, tailwhip, 360 spin; automatic backflip, superman and front flip off ramps (0.7.0). Wheelie, manual and 180 not started |
| Combo system | Done |
| Power-ups | Done in 0.2.0, brought forward at Philip's request: Rush, Magnet, Shield, x2. Slow motion not started |
| District progression | **Part, 0.15.0**: four districts in one ride (Camden, The City, South Bank, Soho), a tunnel between each, each unlocked by reaching it, a "Start in" button on the home screen. Three more approved for the second batch: Notting Hill carnival, Westminster and the royal parks, Docklands. Most of the new districts' art is temporary |
| Character customisation | Not started |
| Bicycle garage | Not started |
| Challenges and unlocks | Not started |

## Phase 5: production polish

| Item | Status |
| --- | --- |
| Mobile optimisation | Part: pooling, instancing, merged street meshes, automatic resolution. Not measured on devices |
| Audio integration | Part (0.5.0): a generated music track that loops. Sound effects are still synthesised placeholders |
| Final UI | Placeholder UI in the concept's layout |
| Performance testing | Not started on real devices |
| Bug fixing | Ongoing |
| Deployment | Claude artifact and GitHub Pages published |
| Xbox (Edge browser), controller, television | Part (0.12.0): controller play and menus, television layout, loading message. Not tried on a real console |

## Done in 0.15.0: "Three more stages, joined into one ride"

Philip asked for three more stages, then approved all six ideas in two
batches. Batch one: the district system (one endless ride, a tunnel about
every kilometre, the pictures repainted in the dark of the tunnel, districts
unlocked by reaching them) and The City at 8:59 AM, South Bank to Tower
Bridge at sunset, and Soho and Chinatown at night, each with its own people,
obstacles and set piece. Two of nine art sheets are in; the rest is
temporary. Batch two waits for him to play this one.

## Done in 0.14.0: "Temporary art replaced; an Android test build"

Philip asked for the art still marked temporary to be replaced, for an
Android test build, and for other names. The painted sheets are on the
street and Blender renders are in the interface; what is left temporary is
the sound effects and the logo, which waits for a name. GitHub builds a test
APK on every change and checks it in an emulator. Seven name ideas were
given; none is chosen.

## Done in 0.13.0: "Leaderboard; no slow-down at the splash; marked holes"

Philip asked for a leaderboard, for the bus stop splash not to slow the rider
down, and for the things that cost a life not to look like ordinary puddles.
A top ten with initials is kept on each device (his choice over an online
table, for now) and starts with ten house scores. The slow motion at the
splash is gone. Potholes, missing manhole covers and open drains have warning
stripes round them and a HOP warning sign above.

## Done in 0.12.0: "The Xbox, a controller and a television"

Philip asked for his games to work in the Edge browser on his Xbox. Rush
Hour can now be played and its menus worked with a controller, draws a
larger interface clear of a television's edges, never draws more than 1080
lines there, starts on Low graphics on an Xbox One, turns the browser's Back
into a pause, and shows a loading message (and any start-up error) instead
of a blank page. Tested with a stand-in controller in a desktop browser,
not on a console.

## Done in 0.11.0: "Driver characters; a polished coin"

Philip asked for character models for the angry people hanging out of the
taxi, the van and the bus, and for the coins to be made in Blender with a
polished look. The three drivers are generated models in the rider's style
(111 Higgsfield credits, as approved), posed by code at their windows; the
coin is a new Blender model drawn with a polished-gold finish rendered in
Blender. Character files are stored smaller, so the page still fits the
Claude link.

## Done in 0.10.0: "A little sister on the back"

The rider's little sister rides on the back pegs on the home screen (a
generated model, 38.75 credits).

## Done in 0.9.0: "Title screen, animated logo, arcade buttons; soak the bus queue"

Philip's picks from the idea sheets, built in code: title screen C (the rider
skidding through rush hour with a cab, a van and a bus on his tail), logo
animation 1 (skid in) with the new red and yellow wheel-O logo, and arcade
button style B everywhere. Bus stops with a queue and a long puddle in the
gutter: ride through it to soak them for points. Next: his verdict on how it
all moves; production artwork for the logo and buttons if he wants it.

## Done in 0.8.0: "Pedal faster; title screen ideas"

A held pedal button (PEDAL on touch, F on a keyboard) that rides 30% faster
for extra points. Three ChatGPT idea sheets for a new title screen, an
animated logo and new buttons (19, 20, 21). He picked C, 1 and B (0.9.0).

## Done in 0.7.0: "Smaller, angrier people; skids and flips"

Philip asked for smaller NPCs that shout angrily, and more rider animation:
skidding, a flip or trick off a ramp, and a skid on landing and when the last
life goes (28 November 2026). All built, by code, with no credits spent.

## Done in 0.6.0: "ChatGPT sheets, Blender models"

Philip asked for all the assets to be made in ChatGPT, built in Blender and
put in the game, "including all the people cars and trees" (28 November
2026). Built: thirteen art sheets, sixteen GLB files (vehicles, pedestrians,
trees, street furniture, obstacles, coin, tokens, BMX), all in the game with
the code-made versions kept as the fallback. No credits spent. Waiting for
his verdict and a frame-rate check on his devices.

## Done in 0.5.0: "Music"

Philip asked for Higgsfield to generate the background music (28 November
2026). Built: one two-minute instrumental track (17.44 credits), looped on a
bar line, quiet on the menus, full in a run and a little faster in a Rush,
with Music On, Quiet or Off in Settings.

## Done in 0.4.0: "A real rider"

Philip's go-ahead (28 November 2026) to spend Higgsfield credits on a 3D model
generated from the character sheet. Built: the model (35 credits), its face,
cap and backpack flag repainted to match the sheet, IK posing so that he rides,
ducks, jumps and looks round exactly as the placeholder did, his face in the
HUD, and a closer start-screen camera.

## Done in 0.3.1: "The rider from the sheet"

Philip's third feedback (28 November 2026): the hair was not done properly and
the face did not look right; go back to the ChatGPT images and add detail.
Built: a new head made against the character sheet (the cap now faces forwards
with its peak tipped up, about a hundred loose black curls, one smooth face
with big dark eyes, thick brows and a lopsided closed smile), a bigger grey
hood, white cuffs, wristbands and rolled trouser cuffs. Still temporary art
made in code.

## Done in 0.3.0: "A face and a crowd"

Philip's second feedback (28 November 2026): the rider had no face and should
be more artistic, and pedestrians should walk onto the zebra crossings, get
out of the way and shout in speech bubbles. Built: a new head with a full
face, hair and cap, rounded clothes and limbs, a closer start-screen camera,
and eight kinds of pedestrian at every crossing.

## Done in 0.2.0: "More rush"

Philip's first feedback (28 November 2026): it needed to feel like more of a
rush, with more speed, power-ups, and angry drivers waving their fists. Built:
higher speeds and a speedometer, speed lines, a wider and lower camera, whooshes,
a driving beat, four power-ups, angry drivers in oncoming and stopped traffic,
and the new name.

## Proposed next milestone (0.4): "Streets that move"

1. Device pass: play on the iPad, the Samsung phone and the Windows PC, fix
   what that finds, record real frame rates.
2. Vehicles that stop for people on a crossing; pedestrians on the pavements.
3. Traffic going the same way and parked-car doors.
4. Sharp corners and a T-junction piece.
5. Done in 0.6.0: Blender BMX, vehicles, people, street furniture and
   obstacles. Next for the art: buildings and shopfronts from sheet 10, the
   Camden bridge from sheet 12, the skyline from sheet 17, drivers from
   sheet 18, the logo from sheet 15.
6. Wheelie and manual.
