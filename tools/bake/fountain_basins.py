"""Use the mapped water outline for the raised basin and its walking edge."""
import shapely


def fountain_basins(config, water):
    settings = config.get('fountainBasins', [])
    if not settings:
        return []
    small_water = [p for geom, *_ in water for p in shapely.get_parts(geom) if 0 < p.area < 25]
    basins = []
    for spec in settings:
        point = shapely.Point(spec['x'], spec['north'])
        outlines = [p for p in small_water if p.covers(point)]
        if outlines:
            basins.append((min(outlines, key=lambda p: p.area), spec))
    return basins
