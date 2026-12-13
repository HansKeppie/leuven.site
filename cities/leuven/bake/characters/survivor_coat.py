"""Tailor a washed cotton chore coat to the surviving Steve sleeve weights."""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cloth():
    # Four panels across the image: front, rear, sleeves and collar/hardware.
    w, h = 1536, 768
    yy, xx = np.indices((h, w))
    tile = xx // 384
    u = (xx % 384 + 0.5) / 384
    v = (yy + 0.5) / h
    x = (u - 0.5) * 0.88
    z = 1.54 + v * 1.41
    rng = np.random.default_rng(41311)

    def noise(sx, sy):
        grid = rng.uniform(-1, 1, (sy + 2, sx + 2))
        px = u * sx
        py = v * sy
        i, j = px.astype(int), py.astype(int)
        fx, fy = smooth(0, 1, px - i), smooth(0, 1, py - j)
        return (grid[j, i] * (1 - fx) + grid[j, i + 1] * fx) * (1 - fy) + (
            grid[j + 1, i] * (1 - fx) + grid[j + 1, i + 1] * fx
        ) * fy

    cloud, crease, grit = noise(5, 9), noise(19, 31), noise(96, 123)
    warp = np.sin(2 * np.pi * (xx / 3.2 + yy / 9.3) + crease * 0.36)
    weft = np.sin(2 * np.pi * (yy / 2.5 + xx / 11.9))
    weave = warp * 0.57 + weft * 0.36 + grit * 0.28
    relief = 0.20 * weave + 0.18 * grit
    # Horizontal compression and diagonal pull lines are broadest at the hip
    # and near each bent elbow. Edge wear accumulates on raised ridges.
    diagonal = z + np.abs(x) * (0.72 + np.sin(z * 12) * 0.15)
    folds = np.sin(diagonal * 71 + 0.8 * cloud + 2 * np.sin(x * 11))
    folds *= smooth(2.45, 1.66, z) * smooth(0.04, 0.31, np.abs(x))
    sleeve = tile == 2
    folds = np.where(
        sleeve,
        np.sin(u * 88 + np.sin(v * 12) * 2 + cloud)
        * (0.22 + 0.78 * np.exp(-(((u - 0.59) / 0.17) ** 2))),
        folds,
    )
    # Elbow and waist creases have an irregular shadow/highlight pair.
    folds += (
        np.sin(z * 61 + 8 * x + 1.6 * cloud)
        * np.exp(-(((z - 2.06 - 0.22 * x) / 0.16) ** 2))
        * 0.7
    )
    light = (
        1 + 0.13 * cloud + 0.073 * crease + 0.042 * weave + 0.028 * grit + 0.15 * folds
    )
    shade = np.array([0.263, 0.366, 0.426])
    rgb = light[:, :, None] * shade
    relief += folds * 0.62

    def tint(color, m):
        nonlocal rgb
        k = np.clip(m, 0, 1)[:, :, None]
        rgb = rgb * (1 - k) + np.asarray(color) * k

    def seam(dist, along, gate=1):
        nonlocal relief
        turn = np.exp(-((dist / 0.0036) ** 2)) * gate
        edge = np.exp(-(((np.abs(dist) - 0.0065) / 0.0027) ** 2)) * gate
        stitch = edge * smooth(-0.32, 0.25, np.sin(along * 495))
        tint([0.115, 0.165, 0.166], turn * 0.78)
        tint([0.495, 0.498, 0.410], stitch * 0.69)
        relief += edge * 0.9 - turn * 1.0

    front = tile == 0
    back = tile == 1
    # Raised breast patch and two squared hip pockets. Bottom corners angle
    # inward; a returned hem makes a thicker strip at each opening.
    for cx, bottom, ww, hh in [
        (-0.164, 2.24, 0.146, 0.204),
        (-0.176, 1.704, 0.181, 0.22),
        (0.176, 1.704, 0.181, 0.22),
    ]:
        dx = np.abs(x - cx)
        side = dx - ww * 0.5 + 0.37 * np.maximum(0, bottom + 0.033 - z)
        dist = np.maximum(np.maximum(side, bottom - z), z - bottom - hh)
        panel = smooth(0.002, -0.002, dist) * front
        tint([0.288, 0.388, 0.438], panel * (0.25 + 0.14 * cloud))
        tint(
            [0.105, 0.171, 0.171],
            np.exp(-(((dist - 0.002) / 0.006) ** 2)) * front * 0.59,
        )
        seam(dist + 0.006, dx + z, front)
        seam(z - bottom - hh + 0.025, x, front * (dx < ww * 0.5 - 0.004))
    # Centre placket opens into a narrow V; the wool underlayer shows between
    # its upper edges. A twin-needle yoke continues across the shoulder blades.
    gap = np.maximum(0, z - 2.54) * 0.27
    opened = front * (abs(x - 0.009) < gap)
    tint([0.20, 0.196, 0.168], opened * (0.84 + 0.12 * weft))
    seam(abs(x - 0.009) - (0.022 + gap), z, front)
    seam(z - (2.56 - 0.075 * (x / 0.39) ** 2), x, back)
    seam(z - (1.605 + 0.014 * np.cos(8 * x)), x, front | back)
    seam(u - 0.904, v, sleeve)
    seam(u - 0.968, v, sleeve)
    seam(v - 0.52, u, sleeve)
    # Reserve four strips for the collar face, olive undershirt, folded pocket
    # lips, and oxidised brass snaps. They use independent UVs on the trims.
    trim = tile == 3
    tint(
        np.array([0.252, 0.342, 0.402]) * (1 + 0.11 * cloud + 0.07 * weave)[:, :, None],
        trim * (u < 0.30) * 0.76,
    )
    tint(
        np.array([0.44, 0.423, 0.361])[None, None, :] * (1 + 0.09 * weave[:, :, None]),
        trim * (u >= 0.30) * (u < 0.58),
    )
    tint([0.32, 0.399, 0.429], trim * (u >= 0.58) * (u < 0.82) * 0.66)
    tint([0.47, 0.38, 0.237], trim * (u >= 0.82))

    def image(name, pixels, linear=False):
        data = np.ones((h, w, 4), np.float32)
        data[:, :, :3] = np.clip(pixels, 0, 1)
        im = bpy.data.images.new(name, w, h)
        if linear:
            im.colorspace_settings.name = "Non-Color"
        im.pixels.foreach_set(data.ravel())
        im.pack()
        return im

    im = image("Washed petrol twill", rgb)
    dy, dx = np.gradient(relief)
    normal = np.stack([-dx * 0.57, -dy * 0.57, np.ones_like(dy)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    nap = image("Twill weave and seam relief", normal * 0.5 + 0.5, True)
    mat = bpy.data.materials.new("Cotton work coat")
    mat.use_nodes = True
    nt = mat.node_tree
    bs = nt.nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value = 0.88
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = im
    nt.links.new(tx.outputs["Color"], bs.inputs["Base Color"])
    tx = nt.nodes.new("ShaderNodeTexImage")
    tx.image = nap
    normal = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tx.outputs["Color"], normal.inputs["Color"])
    nt.links.new(normal.outputs["Normal"], bs.inputs["Normal"])
    return mat


def tailor(rig):
    shirt = bpy.data.objects["shirt"]
    material = cloth()
    # Discard the stock collar's overlapping islands and free their points.
    bm = bmesh.new()
    bm.from_mesh(shirt.data)
    remaining = set(bm.verts)
    while remaining:
        component = set()
        queue = [next(iter(remaining))]
        while queue:
            v = queue.pop()
            if v not in remaining:
                continue
            remaining.remove(v)
            component.add(v)
            queue.extend(e.other_vert(v) for e in v.link_edges)
        if len(component) < 100:
            bmesh.ops.delete(bm, geom=list(component), context="VERTS")
    bm.to_mesh(shirt.data)
    bm.free()
    # Continuous garment edges give realistic underarm folds after skinning.
    sub = shirt.modifiers.new("Round tailored sleeve caps", "SUBSURF")
    sub.levels = sub.render_levels = 2
    bpy.context.view_layer.objects.active = shirt
    bpy.ops.object.modifier_move_to_index(modifier=sub.name, index=0)
    bpy.ops.object.modifier_apply(modifier=sub.name)
    mesh = shirt.data
    inv = shirt.matrix_world.inverted()
    points = []
    for vert in mesh.vertices:
        x, y, z = shirt.matrix_world @ vert.co
        ax = abs(x)
        if ax > 0.35:
            # Add ease in the cotton sleeve and a return at the cuff.
            travel = np.clip((ax - 0.34) / 0.91, 0, 1)
            gather = (
                0.008
                * math.sin(48 * travel + 6 * y)
                * math.exp(-(((travel - 0.58) / 0.24) ** 2))
            )
            center = 2.66 - 0.234 * travel
            y *= 1.08 + gather * 7
            z = center + (z - center) * (1.08 + gather * 7)
        else:
            drape = 0.010 * math.cos(47 * x + 5 * z) * smooth(2.44, 1.74, z)
            drape += (
                0.010
                * math.sin(40 * z + 11 * x)
                * math.exp(-(((z - 2.05 - 0.35 * x) / 0.19) ** 2))
            )
            drape += (
                0.007
                * math.cos(54 * z - 9 * x)
                * math.exp(-(((z - 2.40 + 0.55 * x) / 0.09) ** 2))
            )
            y += np.sign(y) * drape
        p = Vector((x, y, z))
        points.append(p)
        vert.co = inv @ p
    mesh.materials.clear()
    mesh.materials.append(material)
    uv = mesh.uv_layers.active

    def front(p, tile=0):
        return ((tile + 0.5 + (p.x - 0.009) / 0.88) / 4, (p.z - 1.54) / 1.41)

    for poly in mesh.polygons:
        poly.use_smooth = True
        centre = sum((points[i] for i in poly.vertices), Vector()) / len(poly.vertices)
        sleeve = abs(centre.x) > 0.355 and centre.z > 2.31
        if sleeve:
            vals = []
            for i in poly.vertices:
                p = points[i]
                travel = (abs(p.x) - 0.338) / 0.945
                vv = (
                    math.atan2(p.z - (2.66 - 0.234 * travel), p.y + 0.008) / math.tau
                ) % 1
                vals.append((travel, vv))
            if max(v for _, v in vals) - min(v for _, v in vals) > 0.6:
                vals = [(u, v + 1 if v < 0.4 else v) for u, v in vals]
            chart = [
                ((2 + np.clip(u, 0.002, 0.998)) / 4, np.clip(v, 0.002, 0.998))
                for u, v in vals
            ]
        else:
            chart = [front(points[i], int(centre.y > -0.005)) for i in poly.vertices]
        for loop, co in zip(poly.loop_indices, chart):
            uv.data[loop].uv = co

    # Cut the new collar and pocket welts on the smoothed shirt. Sample its
    # actual skin weights so the trim stays on the cloth as the torso bends.
    tree = KDTree(len(points))
    for i, p in enumerate(points):
        tree.insert(p, i)
    tree.balance()
    bvh = BVHTree.FromPolygons(points, [list(p.vertices) for p in mesh.polygons])
    verts, faces, charts = [], [], []

    def vertex(p, uv):
        verts.append(Vector(p))
        charts.append(uv)
        return len(verts) - 1

    def trim_uv(strip, u, v):
        a, b = [(0.025, 0.276), (0.32, 0.55), (0.60, 0.80), (0.85, 0.96)][strip]
        return ((3 + a + (b - a) * u) / 4, 0.06 + 0.88 * v)

    def panel(rows):
        for lo, hi in zip(rows, rows[1:]):
            for a, b, c, d in zip(lo, lo[1:], hi[1:], hi):
                faces.append((a, b, c, d))

    def surface(x, z, offset):
        pos, _, _, _ = bvh.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))
        y = pos.y if pos is not None and pos.y < 0.03 else -0.148
        return Vector((x, y - offset, z))

    # Visible sweater throat with its own rolled neckband, closed under the
    # coat opening in every frame. All rings run clockwise as viewed from above.
    for strip, spec in [
        (
            1,
            [
                (0.119, 0.124, 2.86),
                (0.127, 0.131, 2.851),
                (0.129, 0.131, 2.827),
                (0.125, 0.128, 2.818),
                (0.135, 0.138, 2.74),
                (0.134, 0.143, 2.61),
            ],
        )
    ]:
        rows = []
        for j, (rx, ry, z) in enumerate(spec):
            row = []
            for i in range(65):
                a = math.tau * i / 64
                c = math.cos(a)
                p = (rx * math.sin(a) + 0.002, -0.026 - ry * c, z - 0.059 * max(0, c))
                row.append(vertex(p, trim_uv(strip, i / 64, j / (len(spec) - 1))))
            rows.append(row)
        panel(rows)
    # A backed fold-down collar curves around the neck. Its leaf broadens at
    # the clavicle and terminates in a softly pointed lapel on either side.
    for sign in (-1, 1):
        rows = []
        for j in range(5):
            f = j / 4
            row = []
            for i in range(33):
                t = i / 32
                a = 0.35 + (math.pi - 0.35) * t
                c = math.cos(a)
                rx = 0.137 + f * (0.041 + 0.029 * np.exp(-(((t - 0.18) / 0.21) ** 2)))
                ry = 0.128 + f * (0.047 + 0.012 * max(0, c))
                x = 0.004 + sign * math.sin(a) * rx
                y = -0.027 - c * ry
                z = (
                    2.87
                    - 0.050 * max(0, c)
                    - f * (0.071 + 0.077 * np.exp(-(((t - 0.13) / 0.13) ** 2)))
                )
                row.append(vertex((x, y, z), trim_uv(0, t, f)))
            rows.append(row)
        panel(rows)
    for cx, top, width in [
        (-0.153, 2.444, 0.146),
        (-0.165, 1.924, 0.181),
        (0.187, 1.924, 0.181),
    ]:
        rows = []
        for j in range(5):
            f = j / 4
            row = []
            for i in range(13):
                t = i / 12
                x = cx + (t - 0.5) * width
                z = top - f * 0.027 - 0.005 * math.sin(t * math.pi) + 0.004 * (t - 0.5)
                p = surface(x, z, 0.004 + 0.007 * math.sin(f * math.pi))
                row.append(vertex(p, trim_uv(2, t, f)))
            rows.append(row)
        panel(rows)
    # Shallow cup snaps with a rolled rim and recessed centre.
    for z in [1.681, 1.878, 2.075, 2.272, 2.469, 2.579]:
        centre = surface(0.009, z, 0.005)
        rows = []
        for r, lift in [
            (0.012, 0.0),
            (0.012, 0.004),
            (0.008, 0.006),
            (0.005, 0.004),
            (0.001, 0.0035),
        ]:
            row = []
            for i in range(17):
                a = math.tau * i / 16
                p = centre + Vector((r * math.cos(a), -lift, r * math.sin(a)))
                row.append(
                    vertex(
                        p,
                        trim_uv(3, 0.5 + 0.45 * math.cos(a), 0.5 + 0.45 * math.sin(a)),
                    )
                )
            rows.append(row)
        panel(rows)
    detail = bpy.data.meshes.new("Collar, pocket welts and press studs")
    detail.from_pydata(verts, [], faces)
    detail.update()
    chart = detail.uv_layers.new(name="Tailoring trim")
    for p in detail.polygons:
        p.use_smooth = True
        for loop, vi in zip(p.loop_indices, p.vertices):
            chart.data[loop].uv = charts[vi]
    detail.materials.append(material)
    ob = bpy.data.objects.new("Tailored fittings", detail)
    bpy.context.collection.objects.link(ob)
    ob.parent = rig
    mod = ob.modifiers.new("Follow cloth", "ARMATURE")
    mod.object = rig
    groups = [ob.vertex_groups.new(name=g.name) for g in shirt.vertex_groups]
    for i, p in enumerate(verts):
        nearest = tree.find_n(p, 4)
        weights = {}
        for _, k, d in nearest:
            for g in mesh.vertices[k].groups:
                key = g.group
                # A turned collar follows the clavicles, while the neck turns
                # freely inside it. Transfer any stray source face weights.
                if groups[key].name in ["head", "mouth", "Bone.002"]:
                    key = shirt.vertex_groups["neck"].index
                weights[key] = weights.get(key, 0) + g.weight / (0.002 + d) ** 2
        top = sorted(weights.items(), key=lambda g: -g[1])[:4]
        total = sum(v for _, v in top)
        for key, wgt in top:
            groups[key].add([i], wgt / total, "REPLACE")


def washed_trousers():
    pants = bpy.data.objects["manpants"]
    sub = pants.modifiers.new("Round knee folds", "SUBSURF")
    sub.levels = sub.render_levels = 1
    bpy.context.view_layer.objects.active = pants
    bpy.ops.object.modifier_move_to_index(modifier=sub.name, index=0)
    bpy.ops.object.modifier_apply(modifier=sub.name)
    mat = pants.data.materials[0]
    nt = mat.node_tree
    tex = next(n for n in nt.nodes if n.type == "TEX_IMAGE")
    im = tex.image
    w, h = im.size
    rgba = np.empty((h, w, 4), np.float32)
    im.pixels.foreach_get(rgba.ravel())
    luma = rgba[:, :, :3] @ [0.25, 0.56, 0.19]
    y, x = np.indices((h, w))
    weave = np.sin(x * 2.7 + y * 0.8) * np.cos(y * 2.3) * 0.008
    base = 0.178 + 0.57 * luma + weave
    # The dusty charcoal dye unifies the photographed cargo-pocket islands.
    rgba[:, :, :3] = base[:, :, None] * [0.91, 0.934, 0.913]
    im.pixels.foreach_set(np.clip(rgba, 0, 1).ravel())
    im.pack()
    dy, dx = np.gradient(luma)
    normal = np.stack([-dx * 0.85, -dy * 0.85, np.ones_like(dy)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    rgba[:, :, :3] = normal * 0.5 + 0.5
    nap = bpy.data.images.new("Washed trouser creases", w, h)
    nap.colorspace_settings.name = "Non-Color"
    nap.pixels.foreach_set(rgba.ravel())
    nap.pack()
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = nap
    bump = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex.outputs["Color"], bump.inputs["Color"])
    nt.links.new(
        bump.outputs["Normal"], nt.nodes.get("Principled BSDF").inputs["Normal"]
    )
