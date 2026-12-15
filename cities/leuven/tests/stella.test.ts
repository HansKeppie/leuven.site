import { readFileSync } from 'node:fs';
import { DoubleSide, InstancedMesh, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import {
  breweryArrival,
  galleryEnd,
  inBrewery,
  localBrewery,
  stella,
  visitorAccess,
  visitorCamera,
  visitorPoint as point,
  visitorWalk,
} from '../../../shared/stella.ts';
import { brewTour, maltParts, maltRig, maltFrame, maltDuration } from '../../../web/src/game/brewing.ts';
import { kettleFrame, kettleParts, kettleRig, boilDuration, kettleDuration } from '../../../web/src/game/kettle.ts';
import { tankParts, tankRig, tankFrame, tankDuration, timeLapse } from '../../../web/src/game/breweryTank.ts';
import { bottleParts, bottleRig, bottleFrame, bottleDuration } from '../../../web/src/game/bottling.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();

it('fits two visits to the brewery inside the street block, without changing street navigation', () => {
  const p = { ...breweryArrival };
  expect(nav.positionOpen(p)).toBe(true);
  expect(nav.positionOpen(point(0, 3.8))).toBe(false);
  for (let visit = 0; visit < 2; visit++) {
    for (const depth of [3.8, galleryEnd - 1, 3.8, -4.58]) {
      const q = point(0, depth);
      visitorWalk(nav, p, q.x - p.x, q.z - p.z);
      expect(localBrewery(p).depth).toBeCloseTo(depth);
      expect(inBrewery(p)).toBe(depth > 0);
    }
    expect(nav.positionOpen(p)).toBe(true);
  }
  for (const u of [-2, 2]) {
    const p = point(u, -4.58),
      q = point(u, 3.8);
    visitorWalk(nav, p, q.x - p.x, q.z - p.z);
    expect(localBrewery(p).depth).toBeLessThan(0);
  }
});
it('keeps walkers inside the gallery and the camera out of the hall', () => {
  for (const [u, d] of [
    [2.3, 4],
    [-3, 4],
    [1.8, 7.3],
    [-2.4, 11],
    [2.29, 13],
    [0, galleryEnd],
  ]) {
    expect(visitorAccess(u, d)).toBe(false);
    expect(visitorCamera(point(0, d))?.open({ ...point(u, d), y: stella.y + 1.65 })).toBe(false);
  }
});
it('keeps the sightline through the Blender entrance and gallery clear in both directions', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Stella.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [33.74, 19.2595, 51.108],
    tolerance: 0.02,
    parts: {
      Silo: 1,
      Bezoekers: 1,
      Onthaal: 1,
      Bezoekersgang: 1,
      Brouwzaal: 1,
      Kijkglas: 1,
      Moutzaal: 1,
      Tijdsprong: 1,
      Lagertanks: 1,
      Bottelarij: 1,
    },
  });
  // The GLB contains the source rotor at its pivot. The game places
  // copies behind the gallery glass on the four kettle covers.
  const parts = new Map(
    [...maltParts, ...kettleParts, ...tankParts, ...bottleParts].map((name) => {
      const mesh = scene.getObjectByName(name) as Mesh;
      expect(mesh).toBeInstanceOf(Mesh);
      mesh.removeFromParent();
      return [name, mesh.geometry];
    }),
  );
  const bottle = bottleRig(parts, scene, new MeshBasicMaterial());
  bottle.render(12);
  const tank = tankRig(parts, scene, new MeshBasicMaterial());
  tank.render(8.81);
  const kettle = kettleRig(parts, scene, new MeshBasicMaterial());
  kettle.render(3.41);
  const malt = maltRig(parts, scene, new MeshBasicMaterial());
  const kernels = scene.getObjectByName('Korrel') as InstancedMesh;
  for (let i = 0; i < 118; i++) {
    malt.render(i / 10);
    expect(kernels.count).toBeLessThanOrEqual(kernels.instanceMatrix.count);
    expect(kernels.instanceMatrix.array.every(Number.isFinite)).toBe(true);
  }
  const rotor = scene.getObjectByName('Kijkglas')!;
  rotor.position.set(-5.71 + 1.411, 1.484, -15.72);
  rotor.rotation.z = 1.088;
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material.side = DoubleSide;
  });
  for (const x of [-0.68, 0, 0.68])
    for (const y of [0.22, 1.66, 2.1]) {
      const ray = new Raycaster(new Vector3(x, y, 2.45), new Vector3(0, 0, -1), 0, galleryEnd + 1.8);
      ray.camera = new PerspectiveCamera();
      expect(ray.intersectObject(scene).map((hit) => hit.object.name)).toEqual([]);
      ray.set(new Vector3(x, y, -galleryEnd + 0.65), new Vector3(0, 0, 1));
      expect(ray.intersectObject(scene).map((hit) => hit.object.name)).toEqual([]);
    }
});

it('follows a single batch through the first window at several frame rates', () => {
  for (const fps of [15, 30, 60]) {
    const stages = new Map<string, Set<string>>();
    let previousWort = 0,
      previousGrain = 0;
    for (let i = 0; i < fps * maltDuration; i++) {
      const frame = maltFrame(i / fps);
      if (!stages.has(frame.sound)) stages.set(frame.sound, new Set());
      stages.get(frame.sound)!.add(frame.caption);
      if (frame.wort) expect(frame.grain).toBeGreaterThan(0);
      expect(frame.wort).toBeGreaterThanOrEqual(previousWort);
      expect(frame.grain).toBeGreaterThanOrEqual(previousGrain);
      previousWort = frame.wort;
      previousGrain = frame.grain;
    }
    expect([...stages.keys()]).toEqual(['roll', 'pour', 'sieve']);
    expect([...stages.values()].map((s) => s.size)).toEqual([1, 1, 2]);
    expect(maltFrame(maltDuration)).toMatchObject({ fall: 0, water: 0, mix: 0, drain: 0, grain: 1, wort: 1 });
  }
});
it('waits for a visitor to look through the window and resets outdoors', () => {
  let t = 0;
  const tour = brewTour(
    {
      render(time) {
        t = time;
        return maltFrame(time);
      },
      dispose() {},
    },
    { render: kettleFrame, dispose() {} },
    { render: tankFrame, dispose() {} },
    { render: bottleFrame, dispose() {} },
  );
  const spot = { u: 0, depth: 10.91 };
  tour.visit(1, { u: 0, depth: 7.8 }, stella.yaw);
  tour.visit(1, spot, stella.yaw);
  expect(t).toBe(0);
  tour.visit(1, spot, 0);
  expect(t).toBe(1);
  tour.visit(5, spot, Math.PI);
  expect(t).toBe(1);
  tour.visit(14, spot, 0);
  expect(t).toBe(maltDuration);
  tour.visit(1, undefined, 0);
  expect(t).toBe(0);
  tour.dispose();
});
it('holds one amber trail between the two brewhouse windows and resumes on arrival', () => {
  for (const fps of [15, 30, 60]) {
    let k = 0,
      emptied = 0;
    const tour = brewTour(
      {
        render(time, volume = 0) {
          emptied = volume;
          return maltFrame(time);
        },
        dispose() {},
      },
      {
        render(time) {
          k = time;
          return kettleFrame(time);
        },
        dispose() {},
      },
      { render: tankFrame, dispose() {} },
      { render: bottleFrame, dispose() {} },
    );
    const windowAt = (depth: number) => ({ u: 0, depth });
    const step = (depth: number) => tour.visit(1 / fps, windowAt(depth), 0);
    for (let i = 0; i < fps * 2; i++) step(15.72);
    expect(k).toBe(0);
    for (let i = 0; i < fps * 12; i++) step(10.77);
    const captions = new Set<string>();
    for (let i = 0; i < fps * 12; i++) {
      const label = step(15.72)!;
      captions.add(label);
      expect(emptied).toBeCloseTo(kettleFrame(k).arrival, 3);
      if (label.includes('Steam rises')) expect(kettleFrame(k).heat).toBeGreaterThan(0.9);
    }
    expect(k).toBe(boilDuration);
    expect(captions.size).toBe(4);
    for (let i = 0; i < fps * 11; i++) step(18.9);
    expect(k).toBe(kettleDuration);
    expect(kettleFrame(k)).toMatchObject({ heat: 0, hops: 0, flow: 1 });
    tour.visit(1, undefined, 0);
    expect(k).toBe(0);
    expect(emptied).toBe(0);
    tour.dispose();
  }
});
it('makes the illustrated time lapse opt-in and holds the same frame through pause and replay', () => {
  for (const fps of [15, 30, 60]) {
    let t = 0;
    const show = timeLapse({
      render(time) {
        t = time;
        return tankFrame(time);
      },
      dispose() {},
    });
    show.visit(1, true);
    expect(show.action).toBe('Look inside (E)');
    expect(t).toBe(0);
    show.press();
    for (let i = 0; i < 5 * fps; i++) show.visit(1 / fps, true);
    const frozen = t;
    expect(tankFrame(t).rising).toBe(1);
    show.press();
    expect(show.action).toBe('Resume time lapse (E)');
    show.visit(4, true);
    expect(t).toBe(frozen);
    show.press();
    show.visit(6, false);
    expect(t).toBe(frozen);
    for (let i = 0; i < 11 * fps; i++) show.visit(1 / fps, true);
    expect(t).toBe(tankDuration);
    expect(tankFrame(t)).toMatchObject({ level: 1, clear: 1, rising: 0 });
    expect(show.action).toBe('Replay time lapse (E)');
    show.press();
    expect(t).toBe(0);
    expect(show.action).toBe('Pause time lapse (E)');
    show.reset();
    expect(show.action).toBe('Look inside (E)');
    show.dispose();
  }
});
it('carries one bottle through the four stations and leaves it seated in the same slot', () => {
  for (const fps of [15, 30, 60]) {
    let depth = 0,
      fill = 0,
      wrapped = 0;
    for (let i = 0; i < Math.ceil(fps * bottleDuration); i++) {
      const frame = bottleFrame(i / fps);
      expect(frame.depth).toBeGreaterThanOrEqual(depth);
      expect(frame.pour).toBeGreaterThanOrEqual(fill);
      expect(frame.labelled).toBeGreaterThanOrEqual(wrapped);
      if (frame.pour > 0 && frame.pour < 1) {
        expect(frame.depth).toBeCloseTo(38.631);
        expect(frame.nozzle).toBe(1);
      }
      if (frame.press) expect(frame.depth).toBeCloseTo(40.261);
      if (frame.labelled) expect(frame.capped).toBe(true);
      if (frame.labelled > 0 && frame.labelled < 1) expect(frame.depth).toBeCloseTo(41.946);
      if (frame.carry > 0 && frame.carry < 1) {
        expect(frame.height).toBeGreaterThan(0.46);
        expect(frame.grip).toBe(1);
      }
      if (frame.crate > 44.618) {
        expect(frame.crate - frame.depth).toBeCloseTo(0.464, 6);
        expect(frame.grip).toBe(0);
        expect(frame.labelled).toBe(1);
      }
      depth = frame.depth;
      fill = frame.pour;
      wrapped = frame.labelled;
    }
  }
});
