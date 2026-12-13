"""Draw the original leaf, twig and branch spray used on street-level Leuven trees."""

from pathlib import Path
from PIL import Image, ImageDraw
from random import Random
import math

rng = Random(81)
im = Image.new("RGBA", (1100, 1100))
d = ImageDraw.Draw(im)


def leaf(x, y, dx, dy, l, w):
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    norm = (-dy, dx)
    a = rng.uniform(-0.22, 0.22)
    tip = (x + dx * l + norm[0] * l * a, y + dy * l + norm[1] * l * a)
    edge = []
    for sign, ts in [
        (1, [0.16, 0.33, 0.52, 0.71, 0.85]),
        (-1, [0.85, 0.71, 0.52, 0.33, 0.16]),
    ]:
        if sign == -1:
            edge.append(tip)
        for t in ts:
            width = w * math.sin(math.pi * t) ** 0.86 * (1 + rng.uniform(-0.12, 0.12))
            edge.append(
                (
                    x + (tip[0] - x) * t + norm[0] * width * sign,
                    y + (tip[1] - y) * t + norm[1] * width * sign,
                )
            )
    v = rng.uniform(0.68, 1.30)
    col = tuple(int(c * v) for c in (94, 128, 56))
    d.polygon([(x, y), *edge], fill=(*col, 255))
    d.line(
        [(x, y), (x + (tip[0] - x) * 0.82, y + (tip[1] - y) * 0.82)],
        fill=(int(115 * v), int(142 * v), int(69 * v), 240),
        width=2,
    )


def shoot(x, y, angle, length, width, depth):
    seg = 8
    dx, dy = math.cos(angle), math.sin(angle)
    prev = (x, y)
    for i in range(1, seg + 1):
        t = i / seg
        angle += rng.uniform(-0.075, 0.075)
        dx, dy = math.cos(angle), math.sin(angle)
        q = (prev[0] + dx * length / seg, prev[1] + dy * length / seg)
        d.line(
            [prev, q], fill=(80, 77, 43, 255), width=max(1, int(width * (1 - 0.66 * t)))
        )
        if depth and i >= 2 and i % 2 == 0:
            branchAngle = angle + (1 if (i // 2) % 2 == 0 else -1) * rng.uniform(
                0.53, 0.98
            )
            shoot(*q, branchAngle, length * (0.55 - 0.17 * t), width * 0.55, depth - 1)
        if depth < 2 and i > 1:
            for sign in (-1, 1):
                a = angle + sign * rng.uniform(0.55, 1.1)
                leaf(
                    *q,
                    math.cos(a),
                    math.sin(a),
                    rng.uniform(34, 59),
                    rng.uniform(7, 13),
                )
        prev = q


for x, y, a, l in [
    (353, 704, -1.44, 565),
    (352, 704, -1.99, 390),
    (354, 702, -1.01, 412),
    (351, 702, -2.36, 220),
]:
    shoot(x + 160, y + 190, a, l, 6, 2)
b = im.getbbox()
im.crop((b[0] - 8, b[1] - 8, b[2] + 8, b[3] + 8)).resize(
    (384, 384), Image.Resampling.LANCZOS
).save(
    Path(__file__).resolve().parents[1] / "static/game/materials/leaf-spray.webp",
    quality=87,
    method=6,
)
