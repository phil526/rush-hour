# Rush Hour: asset manifest

Version 0.15.0 (0.15.0 added three districts, two of them with painted building fronts and the rest as temporary stand-ins: see "What 0.15.0 added"; 0.14.1 only made the round touch buttons bigger; 0.14.0 replaced the art that was marked temporary: the painted art sheets went onto the street and Blender renders into the interface; see "What 0.14.0 added"). Asset IDs keep the `LDN_` prefix from the working title; it is now just the project code. Every asset the game uses or will need, with the facts a
modeller needs. Statuses:

- **Placeholder**: built in code, temporary, to be replaced.
- **Painted sheet (0.14.0)**: the picture comes from a ChatGPT art sheet, cut and
  made to tile by `tools/art/make_sheet_art.py`, on shapes built in code. Not yet
  approved by Philip.
- **Blender render (0.14.0)**: a picture rendered from a Blender model by
  `tools/blender/make_ui.py`. Not yet approved by Philip.
- **Drawn in code, kept**: made in code on purpose (its words or shape change
  while the game runs); not waiting for a replacement.
- **Blockout**: a real Blender file and GLB at the right size and pivot, not
  final art.
- **Blender (0.6.0)**: modelled in Blender by script from a ChatGPT art sheet
  and in the game. Listed as `production` in the code so that it is used, but
  **Philip has not approved any of it yet**; the code-made version stays as the
  fallback (Settings > 3D models > Off).
- **Production**: final art, approved.
- **Planned**: not in the game yet.

## What 0.15.0 added

Philip (3 December 2026): "id like to build out 3 more stages", then "yeah go
ahead with your recommendation" (all six, in two batches; this is batch one).

**Painted (from ChatGPT sheets; not yet approved by Philip)**

| File | Made by | From | Used for |
| --- | --- | --- | --- |
| assets/art/ldn_art_city_fronts.jpg (1536 x 475) | tools/art/make_sheet_art.py | sheet 27 | Six building fronts of The City: the shops at street level and the tiles of the glass towers above them |
| assets/art/ldn_art_southbank_fronts.jpg (1536 x 475) | the same | sheet 28 | Six building fronts of the South Bank |

**TEMPORARY stand-ins, drawn in code (`src/render/districtArt.ts`)**, used
wherever a district's picture is not in the build:

| Stand-in | Replaced by | Art request |
| --- | --- | --- |
| Soho building fronts (neon shops, a theatre) | assets/art/ldn_art_soho_fronts.jpg, sheet 29 | 24 |
| The City: lettering over the road, wall and roof tiles | ldn_art_city_extras.jpg, sheet 30 | 25 |
| South Bank: the same (the rail bridge's lettering, concrete, timber) | ldn_art_southbank_extras.jpg, sheet 31 | 26 |
| Soho: the same (the Chinatown gate's beam, brick, tiles) | ldn_art_soho_extras.jpg, sheet 32 | 27 |
| The City: morning sky and skyline | ldn_art_city_skyline.jpg, sheet 33 | 28 |
| South Bank: sunset sky, the river and the bridge towers | ldn_art_southbank_skyline.jpg, sheet 34 | 29 |
| Soho: night sky and skyline | ldn_art_soho_skyline.jpg, sheet 35 | 30 |

Drop a sheet into `art/sheets/` under the name in `DISTRICT_SHEETS`
(`tools/art/make_sheet_art.py`), run the script, build: the picture replaces
its stand-in with no code change.

**TEMPORARY placeholders, built in code** (Placeholder status; a Blender
model can take each one's place one for one):

| Thing | Where | Notes |
| --- | --- | --- |
| Banker | src/render/pedestrians.ts | Bowler hat, pinstripes, tie, umbrella, coffee cup. The City's queue and its sprinters |
| Living statue | the same | Silver all over, top hat and cane. South Bank |
| Lion (lion dance) | the same, `buildLionParts` | Red and gold head, cloth body, four legs. Soho |
| Drummer | the same | Red tunic, drum and sticks; one on each pavement beside the lion |
| Courier | src/render/EntityViews.ts, `makeCourier` | A rider on a bike with a big bag, three colours |
| Pigeons | the same, `makeFlock` | Nine birds, a standing shape and a flying shape |
| Crane load (`load`) | src/render/props.ts | A bundle of steel beams on slings, hazard boards, hook and cable. Duck under: 1.6 m long, 2.5 m wide, 1.2 to 3.0 m up |
| Pedicab (`pedicab`) | the same | Three wheels, furry canopy, fairy lights. Steer round: 3.0 x 1.5 x 1.9 m, kerb only |
| Coffee cart, theatre rope, posts, poster board and red carpet | src/render/EntityViews.ts, `makeQueueProp` | What a bankers' or a theatre queue stands beside |
| Lifting bridge (two leaves, towers, river), Chinatown gate and lanterns, the tunnel | src/render/districtStreets.ts | Built in code like the rest of the street. The leaves are `leaf` and `leafDown`: invisible 9 m ramps 1.3 m high that the road is drawn on |
| Sounds: pigeons going up, arriving in a district | src/audio/AudioManager.ts | Synthesised, like every other sound effect |

No Higgsfield credits were spent on any of this.

## What 0.14.0 added

Philip (30 November 2026): "Replace the art still marked as temporary".

| File | Made by | From | Used for |
| --- | --- | --- | --- |
| assets/art/ldn_art_shops.jpg (1361 x 584) | tools/art/make_sheet_art.py | sheet 10 | Six shopfronts with their upper floors |
| assets/art/ldn_art_arches.jpg (668 x 334) | the same | sheet 12 | Three graffiti railway arches |
| assets/art/ldn_art_girder.jpg (540 x 117) | the same | sheet 12 | The bridge girder with CAMDEN RUSH on it |
| assets/art/ldn_art_surfaces.jpg (five 256 px tiles) | the same | sheet 9 | Tarmac, paving, red brick, yellow brick, cobbles, each made to repeat without a seam |
| assets/art/ldn_art_skyline.jpg (1600 x 533) | the same | sheet 17 | The London skyline at the far end of the street |
| assets/ui/ldn_ui_btn_plate_yellow.webp, _red (512 x 200) | tools/blender/make_ui.py | sheet 21, set B | Every menu button, stretched from the middle |
| assets/ui/ldn_ui_btn_round_yellow.webp, _red, _orange (256 x 256) | the same | sheet 21, set B | PEDAL, BRAKE, HOP and pause |
| assets/ui/ldn_ui_icon_rush.webp, _magnet, _shield, _double (128 x 128) | the same, from the token models of make_pickups.py | sheet 2 | Power-up pictures on the HUD and in How to play |
| assets/ui/ldn_ui_sign_hop.webp (256 x 320) | the same | the 0.13.0 code-drawn sign | The warning sign over a hole in the road |

How the pictures get onto the street is in TECHNICAL_ARCHITECTURE.md ("Painted
street art"). Renders to look at: `art/renders/ui_buttons.png`,
`art/renders/ui_icons.png`, `art/renders/ui/sign_hop.png`.

**Still temporary after 0.14.0:** all sound effects (synthesised in code) and
the logo (it waits for the name). **No sheet yet:** terraced houses (made up
from the shop sheet for now).


## What 0.6.0 added

Sixteen GLB files, all built by the scripts in `tools/blender/` from the art
sheets in `art/sheets/` (made in Philip's ChatGPT chat "Endless Runner
Games" on 28 November 2026). Renders of every model are in `art/renders/`.
The models use **flat-colour materials only, no textures**, so the colour
tables in the scripts are the paint job. Kits hold several named objects in
one file.

Sheets 19 (title screens), 20 (logo animations) and 21 (button styles) were
added in 0.8.0 as ideas. Philip chose title screen C, logo animation 1 and
button style B, and 0.9.0 built all three in code as stand-ins. 0.14.0
replaced the buttons with Blender renders; the status column says where each
piece stands now:

| Interface asset (0.9.0) | Where | Source | Status |
| --- | --- | --- | --- |
| Logo (RUSH HOUR, wheel O, LONDON banner, skyline, speed lines) | `src/ui/logo.ts`, `src/ui/logoGlyphs.ts` | Drawn as SVG after sheets 15, 19, 20. Letter outlines from Bungee (SIL Open Font License 1.1; font and licence in `tools/art/fonts/`, converted by `tools/art/logo_paths.py`) | Temporary: waits for the game's name to be settled (the art says RUSH HOUR) |
| Logo entrance "skid in" | `src/ui/ui.css` (`lg-*` keyframes) | Sheet 20, storyboard 1 | Drawn in code, kept (it moves the logo above, whatever that becomes) |
| Arcade buttons and icons | `src/ui/ui.css` (`.btn`, `.tbtn`), `src/ui/icons.ts` | Sheet 21, set B; icons drawn in code | Blender render (0.14.0): plates and round buttons from `make_ui.py`; the small line icons (`icons.ts`) are drawn in code, kept |
| Title scene | The game's own 3D street, rider and vehicles | Sheet 19, design C | Uses the existing models |
| Bus stop shelter | `LDN_Prop_BusStop` in `LDN_Kit_Street` (first used in play in 0.9.0); code-made stand-in with models off | Sheet 11 | Blender model, not yet approved |
| Long gutter puddle, water drops | `src/render/props.ts` (`gutter`), `src/render/Effects.ts` | Code | Drawn in code, kept |
| Logo sting, soaking sound | `AudioManager.logoSting()`, `soak()` | Synthesised in code | Temporary |

| File (assets/models/) | Script | Art sheet | Triangles |
| --- | --- | --- | --- |
| ldn_vehicle_bus_doubledecker.glb | make_bus.py | sheet 04 | 5,042 |
| ldn_vehicle_taxi_black.glb | make_cars.py | sheet 05 | 7,784 |
| ldn_vehicle_van_delivery.glb | make_cars.py | sheet 06 | 5,408 |
| ldn_vehicle_car_hatchback.glb | make_cars.py | sheet 06 | 5,450 |
| ldn_vehicle_bmx.glb (frame, steer, crank, wheel) | make_bmx.py | sheet 02 | 3,020 with both wheels |
| ldn_pedestrian_<name>.glb, eight files (body, two legs, two arms each) | make_pedestrians.py | sheet 13 | 2,615 to 3,948 each |
| ldn_kit_street.glb, 14 objects | make_street.py | sheet 11 | 232 to 1,656 each |
| ldn_kit_obstacles.glb, 12 objects | make_obstacles.py | sheet 07 | 116 to 3,318 each |
| ldn_kit_pickups.glb, coin and four tokens | make_pickups.py | sheet 02, coin from sheet 07 | 612 to 1,104 each (the coin was rebuilt in 0.11.0) |

Most are over the triangle budgets written below when this manifest was first
drawn up (the taxi is 7,784 against 3,500). They were left rounded because the
sheets are rounded and toy-like; see "Scene budget" at the end.

## Conventions for every asset

| Field | Rule |
| --- | --- |
| Scale | 1 Blender unit = 1 metre = 1 game unit. Apply all transforms before export |
| Orientation | Z up in Blender. The asset's **front faces +Y in Blender**, which becomes -Z in the game, the direction of travel |
| Origin / pivot | On the road surface at the centre of the footprint, unless the row says otherwise |
| Export format | glTF binary (`.glb`), Y up, modifiers applied, selection only |
| Textures | The 0.6.0 Blender models have **none**: flat-colour materials named `LDN_MAT_<Name>`, which the game bakes into vertex colours. If a model does need a texture, ship it as a separate JPEG beside the GLB (the artifact page cannot read one embedded in a GLB) |
| Naming | Object `LDN_<Category>_<Name>`, material `LDN_MAT_<Name>`, file `ldn_<category>_<name>.glb` in lower case |
| Collision | Collision is **not** taken from the mesh. It is the box in the table (length along the road x width x height), set in `src/world/obstacleDefs.ts` or `TrafficManager.ts`. The visible model should fill that box and not stick out of it by more than 10 cm |
| Sources | `.blend` in `assets/blender/`, `.glb` in `assets/models/` |

## Character and bicycle

| Asset ID | File | Size (L x W x H, m) | Pivot | Materials | Textures | Triangle budget | Animation | Collision box | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LDN_Character_Rider01 | ldn_character_rider01.glb | 0.35 x 0.55 x 1.72 standing | Ground, between the feet | Skin, Hoodie, Cargo, Trainers, Cap, Backpack (aim for 1 atlas) | 1024 base colour atlas | 8,000 | Skeleton of about 30 bones. Clips: `pedal` (loop), `coast` (loop), `brake`, `crouch`, `jump`, `fall`, `land`, `trick_barspin`, `trick_tailwhip`, `trick_spin360`, `hurt`, `crash`, later `idle`, `lane_left`, `lane_right`, `wheelie` | 1.2 x 0.64 x 1.7 (0.98 crouched), rider and bike together | **Generated (0.4.0)**: `assets/models/ldn_character_rider.glb` (0.8 MB since 0.11.0 packed it with `pack_glb.py`) + `ldn_character_rider.jpg` (2048 texture), made from the character sheet with Higgsfield (Meshy), 35 credits, then repainted (face, cap, flag). 20,768 triangles (over this budget), 24 bones, no clips: posed by code. 1.64 m tall in the game. Not Blender-made; see `tools/rider3d/README.md`. Check the Higgsfield licence before selling. The code-made rider remains as the fallback |
| LDN_Character_Passenger | ldn_character_passenger.glb | 0.3 x 0.5 x 1.4 standing | Ground, between the feet | One (skin, hair, jacket, leggings, trainers on one atlas) | 2048 base colour, separate JPEG | 8,000 | Skeleton, no clips: posed by code on the back pegs (home screen only) | None: she is not part of play | **Generated (0.10.0)**: `assets/models/ldn_character_passenger.glb` (0.8 MB since 0.11.0 packed it with `pack_glb.py`) + `.jpg` (0.9 MB), the rider's little sister, made with Higgsfield (pictures 3.75 credits, Meshy model 35 credits) from `art/sheets/rushhour_sheet_23_passenger_turnaround.jpg`. 20,831 triangles (over this budget), 24 bones. Not repainted. Not Blender-made; see `tools/rider3d/README.md`. Check the Higgsfield licence before selling. No fallback: without the model nobody rides on the back |
| LDN_Character_Driver_Taxi | ldn_character_driver_taxi.glb | 1.7 m standing; only the top half is ever seen | Ground, between the feet | One (skin, cap, clothes on one atlas) | 1024 base colour, separate JPEG | 12,000 | Skeleton, no clips: posed by code at the window (`poseCharacter` in `extras.ts`): leans out from the waist, pumps the outside fist, holds the door, shakes his head | None | **Generated (0.11.0)**: `.glb` 0.44 MB (packed by `pack_glb.py`) + `.jpg` 0.18 MB, made with Higgsfield (turnaround picture 2 credits, Meshy model 35) from `art/sheets/rushhour_sheet_24_taxi_driver_turnaround.jpg`. 12,458 triangles, 24 bones. The service opened his hands, so `make_fists.py` closed them on the mesh. Not Blender-made; see `tools/rider3d/README.md`. Check the Higgsfield licence before selling. Fallback: the code-made driver |
| LDN_Character_Driver_Van | ldn_character_driver_van.glb | as the taxi driver | as above | One | 1024 base colour, separate JPEG | 12,000 | as above | None | **Generated (0.11.0)**: `.glb` 0.45 MB + `.jpg` 0.14 MB, from sheet 25, 37 credits. 12,447 triangles, 24 bones, fists as drawn |
| LDN_Character_Driver_Bus | ldn_character_driver_bus.glb | as the taxi driver | as above | One | 1024 base colour, separate JPEG | 12,000 | as above | None | **Generated (0.11.0)**: `.glb` 0.40 MB + `.jpg` 0.13 MB, from sheet 26, 37 credits. 12,482 triangles, 24 bones, fists as drawn. Cars have no driver of their own: each borrows one of these three (`AssetManager.driver`) |
| LDN_Bike_BMX_Red | ldn_bike_bmx_red.glb | 1.55 x 0.60 x 0.95 | Ground, under the bottom bracket | Frame (tintable), Tyre, Metal, Grip, Saddle | 512 atlas or flat colours | 4,000 | Separate nodes, no skeleton: `wheel_front`, `wheel_rear` (pivot at the axle), `crank` (pivot at the bottom bracket), `fork_bars` (pivot on the steering axis) | With the rider | **Blender (0.6.0)**: `ldn_vehicle_bmx.glb`, objects `LDN_Vehicle_BMX_frame`, `_steer` (fork, bars, grips; origin on the steering axis at the head tube), `_crank` (origin at the bottom bracket) and `_wheel` (one wheel, used twice; origin at the axle). Red frame, black tyres with tan walls, five-spoke white mag wheels, from sheet 02. Built to the game's fixed points: axles 0.97 m apart at 0.26 m, bottom bracket at 0.29 m. No texture |
| LDN_UI_Portrait_Rider01 | ldn_ui_portrait_rider01.png | 256 x 256 px | n/a | n/a | PNG with transparency | n/a | None | n/a | Stand-in (0.4.0): `assets/ui/ldn_ui_portrait_rider.jpg`, a flat picture of the 3D rider's face |

## Vehicles

| Asset ID | File | Size (L x W x H, m) | Pivot | Materials | Textures | Triangle budget | Animation | Collision box | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LDN_Vehicle_Bus_DoubleDecker | ldn_vehicle_bus_doubledecker.glb | 10.5 x 2.5 x 4.4 | Ground, centre | Body red, Glass, Trim, Tyre, Lights (emissive) | 1024 atlas, route blind "24" | 6,000 | Optional separate wheel nodes | 10.5 x 2.5 x 4.4 | **Blender (0.6.0)**: 5,042 triangles, flat colours, route blind "24", door on the kerb side. Wheels are part of the body and do not turn |
| LDN_Vehicle_Taxi_Black | ldn_vehicle_taxi_black.glb | 4.6 x 1.85 x 1.8 | Ground, centre | Body black, Glass, Chrome, Tyre, Sign (emissive amber) | 512 atlas | 3,500 | Optional wheels | 4.6 x 1.85 x 1.8 | **Blender (0.6.0)**: body 4.5 x 1.85 x 1.88 (4.7 x 2.14 x 2.12 with mirrors and sign), 7,784 triangles (over budget), amber TAXI sign |
| LDN_Vehicle_Van_Delivery | ldn_vehicle_van_delivery.glb | 5.4 x 2.05 x 2.3 | Ground, centre | Body white (tintable stripe), Glass, Tyre | 512 atlas | 3,000 | Optional wheels | 5.4 x 2.05 x 2.3 | **Blender (0.6.0)**: body 5.2 x 2.0 x 2.36 (5.33 x 2.33 x 2.45 with mirrors), 5,408 triangles. The stripe material `LDN_MAT_VanStripe` is recoloured by the game (red, green, blue) |
| LDN_Vehicle_Car_Hatchback | ldn_vehicle_car_hatchback.glb | 4.1 x 1.8 x 1.5 | Ground, centre | Body (tintable), Glass, Tyre | 512 atlas | 3,000 | Optional wheels | 4.1 x 1.8 x 1.5 | **Blender (0.6.0)**: body 3.95 x 1.78 x 1.6 (3.98 x 2.13 x 1.92 with mirrors and aerial), 5,450 triangles. The paint material `LDN_MAT_CarPaint` is recoloured by the game (blue, silver, green) |

Vehicles are used both as oncoming traffic and as stopped obstacles at the kerb.

### Drivers and power-ups (added in 0.2.0; the drivers are still code-made, the power-ups are Blender tokens since 0.6.0)

| Asset ID | File | Size | Pivot | Triangle budget | Notes | Status |
| --- | --- | --- | --- | --- | --- | --- |
| LDN_Character_Driver_Taxi, _Van, _Bus | see "Character and bicycle" above | | | | Since 0.11.0 the people at the windows are generated character models. The driver sits at the right-hand (UK driver's) window; on the home screen the van's mate leans from the passenger window, because the van's driver's side faces away from the camera | Code-made driver (spheres and tubes) kept as the fallback |
| LDN_UI_ShoutBubble | ldn_ui_shout_bubble.png | 512 x 256, transparent | Centre | n/a | Spiky comic bubble, empty, so the words can be set in code | Drawn in code, kept (after sheet 18; the words are set in code) |
| LDN_Pickup_Rush / Magnet / Shield / Double | ldn_pickup_rush.glb and so on | 0.9 m across | Centre | 400 each | Chunky 3D badge: lightning bolt (orange), horseshoe magnet (red), shield (blue), "x2" (purple). Must read from 80 m | **Blender (0.6.0)**: `ldn_kit_pickups.glb`, objects `LDN_Pickup_Rush` (orange, rocket), `_Magnet` (blue, horseshoe), `_Shield` (green, helmet), `_Double` (purple, gold x2), 612 to 948 triangles, following sheet 02 (its colours and icons differ from the ones first planned here). A soft glow sprite sits behind each. Sheet 02 also shows a Slow-mo clock and a Coin Bonus sack, which are not in the game |
| LDN_UI_Icon_Rush / Magnet / Shield / Double | ldn_ui_icon_rush.png and so on | 128 x 128, transparent | n/a | n/a | The same four as flat HUD icons | Blender render (0.14.0): `assets/ui/ldn_ui_icon_rush.webp` and so on, the tokens themselves |

### Pedestrians (added in 0.3.0; Blender models since 0.6.0)

| Asset | File | Size | Origin | Triangles | Notes | Status |
| --- | --- | --- | --- | --- | --- | --- |
| LDN_Pedestrian_Commuter, _Shopper, _Tourist, _Jogger, _Granny, _Builder, _Student, _Chef | ldn_pedestrian_commuter.glb and so on | About 0.5 x 0.3 x 1.75 standing (the game scales the Blender models 1.0 to 1.24 times since 0.7.0, so they stand 1.8 to 2.5 m; before that 1.25 to 1.55 times) | Ground, between the feet | 2,500 each | One shared skeleton. Clips: `walk` (loop), `idle`, `startle` (0.4 s sideways leap, arms up), `fist_shake` (loop). Each carries something: briefcase, shopping bags, map, nothing, handbag, mug, rucksack, ladle. A cross face that reads from 40 m. Art request 13 | **Blender (0.6.0)**: eight files, 2,615 to 3,948 triangles each, from sheet 13. No skeleton and no clips: each file holds five objects (`<id>_body`, `_leg_l`, `_leg_r`, `_arm_l`, `_arm_r`) with origins at the hips (0.11 either side, 0.66 up) and shoulders (0.3 either side, 1.13 up), and the game swings them with the same code that drove the placeholders. The left arm carries the prop; the right arm shakes the fist. Faces are modelled (eyes, brows, mouth), not textured |
| LDN_UI_TemperMark | ldn_ui_temper_mark.png | 128 x 128 px, transparent | n/a | n/a | The comic sign for a temper: a red cross of four bent strokes with puffs of steam. Shown by the head of a shouting pedestrian | Drawn in code, kept |
| LDN_UI_ShoutBubble_Pedestrian | ldn_ui_shout_pedestrian.png | 320 x 160 px each | n/a | n/a | Twelve lines since 0.7.0: OI! YOU!, WATCH IT!, ARE YOU BLIND?!, IT'S A ZEBRA!, SLOW DOWN!, MANIAC!, HOOLIGAN!, GET OFF THE ROAD!, comic swearing symbols, MY SHOPPING!, YOU LITTLE...!, I'LL HAVE YOU! Same spiky bubble as the drivers | Drawn in code, kept |

## Obstacles

Length is along the road. `Min` and `Max` are the bottom and top of the
collision box above the road. The Blender obstacles were sized to these boxes
by eye, and some stand taller than their box by more than the 10 cm rule
(the rubble in the skip reaches 1.94 m against 1.5, the roadworks sign 1.9
against 1.3, the loose manhole cover 0.54 against 0.12, the stall roof 2.73
against 2.5). Gameplay still uses the boxes; whether that reads as unfair has
not been play-tested.

| Asset ID | Game id | File | Size (L x W, m) | Min to Max (m) | Answer | Triangle budget | Materials | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| LDN_Obstacle_Cone | cones (three in a row) | ldn_kit_obstacles.glb | one cone 0.40 x 0.40 x 0.70; row box 0.5 x 2.2 | 0 to 0.72 | Hop | 600 (now 444) | ConeOrange, ConeReflective, ConeBase | **Blender (0.6.0)**, 156 each. Replaces the 0.1.0 blockout cone, whose files were removed |
| LDN_Obstacle_Barrier | barrier | ldn_kit_obstacles.glb, object `LDN_Obstacle_Barrier` | 0.5 x 2.3 | 0 to 0.95 | Hop | 800 | Red/white board, Wood | **Blender (0.6.0)**, 392 triangles. |
| LDN_Obstacle_Branch | branch | ldn_kit_obstacles.glb, object `LDN_Obstacle_Branch` | 0.8 x 2.3 | 0 to 0.5 | Hop | 900 | Bark, Leaves | **Blender (0.6.0)**, 216 triangles. |
| LDN_Obstacle_Crates | crates | ldn_kit_obstacles.glb, object `LDN_Obstacle_Crates` | 0.9 x 1.9 | 0 to 0.8 | Hop | 700 | Plastic crates in 3 colours | **Blender (0.6.0)**, 540 triangles. |
| LDN_Obstacle_DrainGrate | drain | ldn_kit_obstacles.glb, object `LDN_Obstacle_Drain` | 1.5 x 1.9 | 0 to 0.12 | Hop | 500 | Cast iron, Dark void | **Blender (0.6.0)**, 424 triangles. |
| LDN_Obstacle_Manhole | manhole | ldn_kit_obstacles.glb, object `LDN_Obstacle_Manhole` | 1.2 x 1.3 | 0 to 0.12 | Hop | 500 | Cast iron, Dark void, loose cover | **Blender (0.6.0)**, 436 triangles. |
| LDN_Obstacle_Pothole | pothole | ldn_kit_obstacles.glb, object `LDN_Obstacle_Pothole` | 1.3 x 1.7 | 0 to 0.12 | Hop | 400 | Broken tarmac, Water | **Blender (0.6.0)**, 636 triangles. |
| LDN_Obstacle_Scaffold | scaffold | ldn_kit_obstacles.glb, object `LDN_Obstacle_Scaffold` | 1.2 x 2.5 | 1.2 to 3.0 | Duck | 1,200 | Steel tube, Boards, Netting | **Blender (0.6.0)**, 1,036 triangles. |
| LDN_Obstacle_Skip | skip | ldn_kit_obstacles.glb, object `LDN_Obstacle_Skip` | 3.4 x 1.9 | 0 to 1.5 | Change lane | 900 | Yellow painted steel, Rubble | **Blender (0.6.0)**, 1,140 triangles. |
| LDN_Obstacle_Roadworks | roadworks | ldn_kit_obstacles.glb, object `LDN_Obstacle_Roadworks` | 3.6 x 2.3 | 0 to 1.3 | Change lane | 1,500 | Barriers, Sign, Rubble, Cones | **Blender (0.6.0)**, 1,748 triangles. |
| LDN_Obstacle_Bollards | bollards | ldn_kit_street.glb, object `LDN_Prop_Bollard` three times | 0.45 x 2.2 | 0 to 1.05 | Change lane | 600 | Black iron, Gold band | **Blender (0.6.0)**, 244 each |
| LDN_Obstacle_MarketStall | stall | ldn_kit_obstacles.glb, object `LDN_Obstacle_Stall` | 2.6 x 2.3 | 0 to 2.5 | Change lane | 1,500 | Wood, Striped canvas, Produce | **Blender (0.6.0)**, 3,318 triangles. The awning material `LDN_MAT_Awning` is recoloured by the game |
| LDN_Obstacle_Ramp | ramp | ldn_kit_obstacles.glb, object `LDN_Obstacle_Ramp` | 3.2 x 2.3 | 0 to 0.95 at the lip | Ride over | 500 | Plywood, White chevrons | **Blender (0.6.0)**, 116 triangles. |
| LDN_Obstacle_Puddle | puddle | none (material effect) | 2.8 x 2.1 | flat | None | n/a | Water | Game effect (stays in code) |
| LDN_Obstacle_RubbishBin | (new) | ldn_obstacle_rubbish_bin.glb | 0.6 x 0.6 x 1.1 | 0 to 1.1 | Change lane | 500 | Black, Gold band | Planned |

## Environment

The road, the buildings, the bridge, the sky and the skyline are still
painted and built in code. The street furniture and the trees are Blender
models since 0.6.0, all in `ldn_kit_street.glb` (object names in the Status
column). ChatGPT sheets now exist for the shopfronts (sheet 10), the bridge,
arches and lock (sheet 12), the skyline (sheet 17) and the road surfaces
(sheet 09); none of those four is in the game yet.

| Asset ID | File | Size (m) | Pivot | Triangle budget | Notes | Status |
| --- | --- | --- | --- | --- | --- | --- |
| LDN_Road_Straight40 | ldn_road_straight40.glb | 40 long, 9.0 carriageway + 2 x 3.6 pavement | Start of the piece, road centre | 600 | Texture 1024x2048: tarmac, lane lines, double red lines, kerb, slabs, plus a roughness map for wet patches | Painted sheet (0.14.0): tarmac and paving tiles from sheet 9 (`ldn_art_surfaces.jpg`); lines, kerbs and damp patches laid over them in code |
| LDN_Road_Bend40_L / _R | ldn_road_bend40_l.glb | 40 m arc, 115 m radius | Start, road centre | 1,200 | Same texture as the straight | Painted sheet (0.14.0), as the straight |
| LDN_Road_ZebraCrossing | ldn_road_zebra.glb | 4.0 long across 9.0 | Centre of the crossing | 300 | Stripes, zig-zags, give-way dashes, tactile paving | Drawn in code, kept (road markings) |
| LDN_Prop_BelishaBeacon | ldn_prop_belisha_beacon.glb | 0.3 x 0.3 x 2.7 | Base | 300 | Separate emissive globe material so it can flash | **Blender (0.6.0)**: `LDN_Prop_Belisha`, 232 triangles. The pole only; the flashing globe is still the game's |
| LDN_Building_Shopfront_A to F | ldn_building_shopfront_a.glb | 8 wide x 9 to 11 high x 1.5 deep | Front-left corner on the pavement edge | 1,500 each | Modular: shop bay, upper floors, parapet. Fictional names only | Painted sheet (0.14.0): the six shops of sheet 10 (`ldn_art_shops.jpg`), in pairs, on code-built fronts |
| LDN_Building_Terrace_A / B | ldn_building_terrace_a.glb | 8 x 10 x 1.5 | As above | 1,200 | London stock brick, sash windows, coloured doors | Painted sheet (0.14.0), made up from the shop sheet (upper floors over front doors). A terrace sheet of its own is asked for in the art requests |
| LDN_Building_RailwayArch | ldn_building_railway_arch.glb | 8 x 7 x 2 | As above | 1,200 | Brick arch, roller shutter or market unit | Painted sheet (0.14.0): the graffiti arches of sheet 12 (`ldn_art_arches.jpg`) |
| LDN_Set_CamdenBridge | ldn_set_camden_bridge.glb | spans 16.2, clearance 5.2 | Road centre | 2,500 | Riveted girder, lettering, brick abutments | Painted sheet (0.14.0): the girder lettering of sheet 12 (`ldn_art_girder.jpg`) and yellow brick from sheet 9, on the code-built bridge |
| LDN_Prop_PhoneBox | ldn_prop_phone_box.glb | 0.9 x 0.9 x 2.5 | Base | 800 | Red, glazed panels | **Blender (0.6.0)**: `LDN_Prop_PhoneBox`, 384 triangles. |
| LDN_Prop_PillarBox | ldn_prop_pillar_box.glb | 0.5 x 0.5 x 1.6 | Base | 400 | Red, black base | **Blender (0.6.0)**: `LDN_Prop_PillarBox`, 426 triangles. |
| LDN_Prop_LampPost | ldn_prop_lamp_post.glb | 0.4 x 0.4 x 6.0 | Base | 500 | Black, lantern, bracket for a flag | **Blender (0.6.0)**: `LDN_Prop_Lamp`, 412 triangles. The flag on it is still the game's |
| LDN_Prop_UnionFlag | ldn_prop_union_flag.glb | 1.0 x 0.6 | Hoist edge | 60 | Cloth plane | Drawn in code, kept |
| LDN_Prop_Tree_Autumn_A / B | ldn_prop_tree_autumn_a.glb | canopy 4 to 5 wide, 6 to 7 high | Base of the trunk | 900 | Chunky canopy in yellow, orange and red | **Blender (0.6.0)**: `LDN_Prop_Tree_Plane` (1,472), `LDN_Prop_Tree_Round` (812), `LDN_Prop_Tree_Young`, 448 triangles. Three trees, placed at random sizes and turns |
| LDN_Prop_Bollard | ldn_prop_bollard.glb | 0.2 x 0.2 x 1.0 | Base | 150 | Black, gold band | **Blender (0.6.0)**: `LDN_Prop_Bollard`, 244 triangles. |
| LDN_Prop_Bench | ldn_prop_bench.glb | 1.8 x 0.6 x 0.9 | Base centre | 400 | Wood slats, iron ends | **Blender (0.6.0)**: `LDN_Prop_Bench`, 684 triangles. |
| LDN_Prop_Bin | ldn_prop_bin.glb | 0.6 x 0.6 x 1.1 | Base | 300 | Black, gold band | **Blender (0.6.0)**: `LDN_Prop_Bin`, 284 triangles. |
| LDN_Prop_BusStop | ldn_prop_bus_stop.glb | 3.2 x 1.4 x 2.6 | Base centre | 600 | Shelter, red roundel-style sign (not the real logo) | **Blender (0.6.0)**: `LDN_Prop_BusStop`, 482 triangles. The sign is a plain red disc, not the real roundel |
| LDN_Prop_Awning | ldn_prop_awning.glb | 3.0 x 1.2 | Wall edge | 80 | Striped canvas, tintable | Drawn in code, kept (the painted shops carry their own awnings; these are the market stalls') |
| LDN_Sky_Camden_Afternoon | ldn_sky_camden_afternoon.jpg | 2048 x 1024 | n/a | n/a | Equirectangular sky, sun ahead and to the right, 36 degrees up | Painted to match the sheets (0.14.0): a pink and blue evening gradient made in code from the sheets' colours, with painted clouds |
| LDN_Backdrop_Skyline | ldn_backdrop_skyline.png | 2048 x 1024, transparent | n/a | n/a | Clock tower, Parliament roofline, wheel, hazed | Painted sheet (0.14.0): sheet 17 (`ldn_art_skyline.jpg`, 1600 x 533), faded into the haze |
| LDN_Prop_BikeRack | ldn_kit_street.glb | 2.1 x 1.7 x 1.0 | Base centre | 1,700 | Three hoops with three parked bikes, along X | **Blender (0.6.0)**: `LDN_Prop_BikeRack`, 1,656 triangles |
| LDN_Prop_TrafficLight | ldn_kit_street.glb | 0.4 x 0.4 x 3.6 | Base | 400 | Three lamps, does not change | **Blender (0.6.0)**: `LDN_Prop_TrafficLight`, 376 triangles. New street set piece |
| LDN_Prop_Planter | ldn_kit_street.glb | 1.55 x 0.6 x 0.93 | Base centre | 600 | Wooden box with a shrub | **Blender (0.6.0)**: `LDN_Prop_Planter`, 584 triangles |
| LDN_Pickup_Coin | ldn_pickup_coin.glb | 0.8 diameter x 0.1 | Centre | 300 | Gold with a bicycle in raised relief (sheet 07), same on both faces | **Blender, rebuilt in 0.11.0**: `LDN_Pickup_Coin` in `ldn_kit_pickups.glb`, 1,104 triangles (over this budget: the rounded rim and the relief are what catch the light), drawn as one instanced mesh shaded from `assets/textures/ldn_matcap_gold.jpg`, a 256 pixel picture of a polished gold ball rendered in Blender by `make_matcap.py`. With 3D models off, the code-made coin |

## Music

| Asset ID | File | Length | Status |
| --- | --- | --- | --- |
| LDN_Music_Camden_Theme | assets/audio/ldn_music_camden_theme.mp3 | 2:00, 140 beats a minute, 128 kbps stereo MP3, 1.9 MB. Loops after 64 bars (109.7 s) from the first beat | Generated |

Generated on 28 November 2026 at Philip's request with Higgsfield (ElevenLabs
Music v2.5, instrumental, **17.44 credits**). The prompt: "Upbeat
instrumental arcade game music, UK garage and jungle flavour, 140 BPM, bouncy
2-step drums, rubbery sub bass, bright brass stabs, skanking ska guitar chops,
playful steel pan and chiptune synth lead, cheeky cartoon energy, sunny London
street market feel, one catchy hook that repeats, fast and driving, clean
punchy mix, no vocals, loops seamlessly, no long intro, no fade out". It has
been measured but not listened to. Check the Higgsfield and ElevenLabs licence
terms before the game is sold. Wanted later: a calmer menu track and a faster
Rush track.

## Sound effects (all placeholder, synthesised in code)

Coin, hop, land, lane change, duck, knock, crash, trick, missed trick, close
call, clean hop, combo up, combo lost, splash, horn, bell, click, new best, wind
loop, tyre loop. Added in 0.2.0: power-up collected (four kinds), power-up
ended, smash, shield break, whoosh (small and large), angry driver (two horn
stabs and a shouted bark), pedestrians shouting (0.3.0: up to four rough barks, no horn), and a looping beat whose tempo follows the speed
(kick, snare, hat, bass, lead; since 0.5.0 only the fallback when the music track cannot play). All synthesised and none of it has been heard. Final sound effects are a Phase 5 item; the event list in
`src/audio/AudioManager.ts` is the sound list.

## Scene budget

Targets for a mid-range phone: under 150 draw calls and under 150,000
triangles on screen. With the Blender models (0.6.0) the game draws 74 to 93
draw calls and **140,000 to 190,000 triangles** a frame in the test scenes,
up from 30,000 to 80,000 with the code-made art: the triangle target is now
missed in busy scenes. Draw calls did not rise, because each model is baked
into one mesh. **The frame rate has not been measured on any real device.**
If a phone struggles, the first things to try are Settings > 3D models > Off,
then thinner trees and pedestrians (lower the detail numbers in
`make_street.py` and `make_pedestrians.py` and re-run them).
