"""Join preview renders into one contact sheet:  python3 tools/blender/montage.py out.png cols a.png b.png ..."""
import sys
from PIL import Image

out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (w * cols, h * rows), (200, 204, 212))
for n, im in enumerate(ims):
    sheet.paste(im.resize((w, h)), ((n % cols) * w, (n // cols) * h))
sheet.save(out)
print(out, sheet.size)
