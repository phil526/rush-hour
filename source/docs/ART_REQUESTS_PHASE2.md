# Rush Hour: art and Blender assets for the next milestone

Written 28 November 2026 for the start of visual production; updated the same
day for version 0.2.0 (the game is now called **Rush Hour**, and requests 18
and 19 are new).
The prototype is playable with placeholder art built in code. This is the art
that replaces it, in the order that makes the biggest difference soonest.

## Where this stands (28 November 2026, version 0.6.0)

**Update, 3 December 2026 (version 0.15.0):** three districts were added
(The City, South Bank, Soho). Each needs three sheets: building fronts,
"extras" (the lettering over the road and four wall tiles) and a skyline.
Two are in the game as painted pictures: 27 (City fronts) and 28 (South
Bank fronts). Seven are still to be made or captured, requests 24 to 30
below; until then their places are filled by stand-ins drawn in code, marked
temporary. They could not be fetched for 0.15.0 because Philip's Chrome was
not connected. The terraced house sheet of request 21 would now be saved as
sheet 36.

**Update, 30 November 2026 (version 0.14.0):** the sheets that were waiting
are now in the game as painted pictures on the street: 9 (road surfaces), 10
(shopfronts), 12 (bridge and arches) and 17 (skyline). The HOP sign of
request 20 was made in Blender instead. One new request was added: 21,
terraced house fronts.

Philip asked for the assets to be made in ChatGPT and built in Blender.
Thirteen sheets were made in the chat "Endless Runner Games" with shortened,
single-paragraph versions of the prompts below (the exact words are in that
chat) and saved in `art/sheets/` as screenshots. **None has been approved by
Philip yet.**

| Request | Sheet in `art/sheets/` | In the game? |
| --- | --- | --- |
| 2 BMX, 19 power-ups | rushhour_sheet_02_bmx_powerups.jpg | Yes, as Blender models |
| 4 Bus | rushhour_sheet_04_bus.jpg | Yes |
| 5 Taxi | rushhour_sheet_05_taxi.jpg | Yes |
| 6 Van and hatchback | rushhour_sheet_06_van_hatchback.jpg | Yes |
| 7 and 8 Obstacles, coin | rushhour_sheet_07_obstacles.jpg | Yes |
| 9 Road surfaces | rushhour_sheet_09_road_surfaces.jpg | No |
| 10 Shopfronts | rushhour_sheet_10_shopfronts.jpg | No |
| 11 Street furniture and trees | rushhour_sheet_11_street_furniture_trees.jpg | Yes |
| 12 Bridge, arches, lock | rushhour_sheet_12_bridge_arches_lock.jpg | No |
| 13 Pedestrians | rushhour_sheet_13_pedestrians.jpg | Yes |
| 15 Logo and app icon | rushhour_sheet_15_logo_icon.jpg | Partly: the logo is drawn in code after it (0.9.0, temporary); the app icon is not |
| 17 Skyline | rushhour_sheet_17_skyline.jpg | No |
| 18 Angry drivers and shout bubbles | rushhour_sheet_18_angry_drivers_bubbles.jpg | Yes, since 0.11.0: its taxi, van and bus drivers are the three driver characters (see sheets 24 to 26). The bubbles are still drawn in code |
| 19 Title screen ideas A to D (0.8.0) | rushhour_sheet_19_title_screens.jpg | Yes: design C, built in code in 0.9.0 |
| 20 Animated logo storyboards 1 to 3 (0.8.0) | rushhour_sheet_20_logo_animation.jpg | Yes: storyboard 1, built in code in 0.9.0 |
| 21 Button styles A to D (0.8.0) | rushhour_sheet_21_button_styles.jpg | Yes: set B, built in code in 0.9.0 |
| 22 Passenger ideas A to C (0.10.0; drawn with Higgsfield, not ChatGPT, which had run out of pictures) | rushhour_sheet_22_passenger_ideas.jpg | Yes: Philip picked A, the little sister. The trainers are blurred in the saved copy: the picture model drew marks on them that looked like real brands' |
| 23 Passenger turnaround, four views in A-pose (0.10.0; Higgsfield) | rushhour_sheet_23_passenger_turnaround.jpg | Yes: the input for her 3D model (`tools/rider3d/input/passenger-*.png`) |
| 24 Taxi driver turnaround, four views (0.11.0; Higgsfield, from the taxi driver on sheet 18) | rushhour_sheet_24_taxi_driver_turnaround.jpg | Yes: the input for his 3D model (`tools/rider3d/input/driver_taxi-*.png`) |
| 25 Van driver turnaround (0.11.0; Higgsfield, from sheet 18) | rushhour_sheet_25_van_driver_turnaround.jpg | Yes: the input for his 3D model |
| 26 Bus driver turnaround (0.11.0; Higgsfield, from sheet 18) | rushhour_sheet_26_bus_driver_turnaround.jpg | Yes: the input for his 3D model |
| 22 The City: building fronts (0.15.0; ChatGPT) | rushhour_sheet_27_city_fronts.jpg | Yes, painted onto the City's buildings |
| 23 South Bank: building fronts (0.15.0; ChatGPT) | rushhour_sheet_28_southbank_fronts.jpg | Yes, painted onto the South Bank's buildings |
| 24 Soho: building fronts | rushhour_sheet_29_soho_fronts.jpg (not saved yet) | No: a stand-in drawn in code |
| 25 to 27 Extras for each district | sheets 30 to 32 (not made yet) | No: stand-ins |
| 28 to 30 Skyline for each district | sheets 33 to 35 (not made yet) | No: stand-ins |

Added in version 0.11.0: the angry drivers. Philip asked for character
models for the people hanging out of the taxi, the van and the bus. The
three drivers on sheet 18 were redrawn with Higgsfield as full turnarounds
in the rider's style (sheets 24 to 26) and became 3D models the way the
rider and his sister did. Sheet 18 is now used: for those three characters
(its shout bubbles are still drawn in code). The coin was rebuilt in Blender
from the bicycle coin on sheet 07 with a polished finish; no new art was
needed for it. Nothing further is needed from ChatGPT for either, unless
Philip wants a driver for the cars as well.

Added in version 0.10.0: the passenger. Philip asked for a model of the
character on the back of the bike and picked idea A, the rider's little
sister, from sheet 22. Sheets 22 and 23 were drawn with Higgsfield (ChatGPT
had run out of pictures that afternoon) in the rider's style, and sheet 23
became her 3D model the same way the rider was made. She is in the game as a
generated model, not a Blender one. No further art is needed for her unless
Philip wants changes.

Added in version 0.9.0: Philip chose title screen C, logo animation 1 and
button style B from sheets 19 to 21, and all three are now in the game,
**built in code as temporary stand-ins** (the logo is an SVG with lettering
from the open-source Bungee typeface; the buttons and their icons are CSS and
inline SVG). If production artwork is wanted later, the requests would be: the
logo as a flat vector with each part on its own layer (RUSH, HOUR without its
O, the wheel, the speed lines, the LONDON banner, the skyline), and button
set B as a sprite sheet in normal and pressed states.

Not made yet: 1 (rider turnaround), 3 (riding poses), 14 (HUD portrait), 16
(HUD kit). The Blender specifications under each request below were written
before the models existed; ASSET_MANIFEST.md says what was actually built.

## How to use this list

1. Open the ChatGPT chat "Endless Runner Games" so the approved images are in
   context. If you start a new chat, attach
   `ldnrush_concept_03_zebra_crossing_master.jpg` and
   `ldnrush_concept_04_design_board.jpg` first.
2. Paste one prompt at a time. Each prompt is complete on its own.
3. Save what you approve into the project and tell Claude which request it
   answers. Claude then builds the Blender asset to the specification under it.

Every sheet should be approved before modelling starts. Turnaround sheets
matter most: the views must agree with each other, or the model cannot be
built from them. If a sheet comes back with views that disagree, ask ChatGPT:
"Redraw the sheet so the side, front and back views match exactly in
proportions, colours and details."

## Priority order

| # | Request | Why it comes here | Replaces |
| --- | --- | --- | --- |
| 1 | Rider turnaround | On screen all the time, seen from behind. Since 0.4.0 the rider is a 3D model generated from the small turnaround on the design board; a large, clean turnaround would let a second generation match his face and hair without repainting | The generated 3D rider (0.4.0) |
| 2 | BMX orthographic sheet | On screen all the time, has moving parts | Placeholder bike |
| 3 | Riding pose sheet | Needed before any animation | Code-driven poses |
| 4 | Double-decker bus | Largest and most frequent hazard | Box bus |
| 5 | Black taxi | Second most frequent hazard | Box taxi |
| 6 | Van and hatchback | Rest of the traffic | Box van and car |
| 7 | Obstacle sheet A: roadworks set | Most common obstacles | Code obstacles |
| 8 | Obstacle sheet B: street hazards | Remaining obstacles | Code obstacles |
| 9 | Road surface and markings | Half of every frame is road | Painted road texture |
| 10 | Shopfront kit | The walls of the street | Flat painted fronts |
| 11 | Street furniture sheet | What makes it London | Code props |
| 12 | Camden bridge and arches | The district's landmark | Code bridge |
| 13 | Pedestrians | People now cross at every zebra crossing | Eight code-made placeholder figures |
| 14 | HUD portrait | Small, quick win | Drawn placeholder |
| 15 | Logo | Menu and store identity | System-font placeholder |
| 16 | Coin and HUD kit | Final interface | CSS placeholders |
| 17 | Sky and skyline | Backdrop of every frame | Painted placeholders |
| 18 | Angry drivers | New in 0.2.0, and the joke of the game. Worth doing straight after the vehicles (4 to 6) | Sphere-and-tube drivers made in code |
| 19 | Power-up badges | New in 0.2.0, small and quick | Flat icons drawn in code |

Requests 1 to 3 unlock the character work, which takes longest. Requests 4 to 8
can go to Blender as soon as they are approved, because their sizes and pivots
are already fixed by the game.

Blender conventions for every asset (full detail in `BLENDER_PIPELINE.md`):
1 unit = 1 metre, Z up, front faces +Y, origin on the ground at the centre of
the footprint, transforms applied, export as GLB.

---

## 1. Rider turnaround

**ChatGPT prompt**

> Create a character turnaround sheet for the main character of my mobile game Rush Hour, matching the attached concept art exactly. Character: a young Black British London cyclist, about 17, friendly and confident. Short twisted hair, red baseball cap worn backwards, red hoodie with a grey hood and grey drawstrings, olive-green cargo trousers rolled above the ankle, white socks, red and white trainers, navy blue backpack with a small Union Jack patch on the back.
>
> Show four full-body views in a row on one sheet, all at exactly the same scale and standing on the same ground line: front, left side, back, and three-quarter front. Pose: relaxed A-pose, arms held about 35 degrees away from the body, feet shoulder-width apart, fingers slightly open, neutral friendly expression. No bicycle.
>
> Style: stylised 3D game character, chunky and slightly exaggerated proportions (head about one fifth of total height, large hands and trainers), clean simple shapes with soft bevels, saturated colours, smooth materials, soft even studio lighting with no strong shadows. Orthographic views with no perspective distortion. Plain light grey background. No text, no labels, no logos or brand marks on the clothing. Landscape image, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset ID / file | `LDN_Character_Rider01` / `ldn_character_rider01.glb` |
| Height | 1.72 m standing |
| Pivot | Ground, between the feet |
| Triangles | 8,000 maximum |
| Materials | One 1024 px base-colour atlas if possible; otherwise Skin, Hoodie, Cargo, Trainers, Cap, Backpack |
| Skeleton | About 30 bones: hips, spine x3, neck, head, shoulders, upper and lower arms, hands (mitten plus thumb is enough), upper and lower legs, feet, toes. No face bones |
| Must read from behind | Cap, hood, backpack and flag patch are the character's silhouette in play. Spend the detail there |
| Separate meshes | Cap, backpack and hair as separate objects so they can be swapped later |
| Clips | See request 3 |

## 2. BMX orthographic sheet

**ChatGPT prompt**

> Create an orthographic design sheet for the red BMX bike from the attached Rush Hour concept art. Show four views on one sheet at exactly the same scale: left side, front, rear, and top. No rider.
>
> The bike: a compact 20-inch-wheel BMX. Glossy red frame and forks, black tyres with a light tread, silver spoked rims, black saddle, black handlebar grips, chrome handlebars with a crossbar, red stunt pegs on both axles, black pedals and a single chainring with a chain. Slightly chunky, toy-like proportions with thick tubes and fat tyres.
>
> Style: stylised 3D game asset, clean shapes with soft bevels, saturated colour, smooth materials, soft even studio lighting. Orthographic, no perspective distortion. Plain light grey background. No text, no labels, no brand names or logos. Landscape image, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset ID / file | `LDN_Bike_BMX_Red` / `ldn_bike_bmx_red.glb` |
| Size | 1.55 long x 0.60 wide (bars) x 0.95 high. Wheel diameter 0.50 m, wheelbase 0.95 m |
| Pivot | Ground, under the bottom bracket |
| Triangles | 4,000 maximum. Spokes as a textured disc or 8 flat spokes, not 36 real ones |
| Separate objects | `wheel_front`, `wheel_rear` (origin on the axle), `crank` with both pedals (origin at the bottom bracket), `fork_bars` (fork, stem, bars and front wheel parent; origin on the steering axis), `frame` |
| Materials | `LDN_MAT_BikeFrame` as its own material so the colour can be changed in the game; Tyre, Metal, Grip, Saddle |
| No skeleton | The game turns the wheels, cranks and bars itself |

## 3. Riding pose sheet (animation reference)

**ChatGPT prompt**

> Create an animation pose sheet for the cyclist and red BMX from the attached Rush Hour concept art. Same character and bike as the concept: red backwards cap, twisted hair, red hoodie with grey hood, olive cargo trousers, red and white trainers, navy backpack with Union Jack patch, red BMX.
>
> Show eight poses in a grid of two rows of four, each viewed from the left side at the same scale, each with a small view from directly behind next to it:
> 1. Pedalling, seated, right foot down.
> 2. Coasting, standing on level pedals, knees slightly bent.
> 3. Braking, weight back, arms straight.
> 4. Ducking low, chest on the handlebars, head down.
> 5. Bunny hop at its highest point, bike level, knees tucked.
> 6. Barspin in mid-air, handlebars turned sideways, one hand off.
> 7. Tailwhip in mid-air, rider above the bike, frame swung out to the side.
> 8. Landing, wheels down, arms and legs compressed.
>
> Style: stylised 3D game art, chunky proportions, clean shapes, saturated colours, soft even lighting. Side views are orthographic with no perspective distortion. Plain light grey background, thin ground line under each pose. Number each pose 1 to 8 in small plain numerals. No other text, no logos. Landscape image, high resolution.

**Blender specification (animation clips)**

One action per clip in the rider GLB, with these exact names. The trick length
(0.44 s) is fixed by the game; the other lengths are targets.

| Clip | Length | Loop | Notes |
| --- | --- | --- | --- |
| `pedal` | 0.6 s | Yes | One crank turn. Feet stay on the pedals |
| `coast` | 1.0 s | Yes | Small breathing motion, level pedals |
| `brake` | 0.25 s | Hold last frame | Weight back |
| `crouch` | 0.2 s | Hold last frame | Top of the head under 0.98 m |
| `jump` | 0.25 s | Hold | Take-off and tuck |
| `fall` | 0.3 s | Hold | Legs extending |
| `land` | 0.25 s | No | Compress and recover |
| `trick_barspin` | 0.44 s | No | Bars go round once; the game spins the bar node |
| `trick_tailwhip` | 0.44 s | No | Frame goes round once under the rider |
| `trick_spin360` | 0.44 s | No | Rider and bike turn together; the game turns the root |
| `hurt` | 0.4 s | No | Flinch, stays on the bike |
| `crash` | 1.0 s | Hold | Arcade tumble, not graphic |

## 4. Double-decker bus

**ChatGPT prompt**

> Create an orthographic design sheet for a red London double-decker bus for my mobile game Rush Hour, in the style of the attached concept art. Show four views on one sheet at exactly the same scale: front, left side, rear, and three-quarter front.
>
> The bus: classic modern London double-decker, bright red body, slightly rounded corners, large dark blue-tinted windows on both decks, a yellow-on-black destination blind on the front showing only the number 24, round warm-white headlights, a black lower skirt, black tyres with red hubs, wing mirrors. Friendly, slightly chunky, toy-like proportions: a little shorter and taller than a real bus.
>
> Style: stylised 3D game vehicle, clean shapes with soft bevels, saturated colour, smooth glossy paint, soft even studio lighting. Orthographic, no perspective distortion in the front, side and rear views. Plain light grey background. No operator logos, no adverts, no real brand names, no number plate text. Landscape image, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset ID / file | `LDN_Vehicle_Bus_DoubleDecker` / `ldn_vehicle_bus_doubledecker.glb` |
| Size | 10.5 long x 2.5 wide x 4.4 high. The game's collision box is exactly this |
| Pivot | Ground, centre of the footprint |
| Triangles | 6,000 maximum |
| Materials | BusRed, Glass (dark, slightly reflective), Trim, Tyre, Headlight (emissive), Blind (emissive, texture with "24") |
| Priority view | The front. The bus is nearly always coming towards the player |
| Optional | Four wheel objects with origins on their axles, named `wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr` |

## 5. Black taxi

**ChatGPT prompt**

> Create an orthographic design sheet for a black London taxi for my mobile game Rush Hour, in the style of the attached concept art. Show four views on one sheet at exactly the same scale: front, left side, rear, and three-quarter front.
>
> The taxi: a traditional London black cab shape with a tall rounded roof, upright grille, round headlights, glossy black paint, chrome bumpers and door handles, dark tinted windows, and an amber roof sign that glows and reads TAXI. Slightly chunky, toy-like proportions.
>
> Style: stylised 3D game vehicle, clean shapes with soft bevels, smooth glossy paint, soft even studio lighting. Orthographic, no perspective distortion in the front, side and rear views. Plain light grey background. No manufacturer badges, no real brand names, no number plate text. Landscape image, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset ID / file | `LDN_Vehicle_Taxi_Black` / `ldn_vehicle_taxi_black.glb` |
| Size | 4.6 long x 1.85 wide x 1.8 high |
| Pivot | Ground, centre |
| Triangles | 3,500 maximum |
| Materials | TaxiBlack (glossy), Glass, Chrome, Tyre, Headlight (emissive), TaxiSign (emissive amber) |

## 6. Delivery van and hatchback

**ChatGPT prompt**

> Create a design sheet with two vehicles for my mobile game Rush Hour, in the style of the attached concept art. Top row: a white delivery van. Bottom row: a small five-door hatchback car in mid blue. For each vehicle show three orthographic views at the same scale: front, left side, rear.
>
> The van: boxy panel van, white body with one plain coloured stripe along the side, no lettering, dark windows, black bumpers. The hatchback: compact city car, rounded friendly shape, dark windows, silver wheels. Both slightly chunky and toy-like.
>
> Style: stylised 3D game vehicles, clean shapes with soft bevels, smooth paint, soft even studio lighting. Orthographic, no perspective distortion. Plain light grey background. No manufacturer badges, no company names, no logos, no number plate text. Landscape image, high resolution.

**Blender specification**

| Field | Van | Hatchback |
| --- | --- | --- |
| Asset ID | `LDN_Vehicle_Van_Delivery` | `LDN_Vehicle_Car_Hatchback` |
| File | `ldn_vehicle_van_delivery.glb` | `ldn_vehicle_car_hatchback.glb` |
| Size | 5.4 x 2.05 x 2.3 | 4.1 x 1.8 x 1.5 |
| Triangles | 3,000 | 3,000 |
| Tintable | Stripe material `LDN_MAT_VanStripe` | Body material `LDN_MAT_CarBody` |
| Pivot | Ground, centre | Ground, centre |

## 7. Obstacle sheet A: roadworks set

**ChatGPT prompt**

> Create a game asset sheet of five roadworks obstacles for my mobile game Rush Hour, in the style of the attached concept art. Arrange them in a row with clear space between them, each shown in a three-quarter view from slightly above, with a small straight-on front view beneath it:
> 1. A red and white striped construction barrier board on two wooden A-frame legs, about waist height and 2.3 metres wide.
> 2. Three orange traffic cones with two white reflective bands and square bases.
> 3. A wooden kicker ramp made of plywood on a timber frame, 2.3 metres wide and 3.2 metres long, rising to about 1 metre, with large white chevron arrows painted on its surface pointing up the slope.
> 4. A bright yellow steel builder's skip, slightly battered, with rubble and timber in it, 3.4 metres long.
> 5. A fenced roadworks pit: a rectangle of red and white plastic barriers around a hole in the road with a pile of rubble, a blue round arrow sign and two cones.
>
> Style: stylised 3D game props, chunky simple shapes with soft bevels, saturated colours, light wear and scuffs, soft even studio lighting. Plain light grey background. No words, no logos, no brand names. Landscape image, high resolution.

**Blender specification**

| Asset ID | File | Collision box L x W x H (m) | Triangles | Notes |
| --- | --- | --- | --- | --- |
| `LDN_Obstacle_Barrier` | `ldn_obstacle_barrier.glb` | 0.5 x 2.3 x 0.95 | 800 | Must look hoppable: nothing above 0.95 m |
| `LDN_Obstacle_TrafficCone` | `ldn_obstacle_traffic_cone.glb` | one cone 0.40 x 0.40 x 0.70 | 600 | Blockout exists. This is the art pass on the same file |
| `LDN_Obstacle_Ramp` | `ldn_obstacle_ramp.glb` | 3.2 x 2.3, 0 to 0.95 at the far lip | 500 | Low end faces the player (towards -Y in Blender). Straight slope |
| `LDN_Obstacle_Skip` | `ldn_obstacle_skip.glb` | 3.4 x 1.9 x 1.5 | 900 | Must look solid and too tall to hop |
| `LDN_Obstacle_Roadworks` | `ldn_obstacle_roadworks.glb` | 3.6 x 2.3 x 1.3 | 1,500 | One joined object |

## 8. Obstacle sheet B: street hazards

**ChatGPT prompt**

> Create a game asset sheet of eight street obstacles for my mobile game Rush Hour, in the style of the attached concept art. Arrange them in two rows of four with clear space between them, each in a three-quarter view from slightly above:
> 1. An open rectangular road drain: a cast-iron grate frame set in tarmac with the grate missing, dark water below.
> 2. A round manhole with its cast-iron cover slid half off, showing a dark hole.
> 3. A wide pothole in tarmac with broken edges and a little water in it.
> 4. A low scaffolding gantry: two steel pole towers with a boarded walkway and green netting across the top, with clear space underneath just high enough to duck under on a bike (clearance about 1.2 metres).
> 5. A stack of plastic delivery crates in red, blue and yellow, knee to waist height.
> 6. A fallen tree branch with autumn leaves lying across the road, about 2.3 metres long.
> 7. A row of four black cast-iron street bollards with gold bands.
> 8. A wooden market stall with a red and white striped canvas roof and crates of fruit and vegetables.
>
> Style: stylised 3D game props, chunky simple shapes with soft bevels, saturated colours, light wear, soft even studio lighting. Plain light grey background. No words, no logos, no brand names. Landscape image, high resolution.

**Blender specification**

| Asset ID | File | Collision box L x W (m), bottom to top | Triangles |
| --- | --- | --- | --- |
| `LDN_Obstacle_DrainGrate` | `ldn_obstacle_drain_grate.glb` | 1.5 x 1.9, 0 to 0.12 | 500 |
| `LDN_Obstacle_Manhole` | `ldn_obstacle_manhole.glb` | 1.2 x 1.3, 0 to 0.12 | 500 |
| `LDN_Obstacle_Pothole` | `ldn_obstacle_pothole.glb` | 1.3 x 1.7, 0 to 0.12 | 400 |
| `LDN_Obstacle_Scaffold` | `ldn_obstacle_scaffold.glb` | 1.2 x 2.5, 1.2 to 3.0 | 1,200 |
| `LDN_Obstacle_Crates` | `ldn_obstacle_crates.glb` | 0.9 x 1.9, 0 to 0.8 | 700 |
| `LDN_Obstacle_Branch` | `ldn_obstacle_branch.glb` | 0.8 x 2.3, 0 to 0.5 | 900 |
| `LDN_Obstacle_Bollards` | `ldn_obstacle_bollards.glb` | 0.45 x 2.2, 0 to 1.05 | 600 |
| `LDN_Obstacle_MarketStall` | `ldn_obstacle_market_stall.glb` | 2.6 x 2.3, 0 to 2.5 | 1,500 |

Ground hazards (drain, manhole, pothole) are flat decals with a shallow rim:
model them as a thin piece that sits 1 cm above the road. The scaffold's poles
stand outside the lane (wider than 2.5 m) so nothing solid is below 1.2 m in
the lane.

## 9. Road surface and markings

**ChatGPT prompt**

> Create a top-down, perfectly flat orthographic texture of a London street for a mobile game, in the style of the attached Rush Hour concept art. The image shows one straight section of road viewed from directly above, with the direction of travel running from the bottom of the image to the top. It must tile seamlessly from top to bottom.
>
> Layout from left to right: beige stone paving slabs (pavement), a grey granite kerb, two parallel red lines painted next to the kerb, dark blue-grey wet tarmac with three traffic lanes separated by bold white dashed lines, two parallel red lines, a grey granite kerb, beige stone paving slabs. The tarmac is damp after rain, with a few shallow puddles of irregular shape reflecting pale blue sky, some scattered yellow and orange autumn leaves, and subtle tyre marks. No vehicles, no people, no shadows from objects, no manhole covers.
>
> Style: stylised hand-painted game texture, clean and readable, saturated but not noisy, even flat lighting with no directional shadows. Tall portrait image, ratio 1:2, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset ID / file | `LDN_Road_Straight40` / texture `ldn_road_camden_basecolor.png` |
| Texture size | 1024 x 2048, tiles along the length |
| Real size it covers | 16.2 m wide (3.6 pavement + 9.0 road + 3.6 pavement) x 40 m long |
| Lane lines | At 1.3 m either side of the centre line (lanes are 2.6 m wide) |
| Second map | Roughness map, same layout: puddles nearly black (mirror), damp tarmac dark grey, dry slabs light grey. Claude can derive this from the colour map |
| Geometry | The game builds the road mesh itself, including bends. Only the textures are needed |

A separate request for the zebra crossing is not needed: the game paints the
crossing, zig-zags and tactile paving over the road, and they can be matched
to the new texture's style.

## 10. Shopfront kit

**ChatGPT prompt**

> Create a sheet of six London high-street building fronts for my mobile game Rush Hour, in the style of the attached concept art. Show them side by side as flat, straight-on orthographic front elevations at the same scale, like a row of terraced shops. Each is three storeys: a shop on the ground floor and two floors of windows above, with a parapet or roofline on top.
>
> 1. A record shop: red brick, navy shopfront, yellow hand-painted sign.
> 2. A café: yellow London stock brick, red shopfront, striped red and white awning.
> 3. A bicycle shop: teal painted brick, cream shopfront, a bike displayed in the window.
> 4. A greengrocer: cream render, green shopfront, striped green and white awning, crates of produce outside.
> 5. A tattoo and piercing studio: dark painted brick, purple shopfront, neon-style sign.
> 6. A vintage clothes shop: red brick with a large colourful abstract mural on the upper floors, orange shopfront.
>
> Use these invented shop names on the signs: LOCK RECORDS, CANAL CAFE, CHALK CYCLES, NAZ GROCERS, TOWPATH TATTOO, VINYL & INK. Sash windows with white frames on the upper floors, some lit warmly from inside.
>
> Style: stylised 3D game buildings, chunky and slightly exaggerated, clean shapes, saturated colours, soft afternoon light from the upper right. Completely flat front view with no perspective. Plain light grey background above the rooflines. No real brand names or logos. Wide landscape image, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset IDs | `LDN_Building_Shopfront_A` to `_F` |
| Size each | 8.0 wide x 9 to 11 high x 1.5 deep |
| Pivot | Front-left corner at pavement level |
| Triangles | 1,500 each |
| Depth | Shop window recessed 0.3 m, fascia sign proud by 0.15 m, awning projecting 1.2 m, window sills and parapet as real geometry. Everything else is texture |
| Texture | One 2048 atlas shared by all six |
| Back and sides | Not needed. Only the front and 1.5 m of side return are ever seen |
| Modularity | Ground-floor shop, upper floors and parapet as three stacked pieces per building so they can be mixed |

## 11. Street furniture sheet

**ChatGPT prompt**

> Create a game asset sheet of ten pieces of London street furniture for my mobile game Rush Hour, in the style of the attached concept art. Arrange them in two rows of five with clear space between them, all at the same scale, each in a three-quarter view:
> 1. A classic red London telephone box.
> 2. A red cylindrical pillar post box with a black base.
> 3. A black Victorian-style lamp post with a lantern top and a Union Jack flag hanging from a side bracket.
> 4. A black cast-iron bollard with a gold band.
> 5. A wooden park bench with black cast-iron ends.
> 6. A black litter bin with a gold band.
> 7. A bus stop: a glass shelter with a red roof edge and a tall pole with a plain red circular sign.
> 8. A Belisha beacon: a black and white banded pole with an amber globe on top.
> 9. A street tree with a thick chunky canopy of yellow and orange autumn leaves, in a square of soil with a low iron surround.
> 10. A black iron cycle stand with two bicycles locked to it.
>
> Style: stylised 3D game props, chunky simple shapes with soft bevels, saturated colours, soft even studio lighting. Plain light grey background. No words, no logos, no real transport symbols. Landscape image, high resolution.

**Blender specification**

| Asset ID | Size W x D x H (m) | Triangles | Notes |
| --- | --- | --- | --- |
| `LDN_Prop_PhoneBox` | 0.9 x 0.9 x 2.5 | 800 | |
| `LDN_Prop_PillarBox` | 0.5 x 0.5 x 1.6 | 400 | |
| `LDN_Prop_LampPost` | 0.4 x 0.4 x 6.0 | 500 | Flag is a separate object |
| `LDN_Prop_Bollard` | 0.2 x 0.2 x 1.0 | 150 | |
| `LDN_Prop_Bench` | 1.8 x 0.6 x 0.9 | 400 | |
| `LDN_Prop_Bin` | 0.6 x 0.6 x 1.1 | 300 | |
| `LDN_Prop_BusStop` | 3.2 x 1.4 x 2.6 | 600 | |
| `LDN_Prop_BelishaBeacon` | 0.3 x 0.3 x 2.7 | 300 | Globe has its own emissive material, `LDN_MAT_BeaconGlobe`, so the game can flash it |
| `LDN_Prop_Tree_Autumn_A` | 4.5 x 4.5 x 6.5 | 900 | Canopy from 6 to 10 merged rounded lumps, not leaf cards |
| `LDN_Prop_CycleStand` | 1.8 x 0.6 x 1.1 | 700 | |

## 12. Camden bridge and railway arches

**ChatGPT prompt**

> Create a design sheet for two pieces of Camden railway architecture for my mobile game Rush Hour, in the style of the attached concept art (the design board shows the bridge).
>
> Top half: a Victorian iron railway bridge crossing a street, seen straight on from the road as a flat orthographic front elevation. A deep riveted steel girder painted dark teal-blue spans the whole width, carrying the word CAMDEN in large cream capital letters. It rests on red-brick abutments with stone caps at both sides. The underside is in shadow.
>
> Bottom half: a row of three red-brick railway arches seen straight on, as used for market units. One arch has a black roller shutter covered in colourful abstract graffiti, one is an open market unit with hanging clothes and warm lights, one is a café with a striped awning.
>
> Style: stylised 3D game architecture, chunky and slightly exaggerated, saturated colours, soft afternoon light. Flat front views with no perspective. Plain light grey background. No real brand names or logos; graffiti is abstract shapes and colours with no readable words. Landscape image, high resolution.

**Blender specification**

| Asset ID | Size (m) | Triangles | Notes |
| --- | --- | --- | --- |
| `LDN_Set_CamdenBridge` | Spans 16.2 clear between abutments, underside 5.2 above the road, girder 2.2 deep, deck 9 along the road | 2,500 | Pivot at road centre under the middle of the deck. Lettering on both faces |
| `LDN_Building_RailwayArch_A` to `_C` | 8.0 wide x 7.0 high x 2.0 deep each | 1,200 each | Same pivot rule as shopfronts. Arch recess is real geometry |

## 13. Pedestrians

**ChatGPT prompt**

> Create a character line-up sheet of six pedestrians for my mobile game Rush Hour, in the same style and proportions as the main character in the attached concept art. Show them standing side by side at the same scale, each with a front view and, slightly smaller beside it, a side view:
> 1. A commuter in a navy coat with a takeaway coffee and a shoulder bag.
> 2. A shopper carrying two bright shopping bags.
> 3. A tourist with a camera around their neck, a sun hat and a small rucksack.
> 4. A jogger in a bright yellow top, shorts and headphones.
> 5. An older person in a flat cap and scarf with a tartan shopping trolley.
> 6. A teenager in a school blazer with a rucksack, looking at a phone.
>
> A mix of ages, genders and ethnicities typical of London. Friendly, simple faces.
>
> Style: stylised 3D game characters, chunky proportions, simpler than the main character, clean shapes, saturated colours, soft even studio lighting. Plain light grey background. No text, no logos, no brand names. Landscape image, high resolution.

**Blender specification**

| Field | Value |
| --- | --- |
| Asset IDs | `LDN_Ped_Commuter`, `_Shopper`, `_Tourist`, `_Jogger`, `_Elder`, `_Student` |
| Height | 1.55 to 1.80 m |
| Triangles | 2,500 each (several are on screen together) |
| Skeleton | One shared 20-bone skeleton for all six |
| Clips | `walk` (loop, 1.0 s), `jog` (loop, 0.7 s), `idle` (loop), `startle` (0.5 s, a step back with hands up) |
| Texture | One 1024 atlas shared by all six |

Pedestrians are in the game from version 0.3.0 as code-made placeholders:
commuter, shopper, tourist, jogger, granny, builder, student and chef. They
step onto the crossing, leap out of the rider's way with their arms up, then
shake a fist and shout. If the sheet can show those eight, each with an angry
shouting face as well as a neutral one, the models can replace them one for one.

## 14. HUD portrait

**ChatGPT prompt**

> Create a circular character portrait icon for the HUD of my mobile game Rush Hour, matching the main character in the attached concept art: a young Black British cyclist with short twisted hair, a red backwards cap and a red hoodie with a grey hood, smiling confidently, head and shoulders, facing slightly to the right. Sky-blue gradient background inside the circle, thick white ring around it with a thin red outer ring. Stylised 3D game art, clean shapes, saturated colours. Transparent background outside the circle. Square image, 1024 x 1024.

**Specification:** `ldn_ui_portrait_rider01.png`, exported at 256 x 256 with
transparency. Shown at 58 to 66 px, so the face must read at that size.

## 15. Logo

**ChatGPT prompt**

> Design a logo for a mobile arcade game called RUSH HOUR. Two words stacked: RUSH on top in bold white italic capitals with a thick navy outline; HOUR below, the same width, in white italic capitals on a slanted bright red rounded banner with a white border. The whole logo tilts up to the right by about four degrees and has a sense of speed: add two or three short speed lines on the left, a small bicycle wheel motif beside the letters, and turn the O of HOUR into a simple clock face with its hands at half past five. Keep every letter fully readable. Colours: red #E4002B, navy #12203F, white, with a small gold star accent. Flat vector style with a slight 3D bevel, suitable for an app icon and a title screen. Transparent background. No other text. Wide landscape image, high resolution.

**Specification:** `ldn_ui_logo.png`, 1600 px wide, transparent. Also a square
crop for an app icon later.

## 16. Coin and HUD kit

**ChatGPT prompt**

> Create a HUD element sheet for my mobile game Rush Hour, matching the HUD in the attached concept art. On a transparent background, with clear space between each element:
> 1. A gold coin with an embossed five-pointed star, seen straight on, glossy with a darker gold rim.
> 2. A red heart with a white outline, and the same heart as an empty dark outline.
> 3. A wide navy rounded pill with a white border, empty inside.
> 4. An orange-to-yellow rounded pill with a white border, empty inside.
> 5. A round navy pause button with a white border and two white bars.
> 6. A green segmented progress bar in a navy frame with a white border, eight segments, five filled.
> 7. Two round touch buttons, navy and semi-transparent with a white border, empty inside.
>
> Style: chunky, glossy mobile game interface, soft drop shadows, saturated colours. No text or numbers on any element. Landscape image, high resolution.

**Specification:** cut into separate PNGs named `ldn_ui_<element>.png`. The
coin doubles as the texture for the 3D coin (`LDN_Pickup_Coin`, 0.86 m across,
300 triangles, same face on both sides).

## 17. Sky and skyline

**ChatGPT prompt (skyline)**

> Create a wide, flat silhouette-style illustration of a distant London skyline for the background of my mobile game Rush Hour, in the style of the attached concept art. From left to right: low rooftops and chimneys, a tall Gothic clock tower inspired by Big Ben, a long Gothic parliament-style roofline with small spires, a large observation wheel inspired by the London Eye, and more low rooftops. Everything is far away and softened by pale blue atmospheric haze, lighter towards the bottom. Soft warm sunlight from the right on the edges of the towers. Transparent background above and around the buildings: no sky, no clouds, no ground. Very wide landscape image, ratio 2:1, high resolution.

**ChatGPT prompt (sky)**

> Create a seamless 360-degree equirectangular sky panorama for a mobile game: a bright autumn afternoon in London just after rain. Deep blue at the top fading to pale blue-white at the horizon, with scattered soft white and pale gold clouds, slightly thicker towards the horizon. The sun is about 36 degrees above the horizon and sits one third of the way in from the left edge of the image. The lower half of the image, below the horizon, is plain pale grey. Stylised and painterly, clean, not photorealistic. Ratio exactly 2:1, high resolution, left and right edges must match so the image wraps seamlessly.

**Specification:** `ldn_backdrop_skyline.png` 2048 x 1024 with transparency;
`ldn_sky_camden_afternoon.jpg` 2048 x 1024. ChatGPT often fails to make a true
seamless panorama. If the edges do not match, Claude can blend the seam or keep
the painted sky.

## 18. Angry drivers

**ChatGPT prompt**

> Create a character sheet of six angry London drivers for my mobile game Rush Hour, in the same chunky stylised 3D style and proportions as the main character in the attached concept art. Each one is shown from the chest up, leaning out of a car window frame with one arm out, shaking a clenched fist, mouth open mid-shout, eyebrows furious. They are comic and exaggerated, like cartoon road rage: funny, not frightening. No weapons, no rude gestures, an open shouting mouth only.
> The six, left to right: 1. a bald black-cab driver in his fifties with a flat cap and a grey moustache; 2. a bus driver in a navy uniform jumper and tie; 3. a delivery van driver in a yellow high-visibility vest and a beanie; 4. a woman in her thirties in a smart blazer, sunglasses pushed up on her head; 5. an older woman with curly grey hair and big glasses; 6. a young man in a tracksuit top with headphones round his neck. Mixed ethnicities, as in London.
> Top row: all six seen from the front. Bottom row: the same six seen from the side, same size and same pose, so the two rows match exactly. Under the two rows, one extra drawing: a clenched fist and forearm on its own, seen from the side, front and back.
> Style: stylised 3D game characters, big heads, big hands, clean simple shapes with soft bevels, saturated colours, soft even studio lighting. Plain light grey background. No text, no logos, no real company uniforms or badges. Wide landscape image, high resolution.

**Blender specification** (`LDN_Character_Driver_A` to `F`,
`ldn_character_driver_a.glb` and so on)

- Head and shoulders only, cut off flat at the chest: about 0.75 m tall and
  0.6 m wide, deliberately one and a half times life size so the joke reads at
  speed on a phone. One arm, 0.8 m from shoulder to fist.
- Origin where the shoulder meets the door, on the window sill. Facing +Y.
  The game places it at the right-hand (UK driver's) window and mirrors it for
  the passenger side.
- 900 triangles each. One 512 atlas shared by all six.
- Either a small skeleton (spine, head, upper arm, forearm) with clips
  `lean_out` (0.3 s), `fist_shake` (loop) and `duck_back` (0.3 s), or simply a
  separate node called `arm` with its pivot at the shoulder: the game can shake
  that in code, as it does now.

**ChatGPT prompt (shout bubble)**

> Create a comic-book shout bubble for my mobile game Rush Hour: a wide spiky starburst shape, white inside with a thick navy outline and a small drop shadow, empty with no words in it. Flat graphic style, transparent background, landscape image, high resolution.

**Specification:** `ldn_ui_shout_bubble.png`, 512 x 256 with transparency. The
words ("OI!", "WATCH IT!" and so on) are set by the game in red italic capitals.

## 19. Power-up badges

**ChatGPT prompt**

> Create a game asset sheet of four power-up pickups for my mobile arcade game Rush Hour, in the style of the attached concept art. Each is a chunky, glossy round 3D badge with a thick white rim, shown in a three-quarter view on the top row and straight-on as a flat icon on the bottom row:
> 1. RUSH: bright orange badge with a yellow lightning bolt.
> 2. MAGNET: red badge with a white horseshoe magnet with yellow tips.
> 3. SHIELD: sky blue badge with a white shield.
> 4. DOUBLE: purple badge with a bold white "x2".
>
> Colours: orange #FF7A1A, red #E4002B, blue #39B8FF, purple #B46BFF. Each badge has a soft glow of its own colour. Clear space between them. Stylised 3D game props, saturated colours, soft even studio lighting. Transparent background. No other text. Landscape image, high resolution.

**Blender specification** (`LDN_Pickup_Rush`, `LDN_Pickup_Magnet`,
`LDN_Pickup_Shield`, `LDN_Pickup_Double`)

- A disc 0.9 m across and 0.18 m thick with the symbol raised on both faces.
  Origin at the centre. 400 triangles each, flat colours or one shared 256
  atlas, with an emissive material for the symbol.
- The flat icons from the bottom row are cut out as
  `ldn_ui_icon_rush.png` and so on at 128 x 128 for the HUD chips.

---

## 20. Road hazard warnings, and a pothole that is not a puddle

Added 29 November 2026 (version 0.13.0). Philip said the things in the road
that cost a life "need to be better telegraphed or a better image to be used
for them to make them not look like ordinary in the pavement". The game now
marks the pothole, the missing manhole cover and the open drain with warning
stripes and a floating HOP sign, both drawn in code as a stopgap. This sheet
would replace them with proper artwork.

Since 0.14.0 (30 November 2026) item 1 is done another way: the HOP sign is a
Blender model rendered by `tools/blender/make_ui.py`
(`assets/ui/ldn_ui_sign_hop.webp`). The stripes stay painted in code, as road
markings. Items 2 and 3, a pothole that is not full of water, are still worth
a sheet.

**ChatGPT prompt**

> Create a game asset sheet of four items for my mobile game Rush Hour, in the style of the attached concept art. Arrange them in one row with clear space between them, on a plain light grey background:
>
> 1. A floating warning marker: a chunky red-bordered white warning triangle with a bold dark navy exclamation mark, and hanging under it a small slanted yellow plate with the word "HOP" in bold dark navy italic capitals. Thick dark navy outline, glossy arcade style.
> 2. A pothole seen from above at an angle: a jagged hole in dark grey tarmac with broken, cracked edges, crumbled chunks of tarmac around the rim and a black, dry, deep-looking centre. No water in it.
> 3. The same pothole ringed with a rough circle of bright yellow spray paint, as road crews mark them.
> 4. A strip of yellow and black diagonal warning stripes, painted flat on tarmac, slightly worn.
>
> Stylised 3D game props, saturated colours, soft even studio lighting, readable at small size. No other text, no logos. Landscape image, high resolution.

**Blender specification** (`LDN_Obstacle_Pothole`, replacing the one from
sheet B, and `LDN_FX_HazardSign`)

- Pothole: the same footprint as now (1.3 m long, 1.7 m wide, nothing above
  0.12 m), 400 triangles, a dry black centre and broken edges, no water
  material. Origin on the ground at the centre.
- Sign: cut out of the sheet as `ldn_ui_hazard_hop.png`, 256 x 320 with a
  transparent background, for the sprite the game already floats over each
  hole.

---

## 21. Terraced house fronts

Added 30 November 2026 (version 0.14.0). The painted sheets went onto the
street in 0.14.0, and there is none for the terraced streets and the canal
side: those houses are made up from the shop sheet (its upper floors over
its own front doors). A sheet of their own would look better.

**ChatGPT prompt**

> Create a sheet of four London terraced house fronts for my mobile game Rush Hour, in exactly the painted style of the attached shopfront sheet. Show them side by side as flat, straight-on orthographic front elevations at the same scale, joined in one terrace with no gaps, on a plain light grey background. Each house is three storeys with a low parapet: a front door with a fanlight and two or three steps, a sash window beside it, and two floors of two sash windows above with white stone lintels. 1. Yellow London stock brick with a red door. 2. Red brick with a navy door. 3. White painted stucco with a teal door and black railings. 4. Dark brown brick with a yellow door and a window box of flowers. Warm evening light, glowing windows, saturated colours, no people, no cars, no text, no house numbers, no logos. Wide landscape image, high resolution.

**How it goes into the game.** Saved as
`art/sheets/rushhour_sheet_36_terraces.jpg`, cut into four fronts by
`tools/art/make_sheet_art.py` (a new `ldn_art_terraces.jpg`), and drawn into
the `terrace0` and `terrace1` cells by `FacadeAtlas.paint()` in place of the
made-up houses. No Blender work.

---

## 22 to 30. The three new districts (0.15.0)

Added 3 December 2026. Philip approved six new stages in two batches; the
first three are in the game as version 0.15.0. Each district takes three
sheets, all in the painted style of the Camden sheets (10, 12 and 17). The
rules for every one of them: flat, straight-on views; no people, no
vehicles; **no real company names, no real logos, no real transport
symbols**; any lettering is short, made up and in English.

How a sheet goes into the game: save the screenshot in `art/sheets/` under
the name given, run `python3 tools/art/make_sheet_art.py`, build. No code
changes and no Blender work. The layout matters, because the pictures are
cut by position:

- **Fronts** (2:1): six building fronts side by side at the same scale,
  joined with no gaps, each from roof line to pavement, with the pavement
  filling the bottom 7% of the picture.
- **Extras** (2:1): across the top quarter, one long strip of lettering to
  go on whatever spans the road; beneath it, four square tiles in a row,
  each able to repeat without a visible seam.
- **Skyline** (3:1): sky over a skyline, the skyline in the bottom third,
  fading into haze at the bottom edge.

### 22. The City: building fronts (made, sheet 27, in the game)

Six fronts in a bright morning: a glass office (HARGREAVE & PIKE) with a
revolving door, a stone bank with a clock (MERCER'S BANK), a coffee shop
with a striped awning (FLAT WHITE CITY), a black and white timbered pub (THE
QUILL & LEDGER), an iron and glass market arcade (POULTRY LANE MARKET) and a
second glass office (ONE CORNHILL YARD). The names are the sheet's own and
made up; nobody has searched for clashes with real businesses.

### 23. South Bank: building fronts (made, sheet 28, in the game)

Six fronts at sunset: a concrete arts centre (RIVERSIDE HALL), a graffiti
undercroft with a skate ramp, a bookstall under a striped awning (BRIDGE
BOOKS), a brick wharf warehouse with a hoist (TIDE GALLERY), an ice-cream
kiosk (99 FLAKES) and a blue-fronted fish restaurant (THE SALTY PIER). Made
up names, not searched for clashes.

### 24. Soho: building fronts (sheet 29)

> Create a sheet of six London building fronts for my mobile game Rush Hour, in exactly the painted style of the attached shopfront sheets. Night in Soho, in the rain. Show them side by side as flat, straight-on orthographic front elevations at the same scale, joined in one row with no gaps, each from its roof line down to the pavement, with a strip of wet pavement filling the bottom 7% of the picture, on a plain dark background. 1. A noodle bar with a pink neon sign reading NOODLES. 2. A small theatre with a lit canopy of bulbs and blank poster frames. 3. A record shop with a cyan neon sign reading RECORDS. 4. A late-night cafe with a yellow neon cup. 5. A jazz club with a red door and a blue neon trumpet. 6. A bakery in Chinatown with red and gold woodwork and round paper lanterns. Upper floors are dark brick with a few lit windows. Glowing neon, deep blue shadows, saturated colours, no people, no cars, no real shop names, no logos, no Chinese characters. Wide landscape image, 2:1, high resolution.

Saved as `art/sheets/rushhour_sheet_29_soho_fronts.jpg`.

### 25. The City: extras (sheet 30)

> Create a texture sheet for my mobile game Rush Hour in the painted style of the attached sheets, on a plain light grey background, 2:1 landscape. Across the top quarter: one long, flat, straight-on strip showing a glass and steel footbridge between two office towers, with the words THE CITY in tall silver letters along it. Beneath it, a row of four square tiles, each drawn flat and straight-on so it can repeat without a visible seam: 1. blue-green glass curtain wall with thin steel mullions; 2. pale Portland stone blocks; 3. dark polished granite; 4. a grey flat roof with vents. Cold blue morning light, no people, no logos.

Saved as `art/sheets/rushhour_sheet_30_city_extras.jpg`.

### 26. South Bank: extras (sheet 31)

> Create a texture sheet for my mobile game Rush Hour in the painted style of the attached sheets, on a plain light grey background, 2:1 landscape. Across the top quarter: one long, flat, straight-on strip showing a riveted iron railway bridge painted dark red, with the words SOUTH BANK in cream letters along it. Beneath it, a row of four square tiles, each drawn flat and straight-on so it can repeat without a visible seam: 1. board-marked grey concrete; 2. weathered yellow London brick; 3. dark wharf timber planks; 4. a slate roof. Warm sunset light, no people, no logos.

Saved as `art/sheets/rushhour_sheet_31_southbank_extras.jpg`.

### 27. Soho: extras (sheet 32)

> Create a texture sheet for my mobile game Rush Hour in the painted style of the attached sheets, on a plain dark background, 2:1 landscape. Across the top quarter: one long, flat, straight-on strip showing the top beam of a Chinatown gate, red lacquer with gold trim and green roof tiles, with the single word CHINATOWN in gold capital letters in English and no other writing. Beneath it, a row of four square tiles, each drawn flat and straight-on so it can repeat without a visible seam: 1. dark wet brick at night; 2. painted black shopfront timber; 3. glazed green roof tiles; 4. a dark flat roof. Night, rain, no people, no logos, no Chinese characters.

Saved as `art/sheets/rushhour_sheet_32_soho_extras.jpg`.

### 28. The City: skyline (sheet 33)

> Create a wide backdrop for my mobile game Rush Hour in the painted style of the attached skyline sheet, 3:1 landscape. A clear, cold blue morning sky with a low pale sun and a few thin clouds. In the bottom third, a skyline of invented glass towers of different shapes and a few cranes, with one old stone dome among them, fading into pale haze at the bottom edge. No text, no logos, no real buildings copied exactly.

Saved as `art/sheets/rushhour_sheet_33_city_skyline.jpg`.

### 29. South Bank: skyline (sheet 34)

> Create a wide backdrop for my mobile game Rush Hour in the painted style of the attached skyline sheet, 3:1 landscape. A sunset sky, orange at the horizon rising through pink to deep blue, with long thin clouds lit from below. In the bottom third, a river skyline in silhouette: a big observation wheel, a clock tower, the two towers of a bascule bridge, warehouses and cranes, fading into warm haze at the bottom edge. No text, no logos.

Saved as `art/sheets/rushhour_sheet_34_southbank_skyline.jpg`.

### 30. Soho: skyline (sheet 35)

> Create a wide backdrop for my mobile game Rush Hour in the painted style of the attached skyline sheet, 3:1 landscape. A rainy night sky, deep blue-violet with low clouds lit pink and orange from the city below, and a faint moon. In the bottom third, a skyline of dark rooftops, chimney pots, a tall thin tower with a ring of lights near its top, and scattered lit windows, fading into a violet glow at the bottom edge. No text, no logos.

Saved as `art/sheets/rushhour_sheet_35_soho_skyline.jpg`.

### Characters and props of the new districts (not requested yet)

The banker, the living statue, the lion and its two drummers, the courier,
the pigeons, the crane's load, the pedicab, the coffee cart and the theatre
rope are code-made placeholders. Philip has not yet said whether they
should become Blender models from a ChatGPT sheet (as the eight pedestrians
were) or generated character models (Higgsfield credits: ask first).

---

## What Claude does when art arrives

1. Saves the approved sheet in `art/reference/`.
2. Builds a blockout by script at the exact size and pivot, then the model.
3. Exports the GLB, plugs it into the asset manager, updates
   `ASSET_MANIFEST.md` and `CHANGELOG.md`.
4. Checks it in the game beside the placeholder and sends a screenshot.

Hand-modelled detail on the character will be the slowest part. If Philip
prefers, the rider and bike can instead be modelled by a Blender artist from
requests 1 to 3 and the specifications above; the game will load the GLB
either way.
