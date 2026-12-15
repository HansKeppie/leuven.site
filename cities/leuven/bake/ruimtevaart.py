"""De RuimteVaart, Valkerijgang 26 and the adjoining gate.
blender -b --factory-startup --python cities/leuven/bake/ruimtevaart.py
"""
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
from blender_mesh import add, box, rod, save, sign, vertices

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

left, right, gate = -5.62, 4.65, 3.12
span, mid = right-left, (right+left)/2
brick, dark, green = "95513b", "714336", "8ca178"
ivory, lime, white = "d3d9b4", "bed580", "efede8"
sill, base, stone = "77736c", "a6a195", "b3aca0"
iron, zinc, lead = "28272b", "9ba0a2", "474451"
navy, blue, teal = "22385e", "287cb2", "008f95"
# No. 26 has the tall window. The gate fills the next section of wall.
doors = (-4.65, -0.934)
upper = (-4.65, -2.644, -0.934, 0.765, 2.37, 3.897)
window = upper[3]
blocked = (0, 2, 4)
box(mid, 3.714, 0.044, span, 7.695, 0.152, brick)
for i in blocked:
    box(upper[i], 5.486, 0.137, 0.89, 2.306, 0.063, dark)
    for hand in (-1, 1):
        box(upper[i]+hand*0.461, 5.499, 0.183, 0.081, 2.314, 0.151, brick)
for x in (left+0.044, right-0.044):
    box(x, 7.425, -1.223, 0.088, 0.314, 2.618, brick)
    add([(x, y, d) for y,d in ((7.45,0.12),(10.94,-2.62),(7.45,-2.62))], [(0,1,2)], brick)
box(mid, 8.999, -2.501, span, 3.892, 0.239, dark)
save("Ruimte_Brick")

# The shallow attic windows sit above the doors, ending before the gate.
roof = [(x,y,d) for x in (left-0.021,right+0.021) for y,d in ((7.59,0.338),(10.965,-2.612))]
add(roof, [(0,2,3,1)], "544e52")
save("Ruimte_Tile")

for y, d, h, depth, colour in (
    (7.347,0.147,0.102,0.174,dark),
    (7.481,0.166,0.172,0.234,iron),
    (7.603,0.207,0.099,0.311,"68676a"),
):
    box(mid, y, d, span+0.072, h, depth, colour)
for j in range(49):
    box(left+0.106+0.209*j, 7.303, 0.161, 0.107, 0.138, 0.121, "90553e")
box(-2.039, 8.329, -0.99, 7.013, 1.603, 2.129, "494d59")
box(-2.039, 9.141, -0.966, 7.16, 0.129, 2.389, "545968")
for x in (-3.549, -0.478):
    box(x, 8.409, 0.071, 2.127, 0.96, 0.081, ivory)
    for j in range(3):
        box(x+(j-1)*0.672, 8.405, 0.116, 0.603, 0.828, 0.034, "414c56")
save("Ruimte_Roof")

# Two-colour courses follow the slight camber of each opening.
def header(x, y, w, h, colour):
    n = round(w / 0.093)
    for i in range(n):
        t = 2*(i+0.5)/n-1
        box(x+t*w/2, y+0.076*(1-t*t), 0.146, w/n-0.004, h, 0.042, colour, -0.255*t/w)


for x in upper:
    header(x, 6.789, 1.224, 0.159, "ceb872")
    if x != window:
        box(x, 4.242, 0.202, 1.246, 0.101, 0.234, sill)
box(mid, 6.772, 0.129, span, 0.078, 0.021, "c1aa63")
for y, colour in ((3.536,"d2b752"), (3.607,"749575")):
    box(mid, y, 0.127, span, 0.068, 0.022, colour)
    for x,w in ((-4.65,1.346),(-2.644,1.431),(-0.934,1.223),(gate,2.966)):
        header(x, y, w, 0.067, colour)
save("Ruimte_Courses")

for x in (upper[1], upper[5]):
    box(x, 5.489, 0.164, 1.062, 2.314, 0.049, "556372")
box(upper[1], 2.126, 0.166, 1.067, 2.138, 0.037, "b2b1a6")
box(window, 3.881, 0.182, 1.202, 5.589, 0.047, "42494b")
save("Ruimte_Glass")

# Pale concrete plinth with a projecting sill below the full-height window.
for a,b in ((left,doors[0]-0.522),(doors[0]+0.522,doors[1]-0.523),(doors[1]+0.523,gate-1.159)):
    box((a+b)/2, 0.271, 0.128, b-a, 0.876, 0.134, base)
for x, y, w, h, transom in (
    (upper[1],2.113,1.051,2.134,2.493),
    (upper[1],5.482,1.046,2.324,5.977),
    (upper[5],5.482,1.046,2.324,5.977),
):
    for hand in (-1,1):
        box(x+hand*w/2, y, 0.212, 0.075, h+0.048, 0.085, ivory)
        box(x, y+hand*h/2, 0.211, w+0.072, 0.068, 0.089, ivory)
    box(x, transom, 0.224, w, 0.088, 0.074, ivory)
    if y < 3:
        box(x, 0.938, 0.207, 1.363, 0.139, 0.297, stone)
        box(x, 3.286, 0.177, 1.333, 0.148, 0.132, sill)
for x in (window-0.608, window, window+0.608):
    box(x, 3.86, 0.234, 0.069, 5.687, 0.081, ivory)
for k in range(9):
    box(window, 1.06+0.70*k, 0.231, 1.268, 0.071 if k != 4 else 0.111, 0.077, ivory)
box(window, 0.964, 0.196, 1.417, 0.139, 0.323, stone)
save("Ruimte_Joinery")

for x in doors:
    for side in (-1,1):
        box(x+side*0.491, 1.574, 0.189, 0.127, 3.305, 0.143, stone)
    box(x, 3.264, 0.191, 1.153, 0.149, 0.149, stone)
    box(x, 1.661, 0.182, 0.879, 3.077, 0.097, lime)
    for y, w in ((2.527,0.842),(2.423,0.738)):
        box(x, y, 0.236, w, 0.018, 0.018, "536039")
    box(x, 1.419, 0.235, 0.134, 1.769, 0.019, iron)
    box(x, 0.032, 0.212, 1.202, 0.228, 0.464, stone)
    rod((x+0.349, 1.124, 0.211), (x+0.349, 1.124, 0.283), 0.035, iron)
save("Ruimte_Doors")

# Painted panes in the central stair window, two on each level.
for x, y, bg in ((0.461,2.11,"452c37"),(1.069,2.11,"ed8329"),(0.461,4.21,"77b542"),(1.069,4.21,"2799cd")):
    box(x, y, 0.247, 0.543, 0.625, 0.027, bg)


def spot(x,y,r,colour,d=0.269):
    rod((x,y,d),(x,y,d+0.006),r,colour,24)


spot(0.461,2.11,0.226,"edcd39")
spot(0.548,2.125,0.209,"452c37",0.278)
spot(1.069,4.21,0.224,"f3ce46")
box(0.461,4.199,0.269,0.024,0.322,0.008,"38643a")
for hand in (-1,1):
    box(0.461+hand*0.064,4.132,0.27,0.124,0.052,0.012,green,hand*0.43)
    spot(0.461+hand*0.055,4.307,0.078,"f8a7b3",0.277)
    box(0.461+hand*0.068,4.374,0.275,0.083,0.089,0.015,"f8a7b3",-hand*0.093)
    box(1.05,2.167,0.273,0.089,0.326,0.009,"285b91",hand*0.791)
for i in range(3):
    rod((1.064+i*0.023,2.158,0.273),(1.151+i*0.024,1.978,0.273),0.012,"325780")
save("Ruimte_Panes")

# The closed courtyard gate, including both posts and the central latch.
box(gate, 1.526, 0.169, 2.409, 3.251, 0.054, "63676b")
for side in (-1, 1):
    box(gate+side*1.234, 1.502, 0.197, 0.145, 3.264, 0.173, stone)
    for j in range(4):
        box(gate+side*0.572, 0.423+j*0.771, 0.205, 1.113, 0.738, 0.054,
            ("808a8e","889194","8c959b","979fa0")[j])
    box(gate+side*1.137, 1.53, 0.232, 0.041, 3.192, 0.045, zinc)
for j in range(5):
    box(gate, 0.031+j*0.772, 0.237, 2.29, 0.034, 0.033, "747c82")
box(gate, 1.527, 0.24, 0.036, 3.178, 0.041, "727a7c")
box(gate, 3.232, 0.184, 2.927, 0.193, 0.192, stone)
box(gate+0.098, 1.193, 0.238, 0.083, 0.176, 0.081, iron)
rod((gate+0.098,1.236,0.273),(gate+0.098,1.236,0.303),0.022,zinc)
rod((gate+0.098,1.236,0.304),(gate+0.223,1.226,0.304),0.017,zinc)
save("Ruimte_Gate")

# Stacked name and simplified factory roofs painted on the white panel.
box(2.545, 1.947, 0.243, 0.657, 0.653, 0.014, white)
for y, text in ((1.978, "RUIMTE"), (1.846, "VAART")):
    for i, character in enumerate(text):
        x = 2.337+0.083*i
        sign(character, x, y, 0.256, 0.033 if character == 'I' else 0.073,
             0.104, (navy, blue, teal, blue)[i%4])
for j,h in enumerate((0.031,0.071,0.043,0.029,0.061,0.096,0.079)):
    box(2.427+0.032*j, 2.066+h/2, 0.256, 0.026, h, 0.008, (blue, teal, navy)[j%3])
box(2.567,2.185,0.255,0.048,0.018,0.008,"d54341")
box(2.481, 1.41, 0.249, 0.202, 0.277, 0.019, white)
for y in (1.47,1.435,1.40):
    box(2.481, y, 0.264, 0.145, 0.008, 0.011, navy)
box(2.481, 1.332, 0.264, 0.096, 0.079, 0.008, lead)
sign("DE MOBIL", 2.861, 1.172, 0.25, 0.419, 0.083, "a53431")
save("Ruimte_Board")

# Intercom, letterboxes and small shared-use plaques.
def mailbox(x, y, width, h, z=0.258):
    box(x, y, z, width, h, 0.176, "414548")
    box(x, y+h*0.328, z+0.096, width*0.875, 0.039, 0.041, zinc)
    rod((x+width*0.321,y-0.058,z+0.083),(x+width*0.321,y-0.058,z+0.108),0.015,zinc)


for j in range(3):
    mailbox(0.387+j*0.38, 0.781, 0.375, 0.175, 0.19)
mailbox(1.758, 0.936, 0.287, 0.438)
mailbox(4.466, 1.153, 0.263, 0.422)
box(-0.159, 2.028, 0.173, 0.393, 0.331, 0.108, white)
for j in range(5):
    box(-0.297+0.069*j, 2.062, 0.232, 0.065, 0.075, 0.018,
        (blue, "d88b45", teal, "c4544b", lime)[j], 0.344*sin(j*4.6))
box(-0.159, 1.738, 0.175, 0.398, 0.201, 0.107, "273538")
for j in range(2):
    box(-0.159, 1.754-j*0.036, 0.231, 0.228, 0.013, 0.014, white)
box(-0.159, 1.546, 0.17, 0.397, 0.157, 0.117, white)
box(-0.159, 1.582, 0.236, 0.323, 0.022, 0.019, blue)
box(-0.326, 1.311, 0.174, 0.079, 0.148, 0.111, iron)
box(-0.176, 1.346, 0.17, 0.091, 0.221, 0.116, zinc)
box(-0.456, 1.751, 0.279, 0.091, 0.071, 0.024, white)
sign("26", -0.456, 1.751, 0.294, 0.078, 0.051, lead)
box(4.407, 1.673, 0.259, 0.319, 0.213, 0.078, white)
sign("ARKTOS", 4.407, 1.684, 0.304, 0.269, 0.055, navy)
box(4.407, 1.603, 0.304, 0.31, 0.021, 0.014, green)
box(1.698, 1.671, 0.168, 0.113, 0.152, 0.112, "ebbe46")
box(1.049, 1.44, 0.254, 0.347, 0.457, 0.019, white)
for j in range(4):
    box(1.049, 1.621-0.031*j, 0.269, 0.293, 0.01, 0.013, navy)
box(1.049, 1.288, 0.265, 0.347, 0.14, 0.03, green)
save("Ruimte_Details")

# Street cables drape over the band rather than crossing the name board.
def wire(i, j):
    return (left+i*span/12, 4.088-j*0.045-abs(sin(i*pi/6))*0.112, 0.308)


for j in range(3):
    for k in range(12):
        rod(wire(k,j), wire(k+1,j), 0.009, iron)
rod((4.602, -0.18, 0.208), (4.602, 7.562, 0.208), 0.044, zinc)
rod((1.493, 3.433, 0.202), (1.493, 7.481, 0.202), 0.018, zinc)
for y in (0.569, 2.411, 4.591, 6.632):
    rod((4.602, y, 0.208), (4.602, y+0.039, 0.208), 0.057, lead)
box(4.513, 7.124, 0.524, 0.146, 0.078, 0.823, iron)
box(4.513, 7.108, 0.923, 0.186, 0.134, 0.432, lead)
box(4.513, 7.033, 0.921, 0.131, 0.034, 0.302, "ebd69e")
save("Ruimte_Wires")

for mesh in bpy.data.meshes:
    if mesh.users and mesh.validate():
        raise ValueError(f"Invalid mesh {mesh.name}")
bpy.ops.export_scene.gltf(
    filepath=str(here.parent / "static/game/RuimteVaart.glb"),
    export_format="GLB",
    export_yup=True,
    export_vertex_color="ACTIVE",
    export_materials="NONE",
)
