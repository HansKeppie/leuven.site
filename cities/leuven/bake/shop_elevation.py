"""Street-facing joinery for Blender elevations. Local +Z points out to the pavement."""
from pathlib import Path
import bpy
from blender_mesh import add, box


def begin():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def pane(x, bottom, top, width, colour, *, z=0.15, frame=0.061, mullions=1, transom=None):
    """The glazing sits behind the rails. Collect it separately for the street glass shader."""
    height = top - bottom
    mid = bottom + height / 2
    for side in (-1, 1):
        box(x + side * (width - frame) / 2, mid, z, frame, height, 0.077, colour)
        box(x, mid + side * (height - frame) / 2, z, width - 2 * frame, frame, 0.077, colour)
    for i in range(mullions):
        box(x + width * ((i + 1) / (mullions + 1) - 0.5), mid, z, frame, height, 0.069, colour)
    if transom:
        box(x, transom, z + 0.006, width, frame, 0.075, colour)
    return x, mid, z - 0.028, width - frame, height - frame, 0.024, "394349"


def valance(x, top, z, width, height, colour):
    """Sew a thin cloth strip to a rigid rail, with a folded lower hem."""
    box(x, top + .006, z - .026, width, .039, .05, colour)
    columns = 76
    rows = [0, .2, .4, .6, .8, .94, 1]
    for v, end in zip(rows, rows[1:]):
        points, quads = [], []
        for i in range(columns + 1):
            u = x + width * (i / columns - .5)
            points += [(u, top - end * height, z), (u, top - v * height, z)]
            if i:
                j = 2 * i
                quads.append((j - 2, j, j + 1, j - 1))
        add(points, quads, colour if end < 1 else '414039')


def export(name, *, instances=False):
    for mesh in bpy.data.meshes:
        if mesh.users and mesh.validate():
            raise ValueError(f"Invalid mesh {mesh.name}")
    bpy.ops.export_scene.gltf(
        filepath=str(Path(__file__).resolve().parents[1] / "static/game" / f"{name}.glb"),
        export_format="GLB",
        export_yup=True,
        export_vertex_color="ACTIVE",
        export_materials="NONE",
        **({"export_gpu_instances": True} if instances else {}),
    )
