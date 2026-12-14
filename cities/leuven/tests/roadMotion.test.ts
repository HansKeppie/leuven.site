import { expect, it } from 'vitest';
import * as T from 'three';
import { roadVehicle } from '../../../web/src/game/roadMotion.ts';
import { axleOffset, halfTrack, rollingTyre, tyreRadius, vehicle } from '../../../web/src/game/livingVehicles.ts';

const models = [0, 1, 2, 3];
const floor = (x: number, z: number) => 0.072 * x + 0.027 * z + 0.022 * Math.sin(x * 1.14 + z * 0.5) + 19;

it.each(models)('keeps four independently rolling tyres on uneven asphalt on model %i', (slot) => {
  const van = slot === 3,
    kind = van ? 'van' : 'car';
  const tyre = rollingTyre(),
    shell = vehicle(kind, slot, true, true),
    material = new T.MeshStandardMaterial();
  const a = axleOffset(kind, slot);
  try {
    for (const hz of [30, 60, 120])
      for (const direction of [-1, 1]) {
        const { root, update } = roadVehicle(slot, shell, tyre, material, floor);
        const [body, fl, fr, rl, rr] = root.children;
        const wheels = [fl, fr, rl, rr];
        const contact = (w: T.Object3D) => w.getWorldPosition(new T.Vector3());
        const dt = 1 / hz,
          radius = 8.5;
        let d = 0;
        const place = (ds: number) => {
          d += ds;
          const angle = d / radius;
          update(radius * Math.sin(angle), direction * radius * (Math.cos(angle) - 1), ds || d ? dt : 0);
          root.updateMatrixWorld(true);
        };
        place(0);
        let previous = wheels.map(contact);
        const travel = [0, 0, 0, 0];
        let lift = 0,
          spin = 0,
          slide = 0,
          frontError = 0;
        for (let frame = 0; frame < 3 * hz; frame++) {
          const time = frame * dt,
            speed = time < 2 ? 5 : 5 * (3 - time);
          place(speed * dt);
          for (const [i, w] of wheels.entries()) {
            const p = contact(w),
              last = previous[i],
              tread = p.y - tyreRadius;
            lift = Math.max(lift, Math.abs(tread - floor(p.x, p.z)));
            travel[i] += p.distanceTo(last);
            spin = Math.max(spin, Math.abs(travel[i] + tyreRadius * w.rotation.z));
            const yaw = root.rotation.y + w.rotation.y;
            const dx = p.x - last.x,
              dz = p.z - last.z;
            const error = Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw));
            if (i < 2) frontError = Math.max(frontError, error);
            else slide = Math.max(slide, error);
            previous[i] = p;
          }
        }
        expect(lift).toBeLessThan(0.0001);
        expect(spin).toBeLessThan(0.002);
        expect(slide).toBeLessThan(0.003);
        expect(frontError).toBeLessThan(0.004);
        expect(rl.rotation.y).toBe(0);
        expect(rr.rotation.y).toBe(0);
        const [inside, outside] = direction > 0 ? [fl, fr] : [fr, fl];
        expect(direction * inside.rotation.y).toBeGreaterThan(direction * outside.rotation.y);
        expect(direction * outside.rotation.y).toBeGreaterThan(0.21);
        expect(inside.rotation.z).toBeGreaterThan(outside.rotation.z);
        const centre = (w: T.Object3D) => (2 * a) / Math.tan(w.rotation.y) - w.position.z;
        expect(Math.abs(centre(fl) - centre(fr))).toBeLessThan(0.0001);
        expect(fl.position.z).toBeCloseTo(-halfTrack);
        const brake = body.rotation.z;
        const stopped = wheels.map((w) => w.rotation.z);
        for (let i = 0; i < 2 * hz; i++) place(0);
        expect(wheels.map((w) => w.rotation.z)).toEqual(stopped);
        expect(body.rotation.z - brake).toBeGreaterThan(0.008);
        expect(Math.abs(root.rotation.y - (direction * d) / radius)).toBeLessThan(0.22);
      }
  } finally {
    tyre.dispose();
    shell.dispose();
    material.dispose();
  }
});
