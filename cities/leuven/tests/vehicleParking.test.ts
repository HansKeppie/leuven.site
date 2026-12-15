import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { type Explorer, WalkGrid } from '../../../shared/game.ts';
import { cyclist, cyclistShape } from '../../../web/src/game/cyclist.ts';
import { bikeApproach, takeBike } from '../../../web/src/game/takeBike.ts';
import { canRemount } from '../../../web/src/game/cycling.ts';
import { blocksEntrance } from '../../../web/src/game/vehicleParking.ts';
import { hallEntrance } from '../../../shared/bibliotheek.ts';
import { churchPoint } from '../../../shared/sintMichiel.ts';
import { galleryPoint } from '../../../shared/kunsten.ts';
import { doorstep, venues } from '../../../web/src/game/venues.ts';
import { resumeGround } from '../../../web/src/game/returnPoint.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import { playableGrid } from './playableGrid.ts';

const nav = new WalkGrid({ x0: -20, z0: -20, width: 40, height: 40, step: 1 }, new Uint8Array(200).fill(255));

it.each([0, 1, 2, 3])(
  'retains the original bicycle %i, cranks and both wheel phases across repeated pickups',
  (style) => {
    const shape = cyclistShape(style),
      material = new T.MeshStandardMaterial();
    for (const side of [-1, 1])
      for (const hz of [15, 120]) {
        const floor = (x: number) => 0.064 * x;
        const bike = cyclist(shape, material, 0.27 * style);
        const { root, rear, cranks } = bike,
          front = root.getObjectByName('Front wheel')!;
        root.rotation.set(0, 0, Math.atan(0.064), 'YZX');
        root.position.y = 0.003;
        const p: Explorer = { x: 1.13, z: 0.79 * side, yaw: -Math.PI / 2, velocity: 0, pitch: 0, riding: false };
        const depart = vi.fn(),
          resume = vi.fn();
        const cycle = takeBike(bike, bikeApproach(bike, p, nav, floor)!, p, p.yaw, floor, {
          clear: () => true,
          resume,
          depart,
        });
        const action = cycle.taken!;
        const dt = 1 / hz;
        const step = (forward = 0) =>
          action.step(nav, p, { forward, strafe: 0, sprint: false, yaw: p.yaw, pitch: 0 }, dt);
        for (let i = 0; i < 5 * hz; i++) step(1);
        for (const dir of [-1, 1]) {
          action.dismount();
          for (let i = 0; i < 4 * hz && !action.parked; i++) step();
          expect(action.parked).toBe(true);
          const { x, z } = root.position,
            spin = rear.rotation.z,
            crank = cranks.rotation.z;
          const parked = { x, z, bike: cycle };
          p.x += 130;
          expect(canRemount(nav, floor, p, parked)).toBe(false);
          for (let i = 0; i < hz; i++) step();
          expect(root.position.x).toBe(x);
          p.x = x - 0.77;
          p.z = z + dir * 0.81;
          expect(canRemount(nav, floor, p, parked)).toBe(true);
          const from = new T.Vector3(p.x, floor(p.x), p.z);
          action.remount(p, p.yaw);
          expect(action.label).toBe('Remounting');
          let last = from;
          for (let i = 0; i < 4 * hz && action.busy; i++) {
            step();
            expect(root.position.x).toBe(x);
            expect(root.position.z).toBe(z);
            expect(rear.rotation.z).toBe(spin);
            expect(front.rotation.z).toBe(spin);
            expect(cranks.rotation.z).toBe(crank);
            expect(action.position.distanceTo(last)).toBeLessThan(3.3 * dt + 0.01);
            last = action.position.clone();
          }
          expect(action.busy).toBe(false);
          expect(action.bike.root).toBe(root);
          expect(depart).toHaveBeenCalledTimes(1);
          expect(resume).not.toHaveBeenCalled();
          for (let i = 0; i < hz; i++) step(1);
          expect(root.position.x).toBeGreaterThan(x + 0.71);
          expect(rear.rotation.z).not.toBe(spin);
        }
        action.interrupt();
        expect(action.parked).toBe(true);
        expect(root.name).toBe('Taken bicycle');
        root.skeleton.dispose();
      }
    material.dispose();
    shape.geometry.dispose();
  },
);
it('leaves room for an approach to each shop, museum, church and library opening', () => {
  for (const door of [...venues.map((v) => doorstep(v, 0)), galleryPoint(0, 0), hallEntrance, churchPoint(0, 0)])
    for (const [length, width] of [
      [0.93, 0.245],
      [2.24, 0.936],
      [2.56, 1.14],
    ])
      for (const angle of [0, 0.473, Math.PI / 2]) {
        const at = (d: number) => ({ x: door.x + Math.sin(door.yaw) * d, z: door.z + Math.cos(door.yaw) * d });
        expect(blocksEntrance(at(1.48), door.yaw + angle, length, width)).toBe(true);
        expect(blocksEntrance(at(5.8), door.yaw + angle, length, width)).toBe(false);
      }
});
it('resumes on clear pavement if a parked vehicle now covers the saved point', () => {
  const scene = new T.Scene(),
    car = parkedCar(scene, () => 29);
  const p = { x: car.root.position.x, z: car.root.position.z, yaw: 0.3 };
  const back = resumeGround(playableGrid(), p, (q) => car.blocks(q, 'walking'));
  expect(car.blocks(back, 'walking')).toBe(false);
  expect(Math.hypot(back.x - p.x, back.z - p.z)).toBeLessThan(3);
  expect(back.yaw).toBe(p.yaw);
  car.dispose();
});
