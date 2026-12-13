"""Leuven Town Hall, fitted to sections of the 1 m DHMV II DSM.

The courtyard wings, four corner stairs, two gable turrets, market dormers and
ridge chimney follow the Flemish heritage inventory, object 42150. The 1 m
returns locate each tower but only approximate the height of its slender tip.
"""
import numpy as np
import shapely
from shapely.geometry import Polygon, box

from roof_planes import pack, surface_faces


# u follows the ridge east, v faces the market. All heights are metres TAW.
angle = np.deg2rad(-10.1)
axes = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
origin = np.array([48.2, -97.5])
angles = np.arange(8) * np.pi/4 + np.pi/8
octagon = np.column_stack([np.cos(angles), np.sin(angles)])


def crown(faces, center, radius, sill, tip):
    """Two open octagonal lantern stages, moulded cornices and a tapered finial."""
    def vertex(direction, r, h):
        return (*(center + radius*r*direction), h)

    def collar(r0, h0, r1, h1):
        for a, b in zip(octagon, np.roll(octagon, -1, axis=0)):
            p, q = vertex(a, r0, h0), vertex(b, r0, h0)
            s, t = vertex(a, r1, h1), vertex(b, r1, h1)
            faces.append((p, q, t))
            if r1:
                faces.append((p, t, s))

    def lantern(r, h0, h1):
        for a, b in zip(octagon, np.roll(octagon, -1, axis=0)):
            def point(fraction, z):
                return vertex((1-fraction)*a + fraction*b, r, h0+(h1-h0)*z)
            # The opening ends in a pointed arch. The eight corner piers stay
            # connected above the spring line, leaving daylight through the drum.
            l, bl, br, rr = [point(x, 0) for x in (0, .20, .80, 1)]
            tl, tr = point(0, 1), point(1, 1)
            sl, sr, apex = point(.20, .64), point(.80, .64), point(.5, .86)
            faces.extend([(l, bl, sl), (l, sl, tl), (sl, apex, tl),
                          (tl, apex, tr), (apex, sr, tr), (sr, br, rr), (sr, rr, tr)])

    height = tip-sill
    def z(fraction):
        return sill + height*fraction

    collar(1., sill, 1., z(.045))
    collar(1., z(.045), .89, z(.065))
    lantern(.89, z(.065), z(.32))
    collar(.89, z(.32), 1.04, z(.345))
    collar(1.04, z(.345), 1.04, z(.38))
    collar(1.04, z(.38), .77, z(.41))
    lantern(.77, z(.41), z(.62))
    collar(.77, z(.62), .94, z(.65))
    collar(.94, z(.65), .94, z(.69))
    collar(.94, z(.69), .65, z(.715))
    collar(.65, z(.715), .19, z(.90))
    collar(.19, z(.90), .23, z(.915))
    collar(.23, z(.915), 0., tip)


def mesh(polygon, base, name):
    if name.casefold() != 'stadhuis van leuven' or not shapely.contains_xy(polygon, *origin):
        return None

    plan = shapely.set_precision(shapely.transform(polygon, lambda xy: (xy-origin) @ axes.T), .001)
    facets = [(plan, (0., 0., 36.))]
    def facet(shape, a, b, c):
        facets.append((shapely.set_precision(shape, .001), (a, b, c)))

    # Lean-to over the clerks' rooms, then the separate gables around the
    # Vrijthof. A ridge runs along u = u0 + drift*v for the two side wings.
    facet(box(-22, -13, 16, -6), 0., .32, 39.6)
    def side_wing(v0, v1, u0, drift, left, right, ridge, left_pitch, right_pitch):
        for lo, hi, pitch in [(left, 0, left_pitch), (0, right, -right_pitch)]:
            ring = [(u0 + drift*v + w, v) for w, v in
                    [(lo, v0), (hi, v0), (hi, v1), (lo, v1)]]
            facet(Polygon(ring), pitch, -pitch*drift, ridge-pitch*u0)

    side_wing(-24.6, -9.1, -16.3, -.14, -4.4, 6.7, 41.5, 1.1, .95)
    side_wing(-48.7, -24.6, -14.65, -.126, -4.4, 5.2, 49.5, 1.3, 1.12)
    side_wing(-44, -6.1, 13.15, .076, -5.8, 5.15, 49.25, 1.43, 1.48)

    # Short cross wing facing Boekhandelstraat. Its ridge turns toward the SE.
    for low, high, slope in [(-6., 0., .75), (0., 6., -.80)]:
        shape = Polygon([(u, -18.3-.18*u+w) for u, w in
                         [(14, low), (36, low), (36, high), (14, high)]])
        facet(shape, slope*.18, slope, 45.7+slope*18.3)
    # The 1938 Muntstraat block has a shallow upper deck, a steep street
    # pitch and a recessed terrace at its southern edge.
    for v0, v1, z0, z1 in [(-57, -53.15, 38.8, 38.8), (-53.15, -49, 45.0, 49.8),
                           (-49, -43.2, 49.8, 49.8), (-43.2, -38.6, 49.8, 45.3)]:
        slope = (z1-z0)/(v1-v0)
        facet(box(-14, v0, 26, v1), 0., slope, z0-slope*v0)

    # Two uninterrupted planes on the market hall rise from the same
    # surveyed eaves to the ridge at v=.2. Narrow stone copings follow the
    # three public elevations between the octagonal turrets.
    ridge, ridge_v = 63.10, .20
    front_pitch, rear_pitch = 1.92, 1.91
    facet(box(-20, -6.25, 20, ridge_v), 0., rear_pitch, ridge-rear_pitch*ridge_v)
    for left, right in [(-20, -14.5), (-14.5, 14.5), (14.5, 20)]:
        facet(box(left, ridge_v, right, 8), 0., -front_pitch, ridge+front_pitch*ridge_v)
    details = []
    def stone(shape, a, b, c):
        facet(shape, a, b, c)
        details.append(facets[-1][0])

    stone(box(-18, 6.14, 18, 7.5), 0., 0., 52.3)
    for u0, u1 in [(-18.5, -17.08), (16.98, 18.5)]:
        for v0, v1, pitch in [(-6.25, ridge_v, rear_pitch), (ridge_v, 6.15, -front_pitch)]:
            stone(box(u0, v0, u1, v1), 0., pitch, ridge+.8-pitch*ridge_v)

    stone(box(-9.83, -.47, -8.38, .67), 0., 0., 65.62)

    # The stair shafts are already in the Overture footprint. Align their
    # cornices inside its octagons, then model the open stages above the roof.
    turrets = []
    for u, v, radius, sill, tip in [
        (-16.75, 5.86, 1.52, 52.3, 71.8), (-16.80, -.02, 1.42, 63.9, 75.5),
        (-16.74, -6.03, 1.50, 52.3, 69.1), (16.61, 5.85, 1.52, 52.3, 68.0),
        (16.61, .10, 1.42, 63.9, 71.7), (16.71, -5.53, 1.65, 52.3, 68.7),
    ]:
        center = np.array([u, v])
        # Rotated Overture octagons are slightly irregular. A corner of the
        # plinth should never hang beyond the masonry footprint.
        outline = Polygon(center+radius*octagon)
        available = plan.boundary.distance(shapely.Point(center))
        if not plan.covers(outline):
            radius = min(radius, available)
            outline = Polygon(center+radius*octagon)
        stone(outline, 0., 0., sill)
        turrets.append((center, radius, sill, tip))

    roofs, walls = surface_faces(plan, facets, base, masonry=details)
    # Fit the dormer cheeks and caps over the continuous market roof, as
    # separate connected pieces. Cutting 34 holes into a single roof face
    # would produce needle triangles whose normals tilt at 1/16 m precision.
    for row, v in enumerate([5.67, 4.12, 2.64, 1.28]):
        width, spring, tip = .55-row*.065, .54-row*.075, 1.16-row*.14
        centers = np.linspace(-13.5, 13.5, 9) if row % 2 == 0 else np.linspace(-11.82, 11.82, 8)
        front_z = ridge-front_pitch*(v-ridge_v)
        for u in centers:
            front_peak = (u, v, front_z+tip)
            # Let the cap terminate slightly inside the host to accommodate
            # rounding both surfaces to the packed tile grid.
            back_peak = (u, v-(tip+.12)/front_pitch, front_z+tip)
            for side in (-1, 1):
                edge = u+side*width
                foot = (edge, v, front_z-.12)
                eave = (edge, v, front_z+spring)
                back = (edge, v-(spring+.12)/front_pitch, front_z+spring)
                mid = (u, v, front_z-.12)
                caps = [(front_peak, eave, back), (front_peak, back, back_peak)]
                cheeks = [(foot, back, eave), (foot, eave, front_peak), (foot, front_peak, mid)]
                # In the u,v frame the right-hand cap runs clockwise.
                if side == 1:
                    caps = [face[::-1] for face in caps]
                    cheeks = [face[::-1] for face in cheeks]
                roofs.extend(caps)
                walls.extend(cheeks)
    for center, radius, sill, tip in turrets:
        crown(walls, center, radius, sill, tip)
    return pack(roofs, walls, axes, origin, max(t[-1] for t in turrets))
