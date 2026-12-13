"""Fit the portrait donor's articulated hands and distal forearms to Steve's rig."""

import bpy
import numpy as np
from survivor_head import SKINS, material, read_obj
from survivor_pigment import grade_skin


def unit(vector):
    return vector / np.linalg.norm(vector)


def smooth(start, end, value):
    t = np.clip((value - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def skin_detail(rgba, chart, faces, coordinates, joints):
    # Rasterise donor-space landmarks into the cropped chart. Pigment and
    # relief stay continuous across the separate nail and finger UV islands.
    height, width = rgba.shape[:2]
    surface = np.full((height, width, 3), np.nan, np.float32)
    for face in faces:
        for i in range(1, len(face) - 1):
            ids, texels = zip(face[0], face[i], face[i + 1])
            q = chart[list(texels)] * [width, height]
            low = np.maximum(0, np.floor(q.min(0)).astype(int))
            high = np.minimum([width, height], np.ceil(q.max(0)).astype(int) + 1)
            axes = q[1:] - q[0]
            if np.any(high <= low) or abs(np.linalg.det(axes)) < 0.00001:
                continue
            yy, xx = np.mgrid[low[1] : high[1], low[0] : high[0]]
            bary = (np.stack([xx + 0.5, yy + 0.5], axis=-1) - q[0]) @ np.linalg.inv(
                axes
            )
            keep = (bary.min(2) >= -0.035) & (bary.sum(2) <= 1.035)
            p = coordinates[list(ids)]
            surface[low[1] : high[1], low[0] : high[0]][keep] = (
                p[0] + bary @ (p[1:] - p[0])
            )[keep]
    valid = np.isfinite(surface[:, :, 0])
    length, across, height = surface[valid].T
    pigment = rgba[valid, :3]
    dorsal = smooth(0.005, 0.14, height)
    # Extensor tendons fan from the wrist to the metacarpal heads. Keep the
    # veins softer and more irregular than the long, taut tendons beneath.
    tendon = np.zeros_like(length)
    vein = np.zeros_like(length)
    fold = np.zeros_like(length)
    flush = np.zeros_like(length)
    for digit in joints[1:]:
        span = np.clip(length / digit[0, 0], 0, 1)
        mid = digit[0, 1] * (0.32 + 0.68 * span)
        tendon += np.exp(-(((across - mid) / 0.035) ** 2))
        vein += np.exp(
            -(
                ((across - mid - 0.06 - 0.03 * np.sin(length * 7 + mid * 12)) / 0.019)
                ** 2
            )
        )
        for k, (along, side, depth) in enumerate(digit[:3]):
            delta = length - along - 0.38 * (across - side) ** 2
            top = smooth(depth + 0.02, depth + 0.10, height)
            breadth = np.exp(-(((across - side) / (0.12 if k == 0 else 0.083)) ** 4))
            fold += (
                (
                    np.exp(-(((delta - 0.027) / 0.012) ** 2))
                    + 0.7 * np.exp(-(((delta + 0.032) / 0.014) ** 2))
                )
                * top
                * breadth
            )
            flush += np.exp(-((delta / 0.12) ** 2)) * top * breadth
    back = dorsal * smooth(-0.15, 0.25, length) * (1 - smooth(0.77, 1.10, length))
    rng = np.random.default_rng(7748)
    grain = rng.normal(0, 0.014, len(length))
    pigment *= (
        1 + grain[:, None] + back[:, None] * tendon[:, None] * [0.032, 0.029, 0.021]
    )
    pigment *= 1 - (vein * back)[:, None] * [0.16, 0.065, 0.025]
    pigment *= 1 - flush[:, None] * [0.013, 0.09, 0.07]
    pigment *= 1 - fold[:, None] * [0.19, 0.22, 0.23]
    rgba[valid, :3] = np.clip(pigment, 0, 1)
    relief = np.zeros_like(valid, dtype=np.float32)
    relief[valid] = back * (0.065 * tendon + 0.033 * vein) - 0.077 * fold + 0.28 * grain
    return relief


def skin_chart(folder, uv, faces, coordinates, joints):
    # The donor puts nail plates, fingers and the two forearms on separate UV
    # islands. Pack just their occupied rectangles, keeping native texel size.
    links = {}
    for face in faces:
        corners = [t for _, t in face]
        for t in corners:
            links.setdefault(t, set()).update(corners)
    sources = [
        bpy.data.images.load(str(folder / "skins" / path), check_existing=True)
        for path in SKINS
    ]
    source_size = np.array(sources[0].size)
    if any(tuple(image.size) != tuple(source_size) for image in sources):
        raise ValueError("Hand source charts must share their dimensions")
    islands = []
    while links:
        queue = [next(iter(links))]
        island = set()
        while queue:
            t = queue.pop()
            if t not in links:
                continue
            island.add(t)
            queue.extend(links.pop(t))
        ids = sorted(island)
        pixels = uv[ids] * source_size
        lo = np.maximum(0, np.floor(pixels.min(0)).astype(int) - 5)
        hi = np.minimum(source_size, np.ceil(pixels.max(0)).astype(int) + 5)
        islands.append((hi - lo, ids, lo, hi))
    islands.sort(key=lambda i: (-i[0][1], -i[0][0], i[1][0]))
    width = max(768, max(size[0] for size, *_ in islands))
    chart = uv.copy()
    rows = []
    x = y = row_height = 0
    for (w, h), ids, lo, hi in islands:
        if x + w > width:
            y += row_height
            x = row_height = 0
        rows.append((x, y, w, h, lo, hi))
        chart[ids] = uv[ids] * source_size - lo + [x, y]
        x += w
        row_height = max(row_height, h)
    height = y + row_height
    # Reserve an additional filter gutter at the perimeter of each atlas
    # quadrant. The UV islands already have five native texels of padding.
    gutter = 12
    tile_width, tile_height = width + 2 * gutter, height + 2 * gutter
    chart = (chart + gutter) / [tile_width, tile_height]
    atlas = np.ones((2 * tile_height, 2 * tile_width, 4), np.float32)
    original = np.empty((source_size[1], source_size[0], 4), np.float32)
    for slot, source in enumerate(sources):
        source.pixels.foreach_get(original.ravel())
        tile = np.ones((height, width, 4), np.float32)
        for x, y, w, h, lo, hi in rows:
            tile[y : y + h, x : x + w] = original[lo[1] : hi[1], lo[0] : hi[0]]
        rgba = np.pad(tile, ((gutter, gutter), (gutter, gutter), (0, 0)), mode="edge")
        grade_skin(rgba[:, :, :3], slot)
        relief_depth = skin_detail(rgba, chart, faces, coordinates, joints)
        # Blender pixels have a lower-left origin. glTF uses top-left, so
        # place slots zero and one in the top row of the encoded image.
        left = (slot % 2) * tile_width
        bottom = (1 - slot // 2) * tile_height
        atlas[bottom : bottom + tile_height, left : left + tile_width] = rgba
        if slot == 0:
            dy, dx = np.gradient(rgba[:, :, :3] @ [0.28, 0.58, 0.14] + relief_depth)
            normal = np.stack([-1.45 * dx, -1.45 * dy, np.ones_like(dx)], axis=-1)
            rgba[:, :, :3] = 0.5 + 0.5 * normal / np.linalg.norm(
                normal, axis=-1, keepdims=True
            )
            relief = bpy.data.images.new(
                "Knuckle and cuticle relief", tile_width, tile_height
            )
            relief.colorspace_settings.name = "Non-Color"
            relief.pixels.foreach_set(rgba.ravel())
            relief.pack()
    colour = bpy.data.images.new(
        "Four photographed palm and nail charts", 2 * tile_width, 2 * tile_height
    )
    colour.pixels.foreach_set(atlas.ravel())
    colour.pack()
    skin = material("Working hands", colour, 0.7)
    nt = skin.node_tree
    uv_node = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (0.5, 0.5, 1)
    mapping.inputs["Location"].default_value = (0, 0.5, 0)
    nt.links.new(uv_node.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(
        mapping.outputs["Vector"], nt.nodes.get("Image Texture").inputs["Vector"]
    )
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = relief
    bump = nt.nodes.new("ShaderNodeNormalMap")
    nt.links.new(tex.outputs["Color"], bump.inputs["Color"])
    nt.links.new(
        bump.outputs["Normal"], nt.nodes.get("Principled BSDF").inputs["Normal"]
    )
    return chart, skin


def build_hands(rig, folder):
    coords, uv, groups = read_obj(folder / "base.obj")
    for line in (folder / "caucasian-male-young.target").read_text().splitlines():
        fields = line.split()
        if fields and fields[0].isdigit():
            coords[int(fields[0])] += np.array(fields[1:], float) * 0.93

    def landmark(name):
        ids = sorted({i for face in groups["joint-l-" + name] for i, _ in face})
        return np.mean(coords[ids], axis=0)

    wrist = landmark("hand")
    fingers = np.array(
        [
            [landmark(f"finger-{digit}-{joint}") for joint in range(1, 5)]
            for digit in range(1, 6)
        ]
    )
    forward = unit(fingers[1:, 0].mean(0) - wrist)
    normal = unit(np.cross(forward, fingers[4, 0] - fingers[1, 0]))
    frame = np.array([forward, np.cross(normal, forward), normal])
    joints = (fingers - wrist) @ frame.T
    delta = joints[:, 1:] - joints[:, :-1]
    donor_elbow = (landmark("elbow") - wrist) @ frame.T

    points, faces, texfaces, influences = [], [], [], []
    for side, sign in [("L", 1), ("R", -1)]:
        src = coords.copy()
        src[:, 0] *= sign
        local = (src - wrist) @ frame.T
        # The open end of each arm stays well inside the coat cuff.
        keep = (
            (local[:, 0] > -1.13)
            & (abs(local[:, 1]) < 1.6)
            & (abs(local[:, 2]) < 1.1)
            & (src[:, 0] > 3.6)
        )
        selected = [f for f in groups["body"] if all(keep[i] for i, _ in f)]
        ids = sorted({i for f in selected for i, _ in f})
        remap = {i: len(points) + n for n, i in enumerate(ids)}
        hand = rig.data.bones["hand." + side]
        lower = rig.data.bones["armlo." + side]
        start = np.array(hand.head_local)
        palm = unit(np.array(hand.tail_local) - start)
        across = np.array([0.0, 1.0, 0.0])
        dorsal = sign * unit(np.cross(palm, across))
        across = sign * np.cross(dorsal, palm)
        palm_frame = np.array([palm, across, dorsal])
        for i in ids:
            p = local[i]
            along = p[0]
            # Fit to both asymmetric wrists and the curved line of the cuff.
            # At the wrist the broad end of the radius gives way to the palm.
            taper = 1 - 0.12 * smooth(-0.88, 0.0, along)
            q = start + (p * [0.146, 0.172 * taper, 0.166]) @ palm_frame
            t = np.clip(along / donor_elbow[0], 0, 1)
            offset = p - t * donor_elbow
            # The garment flattens the inside of the forearm. Narrow the
            # concealed stump gradually so it cannot pierce the returned cuff.
            buried = smooth(0.09, 0.26, t)
            radius = 1 - 0.52 * buried
            arm = (
                start * (1 - t)
                + np.array(lower.head_local) * t
                + radius * (across * offset[1] * 0.148 + dorsal * offset[2] * 0.143)
            )
            arm += np.array([0.0, -0.012, -0.039]) * smooth(0.0, 0.19, t)
            blend = smooth(-0.06, -0.42, along)
            points.append(q * (1 - blend) + arm * blend)

            # The original rig has one thumb, a separate index and a shared
            # two-joint curl for the remaining fingers. Classify in donor space
            # so the webbing stays soft and nail vertices follow their digit.
            rel = p - joints[:, :-1]
            u = np.clip((rel * delta).sum(2) / (delta * delta).sum(2), 0, 1)
            dist = np.linalg.norm(rel - u[:, :, None] * delta, axis=2)
            digit = np.argmin(dist.min(1))
            j = joints[digit]
            axis = unit(j[1] - j[0])
            proximal = np.dot(p - j[0], axis)
            arm_weight = 1 - smooth(-0.29, 0.14, along)
            curl = (1 - arm_weight) * smooth(-0.08, 0.09, proximal)
            weights = {
                "armlo." + side: arm_weight,
                "hand." + side: 1 - arm_weight - curl,
            }
            if digit == 0:
                weights["f1." + side + ".004"] = curl
            else:
                ending = side + (".002" if digit == 1 else "")
                distal = smooth(-0.08, 0.10, np.dot(p - j[1], unit(j[2] - j[1])))
                weights["f1." + ending] = curl * (1 - distal)
                weights["f2." + ending] = curl * distal
            influences.append(weights)
        faces.extend([[remap[i] for i, _ in f] for f in selected])
        texfaces.extend(selected)

    mirrored = coords.copy()
    mirrored[:, 0] = abs(mirrored[:, 0])
    chart, skin = skin_chart(folder, uv, texfaces, (mirrored - wrist) @ frame.T, joints)
    mesh = bpy.data.meshes.new("Forearms and articulated hands")
    mesh.from_pydata(points, [], faces)
    mesh.update()
    mesh.materials.append(skin)
    surface = mesh.uv_layers.new(name="Skin chart")
    for poly, face in zip(mesh.polygons, texfaces):
        poly.use_smooth = True
        for loop, (_, t) in zip(poly.loop_indices, face):
            surface.data[loop].uv = chart[t]
    ob = bpy.data.objects.new("Hands", mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = rig
    mod = ob.modifiers.new("Follow actor", "ARMATURE")
    mod.object = rig
    for i, weights in enumerate(influences):
        for name, weight in weights.items():
            if weight <= 0.0001:
                continue
            group = ob.vertex_groups.get(name) or ob.vertex_groups.new(name=name)
            group.add([i], float(weight), "REPLACE")
    bpy.data.objects.remove(bpy.data.objects["super arms 2"], do_unlink=True)
