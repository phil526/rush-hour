# Rush Hour: Blender pipeline

How an asset goes from concept art to the game. Since 0.6.0 (28 November
2026) every vehicle, pedestrian, tree, piece of street furniture, obstacle,
coin, power-up token and the BMX has been through every step below, so the
route is proven sixteen files over. (0.9.0 added no models; it is the first version to use the bus stop shelter from the street kit in play, at the new bus stops.)

**Read this first.** The models are built by **Python scripts that drive
Blender** (`tools/blender/make_*.py`), not sculpted by hand. They follow the
ChatGPT sheets for shape, proportion and colour, but they are chunky toy-style
approximations, not copies of the paintings. A modeller can open any `.blend`
in `assets/blender/` and refine it; as long as the object names, origins and
material names stay the same, exporting over the `.glb` is all it takes.

## 1. Concept (ChatGPT)

The art sheets are made in Philip's ChatGPT chat "Endless Runner Games"
(prompts in `docs/ART_REQUESTS_PHASE2.md`, plus the ones sent on 28 November
that are recorded in CHANGELOG.md). Sheets are saved in `art/sheets/`; the
original character and world boards are in `art/reference/`.

ChatGPT can only be reached through Philip's own Chrome, and its pictures
cannot be downloaded from there, so each sheet in `art/sheets/` is a
**screenshot of the picture as shown on his screen** (1374 x 687 for a 2:1
sheet, 2061 x 687 for a 3:1 sheet joined from two screenshots with
`tools/art/stitch.py`). That is enough to model from. For a sheet that is to
be used as a texture, ask Philip to download the full-size picture from
ChatGPT and put it in the project folder.

### District sheets (0.15.0)

A district needs three pictures, named in `DISTRICT_SHEETS` in
`tools/art/make_sheet_art.py`: **fronts** (2:1, six building fronts side by
side from roof to pavement, the pavement in the bottom 7%), **extras** (the
lettering that goes over the road in a strip across the top, and four
square, repeatable tiles in a row beneath it) and **skyline** (3:1, sky and
skyline). Save each screenshot in `art/sheets/` under its name, run
`python3 tools/art/make_sheet_art.py`, and build. Whatever is missing is
drawn in code as a temporary stand-in. Sheets 27 (City fronts) and 28 (South
Bank fronts) are in; 29 to 35 are requests 24 to 30 in
`docs/ART_REQUESTS_PHASE2.md`.

The new people and props of 0.15.0 (banker, living statue, lion, drummer,
courier, pigeons, crane load, pedicab) are code-made placeholders. To
replace one, follow steps 2 to 4 below as for any other model; the ids are
in ASSET_MANIFEST.md, "What 0.15.0 added".

## 2. Model (Blender, by script)

Set up once (no Blender application is needed):

```bash
python3 -m venv .venv && .venv/bin/pip install bpy     # Blender 5.3 as a Python module
```

Then one script per family:

| Script | Makes | Art sheet |
| --- | --- | --- |
| `make_bus.py` | the double-decker | 04 |
| `make_cars.py [taxi\|van\|car]` | taxi, van, hatchback | 05, 06 |
| `make_pedestrians.py` | the eight people, five parts each | 13 |
| `make_street.py` | `ldn_kit_street`: three trees and eleven props | 11 |
| `make_obstacles.py` | `ldn_kit_obstacles`: twelve obstacles | 07 |
| `make_pickups.py` | `ldn_kit_pickups`: coin and four tokens | 02, coin 07 |
| `make_matcap.py` | the coin's polished gold look: `assets/textures/ldn_matcap_gold.jpg`, and the picture `art/renders/coin.png` (0.11.0) | none |
| `make_bmx.py` | the BMX in four parts | 02 |

```bash
.venv/bin/python tools/blender/make_street.py            # writes the .blend and the .glb
.venv/bin/python tools/blender/make_street.py --render   # and pictures in art/renders/
LDN_TRIS=1 .venv/bin/python tools/blender/make_bus.py    # prints triangles part by part
```

`ldn_common.py` resets the scene, makes materials and saves and exports.
`ldn_kit.py` is the modelling kit the scripts share: boxes, cylinders, balls,
tubes, capsules, lettering, wheels, `cage` (a car body lofted from rings of
points and smoothed), `fit` (scale to an exact size), `hit` and `stud` (place
a detail on a surface by ray cast) and `render` (a Cycles picture, about five
seconds each on the processor).

Conventions, the same for every asset:

- **Units.** Metric, 1 unit = 1 metre. Build at real size.
- **Up and forward.** Z is up. The asset's front faces **+Y**. The exporter
  turns +Y into -Z, which is the game's direction of travel. (For an oncoming
  vehicle the game turns the model round itself.)
- **Origin.** On the road surface, at the centre of the footprint. Parts that
  move are separate objects with their origins on the joint: a pedestrian's
  legs at the hips and arms at the shoulders; the BMX's steering assembly on
  the head tube, its crank at the bottom bracket, its wheel at the axle.
- **Transforms.** Apply rotation and scale before export.
- **Names.** Object `LDN_<Category>_<Name>`. Materials `LDN_MAT_<Name>`.
- **Materials.** Principled BSDF with a **flat base colour and no texture**.
  The game reads each material's colour and bakes it into vertex colours, so
  a model draws in one call with the game's own lighting. A material the game
  recolours has a fixed name: `LDN_MAT_CarPaint`, `LDN_MAT_VanStripe`,
  `LDN_MAT_Awning`.
- **Kits.** Several small models can share one file: each is its own object,
  standing in a row. The game takes them by name and ignores where they stand.
- **Size.** Fill the collision box in the manifest. Gameplay collision comes
  from that box, not from the mesh.

## 3. Export

The scripts export for you (`save_and_export`). By hand it is File > Export >
glTF 2.0: glTF Binary (`.glb`), Selected Objects, +Y Up, Apply Modifiers.
The `.blend` goes in `assets/blender/` and the `.glb` in `assets/models/`.

## 4. Plug it into the game

In `src/render/AssetManager.ts`:

1. Import the file: `import streetKitUrl from '../../assets/models/ldn_kit_street.glb?url';`
2. Add it to `MODEL_FILES` with its status.
3. Use it through `assets.baked(id, objectName?, tints?)`, which returns one
   geometry with vertex colours plus the object's origin, or `null` when the
   model did not load or 3D models are switched off. Every caller keeps its
   code-made version for that case:
   - obstacles: a row in `OBSTACLE_MODELS` (kit, object, positions of copies,
     optional tint);
   - vehicles: a row in `VEHICLE_MODELS`;
   - street furniture: `layout.prop(name, s, x, y, turn, scale)` in
     `src/render/RoadView.ts`;
   - pedestrians: `modelParts()` in `src/render/pedestrians.ts`;
   - coin and tokens: `EntityViews.rebuild()` and `makePickup()`;
   - the BMX: `GameStateManager.applyBike()` and `CyclistView.setBike()`.

If a file fails to load, the code-made version is used and the error is
listed in `assets.errors` (visible with `?test`). Settings has a "3D models"
switch, and `?nomodels` forces the code-made versions, so the two can be
compared.

Then update the row in `ASSET_MANIFEST.md` and add a line to `CHANGELOG.md`.

### The polished coin (0.11.0)

The other models are flat colours lit by the game's sun. The coin is the one
exception, because Philip asked for "that nice polished look" and real
reflections on two hundred coins are too much for a phone:

- `make_pickups.py` builds the coin so that light has something to slide
  over: a rounded rim (smooth), a slightly domed field, and the bicycle from
  sheet 07 as ridges with a sharp crest (flat facets).
- `make_matcap.py` sets up a small studio in Blender (a soft box above, a
  strip light each side, a warm glow from below, an amber backdrop), renders
  a polished gold ball in it with Cycles at 256 pixels, and saves the ball as
  `assets/textures/ldn_matcap_gold.jpg`. `--matcap-only` skips the second
  render, `art/renders/coin.png`, which is the coin itself in that studio.
- The game draws the coin with a matcap material: each point of the coin
  takes the colour of the point on the ball that faces the camera the same
  way. As the coin spins the highlights travel across it. The three coin
  materials become light tints of that picture (`COIN_TINTS` in
  `EntityViews.ts`), and `EntityViews.polishCoins()` switches the finish on
  when the picture has loaded.
- To change the look, change the lights or the gold in `make_matcap.py`, run
  it, and `npm run build`. `node scripts/scene.mjs coins` photographs a line
  of coins in the street.

## 5. Check

- Look at the render in `art/renders/` beside the sheet.
- `npm run build` then `npm run e2e`. The section "Blender models in the
  game" asserts that every object the game asks for exists, that models are
  on the road, and that switching 3D models off and on works mid-run.
- `node scripts/scene.mjs oncoming` (or `crossingFar`, `stopped`, `pickup`,
  `all`) for a screenshot of it in the street: right size, sits on the road,
  faces the right way, reads clearly at 60 m. The script prints draw calls and
  triangles.

Checked on 28 November 2026 with the `bpy` 5.3 Python module. The scripts
have **not** been run inside the Blender application itself; they use only
standard operators, so they should behave the same.

## Pictures for the interface (0.14.0)

Not everything Blender makes for the game is a model in the street.
`tools/blender/make_ui.py` builds small models and photographs them for the
page to use as pictures:

```bash
.venv/bin/python tools/blender/make_ui.py      # about a minute and a half
```

| Picture (assets/ui/) | Model | Notes |
| --- | --- | --- |
| ldn_ui_btn_plate_yellow.webp, _red | A leaning rounded slab on a navy base | 512 x 200. The page stretches it from its middle (`border-image`), so the corners must stay inside the slices given in `ui.css`: change the model's size and those numbers change too |
| ldn_ui_btn_round_yellow.webp, _red, _orange | A domed cap in a navy bezel; the red one sits flatter (pressed) | 256 x 256, the button fills 80% of the picture |
| ldn_ui_icon_rush.webp and three more | The pickup tokens from `make_pickups.py`, laid face up | 128 x 128 |
| ldn_ui_sign_hop.webp | Warning triangle, exclamation mark, HOP plate (Bungee lettering) | 256 x 320 |

One studio serves them all: a soft box above and behind (its reflection is
the shine across the top), a weak fill, an even sky, a floor that only
catches the shadow, a transparent background, and a camera looking down from
15 degrees in front of straight above so the front wall of each button
shows. Cycles on the processor, 160 to 200 samples. The PNG renders are kept
in `art/renders/ui/`, with two sheets to look at (`ui_buttons.png`,
`ui_icons.png`).

The painted street pictures are not Blender work: `tools/art/make_sheet_art.py`
cuts them from the ChatGPT sheets with Pillow.

## Rigged character (Phase 3)

Since 0.11.0 the taxi, van and bus drivers are generated models too (posed at their windows by `poseCharacter` in `src/render/extras.ts`). Since 0.10.0 his little sister (the home screen passenger) is a generated model made the same way. Since 0.4.0 the rider is a generated model (Higgsfield, from the character
sheet; `tools/rider3d/README.md`), posed by code in `src/render/RiderModel.ts`.
A Blender-made rider can replace it with no code changes if it is one skinned
mesh, stands facing +Z with its feet on the ground, and names its bones in the
usual way (Hips, Spine, neck, Head, LeftUpLeg, LeftLeg, LeftFoot, LeftArm,
LeftForeArm, LeftHand and the Right ones). Keep the texture as a separate
JPEG (see `tools/rider3d/prep_glb.py`).

Authored clips are not started. The plan the code is ready for:

- One GLB with the mesh, a skeleton and one action per clip named as in the
  manifest (`pedal`, `coast`, `jump` and so on).
- `AnimationManager.bindClips(root, clips)` maps the game's animation states
  to those clip names and cross-fades between them. This code path has not
  been exercised yet and should be expected to need work when the first
  rigged model arrives.
- The bike stays a separate GLB with named nodes so wheels, cranks and bars
  are turned by the bicycle controller rather than by baked animation.
- Hands and feet will need to follow the bars and pedals. Either bake that
  into the clips with the bike in the scene, or keep the code-driven limb
  placement the placeholder uses.
