import { it, expect, vi } from 'vitest';
import * as T from 'three';
import { WalkGrid } from '../../../shared/game.ts';
import { tyreRadius } from '../../../web/src/game/livingVehicles.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { trafficCar } from '../../../web/src/game/trafficCar.ts';
import { pedestrian } from '../../../web/src/game/pedestrian.ts';

vi.mock('../../../web/src/game/pedestrian.ts', () => ({
  pedestrian() {
    const root = new T.Group();
    root.add(new T.Group());
    return {
      root,
      update() {},
      dispose() {
        root.removeFromParent();
      },
    };
  },
}));

// A 9 cm crossing with short ramps. The near wheels reach each
// ramp just before the opposite pair, so the van also has to roll.
function crossing(x: number, z: number) {
  const u = x - z * 0.27;
  return 29 + 0.09 * T.MathUtils.smoothstep(u, 5.1, 5.57) * (1 - T.MathUtils.smoothstep(u, 8.35, 8.82));
}

function measure(hz: number, slot = 3, cabin = false) {
  const dt = 1 / hz;
  const scene = new T.Scene();
  const nav = new WalkGrid(
    { x0: -20, z0: -20, width: 128, height: 128, step: 0.5 },
    new Uint8Array(2048).fill(255),
    [],
  );
  // The bump is followed by a 12% climb and a crest for the cabin trial.
  function floor(x: number, z: number) {
    return crossing(x, z) + (cabin ? 0.12 * Math.max(0, 5 - Math.abs(x - 15)) : 0);
  }
  const drive = parkedCar(scene, floor);
  const p = { x: 0.25, z: -1.5, yaw: -Math.PI / 2, pitch: 0, riding: false, velocity: 0 };
  const vehicle = trafficCar(slot, floor, (): boolean => actors.delete(actor));
  const actor = { kind: 'driving', root: vehicle.car.root, occupied: vehicle };
  const actors = new Set([actor]);
  const road = { traffic: () => actors, service: { covers: () => false } };
  const { root, body } = vehicle.car;
  scene.add(root);
  vehicle.car.update(0, 0, 0);
  vehicle.seat(dt);
  const player = pedestrian(1);
  const head = new T.Group();
  head.name = 'head';
  head.position.y = 1.35;
  player.root.add(head);
  const camera = new T.PerspectiveCamera(),
    still = new T.PerspectiveCamera();
  const forward = (gas: number) => drive.step(p, { ...p, forward: gas, strafe: 0, sprint: false }, nav, road, dt);
  try {
    expect(drive.prompt(p, nav, road)?.target).toBe(root);
    drive.action(p);
    for (let i = 0; i < hz * 11; i++) forward(0);
    expect(drive.driving).toBe(true);
    let peak = 0,
      previous = 0,
      rest = 0,
      level = 0,
      grade = 0,
      brake = 0,
      roll = 0,
      gap = 0,
      travel = 0,
      stop = 0;
    let maxOffset = 0,
      raw = 0,
      filtered = 0,
      last = 0,
      smoothed = 0;
    const touched = new Set<string>();
    const wheels = root.children.slice(1, 5);
    for (let i = 0; i < hz * 6; i++) {
      const time = i * dt;
      if (i === hz * 3) drive.brake();
      forward(time < 3 ? 1 : 0);
      if (cabin) {
        drive.camera(still, player, false, dt, nav, road, true);
        const eye = head.getWorldPosition(new T.Vector3()).y + 0.073;
        maxOffset = Math.max(maxOffset, Math.abs(eye - still.position.y));
        if (i > 0 && root.position.x < 10) {
          raw += (eye - last) ** 2;
          filtered += (still.position.y - smoothed) ** 2;
        }
        last = eye;
        smoothed = still.position.y;
      } else {
        drive.camera(camera, player, true, dt, nav, road);
        drive.camera(still, player, true, dt, nav, road, true);
      }
      if (i === 0) level = still.quaternion.x;
      grade = Math.max(grade, Math.abs(still.quaternion.x - level));
      if (!cabin && i > 0) peak = Math.max(peak, Math.abs(camera.position.y - previous));
      previous = camera.position.y;
      for (const wheel of wheels) {
        const q = wheel.getWorldPosition(new T.Vector3());
        const h = floor(q.x, q.z);
        gap = Math.max(gap, Math.abs(q.y - tyreRadius - h));
        if (h > 29.08) touched.add(wheel.name);
      }
      travel = Math.max(travel, Math.abs(body.position.y));
      roll = Math.max(roll, Math.abs(body.rotation.x));
      if (time >= 3) brake = Math.min(brake, body.rotation.z);
      if (time >= 3 && p.velocity > 0) stop = time - 3;
      if (time >= 3 && (p.velocity > 0 || Math.abs(body.rotation.z) > 0.0005 || Math.abs(body.position.y) > 0.001))
        rest = time - 3;
    }
    if (cabin) expect(root.position.x).toBeGreaterThan(20);
    expect(touched.size).toBe(4);
    expect(p.velocity).toBe(0);
    return {
      hz,
      peak,
      grade,
      rest,
      settle: rest - stop,
      brake,
      roll,
      gap,
      travel,
      maxOffset,
      raw,
      filtered,
      settled: smoothed - last,
    };
  } finally {
    player.dispose();
    drive.dispose();
  }
}

it('keeps tyre contact independent from the van and chase camera over an oblique crossing', () => {
  const results = [30, 60, 120].map((hz) => measure(hz));

  for (const sample of results) {
    expect(sample.gap).toBeLessThan(0.0001);
    expect(sample.grade).toBeLessThan(0.00001);
    expect(sample.peak).toBeLessThan(2.6 / sample.hz);
    expect(sample.roll).toBeGreaterThan(0.005);
    expect(sample.brake).toBeLessThan(-0.008);
    expect(sample.travel).toBeLessThan(0.07);
    expect(sample.rest).toBeLessThan(2.5);
    expect(sample.settle).toBeLessThan(1);
    expect(sample.travel).toBeGreaterThan(0.01);
  }
});

it('restarts on a different surface without carrying the previous suspension travel', () => {
  const van = estate(crossing, 3);
  try {
    van.update(3.2, 0, 0);
    van.update(3.7, 0, 1 / 15);
    expect(Math.abs(van.body.position.y)).toBeGreaterThan(0.001);
    van.update(30, 0, 0);
    expect(van.body.position.y).toBe(0);
    expect(van.body.rotation.x).toBe(0);
    expect(van.body.rotation.z).toBe(0);
  } finally {
    van.dispose();
  }
});

it('keeps the reduced chase view level during a passenger car crossing and braking', () => {
  for (const hz of [15, 30, 60]) {
    const sample = measure(hz, 1);
    expect(sample.peak).toBeLessThan(4.5 / hz);
    expect(sample.gap).toBeLessThan(0.0001);
    expect(sample.grade).toBeLessThan(0.00001);
    expect(sample.brake).toBeLessThan(-0.008);
    expect(sample.travel).toBeGreaterThan(0.005);
    expect(sample.settle).toBeLessThan(1);
  }
});

it('takes one traffic snapshot per camera sweep and lets the boom back out as the following car leaves', () => {
  const drive = parkedCar(new T.Scene(), () => 29);
  const player = pedestrian(1);
  const viewer = new T.PerspectiveCamera();
  const nav = new WalkGrid(
    { x0: 945, z0: -178, width: 128, height: 128, step: 0.5 },
    new Uint8Array(2048).fill(255),
    [],
  );
  const p = { x: 966.463, z: -152.733, yaw: -1.151, pitch: 0, riding: false, velocity: 0 };
  const root = new T.Group();
  root.position.copy(drive.root.localToWorld(new T.Vector3(-6, 0, -0.55)));
  root.rotation.y = drive.root.rotation.y;
  root.visible = false;
  const actor = { kind: 'driving', root };
  let polls = 0;
  const road = {
    traffic: () => {
      polls++;
      return [actor];
    },
    service: { covers: () => false },
  };
  const step = 1 / 60;
  const view = () => {
    polls = 0;
    drive.camera(viewer, player, true, step, nav, road);
    expect(polls).toBe(1);
    return drive.root.worldToLocal(viewer.position.clone()).x;
  };
  try {
    expect(drive.prompt(p, nav, road)?.target).toBe(drive.root);
    drive.action(p);
    for (let i = 0; i < 320; i++) drive.step(p, { ...p, forward: 0, strafe: 0, sprint: false }, nav, road, step);
    expect(drive.driving).toBe(true);
    const clear = view();
    expect(clear).toBeCloseTo(-6.59, 2);
    root.visible = true;
    actor.kind = 'walking';
    expect(view()).toBeCloseTo(clear, 5);
    actor.kind = 'driving';
    const blocked = view();
    expect(blocked).toBeGreaterThan(clear + 1);
    root.position.x += 30;
    const opening = view();
    expect(opening).toBeLessThan(blocked);
    expect(opening).toBeGreaterThan(clear + 1);
    for (let i = 0; i < 120; i++) view();
    expect(view()).toBeCloseTo(clear, 2);
  } finally {
    drive.dispose();
    player.dispose();
  }
});

it('eases the reduced cabin view over a crossing but keeps up with the roof on a hill', () => {
  for (const slot of [1, 3])
    for (const hz of [15, 30, 60]) {
      const sample = measure(hz, slot, true);
      expect(sample.grade).toBeLessThan(0.00001);
      expect(sample.maxOffset).toBeLessThanOrEqual(0.045001);
      expect(sample.filtered).toBeLessThan(0.85 * sample.raw);
      expect(Math.abs(sample.settled)).toBeLessThan(0.001);
    }
});
