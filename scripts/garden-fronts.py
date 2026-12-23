"""Cut the front fences of the potager beds out of the background as separate layers.

Garden rooms are three layers: background, plants, and these fronts drawn over the plants,
so stems sink into the beds instead of lying on the paths. Rerun after changing potager.webp:
  python3 scripts/garden-fronts.py
then copy the printed numbers into ROOM_FRONTS in src/lib/garden.ts.
"""
from PIL import Image, ImageFilter
import numpy as np

SRC = "src/assets/potager.webp"
bg = Image.open(SRC).convert("RGB")
W, H = bg.size
a = np.asarray(bg).astype(int)
lum = (a[..., 0] * 3 + a[..., 1] * 6 + a[..., 2]) / 10
# top: the upper edge of the front fence, left to right, in background pixels; h: fence height plus a strip of path.
BEDS = {
    "b": dict(top=[(576, 300), (715, 326), (850, 346), (1007, 370), (1050, 366), (1164, 322)], h=60, z=36),
    "d": dict(top=[(1170, 394), (1352, 433)], h=62, z=42),
    "a": dict(top=[(150, 415), (262, 478), (320, 477), (664, 389)], h=82, z=48),
    "c": dict(top=[(488, 527), (790, 598), (858, 599), (1042, 528)], h=105, z=58),
    "e": dict(top=[(1000, 698), (1310, 802)], h=115, z=78),
}

def y_at(top, x):
    for (x0, y0), (x1, y1) in zip(top, top[1:]):
        if x0 <= x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return None

for key, bed in BEDS.items():
    m = np.zeros((H, W), bool)
    for x in range(W):
        y = y_at(bed["top"], x)
        if y is None:
            continue
        y = int(y)
        m[y:min(H, y + bed["h"]), x] = True
        band = slice(max(0, y - 26), y)  # post tops stand above the fence; dark soil stays out
        m[band, x] = lum[band, x] > 78
    mask = Image.fromarray((m * 255).astype("uint8"))
    for f in (ImageFilter.MinFilter(3), ImageFilter.MaxFilter(3), ImageFilter.MaxFilter(3), ImageFilter.MinFilter(3)):
        mask = mask.filter(f)
    box = mask.getbbox()
    layer = bg.convert("RGBA")
    layer.putalpha(mask)
    layer.crop(box).save(f"src/assets/potager-front-{key}.webp", quality=90, method=6)
    print(key, dict(x=round(box[0] / W * 100, 2), y=round(box[1] / H * 100, 2), w=round((box[2] - box[0]) / W * 100, 2), h=round((box[3] - box[1]) / H * 100, 2), z=bed["z"]))
