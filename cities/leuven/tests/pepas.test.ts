import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import { chipSteam, draught } from '../../../web/src/game/chipSteam.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
function walk(from: { x: number; z: number }, to: { x: number; z: number }) {
  const p = { x: from.x, z: from.z };
  chipShop.walk(nav, p, to.x - p.x, to.z - p.z);
  return p;
}

it('opens the actual bevel from both street links and lets a visitor retrace the same steps', () => {
  for (const p of [chipShop.approach, chipShop.exit]) {
    expect(nav.positionOpen(p)).toBe(true);
    expect(chipShop.visit(p)?.inside).toBe(false);
    const inside = walk(p, chipShop.entry);
    expect(inside.x).toBeCloseTo(chipShop.entry.x, 6);
    expect(inside.z).toBeCloseTo(chipShop.entry.z, 6);
    expect(chipShop.visit(inside)?.inside).toBe(true);
    expect(nav.positionOpen(inside)).toBe(false);
    const back = walk(inside, p);
    expect(back.x).toBeCloseTo(p.x, 6);
    expect(back.z).toBeCloseTo(p.z, 6);
    expect(chipShop.visit(back)?.inside).toBe(false);
  }
});

it('stops at the glass, chairs and service case even in a long step', () => {
  expect(walk(shopPoint(0.88, -2), shopPoint(0.88, -8)).x).toBeCloseTo(shopPoint(0.88, -3.86).x, 0);
  expect(walk(shopPoint(0.88, -2), shopPoint(0.88, 2)).x).toBeLessThan(-2.6);
  for (const d of [-0.95, -2.39]) {
    expect(walk(shopPoint(0.88, d), shopPoint(3.1, d)).z).toBeGreaterThan(295.87);
  }
  expect(walk(shopPoint(0.88, -2), shopPoint(-4, -2)).z).toBeLessThan(298.06);
  expect(chipShop.visit(shopPoint(-2.3, -3))).toBeUndefined();
  expect(chipShop.visit(shopPoint(1.7, 1))).toBeUndefined();
});

it('aligns the open door, street pane and snack display with the walkable route', async () => {
  const bytes = readFileSync('cities/leuven/static/game/Pepas.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '');
  checkBlender(scene, {
    metres: [9.409, 10.884, 8.763],
    tolerance: 0.02,
    parts: Object.fromEntries(
      ['Front', 'Room', 'Ink', 'Neon', 'Light', 'Blade', 'Glass', 'Counter'].map((key) => ['Pepas_' + key, 1]),
    ),
  });
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = mat;
  });
  scene.position.set(-2.1875, 0, 297.25);
  scene.rotation.y = Math.PI / 2;
  scene.updateMatrixWorld(true);
  for (const u of [-0.48, 0, 0.48]) {
    const p = chipShop.point(u, 1.5);
    const ray = new Raycaster(
      new Vector3(p.x, 1.6, p.z),
      new Vector3(-Math.sin(pepas.yaw), 0, -Math.cos(pepas.yaw)),
      0,
      3.35,
    );
    expect(ray.intersectObject(scene)).toHaveLength(0);
  }
  for (const p of [shopPoint(1.8, 2), shopPoint(1.26, -3)]) {
    const ray = new Raycaster(new Vector3(p.x, 1.12, p.z), new Vector3(-1, 0, 0));
    expect(ray.intersectObject(scene)[0].object.name).toBe('Pepas_Glass');
  }
});

it('keeps the tray warm only indoors, stops on pause and honours reduced motion', () => {
  const steam = chipSteam();
  const tray = shopPoint(0.19, -4.269);
  const { mesh } = steam;
  expect(mesh.position.toArray()).toEqual([0.19, 1.076, -4.269]);
  expect(mesh.geometry.instanceCount).toBe(12);
  for (const p of [chipShop.approach, shopPoint(0.72, 0.62), chipShop.exit]) {
    steam.update(p.x, p.z, 1, false);
    expect(mesh.visible).toBe(false);
  }
  const clock = mesh.material.uniforms.time;
  expect(clock.value).toBe(0);
  steam.update(tray.x + 1, tray.z, 0.016, false);
  expect(mesh.visible).toBe(true);
  steam.update(tray.x + 1, tray.z, 0, false);
  expect(clock.value).toBe(0.016);
  steam.update(tray.x + 1, tray.z, 0.016, true);
  expect(mesh.visible).toBe(false);
  expect(clock.value).toBe(0.016);
  steam.dispose();
});

it('carries the highest wisps towards the doorway without crossing the till', () => {
  let peak = 0;
  for (let i = 0; i < 300; i++) {
    const still = draught(i / 30, 0, 0),
      storm = draught(i / 30, 1, 1);
    expect(storm).toBeGreaterThanOrEqual(still);
    expect(storm).toBeLessThan(0.21);
    peak = Math.max(peak, storm);
  }
  expect(peak).toBeGreaterThan(0.19);
  for (const fps of [30, 60, 120]) {
    const steam = chipSteam();
    for (let i = 0; i < fps; i++) steam.update(chipShop.entry.x, chipShop.entry.z, 1 / fps, false);
    expect(steam.mesh.material.uniforms.time.value).toBeCloseTo(1);
    steam.dispose();
  }
});

it('prepares just the steam on approach without drawing or scheduling work on each visit', async () => {
  const requests: Mesh[] = [];
  const steam = chipSteam(async (mesh) => {
    requests.push(mesh);
    throw new Error('warm-up unavailable');
  });
  const step = (p: { x: number; z: number }, reduced = false) => steam.update(p.x, p.z, 1 / 60, reduced);
  step(chipShop.point(0, 9));
  step(chipShop.point(2.5, 3));
  step(chipShop.approach, true);
  expect(requests).toHaveLength(0);
  step(chipShop.approach);
  step(chipShop.point(0, 9));
  await Promise.resolve();
  step(chipShop.approach);
  expect(steam.mesh.visible).toBe(false);
  expect(requests).toEqual([steam.mesh]);
  step(chipShop.entry);
  expect(steam.mesh.visible).toBe(true);
  step(chipShop.exit);
  expect(requests).toHaveLength(1);
  steam.dispose();
});
