"""Bake the light passing through the two high windows onto the stair wall."""

import struct
import zlib
from pathlib import Path

import numpy as np

from blender_mesh import faces, vertices


def gallery_shadow(plan, casters):
    # Work in the room's straight frame before it is sheared into the
    # footprint. Cast the metalwork and the actual leaf triangles along
    # a low shaft of light. Coordinates in vertices are (x, -z, y).
    width, height = 1536, 768
    depth, high = plan["depth"], 6.634
    wall = -plan["halfWidth"] + 0.0115
    side, drop = 0.30, 0.23
    rows = (np.arange(height)[:, None] + 0.5) * high / height
    cols = (np.arange(width) + 0.5) * depth / width
    distance = cols + 0.159
    x = np.abs(wall + side * distance) - 1.077
    y = rows + drop * distance
    # The window frames, one central mullion and a transom over each pane.
    beam = (np.abs(x) < 0.618) & (np.abs(x) > 0.029) & (y > 4.948) & (y < 6.366) & (np.abs(y - 5.983) > 0.03)
    mask = beam.astype(np.float32)
    for indices in casters:
        for index in indices:
            outline = []
            for vertex in faces[index]:
                u, back, v = vertices[vertex]
                travel = (u - wall) / side
                outline.append(((back + travel) * width / depth, (v - drop * travel) * height / high))
            # The balusters have convex caps. Triangulate each fan in
            # projection and fill its bounding box with half-plane tests.
            for a, b in zip(outline[1:-1], outline[2:]):
                triangle(mask, outline[0], a, b)
    # Binomial blur gives soft edges to the fine rails and leaf tips.
    for axis in (0, 1):
        for _ in range(10):
            mask = (np.roll(mask, 1, axis) + 2 * mask + np.roll(mask, -1, axis)) * 0.25
    mask = mask.reshape(height // 2, 2, width // 2, 2).mean(axis=(1, 3))
    write_mask(mask, "raffat-stairs.png")


def write_mask(mask, name):
    height, width = mask.shape
    image = (mask[::-1] * 255).round().astype(np.uint8)
    data = b"".join(b"\0" + row.tobytes() for row in image)
    header = struct.pack(">2I5B", width, height, 8, 0, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(data, 9)) + chunk(b"IEND", b"")
    dest = Path(__file__).resolve().parents[1] / "static/game/materials" / name
    dest.write_bytes(png)


def triangle(mask, a, b, c):
    width, height = mask.shape[1], mask.shape[0]
    x = max(0, int(min(a[0], b[0], c[0])))
    y = max(0, int(min(a[1], b[1], c[1])))
    end = min(width, int(max(a[0], b[0], c[0])) + 1)
    top = min(height, int(max(a[1], b[1], c[1])) + 1)
    if x >= end or y >= top:
        return
    u, v = np.arange(x, end) + 0.5, np.arange(y, top)[:, None] + 0.5

    def side(p, q):
        return (u - p[0]) * (q[1] - p[1]) >= (v - p[1]) * (q[0] - p[0])

    inside = side(a, b)
    mask[y:top, x:end][(inside == side(b, c)) & (inside == side(c, a))] = 0


def chunk(name, data):
    return struct.pack(">I", len(data)) + name + data + struct.pack(">I", zlib.crc32(name + data))
