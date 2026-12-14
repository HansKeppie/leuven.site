"""Original 12 m electric city bus, metres, looking down -Z from the aisle."""

from pathlib import Path
from math import sin, cos, pi
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, loft, save

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
ivory = "fcfcf8"
nickel = "b0b9bf"
seal = "161e24"
rubber = "25272b"
yellow = "ffc31d"
signal = "e93226"
rail = "ffca22"
snow = "dce3e4"
charcoal = "3a454c"
leather = "a06847"
biscuit = "bf855e"
metal = "74818a"
tau = 2 * pi


def surface(name, rgb, rough):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    m.roughness = rough
    m.use_nodes = True
    shader = m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = rough
    m.use_backface_culling = True
    return m


paint = surface("Enamel", (1, 1, 1), 0.34)
trim = surface("Satin", (0.97, 0.96, 0.93), 0.67)
glass = surface("Smoked glass", (0.047, 0.105, 0.15), 0.13)


def part(name, mat=paint):
    save(name)
    bpy.data.objects[name].data.materials.append(mat)


# Rounded corners at constant radius, including the wedge-shaped bumper.
def panel(rows, c):
    sections = []
    for y, w, d, r, offset in rows:
        for i in range(4):
            sx = 1 if i in (0, 3) else -1
            sz = -1 if i < 2 else 1
            for j in range(6):
                a = (i + j / 5) * pi / 2
                sections.append((sx * (w - r) + r * cos(a), y, offset + sz * (d - r) - r * sin(a)))
    polys = []
    for j in range(0, len(sections) - 24, 24):
        for i in range(24):
            a, b = j + i, j + (i + 1) % 24
            polys.append((a, b, b + 24, a + 24))
    polys.extend([list(range(23, -1, -1)), list(range(len(sections) - 24, len(sections)))])
    add(sections, polys, c, 0)


# Narrow chassis leaves room for the front tyres to swivel.
axles = (-3.10, 3.04)
track = 1.078
panel([(0.24, 0.62, 5.86, 0.1, 0), (0.37, 0.62, 5.98, 0.1, 0)], charcoal)
for end in (-1, 1):
    box(0, 0.307, end * 5.789, 2.35, 0.126, 0.33, charcoal)

panel(
    [
        (2.56, 1.25, 5.96, 0.21, 0),
        (2.8, 1.25, 5.96, 0.21, 0),
        (2.915, 1.22, 5.92, 0.23, 0),
        (2.97, 1.12, 5.82, 0.31, 0),
    ],
    ivory,
)
panel([(2.93, 1.11, 4.76, 0.29, 0.12), (3.21, 1.07, 4.58, 0.27, 0.12), (3.28, 0.97, 4.49, 0.23, 0.12)], snow)
for i in range(4):
    z = 0.05 + 1.16 * i
    box(0, 3.291, z, 1.76, 0.04, 1.04, metal)
    for x in (-0.43, 0.43):
        rod((x, 3.3, z), (x, 3.316, z), 0.38, seal, 20)
        for k in range(8):
            a = pi * 0.25 * k
            rod((x, 3.326, z), (x + 0.36 * cos(a), 3.326, z + 0.36 * sin(a)), 0.014, nickel, 5)
        rod((x, 3.31, z), (x, 3.35, z), 0.084, nickel)
for z in (-3.82, -2.16):
    box(0, 3.31, z, 1.13, 0.073, 0.81, ivory)
    box(0, 3.35, z, 0.982, 0.021, 0.67, metal)

doors = (-4.49, 0.47)
for s in (-1, 1):
    for lo, hi in [(-5.84, 5.84)] if s < 0 else [(-5.84, -5.12), (-3.86, -0.16), (1.1, 5.84)]:

        def band(y, h, c, w=0.088, a=lo, b=hi):
            box(s * 1.206, y, (a + b) / 2, w, h, b - a, c)

        for az, bz in [(-5.84, -3.70), (-2.50, 2.44), (3.64, 5.84)]:
            a, b = max(lo, az), min(hi, bz)
            if b <= a:
                continue
            band(0.31, 0.14, charcoal, 0.14, a, b)
            band(0.47, 0.27, nickel, 0.088, a, b)
            band(0.84, 0.47, ivory, 0.088, a, b)
            band(0.619, 0.024, charcoal, 0.091, a, b)
        band(1.11, 0.1, seal)
        band(2.51, 0.19, seal)
        band(2.77, 0.035, metal, 0.094)
    for z in (-5.8, -5.14, -3.84, -2, -0.18, 1.12, 2.52, 4.05, 5.78):
        box(s * 1.204, 1.78, z, 0.1, 1.36, 0.083, seal)
        box(s * 1.151, 1.77, z, 0.019, 1.37, 0.094, snow)
    for z in (-5.85, 5.85):
        box(s * 1.125, 1.45, z, 0.17, 2.27, 0.18, seal)
    for z in axles:
        # Shadow behind the tyre and a rounded lip around the cut-out.
        box(s * 0.622, 0.663, z, 0.065, 0.847, 1.3, seal)
        for side in (-1, 1):
            box(s * 0.915, 0.664, z + side * 0.618, 0.59, 0.832, 0.035, charcoal)
            box(s * 1.206, 0.778, z + side * 0.582, 0.087, 0.575, 0.037, nickel)
            for i in range(10):
                a, b = pi * i / 20, pi * (i + 1) / 20
                def edge(t, r):
                    return (s * 1.251, 0.49 + r * sin(t), z + side * r * cos(t))
                u, v = edge(a, 0.565), edge(b, 0.565)
                rod(u, v, 0.024, charcoal, 6)
                poly = (0, 1, 2, 3) if side == s else (3, 2, 1, 0)
                add([u, v, (v[0], 1.065, v[2]), (u[0], 1.065, u[2])], [poly], nickel)
            box(s * 1.226, 0.365, z + side * 0.583, 0.066, 0.25, 0.046, charcoal)
    for z in (-5.61, -2.23, 1.51, 4.01, 5.67):
        box(s * 1.254, 0.568, z, 0.024, 0.049, 0.112, yellow)
    for z in (-1.35, 4.62):
        box(s * 1.252, 0.718, z, 0.009, 0.68, 0.78, yellow)
    for i in range(7):
        box(s * 1.258, 0.665 + i * 0.052, 5.377, 0.028, 0.021, 0.624, charcoal)
    # Wing mirror on a bent arm
    rod((s * 1.08, 2.57, -5.8), (s * 1.52, 2.64, -6.11), 0.041, seal)
    rod((s * 1.52, 2.64, -6.11), (s * 1.534, 2.35, -6.18), 0.034, seal)
    box(s * 1.536, 2.22, -6.18, 0.233, 0.49, 0.108, seal)
    box(s * 1.536, 2.218, -6.117, 0.19, 0.433, 0.025, nickel)
    box(s * 1.536, 2.22, -6.244, 0.211, 0.436, 0.034, yellow)

box(0, 0.61, -5.903, 2.32, 0.56, 0.154, nickel)
box(0, 0.853, -5.936, 2.31, 0.27, 0.1, ivory)
box(0, 1.036, -5.921, 2.3, 0.145, 0.12, seal)
box(0, 2.636, -5.951, 2.26, 0.39, 0.117, seal)
box(0, 0.664, -5.991, 1.48, 0.085, 0.023, seal)
box(-0.45, 0.688, -5.996, 0.38, 0.55, 0.018, yellow)
box(0, 1.16, 5.91, 2.34, 1.65, 0.132, ivory)
box(0, 2.26, 5.909, 2.325, 0.795, 0.142, seal)
box(0, 0.495, 5.939, 2.35, 0.32, 0.091, nickel)
box(0.487, 1.255, 5.986, 0.611, 1.238, 0.023, yellow)
for i in range(11):
    box(-0.558, 0.84 + i * 0.085, 5.985, 0.739, 0.038, 0.03, charcoal)
for s in (-1, 1):
    box(s * 0.966, 0.717, -5.989, 0.397, 0.259, 0.062, seal, s * 0.32)
    for x, y, r in ((0.885, 0.68, 0.073), (1.061, 0.744, 0.061)):
        rod((s * x, y, -6.015), (s * x, y, -6.031), r, ivory, 16)
    box(s * 1.044, 1.14, 5.985, 0.192, 1.125, 0.066, seal)
    for y, c in [(0.742, signal), (0.985, ivory), (1.232, signal), (1.475, yellow)]:
        rod((s * 1.045, y, 6.016), (s * 1.045, y, 6.034), 0.072, c, 16)
    rod((s * 0.48, 1.034, -6.009), (s * 0.48 + 0.315, 1.248, -6.009), 0.015, rubber)
    rod((s * 0.48 - 0.159, 1.18, -6.021), (s * 0.48 + 0.49, 1.276, -6.021), 0.021, seal)
for z in (-6.013, 6.012):
    box(0, 0.493, z, 0.514, 0.122, 0.017, ivory)
    box(0.221, 0.493, z, 0.038, 0.121, 0.024, "235599")
    for x in range(-4, 4):
        box(x * 0.048, 0.493, z, 0.027, 0.059, 0.022, "903539")
part("Carrosserie")
# Single-sided panes stay clear for a passenger looking out. Normals point outside.
for s in (-1, 1):
    for lo, hi in [(-5.85, 5.85)] if s < 0 else [(-5.85, -5.12), (-3.86, -0.16), (1.1, 5.85)]:
        x = s * 1.24
        add(
            [(x, 1.14, lo), (x, 2.45, lo), (x, 2.45, hi), (x, 1.14, hi)],
            [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)],
            ivory,
        )
part("Ruiten", glass)
add(
    [(-1.124, 1.074, -5.965), (-1.124, 2.46, -5.965), (1.124, 2.46, -5.965), (1.124, 1.074, -5.965)],
    [(0, 1, 2, 3)],
    ivory,
)
part("Voorruit", surface("Windscreen", (0.052, 0.102, 0.137), 0.17))

# Each pair of plug doors shares one movement at the two entrances.
for s in (-1, 1):
    for z in doors:
        x = 1.236
        t = z + s * 0.313
        for dz in [-0.282, 0.282]:
            box(x, 1.479, t + dz, 0.052, 2.22, 0.058, seal)
        for y, h in ((0.48, 0.228), (1.07, 0.064), (2.467, 0.218)):
            box(x, y, t, 0.052, h, 0.606, seal)
        rod((1.176, 0.765, t + s * 0.177), (1.176, 2.23, t + s * 0.177), 0.016, rail)
        for y in (0.765, 2.23):
            rod((1.172, y, t + s * 0.177), (1.23, y, t + s * 0.264), 0.016, rail)
        rod((1.253, 1.067, t - s * 0.183), (1.28, 1.067, t - s * 0.183), 0.045, signal, 12)
    part("DoorFront" if s < 0 else "DoorBack")

# Oak-effect non-slip floor, step nosings and priority area opposite the middle doors.
for i in range(16):
    x = (i - 7.5) * 0.148
    for a, b in [(-5.865, -3.71), (-2.49, 2.43), (3.65, 5.865)] if abs(x) > 0.61 else [(-5.865, 5.865)]:
        box(x, 0.367, (a + b) / 2, 0.147, 0.024, b - a, ["b38d67", "bb9266", "c69d74", "ad8969", "d0a47c"][i * 3 % 5])
for z in doors:
    box(1.158, 0.397, z, 0.159, 0.044, 1.24, yellow)
    box(1.161, 0.421, z, 0.08, 0.008, 1.18, charcoal)
for s in (-1, 1):
    for z in (-3.095, 3.051):
        box(s * 0.555, 0.709, z, 0.074, 0.68, 1.874, snow)
        for side in (-1, 1):
            box(s * 0.851, 0.709, z + side * 0.807, 0.662, 0.68, 0.26, snow)
        box(s * 0.851, 1.048, z, 0.667, 0.024, 1.88, charcoal)
        box(s * 0.89, 1.03, z, 0.666, 0.012, 1.28, seal)
    box(s * 0.905, 2.486, 0, 0.449, 0.172, 11.42, snow)
    box(s * 0.808, 2.39, 0, 0.118, 0.026, 11.38, ivory)
    for i in range(13):
        box(s * 1.022, 2.395, -5.17 + i * 0.87, 0.122, 0.016, 0.67, nickel)
    for y in (0.995, 1.113):
        box(s * 1.136, y, 3.352, 0.083, 0.045, 4.421, snow)
    rod((s * 0.401, 2.281, -2.09), (s * 0.401, 2.281, 5.411), 0.019, rail)
    for z in (-3.622, -2.085, -0.247, 1.18, 2.075, 4.176, 5.337):
        x = s * (0.547 if z == -3.622 else 0.436)
        if z == -3.622:
            rod((x, 2.281, z), (s * 0.401, 2.281, -2.085), 0.019, rail)
        rod((x, 2.287, z), (x, 2.553, z), 0.021, metal)
        if z in (-2.085, 2.075, 5.337) or (s < 0 and z == -0.247):
            continue
        rod((x, 0.39, z), (x, 2.291, z), 0.022, rail)
        for y in (0.404, 2.258):
            rod((x, y, z), (x, y + 0.058, z), 0.033, seal)
        box(x, 1.309, z, 0.071, 0.165, 0.074, metal)
        rod((x, 1.31, z + 0.029), (x, 1.31, z + 0.052), 0.026, signal, 12)
    for z in (-1.71, -1.02, -0.49, 0.044, 0.624, 1.639, 2.778, 3.739):
        x = s * 0.402
        rod((x, 2.31, z), (x, 2.124, z), 0.015, charcoal)
        for d in (-1, 1):
            rod((x, 2.148, z), (x, 2.018, z + d * 0.08), 0.014, seal)
        rod((x, 2.018, z - 0.08), (x, 2.018, z + 0.08), 0.016, seal)


# Paired high-backed seats, moulded bolster & curved handle.
def chair(x, y, z):
    box(x, y + 0.194, z, 0.092, 0.424, 0.146, metal)
    box(x, y + 0.359, z - 0.067, 0.406, 0.078, 0.426, charcoal)
    box(x, y + 0.416, z - 0.067, 0.394, 0.071, 0.422, leather)
    loft(
        [
            (x, y + h, z + u, w, d)
            for h, u, w, d in [
                (0.381, 0.115, 0.203, 0.053),
                (0.529, 0.128, 0.209, 0.061),
                (0.853, 0.167, 0.217, 0.052),
                (0.978, 0.174, 0.198, 0.052),
                (0.996, 0.174, 0.16, 0.042),
            ]
        ],
        charcoal,
        10,
    )
    loft(
        [
            (x, y + h, z + u, w, d)
            for h, u, w, d in [
                (0.432, 0.052, 0.171, 0.035),
                (0.546, 0.051, 0.192, 0.053),
                (0.675, 0.073, 0.193, 0.055),
                (0.89, 0.124, 0.19, 0.046),
                (0.949, 0.132, 0.16, 0.032),
            ]
        ],
        leather,
        12,
    )
    rod((x - 0.125, y + 0.928, z + 0.081), (x + 0.125, y + 0.928, z + 0.081), 0.007, biscuit)
    for sign in (-1, 1):
        rod((x + sign * 0.161, y + 0.96, z + 0.166), (x + sign * 0.128, y + 1.068, z + 0.17), 0.019, seal)
    rod((x - 0.128, y + 1.068, z + 0.17), (x + 0.128, y + 1.068, z + 0.17), 0.021, seal)


for side in (-1, 1):
    for z in (-2.64, -1.714, 1.979, 3.568, 4.524, 5.494):
        for x in (0.518, 0.973):
            chair(side * x, 1.06 if z in (-2.64, 3.568) else 0.38, z)
    if side < 0:
        chair(-0.949, 0.38, -0.846)
        chair(-0.519, 0.38, -0.846)
chair(0, 0.38, 5.494)
box(-1.103, 0.819, 0.602, 0.1, 0.699, 1.884, snow)
for z in (0.023, 0.484, 0.949):
    box(-1.036, 0.842, z, 0.073, 0.473, 0.414, leather)
rod((-0.969, 1.365, -0.321), (-0.969, 1.365, 1.202), 0.02, rail)
# On-board validators, colour screen, contact pad and acknowledgement light.
for z in (-3.71, 1.287):
    box(0.498, 1.391, z, 0.187, 0.326, 0.108, yellow)
    box(0.498, 1.391, z + 0.059, 0.164, 0.297, 0.024, seal)
    box(0.498, 1.44, z + 0.074, 0.142, 0.133, 0.012, "85bcd6")
    for k in range(3):
        box(0.498, 1.474 - k * 0.031, z + 0.083, 0.095 - k * 0.015, 0.009, 0.009, "24445a")
    rod((0.498, 1.304, z + 0.07), (0.498, 1.304, z + 0.092), 0.051, metal, 12)
    rod((0.498, 1.304, z + 0.092), (0.498, 1.304, z + 0.096), 0.032, seal, 12)
    box(0.498, 1.526, z + 0.079, 0.052, 0.01, 0.01, "48eb94")
# Driver's cockpit, partition, steering wheel, machine and ceiling monitor.
chair(-0.698, 0.522, -4.839)
box(-0.672, 0.444, -4.983, 0.91, 0.154, 1.714, charcoal)
box(-0.622, 0.769, -5.653, 1.086, 0.558, 0.439, charcoal)
box(-0.602, 1.023, -5.655, 1.177, 0.107, 0.441, seal)
box(-0.659, 1.117, -5.516, 0.429, 0.169, 0.128, seal)
box(-0.659, 1.131, -5.446, 0.376, 0.112, 0.011, "498998")
rod((-0.697, 0.878, -5.509), (-0.697, 1.222, -5.251), 0.061, seal)
box(-0.127, 0.916, -4.995, 0.096, 0.998, 1.241, charcoal)
box(-0.133, 1.372, -5.329, 0.268, 0.261, 0.232, seal)
box(-0.638, 0.85, -4.308, 1.027, 0.952, 0.079, metal)
for x in (-1.102, -0.186):
    rod((x, 0.83, -4.308), (x, 2.464, -4.308), 0.029, metal)
box(-0.644, 2.334, -4.308, 1.006, 0.239, 0.062, snow)
box(0, 2.347, -4.079, 1.125, 0.412, 0.092, seal)
box(0, 2.54, -4.079, 0.148, 0.154, 0.064, charcoal)
part("Salon", trim)

# Own pivot for the wheel, with its normal angled towards the driver.
def rim(a):
    return (0.222 * cos(a), 0.222 * 0.6 * sin(a), -0.222 * 0.8 * sin(a))


for k in range(32):
    rod(rim(k * tau / 32), rim((k + 1) * tau / 32), 0.018, seal)
for a in (0, pi, -pi / 2):
    rod((0, 0, 0), rim(a), 0.022, charcoal)
rod((0, -0.013, -0.00975), (0, 0.024, 0.018), 0.078, seal, 16)
rod((0, 0.024, 0.018), (0, 0.026, 0.0195), 0.028, nickel, 12)
part("Stuur", trim)
bpy.data.objects["Stuur"].location = (-0.697, 5.251, 1.222)


# One rolling pivot at each contact. The tyre has a 49 cm rolling
# radius. The tread, shoulder, hub and nuts turn together.
for axle, z in zip(("Front", "Rear"), axles):
    for side, s in (("Left", -1), ("Right", 1)):
        for r, start, end, c, n in [
            (0.458, -0.15, 0.15, rubber, 40),
            (0.479, -0.131, 0.131, seal, 40),
            (0.332, 0.149, 0.161, nickel, 32),
            (0.219, 0.16, 0.172, metal, 24),
            (0.131, 0.171, 0.18, snow, 20),
        ]:
            rod((s * start, 0, 0), (s * end, 0, 0), r, c, n)
        for x in (-0.09, -0.03, 0.03, 0.09):
            rod((x - 0.026, 0, 0), (x + 0.026, 0, 0), 0.49, rubber, 48)
        for i in range(10):
            a = tau * i / 10
            for r, t, w, c in [(0.265, 0.164, 0.036, seal), (0.172, 0.18, 0.021, snow)]:
                y, u = r * sin(a), r * cos(a)
                rod((s * (t - 0.01), y, u), (s * t, y, u), w, c)
        name = "Tyre" + axle + side
        part(name)
        bpy.data.objects[name].location = (s * track, -z, 0.49)


for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/Stadsbus.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
)
