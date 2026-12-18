"""Fictional visitors for the public waiting area. Local forward is +Z."""

from math import cos, sin, pi
import bpy
from blender_mesh import box, loft, oval, rod, save

dark, rubber, steel, paper = "293342", "202734", "aebcc4", "fcf4e3"


def part(name, x=0, y=0, z=0, parent=None, yaw=0):
    save("Spoed_" + name + "_Visitor")
    obj = bpy.data.objects["Spoed_" + name + "_Visitor"]
    obj.parent = parent
    obj.location = (x, -z, y)
    obj.rotation_euler.z = yaw
    return obj


def head(name, parent, skin, hair):
    oval(0, 0.098, 0.017, 0.094, 0.129, 0.103, skin)
    oval(0, 0.158, -0.014, 0.105, 0.094, 0.113, hair)
    oval(0, 0.091, -0.052, 0.101, 0.097, 0.063, hair)
    if name == "Reader":
        oval(0, 0.177, -0.104, 0.077, 0.068, 0.059, hair)
    if name == "Rider":
        for i in range(10):
            a = i * 0.2 * pi
            oval(0.078 * cos(a), 0.177, 0.079 * sin(a) - 0.013, 0.043, 0.048, 0.043, hair, 8)
    for side in (-1, 1):
        oval(side * 0.037, 0.106, 0.11, 0.01, 0.007, 0.005, dark, 8)
        oval(side * 0.092, 0.091, 0.019, 0.015, 0.025, 0.017, skin, 8)
        rod((side * 0.053, 0.129, 0.101), (side * 0.022, 0.13, 0.112), 0.004, hair)
        if name == "Reader":
            oval(side * 0.038, 0.103, 0.125, 0.036, 0.021, 0.006, "454159", 8)
            rod((side * 0.071, 0.106, 0.122), (side * 0.101, 0.115, 0.012), 0.004, dark)
    if name == "Reader":
        box(0, 0.105, 0.128, 0.027, 0.008, 0.005, dark)
    oval(0, 0.084, 0.118, 0.013, 0.019, 0.013, skin, 8)
    oval(0, 0.052, 0.11, 0.025, 0.004, 0.005, "894942", 8)
    part(name + "Head", 0, 1.045, 0.046, parent)


def seated(name, skin, coat, trousers, shoes):
    loft(
        [
            (0, 0.448, 0, 0.183, 0.124),
            (0, 0.645, 0.017, 0.163, 0.124),
            (0, 0.889, 0.033, 0.195, 0.127),
            (0, 0.964, 0.033, 0.203, 0.108),
            (0, 1.016, 0.031, 0.081, 0.087),
        ],
        coat,
    )
    rod((0, 0.948, 0.033), (0, 1.107, 0.046), 0.057, skin)
    rod((0, 0.599, 0.138), (0, 0.977, 0.147), 0.007, dark)
    for side in (-1, 1):
        x = 0.111 * side
        rod((x, 0.51, 0), (x, 0.519, 0.387), 0.084, trousers)
        oval(x, 0.514, 0.387, 0.08, 0.08, 0.078, trousers)
        foot = 0.133 if name == "Rider" else 0.067
        rod((x, 0.519, 0.387), (x, foot + 0.038, 0.352), 0.061, trousers)
        oval(x, foot, 0.402, 0.072, 0.062, 0.131, shoes)
        oval(x, foot - 0.035, 0.406, 0.074, 0.03, 0.139, paper)
        if name == "Rider":
            continue
        rod((side * 0.17, 0.939, 0.027), (side * 0.223, 0.687, 0.109), 0.061, coat)
        rod((side * 0.223, 0.687, 0.109), (side * 0.113, 0.706, 0.338), 0.043, coat)
        oval(side * 0.105, 0.705, 0.344, 0.048, 0.036, 0.054, skin)
    if name == "Reader":
        box(0, 0.728, 0.343, 0.211, 0.017, 0.19, "236c7b")
        for side in (-1, 1):
            box(side * 0.052, 0.742, 0.343, 0.097, 0.022, 0.18, paper)
            for i in range(5):
                box(side * 0.052, 0.754, 0.294 + i * 0.018, 0.06, 0.003, 0.004, steel)
    if name == "Guest":
        box(0, 0.642, 0.19, 0.272, 0.103, 0.155, "845744")
        box(0, 0.683, 0.26, 0.061, 0.041, 0.016, "ebb05d")


def rim(radius, width, x, colour, count):
    for i in range(count):

        def at(j):
            a = j * 2 * pi / count
            return (x, radius * cos(a), radius * sin(a))

        rod(at(i), at(i + 1), width, colour, 6)


def visitors(plan):
    floor = plan["floor"]
    for name, x, z, yaw, skin, hair, coat, trousers, shoes in [
        ("Reader", 4.361, -16.31 + 0.674, -pi / 2, "ab694d", "302523", "ab4857", "445572", dark),
        ("Guest", -4.53 + 0.337, plan["rows"][1], pi, "e6b492", "b6aba4", "465e79", "907459", "744734"),
    ]:
        seated(name, skin, coat, trousers, shoes)
        person = part(name, x, floor, z, None, yaw)
        head(name, person, skin, hair)
    skin, coat = "865037", "e49d3d"
    seated("Rider", skin, coat, "344962", "8b3941")
    box(0, 0.432, 0.023, 0.435, 0.048, 0.407, dark)
    box(0, 0.636, -0.16, 0.428, 0.421, 0.042, dark)
    box(0, 0.054, 0.4, 0.32, 0.022, 0.192, rubber)
    rod((-0.285, 0.314, 0), (0.285, 0.314, 0), 0.029, steel)
    for side in (-1, 1):
        x = side * 0.205
        rod((x, 0.314, 0), (x, 0.423, 0.271), 0.022, steel)
        rod((x, 0.376, -0.157), (x, 0.871, -0.158), 0.017, steel)
        rod((x, 0.871, -0.158), (x, 0.871, -0.289), 0.019, dark)
        rod((x, 0.42, 0.252), (x * 0.71, 0.051, 0.365), 0.018, steel)
        rod((x, 0.385, 0.24), (x, 0.083, 0.301), 0.018, steel)
    rider = part("Rider", -0.91, floor, -4.55, None, pi)
    head("Rider", rider, skin, "251c22")
    for side, label in [(-1, "Left"), (1, "Right")]:
        rim(0.295, 0.018, 0, rubber, 36)
        rim(0.263, 0.011, 0.04 * side, steel, 36)
        rod((-0.042, 0.0, 0), (0.042, 0, 0), 0.036, dark)
        for i in range(16):
            a = i * pi / 8
            rod((0.014 * side, 0, 0), (0, 0.294 * cos(a), 0.294 * sin(a)), 0.004, steel, 5)
            if i % 4 == 0:
                rod(
                    (0, 0.278 * cos(a), 0.278 * sin(a)), (0.04 * side, 0.263 * cos(a), 0.263 * sin(a)), 0.007, dark
                )
        part(label + "Wheel", side * 0.278, 0.313, 0, rider)
        rim(0.063, 0.015, 0, rubber, 14)
        for i in range(5):
            a = i * 2 * pi / 5
            rod((0, 0, 0), (0, 0.061 * cos(a), 0.061 * sin(a)), 0.009, steel, 5)
        part(label + "Caster", side * 0.222, 0.078, 0.304, rider)
        # Both sleeves run from proximal joint to distal joint on local Y.
        rod((0, 0, 0), (0, 1, 0), 0.055, coat)
        oval(0, 0, 0, 0.058, 0.17, 0.058, coat, 8)
        part(label + "Upper", side * 0.182, 0.944, 0.035, rider)
        rod((0, 0, 0), (0, 0.84, 0), 0.042, coat)
        oval(0, 0, 0, 0.054, 0.189, 0.054, coat, 8)
        rod((0, 0.769, 0), (0, 0.856, 0), 0.044, "e6be70")
        oval(0, 0.95, 0, 0.039, 0.193, 0.052, skin, 8)
        part(label + "Lower", side * 0.227, 0.706, 0.043, rider)
