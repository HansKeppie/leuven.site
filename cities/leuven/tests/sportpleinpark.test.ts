import { readFileSync } from 'node:fs';
import { Vector3, Raycaster, DoubleSide, type Mesh, type Material } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { expect, it } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import {
  bankHeight,
  clayCourts,
  courtGround,
  funbox,
  padelCourts,
  parkPoint,
  parkLocal,
  skate,
  skateEnds,
  skateparkFixtures,
} from '../../../shared/sportpleinpark.ts';
import { onArenaTrack } from '../../../shared/roelants.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const path = (a: number, b: number, x: number, z: number) => clearPath(nav, parkPoint(a, b), parkPoint(x, z));

it('keeps Sportpleinpad, the apron, the route around the grind rail and the athletics strip open', () => {
  for (const v of [-2.32, -1.42, -0.52]) expect(path(-50, v, 43, v), String(v)).toBe(true);
  for (const end of skateEnds) expect(nav.positionOpen(parkPoint(end.u, end.v))).toBe(false);
  expect(path(9, -1.42, 9, 7.88)).toBe(true);
  expect(path(9, funbox.v, 22.9, funbox.v)).toBe(true);
  expect(path(9, 6.17, 21, 6.17)).toBe(true);
  expect(path(18.9, 6.17, 18.9, 9.8)).toBe(true);
  expect(path(18.9, 9.8, 12.7, 9.8)).toBe(true);
  expect(path(15, 6.17, 15, 9.8)).toBe(false);
  expect(skateparkFixtures().some((p) => onArenaTrack(p.x, p.z))).toBe(false);
});

it('matches contact height along both axes of the skatepark funbox and stays at grade off the bank', () => {
  const height = (du: number, dv: number) => {
    const p = parkPoint(funbox.u + du, funbox.v + dv);
    return bankHeight(p.x, p.z);
  };
  expect(height(0, 0)).toBeCloseTo(0.42);
  for (const side of [-1, 1]) {
    expect(height(side * funbox.half, 0)).toBeCloseTo(0);
    expect(height(0, side * (funbox.depth + 0.01))).toBe(0);
    expect(height(side * (funbox.half + funbox.top) * 0.5, 0)).toBeCloseTo(0.21);
    expect(height(0, side * (funbox.depth + funbox.flat) * 0.5)).toBeCloseTo(0.21);
  }
  expect(bankHeight(0, 0)).toBe(0);
});

it('keeps court entrances open and stops at the nets, side panels and windscreens', () => {
  for (const [u, end] of [
    [-51.65, -41],
    [-17.9, -26],
    [23.775, -20],
    [2.25, -14],
    [3.4, -14],
  ]) {
    expect(path(u, -2, u, end), String(u)).toBe(true);
  }
  for (const q of [...clayCourts, ...padelCourts]) {
    const p = parkPoint(q.u, q.v);
    expect(parkLocal(p.x, p.z).u).toBeCloseTo(q.u);
    expect(courtGround(p.x, p.z)).toBe(true);
    expect(nav.positionOpen(p)).toBe(false);
  }
  expect(path(-47, -9, -47, -13)).toBe(false);
  expect(path(0, -7, 0, -12)).toBe(false);
  expect(path(11, -15, 14, -15)).toBe(false);
  expect(path(14, -18, 14, -6)).toBe(true);
  expect(path(-10, -5, 25, -5)).toBe(false);
});

it.runIf(tilesCity() === 'leuven')(
  'holds wheel contacts within two centimetres of the built ramp across the grade',
  async () => {
    const floor = readStreetGround(tilesDir());
    const grade = terrainMesh();
    const { scene } = await new GLTFLoader().parseAsync(
      Uint8Array.from(readFileSync('cities/leuven/static/game/Sportpleinpark.glb')).buffer,
      '',
    );
    const ramp = scene.getObjectByName('Funbox') as Mesh;
    const centre = parkPoint(funbox.u, funbox.v);
    (ramp.material as Material).side = DoubleSide;
    ramp.position.set(centre.x, floor(centre.x, centre.z) - funbox.height, centre.z);
    ramp.rotation.y = skate.yaw;
    ramp.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
    for (let i = -15; i <= 15; i++)
      for (let j = -11; j <= 11; j++) {
        const p = parkPoint(
          funbox.u + Math.sign(i) * Math.min(2.917, Math.abs(i) * 0.2),
          funbox.v + Math.sign(j) * Math.min(2.017, Math.abs(j) * 0.2),
        );
        ray.ray.origin.set(p.x, 40, p.z);
        const y = ray.intersectObject(ramp)[0].point.y;
        const surface = grade(p.x, p.z)! + bankHeight(p.x, p.z);
        expect(floor(p.x, p.z)).toBeCloseTo(surface, 5);
        expect(Math.abs(y - surface), JSON.stringify(p)).toBeLessThan(0.02);
      }
  },
);
