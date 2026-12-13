"""Use the same inland water outlines for display and walking clearance."""
from shapely import STRtree


def inland_water(osm_water, survey=()):
    water = [(g, name) for g, kind, name, *_ in osm_water
             if g.area > 200 and kind != 'wastewater']
    if not survey:
        return water
    banks = STRtree(survey)
    water = [(g, name) for g, name in water
             if not len(banks.query(g.representative_point(), predicate='intersects'))]
    return water + [(g, '') for g in survey]
