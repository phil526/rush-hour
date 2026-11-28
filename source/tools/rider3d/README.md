# The 3D rider: how he was made, and how to make him again

Version 0.4.0 replaced the code-made rider with a real 3D model generated from
the ChatGPT character sheet. Philip approved the spend on 28 November 2026
("Yes, generate him from the sheet", roughly 40 to 60 Higgsfield credits);
**35 credits were spent**. Ask him again before any further generation.

Status in ASSET_MANIFEST.md: `generated`. It is not a Blender asset yet. A
Blender artist (or a later Blender script) can take
`generated/rider_meshy_raw.glb` as a starting point, or replace it outright:
the game only needs a skinned GLB with ordinary humanoid bone names.

## What is in this folder

| File | What it is |
| --- | --- |
| `input/rider-front.png`, `-threequarter`, `-side`, `-back` | The four turnaround figures cut from `art/reference/ldnrush_concept_04_design_board.jpg`, each enlarged onto a 1024 square. Nothing was redrawn |
| `generated/rider_meshy_raw.glb` | Exactly what Higgsfield returned (Meshy "Multi-Image to 3D", textured, rigged, A-pose, 20,000 triangle target, height 1.5 m). 5.7 MB, 20,768 triangles, 24 bones, one 2048 texture, one stock clip that the game does not use |
| `inspect_glb.py` | Prints the nodes, skeleton, meshes and images of any GLB |
| `meshio.py` | Reads mesh data from a GLB and rasterises triangles with numpy |
| `paint_views.py` | Flat pictures of the head and back, and the map from texture to 3D points |
| `paint.py` | Repaints the face, the cap and the backpack on the texture |
| `prep_glb.py` | Splits the model into the two files the game loads |
| `cut_turnaround.py`, `fix_passenger_shoes.py` | Used for the passenger: see below |
| `input/passenger-*.png`, `generated/passenger_meshy_raw.glb` | The passenger's four turnaround pictures and exactly what Higgsfield returned for her |
| `input/driver_{taxi,van,bus}-*.png`, `generated/driver_{taxi,van,bus}_meshy_raw.glb` | The same for the three angry drivers (0.11.0) |
| `pack_glb.py` | Halves a prepared GLB by storing the mesh as small whole numbers (0.11.0) |
| `make_fists.py` | Closes a model's open hands into fists on the mesh (0.11.0, used for the taxi driver) |

## The steps

```
cd tools/rider3d
python3 inspect_glb.py generated/rider_meshy_raw.glb
python3 paint_views.py generated/rider_meshy_raw.glb ../../shots/paint          # needs: mkdir -p ../../shots/paint
python3 paint.py generated/rider_meshy_raw.glb ../../shots/paint ../../shots/paint/texture-painted.png
python3 prep_glb.py generated/rider_meshy_raw.glb ../../assets/models/ldn_character_rider 2048 84 --texture ../../shots/paint/texture-painted.png
cd ../.. && node scripts/modelview.mjs assets/models/ldn_character_rider.glb shots/mv-rider.png 1024 assets/models/ldn_character_rider.jpg
```

Needs Python 3 with numpy and Pillow. No Blender, no credits.

## Why the texture was repainted

Each figure on the sheet is only about 80 pixels wide, so the generator had
very little to go on for the small things. The clothes, trainers, hair and
proportions came out well. Three things did not, and `paint.py` redoes them by
drawing them flat and projecting the drawing onto the model:

1. **Face.** It came out frowning, with small red eyes. Now: big dark eyes
   with whites and highlights, thick arched eyebrows and a closed lopsided
   smile, as on the sheet's portrait. The old eyes and brows are filled in
   from the skin round them first.
2. **Cap.** The front panel came out orange with a smudge for a badge. Now red
   all over, with a dark oval badge.
3. **Backpack.** The Union flag came out as red and green blocks. Now navy
   with the flag on the upper half and a zipped pocket below.

The hair is the generator's: short dark spikes at the front and sides, curls
at the back. The sheet's hair is curlier at the front. That cannot be fixed by
painting; it needs new geometry (Blender) or a new generation from a larger
picture of him.

## How the game uses it

- `assets/models/ldn_character_rider.glb` (1.5 MB): mesh, skin and skeleton,
  no images, no clips, no tangents.
- `assets/models/ldn_character_rider.jpg` (0.9 MB): the repainted texture.
  It travels beside the GLB because the single-file build runs under a strict
  content policy that blocks the loader's own way of reading textures inside a
  GLB. `AssetManager.loadTexture` loads it through an `<img>`.
- `assets/ui/ldn_ui_portrait_rider.jpg`: his face for the corner of the game
  screen, cut from `shots/paint/head-front-painted.png`.
- `src/render/RiderModel.ts` poses the skeleton every frame (feet to the
  pedals and hands to the grips by two-bone IK, a leaning spine, a head that
  stays level and turns). There are no animation clips.
- `src/render/CyclistView.ts` chooses between the model and the old code-made
  rider (Settings > 3D models, or if the model fails to load).

## The passenger (0.10.0): the rider's little sister

Made the same way on 28 November 2026, after Philip chose "Passenger,
detailed like the rider", "Draw them with Higgsfield now" and "A, little
sister". **38.75 credits were spent**: 1.75 for idea sheet 22, 2 for the
turnaround (sheet 23) and 35 for the model.

1. Idea sheet: Higgsfield picture model `gpt_image_2_6`, 16:9, quality
   medium, 2k, with `input/rider-front.png` and the design board as style
   references. Three ideas; Philip picked A.
2. Turnaround: the same model at quality high, with her figure cut from the
   idea sheet as the reference: four full-body views in one row (front,
   three-quarter, side, back), all in A-pose, plain background, no backpack.
   Each figure is about 600 pixels wide, against 80 for the rider's.
3. `fix_passenger_shoes.py <in.png> <out.png>` paints out the tick-shaped
   side marks on her trainers (they looked like a real brand's mark).
4. `cut_turnaround.py <sheet.png> input/passenger` cuts the row into
   `input/passenger-front.png`, `-threequarter`, `-side`, `-back` (1024
   squares, same scale, feet on one line).
5. Higgsfield "Multi-Image to 3D" (Meshy) with those four pictures:
   textured, rigged, A-pose, 20,000 triangle target, height 1.3 m. Result:
   `generated/passenger_meshy_raw.glb` (5.7 MB, 20,831 triangles, 24 bones,
   the same bone names as the rider).
6. `python3 prep_glb.py generated/passenger_meshy_raw.glb ../../assets/models/ldn_character_passenger 2048 84`.
   No repainting: with a large clean turnaround the face, hair and clothes
   came out right first time, which is the lesson for the rider below.

In the game she is posed by `CyclistView.ridePassenger()` (home screen only).

## The drivers (0.11.0): taxi driver, van driver, bus driver

Philip asked for character models for the angry people hanging out of the
taxi, the van and the bus, and approved "The three you named, like the
rider": 111 Higgsfield credits, which is what was spent (2 for each
turnaround picture, 35 for each model).

1. Each driver was cropped from `art/sheets/rushhour_sheet_18_angry_drivers_bubbles.jpg`
   and given to Higgsfield's picture model (`gpt_image_2_6`, 16:9, 2k, high
   quality, 2 credits) with the rider's front view as the style reference
   and a prompt for a four-view turnaround of the whole figure, standing,
   arms a little out from the sides, fists clenched, furious face, "no real
   brand logos, no real transport symbols". Describe the character from the
   crop, not from memory: a first draft of the bus driver's prompt gave him
   a moustache he does not have. Results: sheets 24, 25 and 26 in
   `art/sheets/`. None showed a brand-like mark.
2. `cut_turnaround.py <sheet.png> input/driver_taxi` (and `_van`, `_bus`).
3. Higgsfield "Multi-Image to 3D" (Meshy): textured, rigged, 12,000 triangle
   target, triangles, height 1.7 m, 35 credits, about four minutes.
   **Do not ask for `pose_mode: "a-pose"`.** The taxi driver was made with
   it and came back with open hands: the service re-poses the figure and
   the hands with it. The van and bus drivers were made without it and kept
   their drawn fists; the skeleton is the same either way.
4. `python3 prep_glb.py generated/driver_van_meshy_raw.glb ../../assets/models/ldn_character_driver_van 1024 82`
5. For the taxi driver only: `python3 make_fists.py <prepared.glb> <out.glb>`
   rolls everything past the knuckles round towards the palm, like a mitten
   closing (the skeleton has no finger bones, so the game cannot do it).
6. `python3 pack_glb.py ../../assets/models/ldn_character_driver_van.glb`
   Result: about 0.44 MB of GLB and 0.15 MB of JPEG each, 12,450 triangles,
   24 bones.

`pack_glb.py` was also run on the rider (1.55 MB to 0.79 MB) and the
passenger (1.59 MB to 0.81 MB) with no visible change. It must come last:
`prep_glb.py` and `make_fists.py` expect the unpacked file.

In the game they are posed by `poseCharacter()` in `src/render/extras.ts`
(waist up at the window; the legs are shrunk away). Look at them with
`node scripts/drivers.mjs` from the project folder.

## A better one next time

The single biggest improvement would be a larger, cleaner picture of him from
ChatGPT: a full turnaround at 1024 pixels per figure (art request 1 in
`docs/ART_REQUESTS_PHASE2.md`). With that, one more generation (35 credits at
today's price, with Philip's approval) should give a face and hair that need
no repainting.

Check the Higgsfield licence terms before the game is sold.
