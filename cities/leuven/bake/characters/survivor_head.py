"""Fit the CC0 MakeHuman portrait and groom to the Steve animation rig."""

from collections import defaultdict

import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

from survivor_pigment import hairline, paint, smooth


# All four CC0 photographs use the same MakeHuman face, palm and nail charts.
SKINS = (
    "middleage_caucasian_male/middleage_lightskinned_male_diffuse.png",
    "young_african_male/young_darkskinned_male_diffuse.png",
    "old_caucasian_male/old_lightskinned_male_diffuse.png",
    "middleage_asian_male/middleage_lightskinned_male_diffuse2.png",
)


def read_obj(path):
    vertices, uv, faces = [], [], defaultdict(list)
    group = "mesh"
    for line in path.read_text().splitlines():
        a = line.split()
        if not a:
            continue
        if a[0] == "v":
            vertices.append([float(n) for n in a[1:4]])
        elif a[0] == "vt":
            uv.append([float(n) for n in a[1:3]])
        elif a[0] == "g":
            group = a[1]
        elif a[0] == "f":
            faces[group].append(
                [tuple(int(j) - 1 for j in c.split("/")[:2]) for c in a[1:]]
            )
    return np.array(vertices), np.array(uv), faces


def material(name, image, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bs = nodes.get("Principled BSDF")
    bs.inputs["Roughness"].default_value = roughness
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    links.new(tex.outputs["Color"], bs.inputs["Base Color"])
    return mat


def photo(path, size=None):
    im = bpy.data.images.load(str(path))
    if size:
        im.scale(*size)
        im.pack()
    return im


def fitted(p):
    x, h, d = p
    # Keep the nasal bridge slightly off centre and the cheekbones a little
    # fuller than the base. Taper the lower neck inside the shirt opening.
    cheek = np.exp(-(((abs(x) - 0.46) / 0.22) ** 2) - ((h - 7.91) / 0.25) ** 2)
    d += 0.045 * cheek
    x += 0.017 * np.exp(-((x / 0.19) ** 2) - ((h - 7.82) / 0.32) ** 2)
    neck = np.clip((6.98 - h) / 0.65, 0, 1)
    x *= 1 - 0.64 * neck
    return (
        x * 0.209,
        0.057 - d * 0.202 - 0.046 * neck,
        3.129 + (h - 8.151) * 0.208 - 0.024 * neck,
    )


def skin_object(name, points, chart, faces, mat, rig):
    indices = sorted({p for face in faces for p, _ in face})
    remap = {p: i for i, p in enumerate(indices)}
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(
        [fitted(points[i]) for i in indices],
        [],
        [[remap[p] for p, _ in f] for f in faces],
    )
    mesh.materials.append(mat)
    mesh.update()
    uv = mesh.uv_layers.new(name="Tailored portrait UV")
    for poly, face in zip(mesh.polygons, faces):
        poly.use_smooth = True
        for loop, (_, t) in zip(poly.loop_indices, face):
            uv.data[loop].uv = chart[t]
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = rig
    mod = ob.modifiers.new("Follow actor", "ARMATURE")
    mod.object = rig
    return ob, indices


def eye_geometry(folder, morphed):
    points, uv, faces = read_obj(folder / "low-poly.obj")
    # The low-poly eye attachment maps every eye vertex to one vertex of
    # the morphed base mesh, in the order specified by its MHCLO file.
    mapping = (folder / "low-poly.mhclo").read_text().split("verts 0\n", 1)[1]
    indices = [int(line) for line in mapping.splitlines() if line.strip()]
    if len(indices) != len(points):
        raise ValueError("Incomplete eye attachment")
    return morphed[indices], uv, [f for group in faces.values() for f in group]


def atlas_layout(chart, size, faces):
    # Work in image coordinates, preserving JPEG block alignment as well as a
    # full 32 texel mip gutter around every disconnected piece of the head.
    size = np.asarray(size)
    pixels = chart * size
    pixels[:, 1] = size[1] - pixels[:, 1]
    links = {}
    for face in faces:
        corners = [t for _, t in face]
        for t in corners:
            links.setdefault(t, set()).update(corners)
    islands = []
    block = 32
    while links:
        queue, ids = [next(iter(links))], []
        while queue:
            t = queue.pop()
            if t in links:
                ids.append(t)
                queue.extend(links.pop(t))
        box = pixels[ids]
        lo = np.floor(box.min(0) / block).astype(int) - 1
        hi = np.ceil(box.max(0) / block).astype(int) + 1
        islands.append((hi - lo, ids, lo * block))
    islands.sort(key=lambda i: (-i[0][1], -i[0][0], min(i[1])))

    # Five rectangular islands fit beneath the 2048 source size. Pack them
    # on a block grid without rotation, preserving the tangent directions.
    best = None
    for width in range(max(shape[0] for shape, _, _ in islands), 2048 // block + 1):
        skyline = [0] * width
        placements = []
        for (w, h), _, _ in islands:
            y, x = min((max(skyline[i : i + w]), i) for i in range(width - w + 1))
            skyline[x : x + w] = [y + h] * w
            placements.append(np.array([x, y]) * block)
        height = max(skyline)
        score = (width * height, max(width, height))
        if height <= 2048 // block and (best is None or score < best[0]):
            best = (score, np.array([width, height]) * block, placements)
    _, packed_size, placements = best
    packed_uv = chart.copy()
    tiles = []
    for (shape, ids, lo), pos in zip(islands, placements):
        mapped = (pixels[ids] - lo + pos) / packed_size
        packed_uv[ids] = mapped * [1, -1] + [0, 1]
        tiles.append((lo, pos, shape * block))
    return packed_uv, packed_size, tiles


def pack_chart(image, size, tiles):
    source = image[::-1]
    result = np.zeros((size[1], size[0], 4), np.float32)
    result[:, :, 3] = 1
    for (sx, sy), (x, y), (w, h) in tiles:
        # Islands at the atlas edge extend their last texel into the gutter.
        xs = np.clip(np.arange(sx, sx + w), 0, source.shape[1] - 1)
        ys = np.clip(np.arange(sy, sy + h), 0, source.shape[0] - 1)
        result[y : y + h, x : x + w] = source[ys[:, None], xs]
    return np.ascontiguousarray(result[::-1])


def portrait_material(folder, uv, coords, faces, visible_faces, slot, groom=None):
    im = bpy.data.images.load(str(folder / "skins" / SKINS[slot]), check_existing=True)
    # Crop the face chart. Neck/chest UVs occupy the adjoining body chart.
    # Retain those pixels in the crop if an exposed neckline vertex uses them.
    texcoords = uv[[t for f in faces for _, t in f]]
    w, h = im.size
    lo = np.maximum(0, (texcoords.min(0) * [w, h]).astype(int) - 6)
    hi = np.minimum([w, h], np.ceil(texcoords.max(0) * [w, h]).astype(int) + 6)
    original = np.empty((h, w, 4), np.float32)
    im.pixels.foreach_get(original.ravel())
    crop = original[lo[1] : hi[1], lo[0] : hi[0]].copy()
    chart = (uv * np.array([w, h]) - lo) / (hi - lo)
    paint(crop[:, :, :3], chart, coords, faces, slot, groom)
    packed_uv, size, tiles = atlas_layout(chart, hi - lo, visible_faces)
    skin = bpy.data.images.new(f"Runner {slot} skin and groom", *size)
    skin.pixels.foreach_set(pack_chart(crop, size, tiles).ravel())
    skin.pack()
    mat = material(f"Runner {slot} photographed skin", skin, 0.68)
    # Derive restrained relief from high frequency portrait detail. Larger
    # colour gradients, such as the lips and hairline, stay out of the relief.
    gray = crop[:, :, :3] @ [0.28, 0.58, 0.14]
    dy, dx = np.gradient(gray)
    normal = np.stack([-dx * 1.35, -dy * 1.35, np.ones_like(dx)], axis=-1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    crop[:, :, :3] = (normal + 1) * 0.5
    nap = bpy.data.images.new(f"Runner {slot} skin relief", *size)
    nap.colorspace_settings.name = "Non-Color"
    nap.pixels.foreach_set(pack_chart(crop, size, tiles).ravel())
    nap.pack()
    nt = mat.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = nap
    bump = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex.outputs["Color"], bump.inputs["Color"])
    nt.links.new(
        bump.outputs["Normal"], nt.nodes.get("Principled BSDF").inputs["Normal"]
    )
    return mat, packed_uv


def sculpt(coords, slot):
    """Sculpt in donor space, keeping the eyelid margins and collar fit fixed."""
    if slot == 0:
        return coords
    x, h, d = coords.T
    ax = np.abs(x)
    front = smooth(0.52, 1.27, d)
    cheek = np.exp(-(((ax - 0.53) / 0.25) ** 2) - ((h - 7.87) / 0.23) ** 2)
    jaw = np.exp(-(((h - 7.48) / 0.32) ** 2))
    chin = np.exp(-((x / 0.40) ** 2) - ((h - 7.24) / 0.24) ** 2)
    nose = np.exp(-((x / 0.19) ** 2) - ((h - 7.89) / 0.29) ** 2) * front
    lip = np.exp(-((x / 0.30) ** 2) - ((h - 7.50) / 0.12) ** 2) * front
    brow = np.exp(-(((ax - 0.33) / 0.30) ** 2) - ((h - 8.36) / 0.14) ** 2) * front
    cranium = smooth(8.44, 8.90, h)
    # A small envelope around the entire orbit remains in register with the
    # one shared pair of eyes, including the flange swept by the blink bone.
    orbit = np.maximum(0, np.abs(ax - 0.305) - 0.19) / 0.13
    orbit += np.maximum(0, np.abs(h - 8.144) - 0.086) / 0.11
    free = smooth(0, 1, orbit) * smooth(6.76, 7.14, h)
    if slot == 1:
        # Broad rounded cheeks, fuller lower lip and a cropped coiled crown.
        dx = x * (0.13 * jaw + 0.085 * cheek + 0.23 * nose + 0.056 * cranium)
        dh = 0.090 * chin + 0.060 * cranium
        dd = 0.074 * cheek - 0.12 * nose + 0.11 * lip + 0.035 * brow
        growth = smooth(-0.02, 0.36, h - hairline(x, h, d) + 0.10)
        lift = growth * (
            0.058 + 0.017 * np.sin(x * 67 + d * 17) * np.sin(d * 49 - h * 33)
        )
        dx += lift * x
        dh += lift * (h - 8.2)
        dd += lift * (d - 0.49)
    elif slot == 2:
        # Lean cheeks, dropped chin and a prominent, slightly bent nose.
        dx = x * (-0.12 * jaw - 0.12 * cheek - 0.07 * cranium) + 0.030 * nose
        dh = -0.15 * chin - 0.066 * nose + 0.070 * cranium
        dd = 0.16 * nose + 0.070 * chin - 0.077 * cheek + 0.057 * brow
    else:
        # High cheekbones, a compact chin and a strong angle at the mandible.
        dx = x * (0.15 * jaw + 0.11 * cheek - 0.28 * chin + 0.12 * nose)
        dh = 0.082 * cheek + 0.12 * chin - 0.097 * cranium
        dd = 0.081 * cheek - 0.12 * nose - 0.048 * brow + 0.042 * lip
    return coords + np.column_stack((dx, dh, dd)) * free[:, None]


def fit_combed_hair(rig, folder, coords):
    # The MakeHuman attachment lists a triangle, barycentric weights and an
    # offset per hair vertex. Apply its reference-bone scale on each axis.
    folder = folder / "hair/short04"
    _, chart, groups = read_obj(folder / "short04.obj")
    lines = (folder / "short04.mhclo").read_text().splitlines()
    scale = np.ones(3)
    for line in lines:
        fields = line.split()
        if fields and fields[0] in ("x_scale", "y_scale", "z_scale"):
            axis = "xyz".index(fields[0][0])
            scale[axis] = abs(
                coords[int(fields[1]), axis] - coords[int(fields[2]), axis]
            ) / float(fields[3])
    mapping = np.array(
        [line.split() for line in lines if line.strip() and line.split()[0].isdigit()],
        float,
    )
    triangles = coords[mapping[:, :3].astype(int)]
    points = (triangles * mapping[:, 3:6, None]).sum(1) + mapping[:, 6:] * scale
    pigment = photo(folder / "short04_diffuse.png", (512, 512))
    mat = material("Combed black hair", pigment, 0.68)
    nt = mat.node_tree
    cut = nt.nodes.new("ShaderNodeMath")
    cut.operation = "GREATER_THAN"
    cut.inputs[1].default_value = 0.30
    nt.links.new(nt.nodes.get("Image Texture").outputs["Alpha"], cut.inputs[0])
    nt.links.new(cut.outputs[0], nt.nodes.get("Principled BSDF").inputs["Alpha"])
    faces = [f for fs in groups.values() for f in fs]
    mesh, ids = skin_object(
        "RunnerPortrait3_Hair",
        sculpt(points, 3),
        chart,
        faces,
        mat,
        rig,
    )
    mesh.vertex_groups.new(name="head").add(list(range(len(ids))), 1, "REPLACE")
    # Sample the opaque part of each card in donor space for the hair roots
    # painted onto the corresponding scalp, including the tapered sideburn.
    size = np.array(pigment.size)
    rgba = np.empty((size[1], size[0], 4), np.float32)
    pigment.pixels.foreach_get(rgba.ravel())
    samples = []
    for face in faces:
        for i in range(1, len(face) - 1):
            ids, uvs = zip(face[0], face[i], face[i + 1])
            pts = points[list(ids)]
            n = max(2, int(np.ceil(np.linalg.norm(np.ptp(pts, axis=0)) / 0.033)))
            u, v = np.mgrid[: n + 1, : n + 1] / n
            inside = u + v <= 1
            bary = np.column_stack((1 - u[inside] - v[inside], u[inside], v[inside]))
            texels = ((bary @ chart[list(uvs)]) * size).astype(int) % size
            opaque = rgba[texels[:, 1], texels[:, 0], 3] > 0.40
            samples.extend(bary[opaque] @ pts)
    tree = KDTree(len(samples))
    for i, point in enumerate(samples):
        tree.insert(point, i)
    tree.balance()
    return tree


def build_portrait(rig, folder):
    coords, uv, groups = read_obj(folder / "base.obj")
    for line in (folder / "caucasian-male-young.target").read_text().splitlines():
        a = line.split()
        if a and a[0].isdigit():
            coords[int(a[0])] += np.array(a[1:], float) * 0.93
    faces = [
        f
        for f in groups["body"]
        if all(coords[i, 1] > 6.15 and abs(coords[i, 0]) < 1.46 for i, _ in f)
    ]
    old = bpy.data.objects["headHDmale"]
    tree = KDTree(len(old.data.vertices))
    for v in old.data.vertices:
        tree.insert(old.matrix_world @ v.co, v.index)
    tree.balance()
    # The source neck fans into the shoulders. Stop the hidden nape inside
    # the collar, before its wide lower triangles can emerge through the yoke
    # when the character lifts both arms.
    visible_faces = [
        face
        for face in faces
        if all(
            coords[i, 1] > 6.85 - 0.70 * np.clip((coords[i, 2] - 0.16) / 0.45, 0, 1)
            for i, _ in face
        )
    ]
    mat, chart = portrait_material(folder, uv, coords, faces, visible_faces, 0)
    head, indices = skin_object(
        "RunnerPortrait0", coords, chart, visible_faces, mat, rig
    )
    influences = {
        g.name: head.vertex_groups.new(name=g.name) for g in old.vertex_groups
    }
    lid = head.vertex_groups.new(name="Eyelid")
    for i, original_i in enumerate(indices):
        x, h, d = coords[original_i]
        p = Vector(fitted(coords[original_i]))
        nearest = tree.find_n(p, 4)
        weights = defaultdict(float)
        for _, vertex, dist in nearest:
            for g in old.data.vertices[vertex].groups:
                key = old.vertex_groups[g.group].name
                if key.startswith("eye."):
                    key = "head"
                weights[key] += g.weight / max(0.0001, dist) ** 2
        # The lid margin has separate upper and lower loops with a tiny
        # overlapping flange. The centre of the upper rim moves 9 mm in game.
        center = 8.126 - 0.021 * (abs(x) - 0.30)
        t = np.clip((h - center) / 0.029, 0, 1)
        w_lid = (
            t
            * t
            * (3 - 2 * t)
            * np.exp(-(((abs(x) - 0.303) / 0.134) ** 4))
            * np.exp(-((max(0, h - 8.181) / 0.094) ** 2))
            * np.clip((d - 1.28) / 0.09, 0, 1)
        )
        if w_lid > 0.001:
            lid.add([i], w_lid, "REPLACE")
        total = sum(weights.values())
        for key, wgt in weights.items():
            wgt = (1 - w_lid) * wgt / total
            if wgt > 0.0001:
                influences[key].add([i], wgt, "REPLACE")
    for name in ["headHDmale", "ear", "ear.001", "cheek", "eye.1", "eye.0"]:
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
    for slot in range(1, len(SKINS)):
        variant = head.copy()
        variant.name = f"RunnerPortrait{slot}"
        variant.data = head.data.copy()
        variant.data.name = variant.name
        bpy.context.collection.objects.link(variant)
        shaped = sculpt(coords, slot)
        for v, i in zip(variant.data.vertices, indices):
            v.co = fitted(shaped[i])
        variant.data.update()
        groom = fit_combed_hair(rig, folder, coords) if slot == 3 else None
        variant.data.materials[0], _ = portrait_material(
            folder, uv, coords, faces, visible_faces, slot, groom
        )
    path = folder / "eyes/low-poly"
    verts, chart, fs = eye_geometry(path, coords)
    iris = photo(folder / "eyes/materials/brown_eye.png", (512, 512))
    rgba = np.empty((512, 512, 4), np.float32)
    iris.pixels.foreach_get(rgba.ravel())
    yy, xx = np.indices((512, 512))
    # The eye chart places the two centres on the diagonal. Restore the damp
    # lower-lid glint and muted hazel pigment in the absence of an HDR probe.
    for cx, cy in [(148, 147), (362, 364)]:
        radius = np.hypot((xx - cx) / 61, (yy - cy) / 61)
        ring = np.clip((1 - radius) * 9, 0, 1) * np.clip((radius - 0.33) * 9, 0, 1)
        rgb = rgba[:, :, :3]
        rgb[:, :, 1] += ring * rgb[:, :, 0] * 0.39
        rgb[:, :, 0] *= 1 - 0.30 * ring
        glint = (
            np.exp(-(((xx - cx + 13) / 4.3) ** 2) - ((yy - cy - 19) / 5.7) ** 2) * 0.82
        )
        rgb[:] = rgb * (1 - glint[:, :, None]) + glint[:, :, None] * [0.85, 0.89, 0.86]
    iris.pixels.foreach_set(rgba.ravel())
    iris.pack()
    eye_mat = material("Hazel iris and sclera", iris, 0.26)
    eyes, ids = skin_object("Hazel eyes", verts, chart, fs, eye_mat, rig)
    for sign, bone in [(1, "eye.L"), (-1, "eye.R")]:
        g = eyes.vertex_groups.new(name=bone)
        g.add([j for j, k in enumerate(ids) if sign * verts[k, 0] > 0], 1, "REPLACE")
