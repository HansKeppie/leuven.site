import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Box3, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { audience, besideGuitar as at, guitarist, easel } from '../../../shared/groteMarkt.ts';
import { guitarLevel } from '../../../web/src/game/streetGuitar.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps walkers out of the guitar and easel and leaves a complete loop around them', () => {
  const nav = playableGrid();
  for (const p of [guitarist, easel, at(0.32, 0.54), at(0.49, 0.3), at(-0.23, 0.29), at(-1.22, 0.24)])
    expect(nav.positionOpen(p), JSON.stringify(p)).toBe(false);
  for (const aspect of [0.35, 390 / 844, 1, 1.6, 2.4]) {
    const view = audience(aspect);
    expect(nav.positionOpen(view)).toBe(true);
    expect(clearPath(nav, view, at(-0.425, 1.38))).toBe(true);
  }
  const route = [at(-2.2, -1), at(1.33, -1), at(1.33, 1.56), at(-2.2, 1.56)];
  for (const [i, p] of route.entries()) expect(clearPath(nav, p, route[(i + 1) % route.length])).toBe(true);
});

it('rests on a low stool, with fingertips on the G, B and high E strings of an open D', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Straatmuzikant.glb')).buffer,
    '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  scene.updateMatrixWorld(true);
  const bounds = (name: string) => new Box3().setFromObject(scene.getObjectByName(name)!);
  const seat = bounds('Kruk'),
    suit = bounds('BlauwPak'),
    face = bounds('Portret'),
    board = bounds('Schildersezel');
  expect(seat.max.y).toBeCloseTo(0.449, 3);
  expect(Math.abs(seat.min.y)).toBeLessThan(0.01);
  expect(Math.abs(suit.min.y)).toBeLessThan(0.01);
  expect(Math.abs(board.min.y)).toBeLessThan(0.014);
  expect(face.max.y).toBeGreaterThan(1.34);
  expect(board.max.x - 0.96).toBeLessThan(bounds('Gitaar').min.x - 0.05);
  const fret = (n: number) => -0.139 + 0.65 * 2 ** (-n / 12);
  for (const [f, x, y] of [
    [2, 0.46, -0.004],
    [3, 0.422, -0.012],
    [2, 0.445, -0.02],
  ]) {
    expect(x).toBeGreaterThan(fret(f));
    expect(x).toBeLessThan(fret(f - 1));
    const c = Math.cos(0.235),
      s = Math.sin(0.235);
    const ray = new Raycaster(new Vector3(-0.125 + x * c - y * s, 0.774 + x * s + y * c, 0.6), new Vector3(0, 0, -1));
    const hit = ray.intersectObject(scene.getObjectByName('OpenD')!);
    expect(hit.length).toBeGreaterThan(1);
    // The thumb lies on the back of the fingerboard. Only the pad touches the string.
    expect(Math.min(...hit.map((h) => Math.abs(h.point.z - 0.335)))).toBeLessThan(0.002);
  }
});

it('attenuates the guitar across the square, behind walls and beyond earshot', () => {
  expect(guitarLevel(2, false)).toBe(1);
  let previous = 1;
  for (let d = 4; d <= 23; d += 0.25) {
    const level = guitarLevel(d, false);
    expect(level).toBeLessThanOrEqual(previous);
    expect(guitarLevel(d, true)).toBeLessThanOrEqual(level * 0.1);
    previous = level;
  }
  expect(guitarLevel(23, false)).toBe(0);
  expect(guitarLevel(31, false)).toBe(0);
});
