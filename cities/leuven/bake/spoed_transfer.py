"""A separate articulated vehicle, folding stretcher and two attendants for Spoed."""

from pathlib import Path
import sys
import bpy
from math import pi

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import box, loft, move, oval, rod, save, sign
from shop_elevation import begin, export
from spoed_vehicles import body, cab, tyre, amber, blue, red, white, metal, dark, black, lemon, glass
from spoed_visitors import head, part

lime, coat, stripe, pants = "dcf439", "14785f", "d3e2dd", "173041"


def wagon():
    body(moving=True)
    cab("23")
    # Open load compartment. The side cabinets and rails remain visible
    # when the cot is on the apron and both rear doors are swung back.
    box(0, 0.794, -1.47, 1.78, 0.086, 2.85, metal)
    box(0, 2.43, -1.36, 1.64, 0.08, 2.81, white)
    box(0, 1.55, -0.051, 1.91, 1.85, 0.114, dark)
    box(0, 1.78, -0.113, 1.05, 0.51, 0.046, glass)
    box(0, 2.498, -2.811, 1.66, 0.214, 0.143, lemon)
    for s in [-1, 1]:
        box(s * 0.851, 1.61, -1.476, 0.119, 1.73, 2.751, white)
        box(s * 0.897, 1.582, -2.814, 0.148, 1.823, 0.14, lemon)
        box(s * 0.29, 0.851, -1.596, 0.076, 0.031, 2.48, dark)
        box(s * 0.45, 2.384, -1.45, 0.125, 0.027, 2.21, "eaffff")
        for i in range(5):
            box(s * 0.747, 1.866, -0.45 - i * 0.468, 0.181, 0.742, 0.453, "8eacbe")
            rod((s * 0.631, 1.589, -0.369 - i * 0.468), (s * 0.631, 1.589, -0.548 - i * 0.468), 0.017, white)
        for i, colour in enumerate((red, white, amber, red)):
            box(s * 0.894, 0.707 + 0.134 * i, -2.886, 0.112, 0.129, 0.054, colour)
        box(s * 0.574, 2.503, -2.919, 0.303, 0.121, 0.092, blue)
    van = part("Transfer")
    for s, side in [(-1, "L"), (1, "R")]:
        for end, z in [("Front", 1.887), ("Rear", -1.857)]:
            tyre(s, z)
            move(0, -s * 0.848, -0.36, -z)
            part("Road" + side + end, s * 0.848, 0.36, z, van)

        # Each hinge is at the outer edge. Label the two leaves separately.
        x = -s * 0.407
        box(x, 1.532, 0, 0.808, 1.79, 0.059, lemon)
        box(x, 1.827, -0.036, 0.697, 0.65, 0.025, dark)
        box(x, 1.827, -0.059, 0.628, 0.593, 0.025, glass)
        box(x, 1.518, 0.045, 0.737, 1.67, 0.032, "bad1d7")
        box(x, 1.827, 0.069, 0.623, 0.591, 0.022, glass)
        rod((-s * 0.638, 1.06, 0.092), (-s * 0.638, 1.391, 0.092), 0.024, dark)
        for i in range(3):
            box(x, 0.83 + i * 0.224, -0.048, 0.78, 0.111, 0.032, red, -s * 0.32)
        box(-s * 0.714, 1.433, -0.061, 0.132, 0.066, 0.059, dark)
        sign("112" if s == 1 else "23", x, 1.827, -0.081, 0.366, 0.195, white, pi)
        sign("AMBUL" if s == 1 else "ANCE", x, 2.284, -0.055, 0.687, 0.132, coat, pi)
        part("Hinge" + side, s * 0.816, 0, -2.896, van)
    for s in (-1, 1):
        box(s * 0.896, 0.976, -2.924, 0.112, 0.105, 0.034, "ffb420")
        box(s * 0.93, 0.992, 2.918, 0.065, 0.132, 0.079, "ffb420")
        box(s * 0.99, 1.11, 1.37, 0.041, 0.09, 0.13, "ffb420")
    save("Spoed_Signal_Led")
    bpy.data.objects["Spoed_Signal_Led"].parent = van
    # Telescopic support until the folding undercarriage takes the load.
    for side in (-1, 1):
        box(side * 0.102, 0.925, -1.67, 0.073, 0.119, 2.26, metal)
        box(side * 0.102, 1.04, -2.72, 0.092, 0.12, 0.158, dark)
    box(0, 1.099, -2.72, 0.307, 0.028, 0.158, amber)
    part("Lift", parent=van)


def cot():
    box(0, 0.923, 0, 0.58, 0.092, 1.879, dark)
    box(0, 1.016, 0, 0.552, 0.102, 1.836, blue)
    box(0, 1.105, -0.634, 0.466, 0.083, 0.324, white)
    for s in (-1, 1):
        rod((s * 0.232, 0.935, -1.049), (s * 0.232, 0.935, 1.049), 0.024, metal)
        rod((-0.232, 0.935, s * 1.049), (0.232, 0.935, s * 1.049), 0.022, black)
        box(0, 1.072, 0.42 * s, 0.562, 0.026, 0.067, black)
        for t in (-1, 1):
            rod((s * 0.278, 0.955, t * 0.42), (s * 0.278, 1.172, t * 0.42), 0.023, amber)
        rod((s * 0.278, 1.172, 0.42), (s * 0.278, 1.172, -0.42), 0.026, amber)
    bed = part("Cot")
    for direction in ("A", "B"):
        for s in (-1, 1):
            x = s * (0.223 if direction == "A" else 0.18)
            rod((x, 0, -0.726), (x, 0, 0.726), 0.022, amber)
            rod((x - 0.034, 0, 0), (x + 0.034, 0, 0), 0.043, dark)
        part("Scissor" + direction, parent=bed)
        for s in (-1, 1):
            rod((s * 0.224, 0, 0), (s * 0.224, 0.093, 0), 0.023, metal)
            rod((s * 0.184, 0, 0), (s * 0.264, 0, 0), 0.079, black, 14)
            rod((s * 0.182, 0, 0), (s * 0.266, 0, 0), 0.034, metal)
        rod((-0.231, 0.088, 0), (0.231, 0.088, 0), 0.018, metal)
        part("Roller" + direction, parent=bed)


def attendant(name, skin, hair):
    loft(
        [
            (0, 0.819, 0, 0.173, 0.113),
            (0, 0.957, 0, 0.177, 0.122),
            (0, 1.25, 0, 0.186, 0.126),
            (0, 1.414, 0, 0.219, 0.122),
            (0, 1.468, 0, 0.112, 0.108),
        ],
        coat,
    )
    loft([(0, 1.114, 0, 0.19, 0.132), (0, 1.384, 0, 0.219, 0.135), (0, 1.455, 0, 0.145, 0.12)], lime)
    for y in (0.924, 1.173):
        loft([(0, y, 0, 0.201, 0.138), (0, y + 0.045, 0, 0.204, 0.139)], stripe)
    box(0, 1.323, -0.129, 0.263, 0.093, 0.025, coat)
    sign("112", 0, 1.321, -0.145, 0.147, 0.072, white, pi)
    box(-0.102, 1.311, 0.121, 0.071, 0.104, 0.049, dark)
    rod((-0.117, 1.346, 0.136), (-0.137, 1.477, 0.121), 0.009, dark)
    rod((0, 1.423, 0), (0, 1.55, 0), 0.081, skin)
    trunk = part(name)
    head(name, trunk, skin, hair)
    trunk.children[0].location = (0, -0.016, 1.51)
    for s, side in [(-1, "L"), (1, "R")]:
        key = name + side
        rod((0, 0.027, 0), (0, -0.294, 0), 0.074, lime)
        rod((0, -0.146, 0), (0, -0.198, 0), 0.076, stripe)
        oval(0, 0, 0, 0.083, 0.081, 0.087, lime)
        arm = part(key + "Arm", s * 0.211, 1.392, 0, trunk)
        rod((0, 0.021, 0), (0, -0.284, 0), 0.057, coat)
        rod((0, -0.215, 0), (0, -0.263, 0), 0.06, stripe)
        oval(0, -0.303, 0, 0.054, 0.072, 0.054, "246aa0")
        part(key + "Hand", 0, -0.289, 0, arm)
        rod((0, 0.028, 0), (0, -0.398, 0), 0.09, pants)
        hip = part(key + "Hip", s * 0.096, 0.856, 0, trunk)
        rod((0, 0.022, 0), (0, -0.391, 0), 0.072, pants)
        rod((0, -0.261, 0), (0, -0.307, 0), 0.075, stripe)
        knee = part(key + "Knee", 0, -0.392, 0, hip)
        oval(0, -0.028, 0.051, 0.081, 0.068, 0.142, black)
        box(0, -0.087, 0.041, 0.15, 0.029, 0.233, dark)
        part(key + "Boot", 0, -0.363, 0, knee)


begin()
wagon()
cot()
attendant("Lead", "a16445", "302526")
attendant("Guide", "e5b68f", "50392b")
export("SpoedTransfer")
