"""OSM wearing courses. Zero leaves the existing road-class fallback in place."""

import math

# IDs are also used by web/src/engine/ground.ts. A byte holds one ID per
# side of the centreline so separately tagged sidewalks can share a ribbon.
SURFACES = {
    'asphalt': 1, 'chipseal': 1,
    'paving_stones': 2, 'bricks': 2,
    'sett': 3, 'cobblestone': 3, 'unhewn_cobblestone': 3, 'cobblestone:flattened': 3,
    'concrete': 4, 'concrete:plates': 4, 'concrete:lanes': 4,
    'gravel': 5, 'fine_gravel': 5, 'compacted': 5, 'pebblestone': 5,
    'dirt': 6, 'earth': 6, 'ground': 6, 'mud': 6, 'unpaved': 6,
    'metal': 11, 'grass_paver': 12, 'stone': 13, 'rock': 13, 'stepping_stones': 13,
    'cobblestone:lanes': 3, 'moss': 7, 'grass': 7, 'wood': 8, 'sand': 9, 'woodchips': 10, 'mulch': 10,
}


SIDEWALK_SURFACE_TAGS = (
    'sidewalk:surface', 'sidewalk:both:surface',
    'sidewalk:left:surface', 'sidewalk:right:surface',
)
SIDEWALK_GEOMETRY_TAGS = (
    'sidewalk', 'sidewalk:both', 'sidewalk:left', 'sidewalk:right',
    'sidewalk:width', 'sidewalk:both:width', 'sidewalk:left:width', 'sidewalk:right:width',
)


CYCLEWAY_SURFACE_TAGS = (
    'cycleway:surface', 'cycleway:both:surface',
    'cycleway:left:surface', 'cycleway:right:surface',
)


def surface_tags(tags):
    # Keep the original values and ambiguous multi-value tags for source audits.
    keys = ('surface', *SIDEWALK_SURFACE_TAGS, *SIDEWALK_GEOMETRY_TAGS,
            *CYCLEWAY_SURFACE_TAGS, 'footway:surface')
    return {key: tags[key] for key in keys if key in tags}


def sidewalk_sides(tags, default):
    """Report which sides have an attached sidewalk, in OSM way direction."""
    attached = {'yes', 'both'}
    missing = {'no', 'none', 'separate'}
    whole_way = tags.get('sidewalk')
    both = tags.get('sidewalk:both')
    inferred_both = any(key in tags for key in (
        'sidewalk:surface', 'sidewalk:both:surface', 'sidewalk:width', 'sidewalk:both:width'))
    inferred_left = inferred_both or 'sidewalk:left:surface' in tags or 'sidewalk:left:width' in tags
    inferred_right = inferred_both or 'sidewalk:right:surface' in tags or 'sidewalk:right:width' in tags

    def side_is_attached(side, inferred):
        for value in (tags.get('sidewalk:' + side), both):
            if value in attached:
                return True
            if value in missing:
                return False
        if whole_way in ('left', 'right'):
            return whole_way == side
        if whole_way in attached:
            return True
        if whole_way in missing:
            return False
        return inferred or default

    return side_is_attached('left', inferred_left), side_is_attached('right', inferred_right)


def sidewalk_widths(tags, default_present, default_metres):
    """Use attached sidewalk widths in metres. Zero means no attached sidewalk."""
    both = tags.get('sidewalk:both:width', tags.get('sidewalk:width'))
    left, right = sidewalk_sides(tags, default_present)

    def width(side, present):
        if not present:
            return 0.0
        value = tags.get('sidewalk:' + side + ':width', both)
        if value is not None:
            try:
                metres = float(value.strip().removesuffix(' m'))
                if math.isfinite(metres) and metres > 0:
                    return metres
            except ValueError:
                pass
        return float(default_metres)

    return width('left', left), width('right', right)


def wearing_course(tags, highway=None):
    value = tags.get('surface')
    if highway == 'cycleway' and value in (None, 'paved'):
        cycle_values = {tags[key] for key in CYCLEWAY_SURFACE_TAGS if key in tags}
        if len(cycle_values) == 1:
            value = cycle_values.pop()
    finish = SURFACES.get(value, 0)
    return finish * 17


def sidewalk_course(tags):
    common = tags.get('sidewalk:both:surface', tags.get('sidewalk:surface'))
    left = SURFACES.get(tags.get('sidewalk:left:surface', common), 0)
    right = SURFACES.get(tags.get('sidewalk:right:surface', common), 0)
    return left + 16 * right
