import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import { emergencyRoom as room, spoedPlan } from '../../../shared/spoed.ts';
import { ambulanceTransfer, transferContacts } from '../../../web/src/game/spoedTransfer.ts';
import {
  hingeLimit,
  transferPose,
  transferTrip,
  transferDuration,
  transferHeight,
} from '../../../web/src/game/spoedTrip.ts';

async function scene() {
  const glb = readFileSync('cities/leuven/static/game/SpoedTransfer.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '');
  const get = (name: string) => scene.getObjectByName('Spoed_' + name + '_Visitor')!;
  const contacts = transferContacts();
  return { scene, get, contacts, run: ambulanceTransfer(scene, contacts) };
}

it('keeps both mirrors, the reversing step and the sides of the van clear of the two portal edges', () => {
  let gap = Infinity;
  for (let i = 0; i < 860; i++) {
    const { van } = transferPose(i / 100);
    const c = Math.cos(van.yaw),
      s = Math.sin(van.yaw);
    const sample = (x: number, z: number) => {
      const u = van.u + c * x + s * z,
        d = van.d - s * x + c * z;
      if (d < 0.38 && d > -2.54) gap = Math.min(gap, u + 1.86);
      if (d < 0.19 && d > -0.94) gap = Math.min(gap, 2.24 - u);
    };
    for (const side of [-1, 1]) {
      for (let j = 0; j <= 62; j++) sample(side, j / 10 - 3.1);
      for (let j = 0; j <= 5; j++) sample(side * 1.27, 1.52 + j / 10);
    }
  }
  expect(gap).toBeGreaterThan(0.1);
});

it('leaves room for both attendants to round the open doors on the return to the truck', () => {
  let gap = Infinity;
  for (let i = 0; i < 1100; i++) {
    const { van, doors, lead, guide } = transferPose(8 + i / 50);
    for (const side of [-1, 1]) {
      const hx = van.u + Math.cos(van.yaw) * side * 0.816 - Math.sin(van.yaw) * 2.896;
      const hz = van.d - Math.sin(van.yaw) * side * 0.816 - Math.cos(van.yaw) * 2.896;
      const angle = van.yaw - side * doors * hingeLimit;
      for (const person of [lead, guide]) {
        const du = person.u - hx,
          dd = person.d - hz;
        const along = -side * (Math.cos(angle) * du - Math.sin(angle) * dd);
        gap = Math.min(
          gap,
          Math.hypot(Math.sin(angle) * du + Math.cos(angle) * dd, Math.max(0, -along, along - 0.81)),
        );
      }
    }
  }
  expect(gap).toBeGreaterThan(0.5);
});

it('waits for the bay, yields on the ramp and pauses the cot before the occupied threshold', () => {
  const tick = transferTrip();
  for (let i = 0; i < 35; i++) tick(0.1, [{ u: 2.1, d: -5.31 }]);
  expect(tick(0, []).seconds).toBe(0);
  for (let i = 0; i < 90; i++) tick(0.1, [{ u: 0, d: 0 }]);
  const stop = tick(0.1, [{ u: 0, d: 0 }]);
  expect(stop.blocked).toBe(true);
  expect(stop.seconds).toBeGreaterThan(0);
  expect(stop.van.d).toBeGreaterThan(2.4);
  for (let i = 0; i < 300; i++) tick(0.1, [{ u: 0.71, d: -12.25 }]);
  const doors = tick(0.1, [{ u: 0.71, d: -12.25 }]);
  expect(doors.blocked).toBe(true);
  expect(doors.legs).toBe(1);
  expect(doors.lead.d).toBeGreaterThan(-12);
  for (let i = 0; i < 90; i++) tick(0.1, []);
  expect(tick(0, []).cot.d).toBeLessThan(-14);
});

it('keeps the wheels grounded and the boots and gloves attached, including the two pivots', async () => {
  const { scene: model, get, contacts, run } = await scene();
  const eye = room.at(-1.28, -6.32);
  const bed = get('Cot');
  const van = get('Transfer');
  let ground = 0,
    stepGap = Infinity,
    glove = 0,
    boot = 0,
    opening = 0;
  for (let i = 1; i <= 560; i++) {
    const clearance = run({ eye, motionStep: 0.1 });
    model.updateMatrixWorld();
    const pose = transferPose(i * 0.1);
    if (i < 165 || i > 395) expect(clearance).toBe(Infinity);
    if (i < 85) {
      for (const side of [-1, 1]) {
        const p = van.localToWorld(new Vector3(side * 0.784, 0.265, -3.12));
        stepGap = Math.min(stepGap, p.y - spoedPlan.floor - transferHeight(p.x, p.z));
      }
      for (const side of ['L', 'R'])
        for (const axle of ['Front', 'Rear']) {
          const p = get('Road' + side + axle).getWorldPosition(new Vector3());
          ground = Math.max(ground, Math.abs(p.y - 0.36 - spoedPlan.floor - transferHeight(p.x, p.z)));
        }
    }
    if (i >= 165 && i <= 395) {
      for (const who of ['Lead', 'Guide'])
        for (const side of ['L', 'R']) {
          const sign = who === 'Lead' ? 1 : -1;
          const palm = get(who + side + 'Hand').localToWorld(new Vector3(0, -0.303, 0));
          const target = bed.localToWorld(new Vector3((side === 'L' ? -0.211 : 0.211) * sign, 0.935, -1.049 * sign));
          glove = Math.max(glove, palm.distanceTo(target));
          const sole = get(who + side + 'Boot').localToWorld(new Vector3(0, -0.101, 0));
          boot = Math.max(boot, spoedPlan.floor - sole.y);
        }
      if (Math.abs(pose.cot.d - spoedPlan.door) < 0.9 && clearance < 1) opening++;
    }
  }
  expect(stepGap).toBeGreaterThan(0.02);
  expect(ground).toBeLessThan(0.045);
  expect(glove).toBeLessThan(0.006);
  expect(boot).toBeLessThan(0.002);
  expect(opening).toBeGreaterThan(15);
  expect(van.position.z).toBeGreaterThan(4);
  expect(bed.visible).toBe(false);
  run({ eye, reduced: true });
  expect(model.visible).toBe(false);
  expect(contacts.transferVan.value.y).toBe(-100);
  run({ eye: room.at(100, 0), motionStep: 0.1 });
  expect(model.visible).toBe(false);
  run({ eye, motionStep: 0.1 });
  expect(model.visible).toBe(true);
});

it('completes the same return at 15, 30 and 60 Hz and caps the first step after a long pause', () => {
  for (const hz of [15, 30, 60]) {
    const tick = transferTrip();
    for (let i = 0; i < transferDuration * hz; i++) tick(1 / hz, []);
    expect(tick(0, []).van.distance).toBeCloseTo(13.45, 5);
    expect(tick(8, []).seconds).toBeCloseTo(0.1, 5);
  }
});
