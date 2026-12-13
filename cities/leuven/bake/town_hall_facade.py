"""Original relief of a repeating market-front bay, based on heritage inventory 42150."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter

# Coordinates in metres, origin at the middle of the sill level.
w, h = 384, 768
width, height = 3.03, 7.24
y, x = np.indices((h, w), dtype=float)
x = ((x + .5) / w - .5) * width
y = (1 - (y + .5) / h) * height


def bevel(distance, radius):
    return np.clip(.5 - distance / radius, 0, 1)


def ridge(distance, radius):
    return np.sqrt(np.maximum(0, 1 - (distance / radius) ** 2))


def pointed(across, above, radius):
    # The upper arcs have their centres on the opposite jambs at the spring line.
    return np.hypot(abs(across) + radius, np.maximum(above, 0)) - 2 * radius


# Recess, splayed reveal, concentric archivolts, sill and upright jambs.
arch = np.maximum(pointed(x, y - 3.55, .91), .71 - y)
relief = -.22 * bevel(arch, .12)
for offset, radius, depth in [(.05, .047, .10), (.145, .045, .12), (.225, .033, .075)]:
    relief += depth * ridge(arch - offset, radius)
inside = bevel(arch + .04, .025)
# Two cusped lancets, transom and the pierced trefoil in the head.
tracery = np.maximum(ridge(x, .051), ridge(y - 3.16, .08))
subarch = pointed(abs(x) - .45, y - 3.20, .43)
tracery = np.maximum(tracery, ridge(subarch, .047) * bevel(3.1 - y, .06))
for cx, cy in [(-.175, 4.38), (.175, 4.38), (0., 4.64)]:
    tracery = np.maximum(tracery, ridge(np.hypot(x - cx, y - cy) - .19, .035))
relief += inside * tracery * .16
glass = inside * (1 - np.clip(tracery * 2.4, 0, 1))
# Fine lead cames follow the two lower casements, independently of the stone tracery.
lead = np.maximum(ridge(np.abs((x + .092) % .184 - .092), .012),
                  ridge(np.abs((y + .125) % .25 - .125), .014))
glass *= 1 - lead * .63

# Paired statue niches sit on the two angled faces of a projecting pier.
pier = width / 2 - abs(x)
relief += .25 * bevel(pier - .28, .18) + .13 * bevel(pier - .12, .17)
nx = pier - .17
for bottom in (1.13, 3.46):
    ny = y - bottom
    niche = np.maximum(pointed(nx, ny - 1.15, .137), -ny)
    relief -= .14 * bevel(niche, .065)
    relief += .07 * ridge(niche - .035, .043)
    # Carved plinth, a robed figure and the crocketed hood sheltering the recess.
    def oval(cx, cy, rx, ry):
        return np.sqrt(np.maximum(0, 1 - ((nx - cx) / rx) ** 2 - ((ny - cy) / ry) ** 2))
    robe = oval(0, .48, .097, .43) * (.90 + .10 * np.cos(nx * 140 + ny * 1.8))
    relief += .19 * np.maximum.reduce([robe, oval(-.014, .84, .084, .19), oval(.009, 1.10, .066, .096)])
    relief += .13 * ridge(ny, .095) * bevel(abs(nx) - .152, .045)
    hood = ny - 1.54 + 1.6 * abs(nx)
    relief += .15 * ridge(hood, .075) * bevel(abs(nx) - .145, .04)
# The strip of blind tracery above the windows stops at the string course.
blind_x = (x + .157) % .314 - .157
blind = np.maximum(pointed(blind_x, y - 6.05, .103), 5.61 - y)
relief += .056 * ridge(blind, .039) * bevel(pier - 1.37, .1)
for level, radius, depth in [(.16, .081, .11), (.49, .068, .14), (6.55, .087, .13), (6.78, .112, .20), (7.02, .10, .16)]:
    relief += depth * ridge(y - level, radius)

# Linear channels encode the tangent normal, ambient crevice shade and glazing mask.
relief = gaussian_filter(relief, .8, mode='wrap')
dy, dx = np.gradient(relief, height / h, width / w)
normal = np.stack([-dx, dy, np.ones_like(dx)], -1)
normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
near = maximum_filter(relief, size=(31, 15), mode='wrap')
shade = np.clip(.93 - 1.28 * (near - relief) + .10 * relief, .35, 1)
channels = np.dstack((normal[:, :, :2] * .5 + .5, shade, .5 + .5 * glass))
output = Path(__file__).resolve().parents[1] / 'static/game/materials/town-hall-relief.webp'
Image.fromarray(np.uint8(np.round(channels * 255))).save(output, lossless=True, method=6)
