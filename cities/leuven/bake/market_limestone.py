"""Generate an original seamless pale bedded limestone texture for the Regavleugel."""
from pathlib import Path

import numpy as np
from PIL import Image

out = Path(__file__).resolve().parents[1] / 'static/game/materials'
size = 768
random = np.random.default_rng(42151)
y, x = np.indices((size, size))


def noise(octave):
    # Periodic bilinear noise, including across both image boundaries.
    cells = random.uniform(-1, 1, (octave, octave))
    r, c = y * octave / size, x * octave / size
    ir, ic = r.astype(int), c.astype(int)
    ry, cx = r - ir, c - ic
    return ((1 - ry) * ((1 - cx) * cells[ir, ic] + cx * cells[ir, (ic + 1) % octave])
            + ry * ((1 - cx) * cells[(ir + 1) % octave, ic] + cx * cells[(ir + 1) % octave, (ic + 1) % octave]))


bedding = noise(9)
mottle = noise(21)
rough = noise(96)
grain = random.normal(0, 1, (size, size))
cy = (y + rough * .69 + bedding * 1.65) % size
cx = (x + rough * .75 + mottle) % size
joint = np.full((size, size), 100.)
tint = np.zeros_like(joint)
rows = np.array([0, 108, 217, 306, 424, 526, 651, size])
for row, (lower, upper) in enumerate(zip(rows[:-1], rows[1:])):
    inside = (cy >= lower) & (cy < upper)
    offset = int(random.integers(10, 220))
    across = (cx + offset) % size
    edges = [0, int(random.integers(185, 225)), int(random.integers(375, 418)),
             int(random.integers(538, 608)), size]
    for left, right in zip(edges[:-1], edges[1:]):
        block = inside & (across >= left) & (across < right)
        dist = np.minimum(np.minimum(across - left, right - across), np.minimum(cy - lower, upper - cy))
        joint[block] = dist[block]
        tint[block] = random.uniform(-6.5, 6.5)

seam = np.clip(joint / 2.45, 0, 1)
strata = np.sin(cy * (2 * np.pi * 35 / size) + bedding * 6 + mottle * 1.45)
pores = np.maximum(0, -rough - .34)
value = tint + 3.8 * bedding + 3.6 * mottle + 2.4 * rough + 1.85 * grain + strata * 1.7 - 14 * pores
rgb = np.array([217., 211., 194.]) + value[:, :, None]
rgb = rgb * (.74 + seam * .26)[:, :, None]
Image.fromarray(np.uint8(np.clip(rgb, 0, 255))).save(out / 'gobertange.webp', quality=88, method=6)
height = seam * 2.15 + rough * .42 + mottle * .5 + grain * .15
dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * .45
dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * .45
normal = np.stack([-dx, dy, np.ones_like(dx)], -1)
normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
normal_image = Image.fromarray(np.uint8((normal + 1) * 127.5))
normal_image.resize((512, 512), Image.Resampling.LANCZOS).save(out / 'gobertange-normal.webp', quality=82, method=6)
