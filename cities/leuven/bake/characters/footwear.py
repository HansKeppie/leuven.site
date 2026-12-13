"""Last, stitched panels and tread drafted in metres. The pair shares one draw call."""

import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree


def shoe_material():
    # Eight surface swatches share one small UV atlas. Quarter and facing
    # panels use their complete chart, allowing stitch holes to follow the cut.
    size = 384
    h, w = size // 2, size // 4
    y, x = np.indices((h, w))
    u, v = (x + 0.5) / w, (y + 0.5) / h
    rng = np.random.default_rng(591)
    diffuse = np.ones((size, size, 4), dtype=np.float32)
    relief = diffuse.copy()
    palette = [
        (0.195, 0.247, 0.254),
        (0.281, 0.341, 0.342),
        (0.139, 0.180, 0.194),
        (0.127, 0.149, 0.153),
        (0.479, 0.463, 0.385),
        (0.651, 0.646, 0.535),
        (0.388, 0.428, 0.422),
        (0.104, 0.131, 0.134),
    ]
    for cell, color in enumerate(palette):
        noise = rng.normal(0, 1, (h, w))
        pores = np.cos(2 * np.pi * (36 * u + np.sin(27 * v) * 0.75))
        pores *= np.cos(2 * np.pi * (83 * v + np.sin(u * 55) * 0.67))
        mottling = 0.045 * np.sin(
            11 * u + 16 * v + 1.8 * np.sin(21 * u)
        ) + 0.028 * np.sin(73 * u + 57 * v)
        height = 0.20 * pores + 0.11 * noise
        value = 1 + 0.047 * pores + 0.046 * noise + mottling
        if cell in (0, 1, 2):
            # Curved compression creases across the vamp and quarters.
            crease = np.exp(
                -(
                    (
                        (np.sin(v * 18 + 0.9 * np.cos(5 * u) + 0.21 * np.sin(14 * u)))
                        / 0.14
                    )
                    ** 2
                )
            )
            crease *= 0.33 + 0.67 * np.cos(u * 6 + v * 3) ** 2
            value -= 0.23 * crease
            height -= 1.25 * crease
        if cell in (1, 2):
            dist = np.minimum.reduce([u * w, (1 - u) * w, v * h, (1 - v) * h])
            along = np.where(np.minimum(u, 1 - u) * w < np.minimum(v, 1 - v) * h, y, x)
            stitch = np.exp(-(((dist - 5) / 1.15) ** 2)) * np.clip(
                np.sin(along * 0.6) * 2 + 0.75, 0, 1
            )
            value -= 0.29 * np.exp(-(((dist - 4.8) / 2.4) ** 2))
            value += 0.92 * stitch
            height += 0.93 * stitch
        if cell == 4:
            value -= 0.15 * np.exp(-(((v - 0.30) / 0.055) ** 2))
        if cell == 5:
            braid = np.cos(u * math.tau * 14 + np.abs(np.sin(v * math.pi * 5)) * 2.4)
            value += 0.11 * braid
            height += 0.48 * braid
        rgb = value[..., None] * np.array(color)
        if cell in (0, 1, 2):
            # Salt haze collects at the lower cut edge. Small irregular islands
            # of abraded nap catch light on the cap and around the welt.
            haze = np.exp(-v * 8) * (0.5 + 0.4 * np.sin(7 * u + 2 * np.sin(27 * u)))
            scuff = np.clip(
                (
                    np.sin(35 * u + 17 * v + 2.8 * np.sin(19 * v))
                    + 0.64 * np.sin(49 * v + 18 * u)
                    + 0.25 * noise
                    - 0.69
                )
                * 1.3,
                0,
                1,
            )
            rgb += (haze * 0.22 + scuff * 0.065)[..., None] * np.array(
                [0.54, 0.48, 0.39]
            )
        if cell == 4:
            # Faint extrusion lines run around the rubber sidewall.
            rgb *= (1 + 0.048 * np.sin(v * math.tau * 16))[..., None]
        dy, dx = np.gradient(height)
        normal = np.stack((-0.64 * dx, -0.64 * dy, np.ones_like(dx)), axis=2)
        normal /= np.linalg.norm(normal, axis=2, keepdims=True)
        a, b = divmod(cell, 4)
        section = np.s_[a * h : (a + 1) * h, b * w : (b + 1) * w, :3]
        diffuse[section] = np.clip(rgb, 0, 1)
        relief[section] = normal * 0.5 + 0.5
    mat = bpy.data.materials.new("Canvas court shoes")
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Roughness"].default_value = 0.79
    for name, pixels in (("Cut panels", diffuse), ("Grain and stitching", relief)):
        tex = nodes.new("ShaderNodeTexImage")
        image = bpy.data.images.new(mat.name + " " + name, size, size)
        if pixels is relief:
            image.colorspace_settings.name = "Non-Color"
        image.pixels.foreach_set(pixels.ravel())
        image.pack()
        tex.image = image
        if pixels is diffuse:
            links.new(tex.outputs["Color"], shader.inputs["Base Color"])
        else:
            bump = nodes.new("ShaderNodeNormalMap")
            links.new(tex.outputs["Color"], bump.inputs["Color"])
            links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return mat


# Draft a foot-shaped plan. The inside edge of the big toe sits further
# forward than the little toe, and the waist withdraws behind the ball.
outline = np.array(
    [
        (-0.14, 1),
        (0.23, 0.988),
        (0.58, 0.942),
        (0.83, 0.859),
        (0.98, 0.731),
        (1, 0.62),
        (0.90, 0.49),
        (0.77, 0.33),
        (0.68, 0.165),
        (0.63, 0.072),
        (0.48, 0.022),
        (0.22, 0.001),
        (-0.18, 0),
        (-0.48, 0.022),
        (-0.66, 0.083),
        (-0.69, 0.184),
        (-0.66, 0.31),
        (-0.61, 0.44),
        (-0.73, 0.54),
        (-0.84, 0.69),
        (-0.87, 0.80),
        (-0.79, 0.895),
        (-0.62, 0.957),
        (-0.39, 0.989),
    ]
)

# Height, half width, heel and toe Y coordinates. The upper rises from a
# broad asymmetric forefoot into a close-fitting collar at the ankle.
sections = np.array(
    [
        (0.019, 0.064, 0.118, -0.176),
        (0.029, 0.064, 0.118, -0.177),
        (0.043, 0.063, 0.117, -0.172),
        (0.051, 0.062, 0.116, -0.162),
        (0.058, 0.060, 0.115, -0.143),
        (0.065, 0.060, 0.114, -0.115),
        (0.074, 0.058, 0.113, -0.089),
        (0.087, 0.057, 0.111, -0.059),
        (0.104, 0.054, 0.108, -0.038),
        (0.124, 0.051, 0.106, -0.020),
        (0.141, 0.050, 0.103, -0.012),
        (0.151, 0.050, 0.103, -0.010),
    ]
)


def build_shoes(rig, source):
    vs, faces, charts = [], [], []
    skin = KDTree(len(source.data.vertices))
    for vertex in source.data.vertices:
        skin.insert(source.matrix_world @ vertex.co, vertex.index)
    skin.balance()
    profile = sections.copy()
    profile[6:, 0] = 0.065 + (profile[6:, 0] - 0.065) * 0.61
    rows = len(profile) - 1
    n = len(outline)

    def pair_half(side):
        def patch(points, cell, smooth=True):
            # Shared vertices within the patch give a rounded upper and keep the
            # edge of each overlay, the welt and the bottom of the sole crisp.
            start = len(vs)
            for row in points:
                vs.extend(row)
            nh, nw = len(points), len(points[0])
            for j in range(nh - 1):
                for i in range(nw - 1):
                    indices = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]
                    face = tuple(start + y * nw + x for y, x in indices)
                    local = [(x / (nw - 1), y / (nh - 1)) for y, x in indices]
                    if side < 0:
                        face, local = face[::-1], local[::-1]
                    faces.append(face)
                    a, b = divmod(cell, 4)
                    charts.append(
                        (
                            smooth,
                            [
                                (
                                    (b + 0.007 + 0.986 * u) / 4,
                                    (a + 0.004 + 0.992 * v) / 2,
                                )
                                for u, v in local
                            ],
                        )
                    )

        bone = "foot1." + ("L" if side > 0 else "R")
        ankle = rig.matrix_world @ rig.data.bones[bone].head_local
        scale = 1.81
        center = abs(ankle.x) + 0.002
        offset_y = -0.065

        def world(x, y, z):
            return Vector(
                (side * (center + x * scale), offset_y + y * scale, z * scale)
            )

        def contour(t):
            t %= n
            i = math.floor(t)
            return outline[i] * (1 - (t - i)) + outline[(i + 1) % n] * (t - i)

        def point(t, h, extra=0, dz=0):
            i = min(rows - 1, math.floor(h))
            f = h - i
            z, w, heel, toe = profile[i] * (1 - f) + profile[i + 1] * f
            lateral, forward = contour(t)
            x = lateral * w + 0.013 * forward - 0.004
            y = heel + (toe - heel) * forward
            # Offset overlays along the local outward normal. At the toe
            # the offset points forward, at the sides it points across.
            ahead = contour(t + 0.04) - contour(t - 0.04)
            normal = Vector(((toe - heel) * ahead[1], -w * ahead[0], 0)).normalized()
            return world(x + extra * normal.x, y + extra * normal.y, z + dz)

        def band(levels, cell):
            patch(
                [[point(t, h, d, dz) for t in range(n + 1)] for h, d, dz in levels],
                cell,
            )

        band([(h, 0, 0) for h in range(rows + 1)], 0)
        # Keep the sewn collar hollow around the trouser hem or exposed shin.
        band(
            [
                (rows - 0.85, 0.001, 0),
                (rows - 0.50, 0.003, 0),
                (rows, 0.002, 0),
                (rows, -0.001, 0.001),
                (rows, -0.006, -0.001),
                (rows - 0.8, -0.006, -0.001),
            ],
            7,
        )

        # Four-eye derby facing. The lower edge tracks the vamp line.
        def panel(flank, t0, t1, h0, h1, cell, extra):
            grid = []
            for j in range(5):
                v = j / 4
                row = []
                for i in range(9):
                    u = i / 8
                    t = (1 - u) * t0(v) + u * t1(v)
                    h = (1 - v) * h0(u) + v * h1(u)
                    row.append(point(flank * t, h, extra, 0.0026))
                grid.append(row if flank > 0 else row[::-1])
            patch(grid, cell)

        for flank in (-1, 1):
            panel(
                flank,
                lambda v: 3.7 - v * 2.35,
                lambda v: 10.8 - 0.75 * v,
                lambda u: 0.6 + u * 0.36,
                lambda u: 7.8 + 2.6 * u,
                2,
                0.0037,
            )
            panel(
                flank,
                lambda v: 1.75 - 0.55 * v,
                lambda v: 3.85 + 0.9 * v,
                lambda u: 5.35 - 0.8 * u,
                lambda u: 10.45 - 0.55 * u,
                1,
                0.0055,
            )
        # A separate toe cap and a low welt give the toe a defined break.
        patch(
            [
                [point(t, h, 0.0040, 0.0035) for t in np.linspace(-4.65, 4.65, 17)]
                for h in np.linspace(0.9, 4.45, 5)
            ],
            1,
        )

        # Wrapped heel counter, with a lowered throat on each side.
        grid = []
        for v in np.linspace(0, 1, 4):
            row = []
            for u in np.linspace(0, 1, 13):
                t = 8.3 + 7.5 * u
                h = 0.60 * (1 - v) + v * (4.4 + 2.7 * math.sin(math.pi * u))
                row.append(point(t, h, 0.0058, 0.0025))
            grid.append(row)
        patch(grid, 1)

        def bottom(t):
            _, f = contour(t)
            return (
                0.0015
                + 0.007 * max(0, (f - 0.79) / 0.21) ** 2
                + 0.002 * max(0, (0.08 - f) / 0.08)
            )

        def sole(t, z, r):
            return point(t, 0, r, z - 0.019)

        patch(
            [
                [sole(t, bottom(t) + z, r) for t in range(n + 1)]
                for z, r in [
                    (0, 0.0013),
                    (0.003, 0.0033),
                    (0.011, 0.0038),
                    (0.014, 0.0038),
                ]
            ],
            3,
        )
        patch(
            [
                [sole(t, bottom(t) + z, r) for t in range(n + 1)]
                for z, r in [
                    (0.012, 0.0039),
                    (0.015, 0.0044),
                    (0.017, 0.004),
                    (0.019, 0.001),
                ]
            ],
            4,
        )
        rim = [sole(t, bottom(t), 0.0013) for t in range(n + 1)]
        mid = world(0, -0.015, 0.002)
        patch([rim[::-1], [mid] * (n + 1)], 3, smooth=False)
        # Rubber bars on the outsole remain visible during heel lift.
        for j in range(9):
            y = -0.145 + j * 0.028
            width = 0.035 if j in (0, 8) else 0.043
            z = 0.0013
            patch(
                [
                    [
                        world(x, y + dy + 0.004 * abs(x / width), zz)
                        for x in (-width, 0, width)
                    ]
                    for dy, zz in [
                        (0.004, z),
                        (0.003, -0.0007),
                        (-0.003, -0.0007),
                        (-0.004, z),
                    ]
                ],
                7,
                smooth=False,
            )

        # Eyelets sit flush against the facing. Round laces bridge the
        # sculpted tongue and follow its curve at every crossing.
        def line(points, radius, cell):
            rings = []
            for i, p in enumerate(points):
                tangent = (
                    points[min(i + 1, len(points) - 1)] - points[max(i - 1, 0)]
                ).normalized()
                width = tangent.cross(Vector((0, 0, 1))).normalized()
                normal = tangent.cross(width).normalized()
                ring = [
                    p + scale * radius * (width * math.cos(a) + normal * math.sin(a))
                    for a in np.linspace(0, math.tau, 5)
                ]
                rings.append(ring[::-1] if side < 0 else ring)
            patch(rings, cell)

        def lace(t, h, arch=0):
            return point(t, h, 0.0071, 0.0042 + arch)

        heights = (5.8, 7.15, 8.48, 9.78)
        for j, h in enumerate(heights):
            spread = 2.00 - j * 0.12
            for flank in (-1, 1):
                t = flank * spread
                u = (point(t + 0.03, h) - point(t - 0.03, h)).normalized()
                v = (point(t, h + 0.03) - point(t, h - 0.03)).normalized()
                center_p = lace(t, h)
                around = [
                    u * math.cos(a) + v * math.sin(a)
                    for a in np.linspace(0, math.tau, 9)
                ]
                ring = [
                    [center_p + radius * scale * r for r in around]
                    for radius in (0.0044, 0.0020)
                ]
                patch(ring, 6, smooth=False)
                if j < len(heights) - 1:
                    path = [
                        lace(
                            t * (1 - k) - (spread - 0.12) * flank * k,
                            h + (heights[j + 1] - h) * k,
                            (0.0025 if flank > 0 else 0.0003) * math.sin(k * math.pi),
                        )
                        for k in np.linspace(0, 1, 8)
                    ]
                    line(path, 0.00165, 5)
        line([lace(t, heights[0] - 0.12) for t in np.linspace(-2, 2, 8)], 0.0018, 5)
        # Small tied bow and loose tip sit above the last pair of eyelets.
        # Slight differences across the two sides avoid a mirrored knot.
        knot = heights[-1] - 0.12
        for flank in (-1, 1):
            loop = [
                lace(flank * t, knot + h, dz)
                for t, h, dz in [
                    (0, 0, 0.002),
                    (0.65, 0.12, 0.005),
                    (1.2, 0.43, 0.005),
                    (1.42, 0.51, 0.004),
                    (1.52, 0.40, 0.003),
                    (1.32, 0.19, 0.003),
                    (0.70, -0.06, 0.004),
                    (0.10, -0.06, 0.005),
                ]
            ]
            line(loop, 0.00165, 5)
            tail = [
                lace(flank * t, knot + h, dz)
                for t, h, dz in [
                    (0, 0, 0.005),
                    (0.26, -0.12, 0.006),
                    (0.62, -0.38, 0.004),
                    (1.04, -0.58, 0.003),
                    (1.40, -0.72 if flank > 0 else -0.95, 0.003),
                ]
            ]
            line(tail, 0.00145, 5)

    for side in (-1, 1):
        pair_half(side)

    mesh = bpy.data.meshes.new("Hand-cut soles and uppers")
    mesh.from_pydata(vs, [], faces)
    mesh.update()
    chart = mesh.uv_layers.new(name="Footwear panels")
    for poly, (smooth, coords) in zip(mesh.polygons, charts):
        poly.use_smooth = smooth
        for loop, coord in zip(poly.loop_indices, coords):
            chart.data[loop].uv = coord
    ob = bpy.data.objects.new("CanvasCourtShoes", mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = rig
    ob.matrix_parent_inverse = rig.matrix_world.inverted()
    mesh.materials.append(shoe_material())
    groups = {}
    for i, p in enumerate(vs):
        weights = {}
        for _, vi, d in skin.find_n(p, 6):
            for g in source.data.vertices[vi].groups:
                name = source.vertex_groups[g.group].name
                if name in rig.data.bones and g.weight > 0.0001:
                    weights[name] = weights.get(name, 0) + g.weight / max(0.003, d) ** 2
        top = sorted(weights.items(), key=lambda entry: -entry[1])[:4]
        total = sum(v for _, v in top)
        for name, value in top:
            if name not in groups:
                groups[name] = ob.vertex_groups.new(name=name)
            groups[name].add([i], value / total, "REPLACE")
    mod = ob.modifiers.new("Follow ankle and toe joints", "ARMATURE")
    mod.object = rig
    return ob


def plant_walk(rig, shoes, frames, floor=0):
    """Align the tread with the authored walk floor without changing joint angles."""
    graph = bpy.context.evaluated_depsgraph_get()
    roots = [bone for bone in rig.pose.bones if not bone.parent]
    previous = [bone.location.copy() for bone in roots]
    up = rig.matrix_world.to_3x3().inverted() @ Vector((0, 0, 1))
    axes = [bone.bone.matrix_local.to_quaternion().inverted() @ up for bone in roots]
    poses = []
    # Sample the original motion in full before writing any new keys.
    for frame in frames:
        bpy.context.scene.frame_set(frame)
        skinned = shoes.evaluated_get(graph)
        sole = min(
            (skinned.matrix_world @ vertex.co).z for vertex in skinned.data.vertices
        )
        poses.append(
            [
                bone.location.copy() + axis * (floor - sole)
                for bone, axis in zip(roots, axes)
            ]
        )
    for frame, positions in zip(frames, poses):
        for bone, position in zip(roots, positions):
            bone.location = position
            bone.keyframe_insert("location", frame=frame, group=bone.name)
    for bone, position in zip(roots, previous):
        bone.location = position
