"""Dimensions shared by the road mesh and the walking surface."""

LANE_WIDTH = (3.7, 3.6, 3.5, 3.4, 3.2, 3.0, 2.8, 3.0, 2.0, 2.4)
DEFAULT_LANES = (2, 2, 2, 2, 2, 2, 1, 2, 1, 1)


def road_width(road_class, link, lanes, oneway, service, highway):
    one = oneway in ('yes', '1', '-1')
    default = DEFAULT_LANES[road_class]
    if link:
        default = 1
    elif one and road_class > 3:
        default = max(1, default - 1)
    try:
        count = max(1, min(6, int(float(lanes.split(';')[0]))))
    except (AttributeError, ValueError, OverflowError):
        count = default

    width = count * LANE_WIDTH[road_class]
    if road_class == 5:
        width = max(width, 4.8 if one else 6.4) + (1.8 if one else 1.4)
    if road_class in (2, 3, 4) and not link:
        width += 1.4
    if road_class <= 1:
        width += 2.0
    if road_class == 6:
        width = 3.0 if service in ('driveway', 'parking_aisle', 'alley', 'drive-through') else 4.2
    if road_class == 7:
        width = 5.0
    if road_class == 8:
        width = 2.4 if highway == 'cycleway' else 1.8
    return width, count, one


def sidewalk_extra(road_class, link):
    if not link and 2 <= road_class <= 5:
        return 2.6 if road_class == 5 else 3.6
    return 0
