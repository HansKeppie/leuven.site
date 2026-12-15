import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import {
  Box3,
  DoubleSide,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { audience, besideGuitar as at, guitarist } from '../../../shared/groteMarkt.ts';
import { clearPath } from '../../../shared/game.ts';
import { COIN_RELEASE, coinInHand } from '../../../web/src/game/coinPose.ts';
import { coinFlight, guitarCase } from '../../../web/src/game/guitarCase.ts';
import * as models from '../../../web/src/game/pedestrian.ts';
import { playableGrid } from './playableGrid.ts';

function bakedCase() {
  return new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/GitaarKoffer.glb')).buffer,
    '',
  );
}

it('keeps walkers out of the open lid, permits a close look over the lip and frames the full case', async () => {
  const nav = playableGrid();
  for (const p of [at(-0.4, 0.71), at(-0.1, 0.96), at(0.39, 0.96)]) expect(nav.positionOpen(p)).toBe(false);
  const close = at(-0.06, 1.295);
  expect(clearPath(nav, audience(1.6), close)).toBe(true);
  const pastRim = at(-0.15, 1.36);
  expect(clearPath(nav, close, pastRim)).toBe(true);
  expect(clearPath(nav, pastRim, at(-1.54, 1.37))).toBe(true);
  const { scene } = await bakedCase();
  const body = scene.getObjectByName('Koffer') as Mesh;
  const bounds = new Box3().setFromObject(body);
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(1.12, 2);
  expect(bounds.max.y).toBeGreaterThan(0.49);
  const origin = at(-0.08, 0.96);
  body.position.set(origin.x, 0, origin.z);
  body.rotation.y = guitarist.yaw;
  body.updateMatrixWorld(true);
  const verts = body.geometry.getAttribute('position');
  for (const aspect of [0.35, 390 / 844, 0.55, 0.7, 1, 1.6, 2.4]) {
    const camera = new PerspectiveCamera(68, aspect, 0.06, 2300);
    const view = audience(aspect);
    camera.position.set(view.x, 1.66, view.z);
    camera.rotation.set(view.pitch, view.yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    const p = new Vector3();
    let edge = 0;
    for (let i = 0; i < verts.count; i++) {
      p.fromBufferAttribute(verts, i).applyMatrix4(body.matrixWorld).project(camera);
      edge = Math.max(edge, Math.abs(p.x), Math.abs(p.y));
    }
    expect(edge).toBeLessThan(1);
  }
});

it('spins along a parabola after release and decays through two bounces at high and low frame rates', () => {
  const coin = new Mesh(),
    start = new Vector3(1.3, 1.36, 1.7),
    rest = new Vector3(-0.2, 0.05, 0);
  for (const fps of [120, 12, 8]) {
    const step = coinFlight(start, rest),
      hits = [];
    for (let frame = 0; frame <= 2 * fps; frame++) {
      const t = frame / fps;
      const hit = step(t, coin);
      if (hit) hits.push(hit);
      if (t < 0.7) {
        expect(coin.position.y).toBeCloseTo(start.y + 2.45 * t - 4.905 * t * t, 6);
        if (t > 0.42) expect(coin.rotation.x).toBeGreaterThan(Math.PI * 2);
      }
      const clearance = coin.position.y - 0.023 * Math.abs(Math.sin(coin.rotation.x));
      expect(clearance).toBeGreaterThanOrEqual(0.046);
    }
    expect(hits).toEqual([1, 0.4, 0.14]);
    expect(coin.position.distanceTo(rest)).toBeLessThan(1e-6);
    expect(Math.cos(coin.rotation.x)).toBeCloseTo(1);
  }
});

it('tracks the hand, settles on the felt, bounds repeat tips and clears a cancelled wind-up', async () => {
  const file = await bakedCase();
  const mock = vi.spyOn(models, 'modelFile').mockResolvedValue(file);
  const scene = new Scene(),
    tips = guitarCase(scene, () => 28);
  try {
    tips.update(false, 0);
    expect(mock).not.toHaveBeenCalled();
    tips.update(true, 0);
    await Promise.resolve();
    tips.update(true, 0);
    expect(tips.ready).toBe(true);
    const coin = scene.getObjectByName('Thrown coin') as Mesh;
    const batch = scene.getObjectByName('Earlier tips') as InstancedMesh;
    const body = scene.getObjectByName('Guitar case') as Mesh;
    body.material = new MeshBasicMaterial({ side: DoubleSide });
    scene.updateMatrixWorld(true);
    const p = audience(1.6);
    const hand = (t: number) => coinInHand(t, p.x, 28, p.z, p.yaw);
    tips.updateCoin(0.3, hand(0.3));
    expect(coin.position.distanceTo(hand(0.3))).toBeLessThan(1e-6);
    tips.updateCoin(undefined, undefined);
    expect(coin.visible).toBe(false);
    for (let i = 0; i < 15; i++) {
      const release = hand(COIN_RELEASE);
      tips.updateCoin(COIN_RELEASE, release);
      expect(coin.position.distanceTo(release)).toBeLessThan(1e-6);
      tips.updateCoin(COIN_RELEASE + 0.14, undefined);
      expect(coin.position.y).toBeGreaterThan(release.y);
      // A teleport or a skipped end frame still leaves the coin resting on the case.
      if (i !== 0) tips.updateCoin(1.95, undefined);
      tips.updateCoin(undefined, undefined);
      expect(coin.visible).toBe(true);
      const ray = new Raycaster(coin.position, new Vector3(0, -1, 0));
      expect(ray.intersectObject(body)[0]?.distance).toBeCloseTo(0.004, 4);
      expect(batch.count).toBe(Math.min(i, 8));
    }
    tips.update(false, 1);
    expect(coin.visible).toBe(false);
    expect(body.visible).toBe(false);
  } finally {
    tips.dispose();
    mock.mockRestore();
  }
  expect(scene.children.length).toBe(0);
});
