"""Android launcher and start-up icons for the Rush Hour app shell, made from the game's own icon.

    python3 tools/android/make_icons.py

Reads assets/ui/icons/icon-512.png and writes into android/app/src/main/res/:
  mipmap-*/ic_launcher_foreground.png  adaptive icon layer (108dp): the icon at 58% in the middle, its own edge
                                       colours carried out to the canvas edge, so any mask shape shows a full icon
  mipmap-*/ic_launcher.png             legacy square icon with rounded corners (Android 7)
  mipmap-*/ic_launcher_round.png       legacy round icon
  drawable-nodpi/splash_icon.png       the icon shown for a moment while the app starts
Needs Pillow and numpy.
"""
import os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
icon = Image.open(os.path.join(ROOT, 'assets', 'ui', 'icons', 'icon-512.png')).convert('RGB')

DENSITIES = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def adaptive(size: int) -> Image.Image:
    """The icon at 58% of the canvas (inside the 66dp safe circle), edge pixels stretched outwards."""
    inner = round(size * 0.58)
    small = np.asarray(icon.resize((inner, inner), Image.LANCZOS))
    pad = (size - inner) // 2
    out = np.pad(small, ((pad, size - inner - pad), (pad, size - inner - pad), (0, 0)), mode='edge')
    return Image.fromarray(out)


def rounded(size: int, radius: float) -> Image.Image:
    big = icon.resize((size * 4, size * 4), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', big.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, big.size[0] - 1, big.size[1] - 1], radius=radius * big.size[0], fill=255)
    big.putalpha(mask)
    return big.resize((size, size), Image.LANCZOS)


def save(img: Image.Image, *parts: str) -> None:
    path = os.path.join(RES, *parts)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, optimize=True)
    print(os.path.relpath(path, ROOT), img.size)


for name, k in DENSITIES.items():
    save(adaptive(round(108 * k)), f'mipmap-{name}', 'ic_launcher_foreground.png')
    save(rounded(round(48 * k), 0.18), f'mipmap-{name}', 'ic_launcher.png')
    save(rounded(round(48 * k), 0.5), f'mipmap-{name}', 'ic_launcher_round.png')

# start-up icon: a 288dp canvas at 2x, the icon inside the middle circle Android keeps visible
canvas = Image.new('RGBA', (576, 576), (0, 0, 0, 0))
badge = rounded(264, 0.2)
canvas.paste(badge, ((576 - 264) // 2, (576 - 264) // 2), badge)
save(canvas, 'drawable-nodpi', 'splash_icon.png')
