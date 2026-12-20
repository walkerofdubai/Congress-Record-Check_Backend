# Reframes a portrait cut-out (264 x 312, from scripts/build-portraits.py) whose photo ended above the frame's bottom.
#
# A tightly cropped photo ends before the frame does, and build-portraits.py carries the clothing on past its last row
# (extend()), blending it to one flat color. On a dark card that reads as a gray band across the bottom of the shoulders.
# Real photo is better than made-up fabric, so instead of painting more clothing we zoom the portrait in, anchored at the
# top of the head (so it stays put), until the photo's own last row falls at the frame's bottom. Zooming also trims the
# side edges, which is the "crop it" half of the fix. If that would take more than MAX_ZOOM (the face would stop matching
# its neighbours), the portrait is left alone and reported, so a better photo can be found for that person.
#
# Where the photo ended is read from the image itself: the carried-on clothing is the run of rows at the bottom that no
# longer change from one row to the next, and the blend into it takes FADE rows before that. A portrait that already
# fills the frame has no such run, so a second run changes almost nothing (a few dark suits with very smooth fabric near the
# bottom still read as a short flat run and could be nudged a little more; do not run it repeatedly).
import numpy as np
from PIL import Image

W, H = 264, 312
FADE = 16        # rows over which extend() blends the last real row into the flat color (0.9 * k * s in build-portraits.py)
MAX_ZOOM = 1.4
FLAT = 0.5       # mean change per pixel from one row to the next below which rows count as the same


def analyze(img):
    """(row where the real photo ends, row of the top of the head), or None when there is no carried-on clothing."""
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    cols = al[-1] > 200
    if cols.sum() < 10:
        return None
    rd = np.abs(np.diff(rgb, axis=0)).mean(axis=2)[:, cols].mean(axis=1)
    t = len(rd)
    for y in range(len(rd) - 1, -1, -1):
        if rd[y] < FLAT:
            t = y
        else:
            break
    if t >= len(rd):  # nothing flat at the bottom
        return None
    top = int(np.argmax((al > 128).sum(axis=1) > 4))
    return t - FADE, top


def reframe(img):
    """Returns (image, zoom, status): status is 'ok' (already filled the frame), 'zoomed', or 'too-short'."""
    found = analyze(img)
    if found is None:
        return img, 1.0, 'ok'
    end, top = found
    if end >= H - 3:
        return img, 1.0, 'ok'
    z = (H - top) / max(1, end - top)
    if z > MAX_ZOOM:
        return img, z, 'too-short'
    # premultiply so transparent edges don't bleed their color in while resampling
    a = np.asarray(img.convert('RGBA')).astype(np.float32)
    a[..., :3] *= a[..., 3:4] / 255
    prem = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    big = prem.resize((round(W * z), round(H * z)), Image.LANCZOS)
    # keep the head top and the horizontal center where they were: crop out the rest
    x0 = round((big.width - W) / 2)
    y0 = round(top * z - top)
    out = big.crop((x0, y0, x0 + W, y0 + H))
    f = np.asarray(out).astype(np.float32)
    al = f[..., 3:4] / 255
    f[..., :3] = np.where(al > 1e-3, f[..., :3] / np.maximum(al, 1e-3), 0)
    return Image.fromarray(np.clip(f, 0, 255).astype(np.uint8), 'RGBA'), z, 'zoomed'
