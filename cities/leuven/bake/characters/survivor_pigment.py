"""Paint short hair, eyebrows and facial stubble into the portrait atlas."""

import numpy as np


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hairline(x, h, d):
    a = np.arctan2(np.abs(x), d - 0.52)
    line = np.interp(
        a,
        [0, 0.36, 0.68, 1.02, 1.17, 1.32, 1.56, 1.92, 2.4, np.pi],
        [8.68, 8.70, 8.78, 8.51, 8.38, 8.09, 8.25, 8.13, 7.77, 7.69],
    )
    return line + 0.022 * np.sin(x * 11 + d * 4.2) + 0.008 * np.sin(31 * x - 12 * d)


def grade_skin(rgb, slot):
    if slot == 1:
        # Open the dark donor's diffuse shadows consistently on face, palms
        # and nails. The exponent falls to identity at a white highlight.
        np.power(rgb, 0.75, out=rgb)


def paint(rgb, chart, coords, faces, slot, groom=None):
    height, width = rgb.shape[:2]
    position = np.full((height, width, 3), np.nan, dtype=np.float32)
    for face in faces:
        for j in range(1, len(face) - 1):
            ids, tx = zip(face[0], face[j], face[j + 1])
            pts = chart[list(tx)] * [width, height]
            lo = np.maximum(0, np.floor(pts.min(0)).astype(int))
            hi = np.minimum([width, height], np.ceil(pts.max(0)).astype(int) + 1)
            if np.any(hi <= lo):
                continue
            axes = np.array([pts[1] - pts[0], pts[2] - pts[0]])
            if abs(np.linalg.det(axes)) < 1e-5:
                continue
            y, x = np.mgrid[lo[1] : hi[1], lo[0] : hi[0]]
            bary = (np.stack([x + 0.5, y + 0.5], axis=-1) - pts[0]) @ np.linalg.inv(
                axes
            )
            keep = (bary.min(2) >= -0.008) & (bary.sum(2) <= 1.008)
            p = coords[list(ids)]
            position[lo[1] : hi[1], lo[0] : hi[0]][keep] = (
                p[0] + bary @ (p[1:] - p[0])
            )[keep]
    # Extend the world coordinates one filter footprint beyond the UV seams.
    for _ in range(4):
        missing = np.isnan(position[:, :, 0])
        for shift in [(0, 1), (0, -1), (1, 0), (-1, 0)]:
            neighbor = np.roll(position, shift, (0, 1))
            fill = missing & np.isfinite(neighbor[:, :, 0])
            position[fill] = neighbor[fill]
            missing[fill] = False
    valid = np.isfinite(position[:, :, 0])
    x, h, d = np.nan_to_num(position[valid]).T
    grade_skin(rgb, slot)
    color = rgb[valid].copy()
    a = np.arctan2(abs(x), d - 0.52)
    rng = np.random.default_rng(69232)
    flecks = rng.random(len(h))
    # Short taper around the temples and nape, denser at the crown.
    line = hairline(x, h, d)
    if slot == 1:
        line -= 0.10 + 0.055 * np.cos(3 * a)
    elif slot == 2:
        # A bare crown with a silver horseshoe reaching behind each ear.
        line += 0.54 * (1 - smooth(0.82, 1.64, a)) + 0.15

    growth = h - line
    scalp = smooth(
        -0.04,
        0.18,
        growth + 0.016 * np.sin(x * 204 + h * 77) * np.sin(d * 141 + h * 97),
    )
    scalp *= 1 - smooth(0.71, 0.81, abs(x)) * (1 - smooth(8.18, 8.32, h))
    grain = 0.07 * np.sin(83 * x + 9 * np.sin(d * 6) + d * 28 + h * 15) + 0.09 * np.sin(
        195 * x + h * 99 - d * 143
    )
    grain += 1.05 * (flecks - 0.5)
    undercut = (0.59 + 0.27 * smooth(0.0, 0.32, growth) + 0.14 * grain) * scalp

    def tint(albedo, amount):
        nonlocal color
        color = color * (1 - amount[:, None]) + albedo * amount[:, None]

    if slot == 1:
        # Dense close coils break into individual arcs across the crown, then
        # disappear into the taper around the temples and occipital bone.
        phase = np.sin(102 * x + 3.2 * np.sin(39 * d + 48 * h))
        loop = 0.5 + 0.5 * np.cos(99 * (h + d) + 2.4 * phase + np.sin(x * 52))
        fibre = 0.014 + 0.026 * loop**3 + 0.013 * flecks
        tint(
            fibre[:, None] * [0.85, 0.77, 0.68],
            scalp * (0.85 + 0.12 * smooth(0, 0.23, growth)),
        )
    elif slot == 2:
        fringe = smooth(0.94, 1.55, a) * (1 - smooth(8.67, 9.02, h))
        silver = (
            0.12
            + 0.23 * flecks**2
            + 0.040 * np.sin(139 * x + 45 * d + 1.9 * np.sin(22 * h))
        )
        tint(silver[:, None] * [1.01, 1.00, 0.94], undercut * fringe)
    elif slot == 3:
        # Sample only opaque parts of the fitted cards. Pigment continues
        # underneath the ends and thins to individual hairs on exposed skin.
        distance = np.ones_like(h)
        region = h > 7.1
        distance[region] = np.fromiter(
            (groom.find(p)[2] for p in position[valid][region]),
            float,
            count=np.count_nonzero(region),
        )
        tips = 0.0035 * np.sin(165 * x - 47 * d + 2.8 * np.sin(53 * h))
        coverage = 1 - smooth(0.028, 0.155, distance + tips)
        # Keep the pinna visible in front of the hair falling behind it.
        ear = (
            smooth(0.60, 0.68, abs(x))
            * (1 - smooth(0.26, 0.34, abs(h - 7.97)))
            * (1 - smooth(0.21, 0.29, abs(d - 0.49)))
        )
        density = coverage * (1 - ear) * (0.78 + 0.18 * flecks + 0.034 * grain)
        tint(np.array([0.058, 0.048, 0.037]), np.clip(density, 0, 1))
    else:
        tint(np.array([0.037, 0.031, 0.026]), undercut)
    # Denser short beard down the neck and under the mandibular edge. The
    # cheek line sweeps down from the sideburn and stays clear of the lips.
    cheekline = 7.52 + 0.67 * np.minimum(a, 1.44) / 1.44
    beard = (
        smooth(-0.07, 0.18, cheekline - h)
        * smooth(6.96, 7.17, h)
        * (1 - smooth(1.48, 1.72, a))
    )
    beard *= smooth(0.45, 0.87, d)
    lip = np.exp(-((x / 0.28) ** 4) - ((h - 7.49) / 0.076) ** 4)
    moustache = np.exp(-((x / 0.235) ** 4) - ((h - 7.60 + 0.12 * abs(x)) / 0.047) ** 4)
    beard = np.clip(beard * (1 - lip) + 0.83 * moustache, 0, 1)
    if slot == 1:
        beard *= 0.25
    elif slot == 2:
        # Sparse greying whiskers follow the upper lip to the mouth corners.
        # Taper their density at the cupid's bow and both outer ends.
        ax = abs(x)
        centre = 7.56 + 0.023 * np.exp(-(((ax - 0.075) / 0.065) ** 2)) - 0.22 * ax
        span = np.exp(-(((h - centre) / 0.040) ** 2)) * (1 - smooth(0.20, 0.34, ax))
        span *= 0.56 + 0.44 * smooth(0.0, 0.09, ax)
        fibres = (
            0.5 + 0.5 * np.sin(344 * x - np.sign(x) * 145 * h + 2.1 * np.sin(95 * h))
        ) ** 2
        whisker = (0.45 + 0.28 * flecks)[:, None] * [1.00, 0.98, 0.93]
        tint(whisker, span * (0.12 + 0.55 * fibres))
        beard *= 0.08
    elif slot == 3:
        beard *= 0.09
    tint(
        np.array([0.051, 0.045, 0.039]),
        beard
        * (0.20 + 0.28 * flecks + 0.028 * np.sin(157 * x - 192 * h))
        * (0.91 + 0.09 * np.cos(11 * x + 9 * h)),
    )
    # An irregular tapered ribbon of individual brow hairs follows the
    # orbital ridge. Its inner head is broader and slightly higher on one side.
    ax = np.abs(x)
    brow_h = (
        8.283
        + 0.092 * np.exp(-(((ax - 0.38) / 0.225) ** 2))
        - 0.018 * ax
        + np.sign(x) * 0.006
    )
    width = 0.042 - 0.016 * smooth(0.28, 0.58, ax)
    if slot == 1:
        width *= 1.12
        brow_h -= 0.018
    elif slot == 2:
        width *= 1.24
        brow_h += 0.014 * np.cos(13 * ax)
    elif slot == 3:
        brow_h -= 0.040 * np.exp(-(((ax - 0.37) / 0.19) ** 2))
    brow = (
        np.exp(-(((h - brow_h) / width) ** 2))
        * smooth(0.085, 0.18, ax)
        * (1 - smooth(0.45, 0.60, ax))
        * smooth(1.24, 1.43, d)
    )
    hairs = 0.70 + 0.17 * np.sin(ax * 390 - h * (200 + 210 * ax)) + 0.13 * flecks
    brow_color = np.array([0.048, 0.038, 0.029])
    if slot == 2:
        brow_color = (0.065 + 0.11 * flecks**2)[:, None] * [1.08, 1.0, 0.91]
    tint(brow_color, brow * hairs * 0.88)
    # Keep a restrained warm shadow in the orbital valley and redness in
    # the nose and ear rims; all three preserve the photographed pore detail.
    socket = np.exp(-(((ax - 0.31) / 0.18) ** 2) - ((h - 8.064) / 0.055) ** 2) * smooth(
        1.27, 1.44, d
    )
    color *= 1 - socket[:, None] * [0.07, 0.12, 0.13]
    flush = np.exp(-((x / 0.15) ** 2) - ((h - 7.8) / 0.11) ** 2) + np.exp(
        -(((ax - 0.79) / 0.09) ** 2) - ((h - 8.0) / 0.26) ** 2
    )
    color *= 1 + flush[:, None] * [0.019, -0.045, -0.048]
    rgb[valid] = np.clip(color, 0, 1)
