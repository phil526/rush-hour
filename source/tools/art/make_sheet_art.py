"""Cuts the painted art sheets (art/sheets/, made in ChatGPT) into the pictures the game draws its street with.

    python3 tools/art/make_sheet_art.py

Writes assets/art/*.jpg. The game loads them at start-up (src/render/sheetArt.ts) and paints them over the
code-drawn textures; if one fails to load, the code-drawn version stays. Needs Pillow and numpy.

  ldn_art_shops.jpg     sheet 10: six shopfronts side by side, parapet to pavement
  ldn_art_arches.jpg    sheet 12: the railway arches with painted shutters
  ldn_art_girder.jpg    sheet 12: the bridge girder with its lettering
  ldn_art_surfaces.jpg  sheet 09: tarmac, paving slabs, red brick, yellow brick, cobbles (five 256 px tiles in a row)
  ldn_art_skyline.jpg   sheet 17: the sky and the London skyline
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SHEETS = os.path.join(ROOT, 'art', 'sheets')
OUT = os.path.join(ROOT, 'assets', 'art')
os.makedirs(OUT, exist_ok=True)


def sheet(name: str) -> Image.Image:
    return Image.open(os.path.join(SHEETS, name)).convert('RGB')


def save(img: Image.Image, name: str, quality: int = 84) -> None:
    path = os.path.join(OUT, name)
    img.save(path, quality=quality, optimize=True, progressive=True)
    print(f'{name}: {img.size[0]}x{img.size[1]}, {os.path.getsize(path) / 1024:.0f} KB')


def make_tileable(tile: Image.Image, blend: int = 20) -> Image.Image:
    """Cross-fades the right and bottom edges into the left and top ones so the tile repeats without a seam."""
    a = np.asarray(tile).astype(np.float32)
    h, w, _ = a.shape
    out = a[: h - blend, : w - blend].copy()
    ramp = np.linspace(0, 1, blend, dtype=np.float32)
    # the strip cut off the right is laid over the left edge, fading out; the same from bottom to top
    out[:, :blend] = out[:, :blend] * ramp[None, :, None] + a[: h - blend, w - blend:] * (1 - ramp)[None, :, None]
    bottom = a[h - blend:, : w - blend].copy()
    bottom[:, :blend] = bottom[:, :blend] * ramp[None, :, None] + a[h - blend:, w - blend:] * (1 - ramp)[None, :, None]
    out[:blend] = out[:blend] * ramp[:, None, None] + bottom * (1 - ramp)[:, None, None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


# --- sheet 10: shopfronts. Six shops; the walls meet at these columns. Parapet top to pavement.
SHOP_X = [4, 245, 465, 690, 914, 1133, 1365]
SHOP_Y = (78, 662)
shops = sheet('rushhour_sheet_10_shopfronts.jpg')
save(shops.crop((SHOP_X[0], SHOP_Y[0], SHOP_X[-1], SHOP_Y[1])), 'ldn_art_shops.jpg')
print('  shop edges inside the picture:', [x - SHOP_X[0] for x in SHOP_X])

# --- sheet 12: the arches and the bridge girder (the sheet is 2061 px wide)
s12 = sheet('rushhour_sheet_12_bridge_arches_lock.jpg')
ARCHES = (733, 222, 1401, 556)
GIRDER = (103, 232, 643, 349)
save(s12.crop(ARCHES), 'ldn_art_arches.jpg')
save(s12.crop(GIRDER), 'ldn_art_girder.jpg')

# --- sheet 09: surface swatches -> five seamless 256 px tiles in a row
s09 = sheet('rushhour_sheet_09_road_surfaces.jpg')
SWATCHES = {
    'tarmac': (512, 42, 772, 328),
    'paving': (1086, 42, 1362, 328),
    'brick_red': (794, 358, 1064, 642),
    'brick_yellow': (1086, 358, 1362, 642),
    'cobbles': (512, 358, 772, 642),
}
row = Image.new('RGB', (256 * len(SWATCHES), 256))
for i, (name, box) in enumerate(SWATCHES.items()):
    row.paste(make_tileable(s09.crop(box)).resize((256, 256), Image.LANCZOS), (i * 256, 0))
save(row, 'ldn_art_surfaces.jpg', 86)

# --- sheet 17: sky and skyline, 2061 x 687 -> 1600 wide
s17 = sheet('rushhour_sheet_17_skyline.jpg')
save(s17.resize((1600, round(1600 * s17.size[1] / s17.size[0])), Image.LANCZOS), 'ldn_art_skyline.jpg', 82)

# --- 0.15.0: the districts after Camden. Each has up to three sheets; any that is not there yet is simply skipped
# (the game then draws that part in code: src/render/districtArt.ts).
#   <n>_<district>_fronts    six fronts side by side, roof to pavement, with a strip of pavement along the foot
#   <n>_<district>_extras    a long lettered panel across the top, four square swatches in a row beneath it
#   <n>_<district>_skyline   sky and skyline, three times as wide as it is high
DISTRICT_SHEETS = {
    'city': ('rushhour_sheet_27_city_fronts.jpg', 'rushhour_sheet_30_city_extras.jpg', 'rushhour_sheet_33_city_skyline.jpg'),
    'southbank': ('rushhour_sheet_28_southbank_fronts.jpg', 'rushhour_sheet_31_southbank_extras.jpg', 'rushhour_sheet_34_southbank_skyline.jpg'),
    'soho': ('rushhour_sheet_29_soho_fronts.jpg', 'rushhour_sheet_32_soho_extras.jpg', 'rushhour_sheet_35_soho_skyline.jpg'),
}
# the pavement starts at this fraction of a fronts sheet's height (638 of 687 px)
FRONTS_FOOT = 638 / 687
for district, (fronts, extras, skyline) in DISTRICT_SHEETS.items():
    if os.path.exists(os.path.join(SHEETS, fronts)):
        f = sheet(fronts)
        f = f.crop((0, 0, f.size[0], round(f.size[1] * FRONTS_FOOT)))
        # two fronts share a 512 px cell of the atlas, so 1536 px across six of them loses nothing
        save(f.resize((1536, round(1536 * f.size[1] / f.size[0])), Image.LANCZOS), f'ldn_art_{district}_fronts.jpg', 80)
    if os.path.exists(os.path.join(SHEETS, extras)):
        e = sheet(extras)
        save(e.resize((1024, round(1024 * e.size[1] / e.size[0])), Image.LANCZOS), f'ldn_art_{district}_extras.jpg', 80)
    if os.path.exists(os.path.join(SHEETS, skyline)):
        k = sheet(skyline)
        save(k.resize((1600, round(1600 * k.size[1] / k.size[0])), Image.LANCZOS), f'ldn_art_{district}_skyline.jpg', 82)
