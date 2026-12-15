import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clearPath } from '../../../shared/game.ts';
import { fietslab, frontPoint } from '../../../shared/fittedFronts.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const at = (u: number, d: number) => frontPoint(fietslab, u, d);
const model = () => new GLTFLoader().parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Fietslab.glb')).buffer, '',
);

it('places the glazed entrance west of the workshop below the projecting bay', async () => {
  const { scene } = await model();
  checkBlender(scene, {
    metres: [33.01, 11.304, 12.799], tolerance: 0.02,
    parts: {
      Fietslab_Brick: 1, Fietslab_Gate: 1, Fietslab_Caps: 1, Fietslab_Letters: 1, Fietslab_Glass: 1,
      Fietslab_Bikes: 1, Fietslab_Frames: 1, Fietslab_Screen: 1, Fietslab_Accessories: 1,
    },
  });
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((part) => { if (part instanceof Mesh) part.material = material; });
  const front = (u: number, y: number) =>
    new Raycaster(new Vector3(u, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0];
  const { gate, door } = fietslab;
  expect(front(gate, 4.19).object.name).toBe('Fietslab_Gate');
  expect(front(gate, 6.43)).toBeUndefined();
  expect(front(door - 0.212, 1.32).object.name).toBe('Fietslab_Accessories');
  expect(front(door + 0.38, 1.32).object.name).toBe('Fietslab_Glass');
  for (const sign of [door - 1.81, door + 1.812]) expect(front(sign, 3.14).object.name).toBe('Fietslab_Letters');
  for (const x of [-25.355, -22.221, -19.51, -17.167]) expect(front(x, 2.52).object.name).toBe('Fietslab_Glass');
  expect(front(door, 6.43).point.z - front(door, 9.33).point.z).toBeCloseTo(0.373, 2);
});

it('removes the generated hip only between the two party walls while the replacement is visible', async () => {
  const { fittedDisplay } = await import('../../../web/src/game/fittedFronts.ts');
  const { shopUniforms } = await import('../../../web/src/engine/env.ts');
  const assets = await import('../../../web/src/game/pedestrian.ts');
  const load = vi.spyOn(assets, 'modelFile').mockResolvedValue(await model());
  const openings = new Set<() => void>();
  const { uRooms, uRoomSize, uRoomCount } = shopUniforms;
  const old = uRoomCount.value;
  try {
    const visit = fittedDisplay(fietslab.file, openings);
    expect(openings.size).toBe(0);
    await Promise.resolve();
    expect(openings.size).toBe(1);
    visit.shop.position.y = 19.675;
    for (const reveal of openings) reveal();
    expect(uRoomCount.value).toBe(old + 2);
    const inside = (u: number, d: number, y: number) => {
      const { x, z } = at(u, d);
      for (let i = old; i < uRoomCount.value; i++) {
        const f = uRooms.value[i], dims = uRoomSize.value[i];
        const dx = x - f.x, dz = z - f.y;
        const depth = dx * f.z + dz * f.w;
        if (y > dims.y && y < dims.z && depth > -dims.w && depth < 0.44 &&
          Math.abs(dx * f.w - dz * f.z) < dims.x) return true;
      }
      return false;
    };
    // Two ridge ends, the garage triangle and an upper-floor corner.
    expect(inside(-22.42, -5.78, 32.5)).toBe(true);
    expect(inside(-2.1, -5.99, 32.69)).toBe(true);
    expect(inside(-0.01, -8.31, 30.88)).toBe(true);
    expect(inside(4.39, -0.02, 26.48)).toBe(true);
    expect(inside(fietslab.gate, 0, 23.8)).toBe(false);
    expect(inside(3.77, -8.7, 25.95)).toBe(false);
    expect(inside(4.51, 0.025, 25.99)).toBe(false);
    expect(inside(-22.42, -11.67, 30.625)).toBe(false);
    expect(inside(-7.09, -12.02, 30.625)).toBe(false);
    visit.dispose();
    expect(openings.size).toBe(0);
  } finally {
    load.mockRestore();
    uRoomCount.value = old;
  }
});

it('keeps the path open past parked bikes and up to both closed entrances', () => {
  const nav = playableGrid();
  for (const x of fietslab.cycles) expect(nav.positionOpen(at(x, 0.402))).toBe(false);
  for (let d = 1.4; d <= 3; d += 0.1) expect(clearPath(nav, at(-27.5, d), at(4.14, d))).toBe(true);
  for (const [x, d] of [[fietslab.door, 0.93], [fietslab.gate, 1.24]])
    expect(clearPath(nav, at(x, 4), at(x, d))).toBe(true);
});
