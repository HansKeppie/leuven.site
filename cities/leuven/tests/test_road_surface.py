"""Regression fixtures for OSM sidewalk precedence and surface packing."""
import importlib.util
from pathlib import Path
import unittest

source = Path(__file__).parents[3] / 'tools' / 'bake' / 'road_surface.py'
spec = importlib.util.spec_from_file_location('road_surface', source)
surfaces = importlib.util.module_from_spec(spec)
spec.loader.exec_module(surfaces)


class RoadSurface(unittest.TestCase):
    def test_explicit_side_overrides_both_and_whole_way_tags(self):
        tags = {'sidewalk': 'no', 'sidewalk:both': 'yes',
                'sidewalk:right': 'separate', 'sidewalk:both:width': '2.1 m',
                'sidewalk:left:width': '2.6'}
        self.assertEqual(surfaces.sidewalk_widths(tags, False, 1.8), (2.6, 0.0))

    def test_one_sided_road_and_invalid_width(self):
        tags = {'sidewalk': 'right', 'sidewalk:width': 'NaN'}
        self.assertEqual(surfaces.sidewalk_widths(tags, True, 1.8), (0.0, 1.8))

    def test_surface_confirms_a_side_where_no_sidewalk_was_inferred(self):
        tags = {'sidewalk:left:surface': 'concrete', 'surface': 'asphalt'}
        self.assertEqual(surfaces.sidewalk_widths(tags, False, 1.4), (1.4, 0.0))
        self.assertEqual(surfaces.wearing_course(tags), 0x11)
        self.assertEqual(surfaces.sidewalk_course(tags), 0x04)

    def test_surface_on_the_right_does_not_override_the_left(self):
        tags = {'sidewalk:surface': 'concrete', 'sidewalk:both:surface': 'paving_stones',
                'sidewalk:right:surface': 'asphalt', 'surface': 'concrete_plates;grass_paver'}
        self.assertEqual(surfaces.surface_tags(tags), tags)
        self.assertEqual(surfaces.wearing_course(tags), 0)
        self.assertEqual(surfaces.sidewalk_course(tags), 0x12)

    def test_cycleway_surface_describes_only_the_cycle_feature(self):
        tags = {'surface': 'paved', 'cycleway:surface': 'asphalt', 'cycleway:left:surface': 'asphalt'}
        self.assertEqual(surfaces.surface_tags(tags), tags)
        self.assertEqual(surfaces.wearing_course(tags, 'cycleway'), 0x11)
        self.assertEqual(surfaces.wearing_course(tags, 'primary'), 0)
        tags['surface'] = 'sett'
        self.assertEqual(surfaces.wearing_course(tags, 'cycleway'), 0x33)
        tags.pop('surface')
        tags['cycleway:right:surface'] = 'concrete'
        self.assertEqual(surfaces.wearing_course(tags, 'cycleway'), 0)
