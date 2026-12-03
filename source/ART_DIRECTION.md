# Rush Hour: art direction

The approved concept artwork is the benchmark. Four images from Philip's
ChatGPT chat "Endless Runner Games" are saved in `art/reference/`:

| File | What it is |
| --- | --- |
| `ldnrush_concept_03_zebra_crossing_master.jpg` | **Master image.** Rider from behind approaching a zebra crossing, bus and taxi oncoming, full HUD |
| `ldnrush_concept_04_design_board.jpg` | Design board: HUD, Camden bridge, character turnaround, bike variants, environment and obstacle examples |
| `ldnrush_concept_02_cycling_camera.jpg` | The chase-camera view on the bike |
| `ldnrush_concept_01_early_on_foot_versions.jpg` | Early on-foot versions, kept for the street dressing only |

## The look in one paragraph

A bright autumn afternoon just after rain. Stylised, slightly chunky 3D with
clean shapes, saturated colour and a soft warm sun. Wet dark tarmac with large
puddles reflecting a blue sky. Red is the signature colour: the rider, the
bus, the phone box, the double red lines, the logo.

## What the concept art establishes

**Road.** Dark blue-grey wet asphalt, bold white dashed lane lines, **double
red lines** along both kerbs (not yellow), granite kerbs, beige paving slabs.
Zebra crossing with zig-zag approach lines, give-way dashes, tactile paving and
Belisha beacons (amber globe, black and white banded pole).

**Street dressing.** Red K6 phone box, red pillar box, black lamp posts with
Union flags, black bollards with gold bands, black bins with a gold band, black
railings, benches, flower planters, bus stop, red-and-white and blue-and-white
striped awnings, hand-painted shop signs, yellow and orange autumn trees,
star-shaped fallen leaves in the air and on the road.

**Vehicles.** Red double-decker (route 24), black cab with a lit amber sign,
white delivery van, simple cars.

**Obstacles.** Red-and-white striped barrier on wooden legs, orange cones with
white bands, wooden ramp with white chevrons, open drain grate, round manhole
cover, yellow skip.

**Skyline.** The clock tower, the Parliament roofline and the wheel, hazed and
far away, at the end of the street.

**Rider.** Seen from behind most of the time: red cap worn forwards, dark curls, red
hoodie with grey hood, navy backpack with the Union flag, olive cargo trousers
rolled above white socks, red and white trainers, red BMX with pegs.

**HUD.** Round portrait with a white ring, three red hearts, a green segmented
bar, a navy coin pill with a gold star coin, a round pause button, an orange
multiplier pill. Chunky italic numerals, white outlines, soft drop shadows.

## Target palette (approximate; the placeholder textures are close to these)

| Use | Colour |
| --- | --- |
| Signature red | `#e4002b` |
| Navy (UI panels, backpack) | `#12203f` |
| Coin gold | `#ffc526` |
| Combo green | `#49d86a` |
| Wet tarmac | `#2d333c` to `#3a424d` |
| Paving | `#cfc4ad` |
| London stock brick | `#b9925a` (yellow), `#9c4a36` (red) |
| Autumn leaves | `#f2a51e`, `#e8862a`, `#d9541e`, `#f2c12e` |
| Sky | `#5ea9e6` at the top to `#d3e6f1` at the horizon |

## Camera

Raised and directly behind the rider, looking slightly down the road. Rider in
the lower third, horizon a little above one third from the top, so the next
150 m of road is readable. Follows lane changes at 62% so the rider moves
within the frame. Field of view opens by up to 14 degrees with speed and a
further 9 in a Rush, and the camera sinks 0.3 m towards the road. No roll.
A fine tremble at speed and short jolts on knocks; if either proves
uncomfortable on a real device, they are the first things to turn down.

## Speed, power-ups and drivers (0.2.0)

- **Speed lines** are thin white streaks around the edges of the view, never
  across the middle of the road. They turn orange in a Rush.
- **Power-up colours:** Rush orange `#ff7a1a`, Magnet red `#e4002b`, Shield
  blue `#39b8ff`, x2 purple `#b46bff`. Each pickup is a round badge in a tall
  beam of its colour so it reads from far up the road.
- **Angry drivers** are comic, never threatening: big head, furious eyebrows,
  shouting mouth, one fist pumping out of the window, a spiky white shout
  bubble with red italic capitals. Larger than life (1.25 to 1.5 times since
  0.7.0; it was 1.45 to 1.8) so the joke reads at speed on a phone. No swearing beyond comic symbols.

- **People on the crossings** (0.7.0) are 1.8 to 2.5 m tall beside a 1.64 m
  rider: still a little larger than life, a fifth smaller than before at
  Philip's request. Their temper is shown the comic way: both arms up, a
  stamping jump, a throbbing red temper mark by the head and a shaking bubble.

## The districts (0.15.0)

Each district has one idea of light, so it is told apart at a glance at
speed. The numbers are in `src/render/districtLooks.ts`.

| District | Light and colour | Painted so far |
| --- | --- | --- |
| Camden | Late afternoon after rain: warm brick, pink and blue sky | Everything (0.14.0) |
| The City, 8:59 AM | Cold, clear blue morning; glass and steel; double yellow lines; little haze | Building fronts (sheet 27) |
| South Bank, sunset | Low orange sun, long warm haze, purple shadow; brick, concrete and wharf timber | Building fronts (sheet 28) |
| Soho, midnight in the rain | Night: dark blue-violet air, neon pink, cyan and yellow, shop lights lying on wet tarmac, red lanterns in Chinatown | Nothing yet |

The tunnel between two districts is unlit tile and concrete with a blue
line, the same whatever the district, with the light of the next district
at its far end.

Everything else in the new districts is a stand-in made in code and is
**temporary**: Soho's fronts, every district's lettering over the road, wall
tiles, sky and skyline, and the new people and props (banker, living
statue, lion, drummers, courier, pigeons, crane load, pedicab, coffee cart,
theatre rope). Requests 22 to 30 in `docs/ART_REQUESTS_PHASE2.md` are the
sheets that replace the pictures. No real company names or transport
symbols appear on any front. The names on the painted sheets are made up
(The City: Hargreave & Pike, Mercer's Bank, Flat White City, The Quill &
Ledger, Poultry Lane Market, One Cornhill Yard; South Bank: Riverside Hall,
Bridge Books, Tide Gallery, 99 Flakes, The Salty Pier); nobody has searched
for clashes with real businesses.

## What is temporary (brought up to date for 0.15.0)

"Blender model" below means built in Blender by script from a ChatGPT art
sheet (`art/sheets/`), in a chunky toy style with flat colours and no
textures, and **not yet approved by Philip**. "Placeholder" means made in
code and temporary. In Camden only the sound effects and the logo are still
temporary (the logo waits for the game's name). The three districts added in
0.15.0 are mostly temporary: see "The districts" above.

| Item | State |
| --- | --- |
| Rider | **Generated 3D model (0.4.0)**, made from the character sheet's turnaround with Higgsfield and repainted (face, cap, backpack flag). Not final: not Blender-made, one expression, spikier hair at the front than the sheet |
| BMX | **Blender model (0.6.0)** from sheet 02: red frame, tan-wall tyres, white mag wheels |
| Pedestrians | **Blender models (0.6.0)** from sheet 13: eight characters, each in five parts moved by code (walking, leaping, fist-shaking). Modelled faces, no textures |
| Vehicles | **Blender models (0.6.0)** from sheets 04 to 06: double-decker, black taxi, white van, hatchback. Rounder and simpler than the sheets |
| Trees and street furniture | **Blender models (0.6.0)** from sheet 11: plane tree, round tree, young tree, lamp, phone box, pillar box, bollard, bin, bench, bus stop, bike rack, traffic light, belisha pole, planter. The bus stop sign is a plain red disc, not the real roundel |
| Buildings, shopfronts, bridge | **Painted sheets (0.14.0)** on flat fronts built in code: the six shops of sheet 10 in pairs, the graffiti arches and the lettered girder of sheet 12, brick from sheet 9. Terraced houses have no sheet and are made up from the shops' upper floors and doors. Not yet approved |
| Shop names | Since 0.14.0 the street shows the sheet's made-up names: Camden Fish & Chips, The Lock Inn, Camden Vintage, Vinyl Junkies, Camden Ink, Boot Box. None is a real business as far as the sheet's author intended; nobody has searched for clashes |
| Sky, skyline, road | **Painted (0.14.0)**: the skyline of sheet 17 in the haze at the end of the street, an evening sky in the sheets' pink and blue, tarmac and paving from sheet 9 |
| Obstacles | **Blender models (0.6.0)** from sheet 07: cone, barrier, branch, crates, drain, manhole, pothole, scaffold, skip, roadworks, market stall, ramp. The puddle stays a game effect |
| Coins | **Blender model, rebuilt in 0.11.0** when Philip asked for "that nice polished look": a chunky gold piece with a rounded rim and the bicycle from sheet 07 in raised relief, drawn with a polished-gold finish (a picture of a gold ball in a studio, rendered in Blender by `make_matcap.py`, that the coin is shaded from). `art/renders/coin.png` |
| HUD portrait | A picture of the rider model's face (`assets/ui/ldn_ui_portrait_rider.jpg`) |
| Logo | **Built in code (0.9.0), temporary**: the logo sheets 15, 19, 20 and 21 all show, drawn as an SVG: slanted red letters with a yellow edge and a navy outline, a BMX wheel for the O in HOUR, speed lines, a white LONDON banner and a generic skyline behind. The lettering is the open-source Bungee typeface (SIL OFL 1.1), slanted 13 degrees; it is close to the sheets' hand lettering but not the same. Production artwork from ChatGPT or an illustrator would replace it |
| Passenger: the rider's little sister (0.10.0) | **Generated model in the game.** Philip picked idea A from sheet 22 (three ideas drawn with Higgsfield in the rider's style): about nine, two big afro puffs with yellow bobbles, bright yellow puffer jacket over a pale grey hoodie, purple leggings, thick white socks, chunky white and lilac trainers with no brand marks, beaded bracelets, cheeky closed smile. Sheet 23 is her turnaround. Yellow against his red is deliberate: the pair read as the game's two colours. Not chosen: B best mate (green beanie, glasses, striped rugby shirt), C the DJ (braids, headphones, teal bomber) |
| Title screen, logo animation, buttons | **Built in code (0.9.0)** from Philip's picks: title screen C (sheet 19: rush hour with angry drivers on his tail; the sheet shows a skid, but since 0.9.1 he rides straight at the camera, as Philip asked), logo animation 1 (sheet 20: skid in, HOUR slams down, wheel spins) and button style B (sheet 21: arcade, chunky slanted yellow with a navy outline, red when pressed). Not built: A jumping the taxi at sunset, B the graffiti shutter, D the neon night backflip; logo animations 2 bus wipe and 3 spray paint; button styles A street sign, C graffiti sticker, D tarmac and road sign |
| Buttons, power-up pictures, warning sign (0.14.0) | **Blender renders**: glossy yellow arcade plates and domed round buttons after sheet 21, set B (red when pressed), the four tokens as HUD pictures, a red warning triangle over a HOP plate. `tools/blender/make_ui.py`. Not yet approved |
| Speech bubbles, temper mark | Drawn in code after sheet 18, and kept that way: their words change |
| Angry drivers (0.11.0) | **Generated models in the game.** Philip asked for character models for the people hanging out of the taxi, the van and the bus. The taxi driver (flat cap, check shirt, dark jacket, red nose), the van driver (bald, beard, hi-vis vest) and the bus driver (peaked cap with a gold band, navy jumper, tie) from sheet 18 were redrawn as turnarounds in the rider's style (sheets 24 to 26, Higgsfield) and turned into rigged models. Comic and furious, never threatening. Cars borrow the same three. The code-made spheres and tubes remain as the fallback |
| Power-up tokens | **Blender models (0.6.0)** from sheet 02: orange rocket (Rush), blue magnet, green helmet (Shield), purple x2 |
| HUD icons | Placeholder: drawn on a canvas in code, in the old colours |
| Shout bubbles | Placeholder: drawn on a canvas in code |
| Hazard markings (0.13.0) | **Placeholder, drawn in code.** Philip asked for the things that cost a life to be telegraphed better and not to look like ordinary puddles. Potholes, missing manhole covers and open drains now have a frame of yellow and black warning stripes on the road round them and a red warning triangle with a yellow HOP plate floating above, in the buttons' navy outline. Art request 20 asks for a painted sign and a dry, broken pothole to replace the water-filled one |
| Sound effects | Placeholder: synthesised beeps and noise |
| Music | Generated (0.5.0): one instrumental track, bright UK garage and ska arcade style to match the cartoon look. Not yet listened to |

## Gaps between the prototype and the concept art

1. The rider is now a textured 3D model made from the sheet (0.4.0), with
   cloth folds and painted shading. Differences that remain: his hair is
   spikier at the front than the sheet's loose curls; his face was repainted
   by hand to get the big eyes and the smile, so it is simpler than the
   sheet's portrait; one expression; open hands. A larger turnaround from
   ChatGPT would let a second generation get closer.
2. Puddles reflect the sky colour but not the buildings or the rider.
3. Buildings are flat fronts; the concept has depth, signs that stick out and
   lit interiors.
4. The Blender models (0.6.0) follow the sheets' shapes and colours but are
   built from simple solids: no painted shading, no decals, no rust or dirt,
   rounder cars, dots and bars for faces. The sheets are glossy painted
   renders; the game is flatter. Pedestrians only appear at zebra crossings.
5. Real-time shadows only on the High graphics level; soft blob shadows
   elsewhere.
6. No bloom or colour grading.

Closing these is Phase 3 (visual production). The art requests for the next
milestone are in `docs/ART_REQUESTS_PHASE2.md`.

## Rules for new art

- Stylised, never photorealistic. Bevelled edges, readable silhouettes at
  phone size, flat or gently graded colour, no noisy textures.
- Everything must read from behind and from 60 m away on a phone.
- No real brands, logos or shop names. No real number plates.
- Landmarks are inspired by London, not copied building by building.
