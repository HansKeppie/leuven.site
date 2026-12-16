"""Both sides of Diestsestraat at the mouth of Lepelstraat.

Blender axes are local to each building. Positive x runs left to right
from the pavement. Door glass sits behind the shop-front frames.
"""

import json
import sys
from math import cos, sin
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box
from diest_coffee import doorway
from diest_corner import rail
from diest_fashion import cream, display, door, navy, shoe_rack, slate, window_model
from diest_gables import restore
from diest_junction import blind, canvas, products
from diest_salon import cloth, panes, shop
from diest_sports import course
from diest_west import (
    blade,
    disc,
    elevation,
    export,
    ink,
    iron,
    lead,
    plane,
    row,
    sash,
    silver,
    text,
)

plan = json.loads((here.parents[2] / "shared/diestSpar.json").read_text())
sides = (-1, 1)
bone, brick, stone, oak = "fcfaf0", "964d37", "a49f97", "986340"
green, lemon, blue = "1c3833", "fce12d", "123c9b"


white, red, gold, pine = "faf9f2", "c12927", "e2b457", "117344"
grey, brass, tile = "787773", "a8875e", "e3daca"


def balcony(x, y, w, d, col=iron):
    box(x, y, 0.173 + d / 2, w, 0.132, d, stone)
    for h in (0.172, 0.905):
        box(x, y + h, 0.155 + d, w, 0.052, 0.044, col)
        for side in sides:
            box(x + side * (w - 0.053) / 2, y + h, 0.152 + d / 2, 0.048, 0.052, d, col)
    for dx in row(w, round(w / 0.147)):
        box(x + dx, y + 0.549, 0.157 + d, 0.026, 0.713, 0.025, col)


def spar(w, t):
    h = 10.488
    restore(w, t, h, cream)
    e = shop(w, h, cream, white, 2.916, 3.825, 0.206, stone, False)
    panes(e, 1.25, 2.134, 2.916, silver)
    doorway(1.25, 2.134, oak, "store")
    products(-2.436, 4.668)
    products(3.654, 2.241)
    box(0.145, 1.413, 0.414, 0.218, 3.066, 0.37, silver)
    box(1.25, 1.432, 0.291, 0.045, 2.775, 0.049, silver)
    # Illuminated name panel, green tree in a white medallion and two glass posters.
    plane(-0.281, 3.368, 0.528, 4.584, 0.771, red)
    text("SPAR", -0.619, 3.36, 0.54, 3.262, 0.557, white)
    disc(1.544, 3.365, 0.539, 0.369, white, 32)
    disc(1.544, 3.365, 0.542, 0.328, pine, 32)
    disc(1.544, 3.365, 0.545, 0.284, white, 32)
    add([(1.257, 3.191, 0.55), (1.834, 3.191, 0.55), (1.544, 3.651, 0.55)], [(0, 1, 2)], pine)
    plane(1.544, 3.176, 0.553, 0.081, 0.224, pine)
    blade(e - 0.229, 4.08, 0.96, 0.723, red, "SPAR")
    plane(-3.647, 1.446, 0.533, 1.701, 1.623, pine)
    text("SPAR", -3.647, 1.833, 0.543, 1.186, 0.259, white)
    for i in range(3):
        plane(-3.647, 1.411 - i * 0.141, 0.542, 1.133 - 0.13 * i, 0.039, white)
    plane(4.179, 1.392, 0.535, 1.274, 1.664, white)
    for i, c in enumerate(["be772f", pine, red, lemon, "dd9b50"]):
        box(4.179, 1.213 + i * 0.094, 0.551, 0.927, 0.092, 0.019, c, 0.282)
    for j in range(2):
        y = 5.246 + j * 3.06
        sash(-0.782, y, 7.218, 2.301, 6, 0, silver)
        sash(4.322, y, 1.114, 2.494, 1, 1, silver)
        balcony(-0.77, y - 1.312, 7.849, 0.966, silver)
        for side in sides:
            box(-0.77 + side * 3.827, y + 0.171, 0.571, 0.213, 3.031, 1.137, cream)
    box(3.561, 6.972, 0.212, 0.211, 6.24, 0.14, stone)


def empty(w, t):
    h = 9.942
    restore(w, t, h, brick)
    edge = shop(w, h, brick, stone, 2.873, 3.643, 0.219, oak)
    panes(edge, -2.681, 1.175, 2.873, oak)
    doorway(-2.681, 1.175, oak, "empty")
    for x in row(5.249, 3):
        plane(x + 0.592, 1.495, 0.43, 1.681, 2.653, "343131")
    for y in [5.017, 8.073]:
        for x in row(w - 0.32, 3):
            sash(x, y, 1.376, 1.945, 2, 0, oak)
    text("177", -2.671, 2.507, 0.538, 0.336, 0.135, cream)


def common(w, t, bg):
    h = 10.492
    restore(w, t, h, brick)
    edge = shop(w, h, brick, bg, 2.886, 3.916, 0.191, iron)
    for y in [5.349, 8.427]:
        for x in row(w, 3 if w > 8 else 2):
            sash(x, y, w / (3 if w > 8 else 2) - 0.604, 2.238, 3, 0, oak)
            balcony(x, y - 1.212, w / (3 if w > 8 else 2) - 0.355, 0.377, brass)
    return edge


def deals(w, t):
    e = common(w, t, "343232")
    panes(e, -0.868, 1.528, 2.886, iron)
    doorway(-0.868, 1.528, navy, "clothes")
    blind(4.719, 1.241, iron)
    shoe_rack(-3.431, 3.155, True)
    shoe_rack(1.931, 3.75, True)
    text("DEALS & DEALS", -0.585, 3.416, 0.543, 5.789, 0.512, gold)
    for x in (-4.65, 3.229, 4.483):
        disc(x, 3.422, 0.539, 0.337, gold)
        disc(x, 3.422, 0.542, 0.28, iron)
        text("D", x, 3.422, 0.545, 0.254, 0.344, gold)


def exotic(w, t):
    e = common(w, t, "005d9f")
    panes(e, 2.561, 1.408, 2.886, silver)
    doorway(2.561, 1.408, oak, "store")
    products(-0.727, 4.778)
    text("EXOTIC FOOD", 0.715, 3.42, 0.549, 4.416, 0.483, white)
    for x in (-2.515,):
        plane(x, 3.436, 0.532, 1.408, 0.812, white)
        text("Lyca", x, 3.526, 0.548, 1.121, 0.312, blue)
        text("Mobile", x, 3.217, 0.547, 0.968, 0.163, pine)


def home(w, t):
    h = 10.382
    restore(w, t, h, brick)
    shop(w, h, brick, red, 3.072, 4.031, 0.221, ink)
    blind(0, 3.463, grey)
    for j in range(24):
        plane(0, 0.026 + j * 0.128, 0.426, 3.389, 0.118, "a3a29b")
    for a in sides:
        x = a * 4.596
        mid, span = (x, 5.627) if a > 0 else (-5.246, 4.29)
        display(mid, span, 3.072, silver, True)
        products(mid, span - 0.253)
        plane(x + a * 1.596, 1.597, 0.541, 1.645, 2.074, red)
        text("%", x + a * 1.596, 1.546, 0.548, 1.071, 1.197, white)
        for u in row(span - 1.115, 4):
            box(mid + u, 1.539, 0.503, 0.046, 3.046, 0.044, silver)
    door(-2.446, 1.307, 3.072, iron)
    doorway(-2.446, 1.307, iron, "store")
    text("HANDY HOME", 0, 3.583, 0.547, 4.712, 0.576, white)
    for s in sides:
        text("HUISHOUDARTIKELEN" if s == 1 else "DOE HET ZELF", s * 5.017, 3.573, 0.547, 4.364, 0.277, white)
    for y in (5.513, 8.489):
        for x in row(w - 0.335, 4):
            sash(x, y, 2.641, 1.984, 3, 0, white)


def win(w, t):
    h = 10.424
    restore(w, t, h, stone)
    e = shop(w, h, stone, "2d3542", 3.046, 4.013, 0.191, navy, False)
    panes(e, 1.136, 1.278, 3.046, iron)
    doorway(1.136, 1.278, oak, "store")
    products(-1.415, 3.444)
    products(2.529, 1.467, True)
    text("DOUBLE-WIN", -0.605, 3.574, 0.55, 4.372, 0.446, gold)
    text("INTERNATIONAL", -0.605, 3.222, 0.552, 2.861, 0.157, gold)
    for i in range(2):
        x = 2.132 + i * 0.596
        plane(x, 3.532, 0.546, 0.542, 0.558, gold)
        plane(x, 3.532, 0.551, 0.488, 0.509, navy)
        text("D" if i == 0 else "W", x, 3.532, 0.554, 0.368, 0.392, gold)
    for x in row(w, 9):
        plane(x, 7.044, 0.133, 0.012, 5.943, grey)
    for j in range(13):
        plane(0, 4.11 + j * 0.463, 0.136, w, 0.013, grey)
    for y in (5.545, 8.529):
        for x in row(w - 0.207, 2):
            sash(x, y, 2.421, 2.129, 2, 0, silver)
            balcony(x, y - 1.177, 2.751, 0.363, ink)
    box(0, h - 0.204, 0.262, w, 0.339, 0.924, iron)


def granda(w, t):
    h = 10.85
    restore(w, t, h, cream)
    e = shop(w, h, cream, grey, 3.078, 3.815, 0.244, cream, False)
    panes(e, -3.763, 1.313, 3.078, cream)
    doorway(-3.763, 1.313, cream, "store")
    canvas(-0.992, 4.292, 0.819, 2.918, "ba4b27")
    blade(-2.944, 5.832, 0.917, 4.352, "ee612c", "GRANDA", white, True)
    for y in (5.523, 8.777):
        sash(-3.721, y, 1.074, 2.192, 1, 1, cream)
        sash(2.841, y, 2.292, 2.046, 2, 0, cream)
        for i in range(9):
            a = (i - 4) * 0.154
            x = -0.821 + sin(a) * 2.621
            z = 0.178 + 2.621 * (cos(a) - 0.755)
            for yy in (y - 1.349, y + 1.359):
                box(x, yy, z, 0.448, 0.563, 0.195, cream)
            box(x, y, z, 0.42, 2.163, 0.101, "3d5263")
            box(x + 0.202, y, z + 0.046, 0.045, 2.173, 0.093, white)
        balcony(2.82, y - 1.151, 2.659, 0.392, grey)


def site(w, t):
    h = 9.804
    restore(w, t, h, stone)
    e = shop(w, h, stone, cream, 2.97, 3.849, 0.178, grey, False)
    panes(e, 1.851, 1.261, 2.97, iron)
    doorway(1.851, 1.261, oak, "store")
    for j in range(5):
        plane(-0.808, 0.586 + j * 0.348, 0.527, 3.823, 0.328, "b79b7f")
    for x in row(w - 0.418, 2):
        for y in (5.284, 8.241):
            sash(x, y, 1.953, 1.849, 2, 0, cream)


def dentist(w, h):
    # The long fascia of the former Mini Istanbul pin now spans two tenants.
    shop(w, h, "ad7553", ink, 3.124, 3.961, 0.187, grey)
    for x, width in [(-5.65, 3.415), (-1.593, 4.582), (4.932, 4.816)]:
        display(x, width, 3.124, iron, True)
    door(1.608, 1.688, 3.124, iron)
    doorway(1.608, 1.688, oak, "store")
    blind(-3.882, 1.153, grey)
    box(-6.842, 1.617, 0.722, 0.425, 3.959, 0.475, grey)
    text("De Tandenbleker", 4.611, 3.586, 0.542, 4.387, 0.429, white)
    text("BELGIË", 4.622, 3.237, 0.544, 1.353, 0.15, white)
    for a in sides:
        disc(6.947 + 0.109 * a, 3.66, 0.541, 0.147, white)
        box(6.947 + 0.107 * a, 3.52, 0.553, 0.108, 0.323, 0.012, white, 0.169 * a)
    for x in (3.688, 5.896):
        plane(x, 1.389, 0.536, 1.859, 2.476, "242323")
        for j in range(6):
            plane(x, 1.238 - j * 0.155, 0.548, 1.222 - 0.11 * (j % 3), 0.028, white)
        text("WHITE", x, 1.734, 0.55, 1.231, 0.297, white)
    for j in range(3):
        for x in row(w - 0.472, 6):
            sash(x, 4.972 + 2.331 * j, 1.416, 1.47, 2, 0, silver)
    for x in row(4.095, 2):
        plane(x - 1.431, 2.411, 0.547, 1.776, 0.853, "f16c26")
        text("TE HUUR", x - 1.431, 2.402, 0.56, 1.457, 0.29, white)


def coffee(w, h):
    shop(w, h, white, ink, 3.095, 3.631, 0.213, white, False)
    blind(-2.866, 1.181, iron)
    door(-1.419, 1.573, 3.095, ink)
    doorway(-1.419, 1.573, ink, "coffee")
    display(1.398, 3.961, 3.095, ink, False)
    plane(1.387, 1.496, 0.434, 3.879, 2.793, "181712")
    # Two gold cups below a heart, lettering on the right pane.
    for a in sides:
        x = 1.393 + a * 0.321
        disc(x, 1.844, 0.535, 0.206, gold)
        plane(x, 1.922, 0.54, 0.442, 0.27, gold)
        disc(x + a * 0.216, 1.882, 0.536, 0.119, gold)
        disc(x + a * 0.216, 1.882, 0.539, 0.088, ink)
        plane(x, 1.616, 0.548, 0.526, 0.035, gold)
        disc(1.393 + 0.086 * a, 2.314, 0.545, 0.111, gold)
    add([(1.393, 2.098, 0.55), (1.575, 2.273, 0.55), (1.211, 2.273, 0.55)], [(0, 1, 2)], gold)
    text("WE LOVE COFFEE", 1.397, 1.373, 0.551, 2.537, 0.206, gold)
    box(0.523, 3.296, 0.538, 5.657, 0.036, 0.027, gold)
    for y in (5.209, 7.756, 10.204):
        for x in row(w - 0.843, 3):
            sash(x, y, 1.28, 1.773, 2, 0, white)
            box(x, y + 1.031, 0.207, 1.673, 0.168, 0.247, stone)
            box(x, y + 1.142, 0.232, 1.832, 0.079, 0.297, white)
            box(x, y + 0.975, 0.336, 0.197, 0.364, 0.088, cream)
        course(w, y - 1.132, cream, 0.098)


def strick(w, h):
    e = shop(w, h, brick, brick, 2.965, 3.518, 0.262, brick)
    panes(e, 1.848, 1.244, 2.965, oak)
    doorway(1.848, 1.244, oak, "salon")
    products(-0.543, 2.845, True)
    text("Studio Strick", -0.553, 1.81, 0.56, 1.606, 0.189, white)
    plane(-1.971, 3.114, 0.536, 1.293, 0.345, blue)
    text("LEPELSTRAAT", -1.971, 3.114, 0.546, 1.109, 0.162, white)
    text("174", 2.57, 1.733, 0.49, 0.254, 0.128, white)
    for y in (5.076, 7.943, 10.483):
        for x in row(w - 0.245, 2):
            sash(x, y, 1.439, 1.768, 2, 0, white)


def tailor(w, h):
    e = shop(w, h, slate, slate, 2.822, 3.669, 0.236, slate, False)
    panes(e, -0.511, 1.173, 2.822, cream)
    doorway(-0.511, 1.173, oak, "clothes")
    blind(1.967, 1.037, iron)
    for x in (-1.768, 0.811):
        window_model(x, 0.208, white, cream, True)
    text("A-BIBA", -0.371, 3.243, 0.548, 1.558, 0.344, white)
    for j in range(21):
        plane(0, 3.756 + j * 0.259, 0.135, w, 0.017, grey)
    for y in (5.217, 8.096):
        for x in row(w - 0.449, 2):
            sash(x, y, 1.527, 1.797, 2, 0, silver)


def tacos(w, h):
    e = shop(w, h, "c79e73", ink, 3.028, 3.931, 0.188, iron)
    panes(e, -1.528, 1.328, 3.028, iron)
    doorway(-1.528, 1.328, iron, "coffee")
    plane(0.691, 0.832, 0.524, 3.046, 1.591, "9faba6")
    disc(-1.643, 3.475, 0.546, 0.355, red)
    text("C", -1.643, 3.477, 0.55, 0.343, 0.468, white)
    text("CHAMAS TACOS", 0.458, 3.486, 0.549, 3.062, 0.375, white)
    sash(0, 5.864, 3.476, 2.517, 3, 0, grey)
    balcony(0, 4.427, 4.013, 0.884, silver)


def vaude(w, h):
    e = shop(w, h, brick, ink, 3.122, 4.008, 0.196, ink)
    panes(e, -4.923, 1.971, 3.122, ink)
    doorway(-4.923, 1.971, iron, "clothes")
    box(-1.549, 1.532, 0.462, 0.254, 3.294, 0.169, iron)
    for x in (-2.737, 0.513, 3.591):
        rail(x, 1.877, cloth, oak, white)
    for x in (1.51, 4.85):
        plane(x, 1.386, 0.527, 1.444, 0.602, red)
        text("SALE", x, 1.38, 0.543, 1.072, 0.426, white)
    text("VAUDE", 0.492, 3.546, 0.548, 3.149, 0.589, white)
    add([(-2.187, 3.206, 0.552), (-1.297, 3.206, 0.552), (-1.742, 3.848, 0.552)], [(0, 1, 2)], white)
    add([(-1.943, 3.203, 0.557), (-1.553, 3.203, 0.557), (-1.742, 3.542, 0.557)], [(0, 1, 2)], ink)
    blade(-e + 0.412, 4.137, 1.098, 1.032, white, "VAUDE", ink)
    plane(-4.478, 9.848, 0.134, 3.398, 11.673, tile)
    for y in (5.488, 8.278, 11.068, 13.858):
        sash(-4.561, y, 1.92, 1.928, 2, 0, white)
        for x in (-1.343, 1.658, 4.622):
            sash(x, y, 2.061 if x > 0 and x < 4 else 1.585, 2.022, 2, 1, white)
        box(1.656, y - 1.159, 0.251, 8.394, 0.138, 0.242, cream)


def shoes(w, h, stair=False):
    e = shop(w, h, tile, "444444", 2.905, 3.777, 0.171, slate, False)
    x = e - 0.614
    panes(e, x, 1.228, 2.905, slate)
    doorway(x, 1.228, slate, "clothes")
    shoe_rack(-0.622, w - 1.775, False)
    for y in (4.997, 7.44):
        sash(0.339 if stair else -0.169, y, 1.757, 1.535, 2, 0, silver)


def arcade(w, h):
    shoes(w, h, True)


def verbist(w, h):
    shop(w, h, brick, white, 2.966, 3.988, 0.211, oak)
    blind(-3.752, 2.702, grey)
    for j in range(25):
        plane(-3.752, 0.03 + j * 0.114, 0.485, 2.683, 0.097, silver)
    door(-1.655, 1.361, 2.966, oak)
    doorway(-1.655, 1.361, oak, "store")
    display(2.093, 6.095, 2.966, oak, True)
    for x in row(5.41, 6):
        box(x + 2.082, 0.652, 0.212, 0.742, 0.982, 0.368, white)
        disc(x + 2.082, 0.663, 0.413, 0.264, lead)
        disc(x + 2.082, 0.663, 0.417, 0.212, "344859")
        plane(x + 1.901, 1.019, 0.41, 0.13, 0.048, iron)
    for j in sides:
        plane(0, 3.46 + 0.426 * j, 0.536, w, 0.061, pine)
    text("VERBIST", 0, 3.457, 0.543, 3.038, 0.608, "d34d28")
    text("Warmte", -3.31, 3.453, 0.547, 1.973, 0.324, pine)
    text("Comfort", 3.31, 3.453, 0.547, 1.973, 0.324, pine)
    sash(-1.474, 5.336, 5.812, 1.72, 4, 0, white)
    sash(3.627, 5.336, 1.585, 1.72, 2, 0, white)
    balcony(0, 4.234, w - 0.317, 1.076, white)


def dandy(w, h):
    e = shop(w, h, white, stone, 2.993, 3.864, 0.245, stone, False)
    panes(e, 1.24, 1.944, 3, ink)
    doorway(1.24, 1.944, grey, "salon")
    plane(-1.001, 1.928, 0.531, 2.435, 1.172, ink)
    text("DANDY'S", -1.016, 2.18, 0.546, 1.619, 0.24, gold)
    text("& DIVA'S", -1.012, 1.777, 0.546, 1.746, 0.276, gold)
    for j in range(3):
        plane(0, 3.21 + j * 0.221, 0.536, w, 0.051, iron)
    for j in range(7):
        for x in sides:
            plane(x * (e + 0.122), 0.276 + 0.402 * j, 0.538, 0.237, 0.034, iron)
    for y in (5.316, 8.303):
        for x in row(w - 0.349, 2):
            box(x, y, 0.173, 1.666, 2.168, 0.235, cream)
            sash(x, y, 1.311, 1.876, 1, 1, "8c3022", 0.314)


if __name__ == "__main__":
    houses = (
        spar,
        empty,
        deals,
        exotic,
        home,
        win,
        granda,
        site,
        dentist,
        coffee,
        strick,
        tailor,
        tacos,
        vaude,
        arcade,
        shoes,
        verbist,
        dandy,
    )
    for build, (_, _, a, b, u, d, grade, top) in zip(houses, plan["fronts"], strict=True):
        with elevation(plan, (a, b), (u, d), grade) as width:
            build(width, top - grade)
    export("DiestSpar")
