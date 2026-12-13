"""Regression fixtures for the optional map-only survey fit."""
import importlib.util
from pathlib import Path
import unittest

import numpy as np
from shapely.geometry import Polygon, box

source = Path(__file__).parents[1] / 'bake' / 'roofs.py'
spec = importlib.util.spec_from_file_location('surveyed_roofs', source)
roofs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(roofs)


class MapRoofProfiles(unittest.TestCase):
    def setUp(self):
        self.foot = box(-8, -6, 8, 6)
        self.old = roofs.surface, roofs.smoothed
        grid = np.zeros((1600, 1600), dtype='f4')
        x = np.arange(-12, 12) + .5
        grid[790:810, 788:812] = 15 - .65*np.abs(x-1)
        roofs.surface = roofs.smoothed = grid
        verts, _, _, self.count = roofs.mesh(self.foot, 0, '')
        self.verts = verts.copy()
        self.border = (len(verts)-self.count)//2
        # A street/party-wall sample produces isolated, alternating eave excursions.
        self.verts[:self.border, 2] += np.resize([2., -2., 1.5], self.border)
        self.verts[self.count:self.count+self.border, 2] = self.verts[:self.border, 2]

    def tearDown(self):
        roofs.surface, roofs.smoothed = self.old

    def test_corrects_unsupported_folds_and_keeps_wall_tops_joined(self):
        delta = roofs.map_offsets(self.foot, 0, '', self.verts, self.count)
        self.assertIsNotNone(delta)
        self.assertEqual(delta.dtype, np.int8)
        border = self.verts[:self.border]
        true = 15-.65*np.abs(border[:,0]-1)
        old = np.abs(border[:,2]-true).mean()
        new = np.abs(border[:,2]+delta[:self.border]/16-true).mean()
        self.assertLess(new, old*.22)
        np.testing.assert_array_equal(delta[:self.border], delta[self.count:self.count+self.border])
        self.assertTrue(np.all(delta[self.count+self.border:] == 0))

    def test_respects_supported_roof_features(self):
        extra_fold = np.resize([1.5, -1.5, 1.], self.border)
        self.verts[:self.border, 2] += extra_fold
        self.verts[self.count:self.count+self.border, 2] += extra_fold
        interior = self.border + 6
        px, north = self.verts[interior, :2]
        row, col = int(800-north), int(800+px)
        rows, cols = np.mgrid[row-1:row+2, col-1:col+2]
        distances = (cols+.5-800-px)**2 + (800-rows-.5-north)**2
        closest = np.argsort(distances.ravel())[:2]
        roofs.surface[rows.ravel()[closest], cols.ravel()[closest]] += 2.2
        self.verts[interior, 2] += 2.2
        delta = roofs.map_offsets(self.foot, 0, '', self.verts, self.count)
        self.assertIsNotNone(delta)
        self.assertEqual(delta[interior], 0)

    def test_leaves_gallery_and_landmark_surfaces_untouched(self):
        gallery = Polygon(self.foot.exterior.coords, [box(-2,-2,2,2).exterior.coords])
        self.assertIsNone(roofs.map_offsets(gallery, 0, '', self.verts, self.count))
        self.assertIsNone(roofs.map_offsets(self.foot, 0, 'Stadhuis', self.verts, self.count))


if __name__ == '__main__':
    unittest.main()
