"""Join browser screenshots of a ChatGPT image into one picture.

The art sheets are made in Philip's ChatGPT and can only be captured as
screenshots of the page, one screen-width at a time. This joins the tiles.

    python3 tools/art/stitch.py out.jpg <shown width> <shown height> tile0.jpg [tile1.jpg ...]
"""
import sys
from PIL import Image

out, w, h = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
tiles = [Image.open(p).convert('RGB') for p in sys.argv[4:]]
vw = tiles[0].width
sheet = Image.new('RGB', (w, min(h, tiles[0].height)))
for i, t in enumerate(tiles):
    part = t.crop((0, 0, min(vw, w - i * vw), sheet.height))
    sheet.paste(part, (i * vw, 0))
sheet.save(out, quality=93)
print(out, sheet.size)
