"""Sample a roof and its eaves inside the source footprint in metre coordinates."""
from pathlib import Path

import numpy as np
import shapely
from scipy.spatial import Delaunay, QhullError

surface = None
smoothed = None


def load(directory):
    global surface, smoothed
    source = Path(directory) / 'ras/centre-dsm.npy'
    if source.is_file():
        surface = np.load(source, mmap_mode='r')
        from scipy.ndimage import median_filter
        smoothed = median_filter(surface, size=3)


def _fit_profile(xy, z, rotations):
    """Choose a single plane or a supported pair of pitches in interior DSM pixels."""
    origin = xy.mean(axis=0)
    centered = xy - origin
    design = np.column_stack((np.ones(len(z)), centered))

    def solve(matrix):
        coeff = np.linalg.lstsq(matrix, z, rcond=None)[0]
        # Two clipped refinements keep a chimney or a dormer from tilting a whole plane.
        for _ in range(2):
            residual = np.abs(z - matrix @ coeff)
            keep = residual <= max(.45, np.quantile(residual, .80))
            if keep.sum() < matrix.shape[1] + 3:
                break
            coeff = np.linalg.lstsq(matrix[keep], z[keep], rcond=None)[0]
        return coeff, np.abs(z - matrix @ coeff)

    coeff, err = solve(design)
    plane = np.array([coeff[0], coeff[1], coeff[2], 0.])
    best = None
    # Keep one plane when it already explains almost the entire roof.
    if np.hypot(*coeff[1:]) < 1.45 and np.quantile(err, .90) <= .55 and np.quantile(err, .97) <= 1.1:
        return origin, plane, np.array([1., 0.]), 0.
    for axis in rotations:
        cross = centered @ axis
        lo, hi = cross.min(), cross.max()
        if hi - lo < 3.5:
            continue
        for ridge in np.linspace(lo + .28*(hi-lo), hi - .28*(hi-lo), 9):
            if min(np.sum(cross < ridge), np.sum(cross > ridge)) < 8:
                continue
            matrix = np.column_stack((design, np.abs(cross-ridge)))
            coeff, err = solve(matrix)
            # The two faces must rise toward a common ridge; a folded valley,
            # stepped extension or a plane split into two halves is a different roof.
            across = coeff[1:3] @ axis
            slopes = np.array([across - coeff[3], -across - coeff[3]])
            along = abs(coeff[1]*axis[1] - coeff[2]*axis[0])
            if min(slopes) < .22 or max(slopes) > 1.55 or along > .24:
                continue
            p90, p97 = np.quantile(err, (.90, .97))
            if p90 > .75 or p97 > 1.4:
                continue
            score = p90 + .25*p97
            if best is None or score < best[0]:
                best = (score, origin, coeff, axis, ridge)
    return None if best is None else best[1:]


def map_offsets(polygon, base, name, vertices, roof_count):
    """Optional display offsets for compact, single-volume roofs in map view."""
    if (surface is None or len(polygon.interiors) or not 38 <= polygon.area <= 450
            or any(word in name.casefold() for word in ('stadhuis', 'pieterskerk'))):
        return None
    rectangle = polygon.minimum_rotated_rectangle
    if polygon.area < .84 * rectangle.area:
        return None
    # Pixel centres inside this setback avoid the neighbouring facade or street.
    inset = polygon.buffer(-.80)
    if inset.geom_type != 'Polygon' or inset.is_empty:
        return None
    x0, n0, x1, n1 = inset.bounds
    x, n = np.meshgrid(np.arange(np.ceil(x0-.5)+.5, x1, 1),
                       np.arange(np.ceil(n0-.5)+.5, n1, 1))
    inside = shapely.contains_xy(inset, x, n)
    xy = np.column_stack((x[inside], n[inside]))
    if len(xy) < 20:
        return None
    z = surface[np.floor(800-xy[:, 1]).astype(int), np.floor(800+xy[:, 0]).astype(int)]
    valid = np.isfinite(z) & (z > base+2.4) & (z < base+110)
    if valid.mean() < .95:
        return None
    sides = np.diff(np.asarray(rectangle.exterior.coords)[:3, :2], axis=0)
    samples, heights = xy[valid], z[valid]
    fit = _fit_profile(samples, heights, sides / np.linalg.norm(sides, axis=1)[:, None])
    if fit is None:
        return None
    origin, coeff, axis, ridge = fit
    roof = vertices[:roof_count]
    local = roof[:, :2] - origin
    predicted = coeff[0] + local @ coeff[1:3] + coeff[3] * np.abs(local @ axis - ridge)
    # Quantize against the same source ordinate as the packed building tile.
    delta = np.rint(predicted*16) - np.rint(roof[:, 2]*16)
    # Keep a feature that rises above (or drops below) its fitted face in
    # multiple neighbouring survey pixels. Sparse chimneys can otherwise vanish.
    sample_local = samples - origin
    residual = heights - (coeff[0] + sample_local @ coeff[1:3]
                          + coeff[3] * np.abs(sample_local @ axis - ridge))
    from scipy.spatial import cKDTree
    distance, nearest = cKDTree(samples).query(roof[:, :2], k=4)
    support = ((distance < 1.8) & (residual[nearest] * np.sign(-delta[:, None])
                                  > np.maximum(.8, np.abs(delta[:, None])/32)))
    delta[support.sum(axis=1) >= 2] = 0
    if np.abs(delta).max() > 127 or np.abs(delta).max() < 5:
        return None
    # A modelled ridge can fall between existing vertices. Check the actual
    # piecewise triangles against the survey before accepting the displacement.
    triangles = Delaunay(roof[:, :2])
    cells = triangles.find_simplex(samples)
    if np.any(cells < 0):
        return None
    transform = triangles.transform[cells]
    weights = np.einsum('ijk,ik->ij', transform[:, :2], samples - transform[:, 2])
    weights = np.column_stack((weights, 1-weights.sum(axis=1)))
    faces = triangles.simplices[cells]
    old_error = np.sum(weights * roof[faces, 2], axis=1) - heights
    new_error = old_error + np.sum(weights * delta[faces]/16, axis=1)
    if np.abs(new_error).mean() + .04 >= np.abs(old_error).mean():
        return None
    border = (len(vertices)-roof_count)//2
    offsets = np.zeros(len(vertices), dtype=np.int8)
    offsets[:roof_count] = delta
    offsets[roof_count:roof_count+border] = delta[:border]
    return offsets


def mesh(polygon, base, name):
    if surface is None:
        return None
    x0, n0, x1, n1 = polygon.bounds
    if min(x0, n0) < -799 or max(x1, n1) > 799 or polygon.area < 18:
        return None
    landmark = 'pieterskerk' in name.lower() or 'stadhuis' in name.lower()
    step = 1.2 if landmark else 3.2
    rings = [np.asarray(shapely.segmentize(r, step).coords)[:-1, :2]
             for r in [polygon.exterior, *polygon.interiors]]
    boundary = np.concatenate(rings)
    x, n = np.meshgrid(np.arange(x0 + step/2, x1, step), np.arange(n0 + step/2, n1, step))
    inside = shapely.contains_xy(polygon, x, n)
    interior = np.column_stack((x[inside], n[inside]))
    if len(interior) < 3:
        return None
    coords = np.concatenate([boundary, interior])
    def sample(points):
        ix = np.floor(points[:, 0] + 800).astype(int)
        iy = np.floor(800 - points[:, 1]).astype(int)
        return np.asarray((surface if landmark else smoothed)[iy, ix], dtype=float)
    # Survey dates and footprint edges differ. Sample eaves from the nearest
    # interior roof point when the boundary pixel belongs to the pavement.
    from scipy.spatial import cKDTree
    inner_z = sample(interior)
    valid = np.isfinite(inner_z) & (inner_z > base + 2.4) & (inner_z < base + 110)
    if valid.mean() < .55:
        return None
    inner = interior[valid]
    tree = cKDTree(inner)
    _, nearest = tree.query(coords)
    z = sample(coords)
    reference = inner_z[valid][nearest]
    bad = ~np.isfinite(z) | (z < base + 2.4) | (z > base + 110)
    z[bad] = reference[bad]
    # Avoid borrowing an adjoining building's eave at party walls.
    z[:len(boundary)] = np.clip(z[:len(boundary)], reference[:len(boundary)]-4, reference[:len(boundary)]+4)
    try:
        faces = Delaunay(coords).simplices
    except QhullError:
        return None
    centers = coords[faces].mean(axis=1)
    faces = faces[shapely.contains_xy(polygon, centers[:, 0], centers[:, 1])]
    verts = np.column_stack((coords, z))
    roof_count = len(verts)
    verts = np.vstack((verts, verts[:len(boundary)]))
    bottom = len(verts)
    verts = np.vstack((verts, np.column_stack((boundary, np.full(len(boundary), base-3)))))
    walls = []
    offset = 0
    for ring in rings:
        a = offset + np.arange(len(ring))
        b = offset + np.roll(np.arange(len(ring)), -1)
        walls.extend([np.column_stack((bottom+a,bottom+b,roof_count+a)), np.column_stack((bottom+b,roof_count+b,roof_count+a))])
        offset += len(ring)
    return verts, np.vstack([faces, *walls]).ravel(), float(np.max(z)), roof_count
