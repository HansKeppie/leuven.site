import { readFileSync } from 'node:fs';
import { Mesh, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { clearPath } from '../../../shared/game.ts';
import { college, storefrontPoint as point, type StreetDetails } from '../../../shared/streetDetails.ts';
import { collegeFront } from '../../../web/src/game/leuvenLandmarks.ts';
import { playableGrid } from './playableGrid.ts';

const fixtures: StreetDetails = JSON.parse(readFileSync('cities/leuven/static/game/street-details.json', 'utf8'));
const cafe = fixtures.centralStorefronts!.find((s) => s.id === 'manger')!;
const nav = playableGrid();
it('leaves a continuous passage behind the terrace and out to both side streets', () => {
  const path = [
    point(cafe, 7.08, 1.67),
    point(cafe, -7.5, 1.67),
    { x: -131, z: 249.4 },
    { x: -122.7, z: 257.4 },
    { x: -118, z: 262.6 },
    { x: -108, z: 271 },
    { x: -96, z: 270 },
    { x: -97, z: 276 },
    { x: -86, z: 280 },
    { x: -82, z: 282 },
  ];
  for (let i = 1; i < path.length; i++) expect(clearPath(nav, path[i - 1], path[i])).toBe(true);
});

it('keeps walkers outside the door, grilles and stone base on the slope', () => {
  for (let x = -23; x <= 23; x++) {
    expect(nav.positionOpen(point(college, x, Math.abs(x) < 6 ? 0.79 : 0.46))).toBe(false);
    expect(nav.positionOpen(point(college, x, 1.62))).toBe(true);
  }
});

it.runIf(tilesCity() === 'leuven')('covers the mapped ridge and eaves and meets the paving at both ends', () => {
  const height = readStreetGround(tilesDir());
  const foot = point(college, 0, 0.55);
  const y = height(foot.x, foot.z);
  const mesh = new Mesh(collegeFront(college.width));
  const hit = (x: number, d: number) =>
    new Raycaster(new Vector3(x, 35, d), new Vector3(0, -1, 0)).intersectObject(mesh)[0].point.y + y;
  for (const x of [-23.74, -11, 0, 11, 23.38]) {
    expect(hit(x, 0)).toBeGreaterThan(44.1875);
    expect(hit(x, -6.37)).toBeGreaterThan(50.125);
    expect(hit(x, -6.37)).toBeLessThan(51);
    const p = point(college, x, 0.55);
    const ground = height(p.x, p.z) - y;
    const ray = new Raycaster(new Vector3(x, ground, 1), new Vector3(0, 0, -1), 0, 0.8);
    expect(ray.intersectObject(mesh).length).toBeGreaterThan(0);
  }
});
