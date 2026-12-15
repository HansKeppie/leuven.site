import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it, vi } from 'vitest';
import { clearPath } from '../../../shared/game.ts';
import { canalAngle, localQuay, quay, quaySeats } from '../../../shared/vaartkom.ts';
import { shopSites } from '../../../web/src/game/shopSites.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';

it('fits the glazed pairs, handles, upper windows, loading canopy and terrace into the harbour meshes', async () => {
  const data = Uint8Array.from(readFileSync(dir + 'Haven.glb'));
  const { scene } = await new GLTFLoader().parseAsync(data.buffer, '');
  const material = new MeshBasicMaterial({ side: DoubleSide });
  const hungaria = scene.getObjectByName('H_Hungaria') as Mesh;
  const vaes = scene.getObjectByName('H_Vaes') as Mesh;
  hungaria.material = vaes.material = material;
  const face = (mesh: Mesh, u: number, y: number) =>
    new Raycaster(new Vector3(u, y, -9), new Vector3(0, 0, -1)).intersectObject(mesh)[0].point.z;
  const height = (mesh: Mesh, u: number, y: number, d: number, dy: number) =>
    new Raycaster(new Vector3(u, y, d), new Vector3(0, dy, 0)).intersectObject(mesh)[0].point.y;
  // Sample the lower pane on either side of the centre stile and then
  // the two pull bars. No generic shop panel can sit in front of them.
  for (const u of [136.94, 137.96]) expect(face(hungaria, u, 0.64)).toBeCloseTo(-15.53, 3);
  for (const u of [137.368, 137.532]) expect(face(hungaria, u, 1.3)).toBeCloseTo(-15.326, 3);
  for (const u of [191.69, 192.58]) expect(face(vaes, u, 0.64)).toBeCloseTo(-16.145, 3);
  for (const u of [192.025, 192.171]) expect(face(vaes, u, 1.3)).toBeCloseTo(-15.935, 3);
  expect(face(vaes, 192.58, 0.02)).toBeCloseTo(-16.0105, 3);
  // A 96 cm clear leaf lies between 64 mm mullions.
  for (const u of [136.426, 137.45, 138.474]) expect(face(hungaria, u, 1.94)).toBeCloseTo(-15.45, 3);
  expect(face(hungaria, 137.62, 4.608)).toBeCloseTo(-15.544, 3);
  expect(height(hungaria, 141.81, 1, -12, 1)).toBeCloseTo(6.228, 3);
  for (const u of [133.09, 141.81]) expect(height(hungaria, u, 2, -14.77, -1)).toBeCloseTo(0.6355, 3);
  for (const y of [5.83, 8.87, 11.91]) expect(face(vaes, 174.94, y)).toBeCloseTo(-14.92, 3);
  expect(face(vaes, 174.94, 14.95)).toBeCloseTo(-15.095, 3);
  for (const y of [6.52, 9.598, 11.924, 14.25]) expect(face(vaes, 188.394, y)).toBeCloseTo(-16.287, 3);
  for (const u of [186.91, 190.41, 193.91]) {
    expect(height(vaes, u, 1, -5.7, -1)).toBeCloseTo(0.703, 3);
    expect(height(vaes, u + 0.23, 4, -5.61, -1)).toBeCloseTo(2.977, 3);
  }
  material.dispose();
});

it('keeps the promenade, door approaches and both street links open while blocking the furniture', () => {
  const nav = playableGrid();
  for (const p of [
    { x: 217.85, z: -869.33 },
    { x: 269.17, z: -861.96 },
  ])
    expect(nav.positionOpen(p)).toBe(true);
  for (let d = -13.7; d <= -11.2; d += 0.1) expect(clearPath(nav, quay(126.97, d), quay(146.65, d))).toBe(true);
  for (let d = -13.7; d <= -8; d += 0.1) expect(clearPath(nav, quay(176.98, d), quay(201.5, d))).toBe(true);
  for (const [u, lane, near] of [
    [137.45, -11.77, -14.6],
    [192.13, -9.83, -15.29],
  ])
    for (let i = -6; i <= 6; i++) {
      const x = u + i * 0.1;
      expect(clearPath(nav, quay(x, lane), quay(x, near))).toBe(true);
    }
  const seats = quaySeats()
    .map(({ x, z }) => localQuay(x, z))
    .filter(({ d }) => Math.abs(d + 14.77) < 0.001);
  expect(seats).toHaveLength(6);
  for (const u of [133.09, 141.81])
    for (const offset of [-1, 0, 1]) {
      expect(seats.some((seat) => Math.abs(seat.u - u - offset) < 0.001)).toBe(true);
      expect(nav.positionOpen(quay(u + offset, -14.77))).toBe(false);
    }
  for (const u of [186.91, 190.41, 193.91])
    for (const offset of [-0.764, 0, 0.764]) expect(nav.positionOpen(quay(u + offset, -5.466))).toBe(false);
});

it('reserves the glass at both fitted addresses and releases the old Florida survey point', async () => {
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    for (const [name, u, d, width] of [
      ['Madmum', 137.45, -15.556, 13.08],
      ['Florida Food Bar', 188.903, -16.17, 13.854],
    ] as const) {
      const sites = shops.filter(([shop, street]) => shop === name && street === 'Vaartkom');
      expect(sites).toHaveLength(1);
      const { x, z } = quay(u, d);
      expect(sites[0].slice(3)).toEqual([x, z, -canalAngle, width]);
      for (const dx of [-width / 2, 0, width / 2]) {
        const p = quay(u + dx, d);
        expect(hasDisplay(p.x, p.z)).toBe(true);
      }
    }
    const p = quay(208.67, -17.2);
    expect(hasDisplay(p.x, p.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
