import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { craquele, frontPoint } from '../../../shared/fittedFronts.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const dir = 'cities/leuven/static/game/';
const side = (u: number, d: number) => frontPoint(craquele, u, d);
const front = (u: number, d: number) => frontPoint(craquele.end, u, d);

it('turns the three signed lights and number 2 towards the junction, keeping the tall workshop on Vissersstraat', async () => {
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(readFileSync(dir + 'Craquele.glb')).buffer, '');
  checkBlender(scene, {
    metres: [28.279, 12.73, 8.976],
    tolerance: 0.02,
    parts: Object.fromEntries(
      [
        'Arcade',
        'Limestone',
        'Frames',
        'Glass',
        'Tile',
        'Signs',
        'Board',
        'Pottery',
        'Screen',
        'Shutters',
        'Workshop',
      ].map((part) => ['Craquele_' + part, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  scene.rotation.y = craquele.yaw;
  scene.position.set(craquele.x, 0, craquele.z);
  scene.updateMatrixWorld(true);
  function ray(site: typeof craquele.end, u: number, y: number) {
    const p = frontPoint(site, u, 3);
    return new Raycaster(new Vector3(p.x, y, p.z), new Vector3(-Math.sin(site.yaw), 0, -Math.cos(site.yaw)))
      .intersectObject(scene)
      .map((h) => h.object.name.slice('Craquele_'.length));
  }
  for (const u of [-2.09, 0, 2.09]) {
    expect(ray(craquele.end, u, 2.826)[0]).toBe('Signs');
    expect(ray(craquele.end, u, 1.754).slice(0, 2)).toEqual(['Screen', 'Pottery']);
    expect(ray(craquele.end, u, 5.208)[0]).toBe('Glass');
  }
  expect(ray(craquele.end, -1.02, 1.07)[0]).toBe('Signs');
  expect(ray(craquele.end, craquele.board, 0.61)[0]).toBe('Board');
  expect(ray(craquele.end, 0.53, 1.124)[0]).toBe('Frames');
  expect(ray(craquele.end, 0.203, 0.74)[0]).toBe('Screen');
  for (const u of [-2.09, 2.09]) expect(ray(craquele.end, u, 0.74)[0]).toBe('Limestone');
  for (const u of [-4.06, -0.93, 2.2]) {
    expect(ray(craquele, u, 1.478).slice(0, 2)).toEqual(['Screen', 'Workshop']);
    expect(ray(craquele, u, 4.319)[0]).toBe('Glass');
    expect(ray(craquele, u + 0.267, 7.043)[0]).toBe('Glass');
  }
  for (const u of [-16.335, -12.365, -8.395]) expect(ray(craquele, u, 1.472)[0]).toBe('Shutters');
  mat.dispose();
});

it('keeps the path around the board and up to the central door open on both streets', () => {
  const nav = playableGrid();
  for (let d = 1.55; d <= 5.2; d += 0.05) {
    expect(clearPath(nav, side(-19.96, d), side(4.436, d)), String(d)).toBe(true);
    expect(clearPath(nav, front(-4.09, d), front(4.52, d)), String(d)).toBe(true);
  }
  expect(clearPath(nav, side(3.43, 3.84), front(-6, 4.2))).toBe(true);
  expect(clearPath(nav, front(0, 6.42), front(7.68, 3.77))).toBe(true);
  for (let u = -0.44; u <= 0.44; u += 0.05) expect(clearPath(nav, front(u, 4.59), front(u, 1.18))).toBe(true);
  for (const u of [-0.26, 0, 0.26]) expect(nav.positionOpen(front(craquele.board + u, 0.856))).toBe(false);
  for (let u = -3.37; u <= 3.37; u += 0.09) expect(nav.positionOpen(front(u, 0.146))).toBe(false);
  for (let u = -6.1; u <= 4.36; u += 0.09) expect(nav.positionOpen(side(u, 0.146))).toBe(false);
});

it('retains the original placement once and reserves both elevations up to the garage wall', async () => {
  const { shopSites } = await import('../../../web/src/game/shopSites.ts');
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.stubGlobal('fetch', async () => new Response(readFileSync(dir + 'windows.json', 'utf8')));
  try {
    const { shops, hasDisplay } = await shopSites(new AbortController().signal);
    expect(shops.filter(([, street]) => street === 'Vissersstraat').map(([name]) => name)).toEqual(['Craquelé']);
    for (let u = -20.15; u < 4.4; u += 0.245) {
      const p = side(u, 0.12);
      expect(hasDisplay(p.x, p.z), String(u)).toBe(true);
    }
    for (let u = -3.43; u <= 3.43; u += 0.147) {
      const p = front(u, 0.12);
      expect(hasDisplay(p.x, p.z)).toBe(true);
    }
    const next = front(3.442, -3.76);
    expect(hasDisplay(next.x, next.z)).toBe(false);
  } finally {
    vi.unstubAllGlobals();
  }
});
