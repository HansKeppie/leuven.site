import { expect, it } from 'vitest';
import * as T from 'three';
import { type Explorer, WalkGrid } from '../../../shared/game.ts';
import { cyclist, cyclistShape } from '../../../web/src/game/cyclist.ts';
import { cyclistWalk } from '../../../web/src/game/cyclistWalk.ts';
import { bikeApproach, takeBike } from '../../../web/src/game/takeBike.ts';
import { pavement } from '../../../web/src/game/rejoin.ts';
import { Path } from '../../../web/src/game/routes.ts';

const nav = new WalkGrid({ x0: -20, z0: -20, width: 40, height: 40, step: 1 }, new Uint8Array(200).fill(255));
const point = (node: T.Object3D) => node.getWorldPosition(new T.Vector3());

it('joins the reachable pavement without crossing the vehicle or using the cycle lane', () => {
  const road = new Path([
    [-16, 0],
    [16, 0],
  ]);
  const cycle = new Path([
    [-16, -2.35],
    [16, -2.35],
  ]);
  const origin = { x: 0.13, z: -2.81 };
  const path = pavement(
    origin,
    Math.PI,
    [
      { mode: 'cycle', path: cycle },
      { mode: 'road', path: road },
    ],
    nav,
    (p) => p.z > -1.35 || p.x > 0.47,
  );
  const lane = path.junction!;
  expect(lane.path).toBe(road);
  const join = lane.path.at(lane.at, lane.side, lane.direction);
  expect(join.z).toBeLessThan(-4);
  expect(join.x).toBeLessThan(0.47);
  const start = path.path.at(0),
    end = path.path.at(path.path.length);
  expect(Math.hypot(start.x - origin.x, start.z - origin.z)).toBeLessThan(0.001);
  expect(Math.hypot(end.x - join.x, end.z - join.z)).toBeLessThan(0.001);
});

it.each([0, 1, 2, 3])('keeps rider %i on their own shoe contacts while the bicycle moves away', (style) => {
  const shape = cyclistShape(style);
  const material = new T.MeshStandardMaterial();
  for (const side of [-1, 1])
    for (const hz of [15, 120]) {
      const dt = 1 / hz;
      const floor = (x: number, z: number) => x * 0.104 + (side * z > 0.85 ? 0.068 : 0);
      const bike = cyclist(shape, material, 0.27 * style);
      const { root, head, limbs, torso } = bike;
      root.rotation.set(0, 0, Math.atan(0.104), 'YZX');
      root.position.y = 0.003;
      const p: Explorer = { x: 1.21, z: 0.79 * side, yaw: -Math.PI / 2, velocity: 0, pitch: 0, riding: false };
      const input = { forward: 1, strafe: 0, sprint: false, yaw: p.yaw, pitch: 0 };
      let walker: ReturnType<typeof cyclistWalk> | undefined;
      const action = takeBike(bike, bikeApproach(bike, p, nav, floor)!, p, p.yaw, floor, {
        clear: () => true,
        resume() {},
        depart(sign) {
          walker = cyclistWalk(bike, sign, floor);
        },
      }).taken!;
      for (let i = 0; i < 5 * hz && !walker; i++) action.step(nav, p, input, dt);
      const feet = () => limbs.map(({ shoe }) => point(shoe));
      const controls = [torso, head, ...limbs.flatMap((l) => [l.upper, l.lower, l.arm, l.forearm, l.shoe])];
      const before = controls.map(point);
      const startLook = head.getWorldQuaternion(new T.Quaternion());
      const arm = limbs.find((l) => l.sign === side)!.forearm;
      const palm = () => arm.localToWorld(new T.Vector3(0, -0.255, 0));
      const hand = palm();
      walker!.update(0, 0);
      const snap = Math.max(...controls.map((n, i) => point(n).distanceTo(before[i])));
      let maxSlide = 0,
        reach = 0,
        glance = 0,
        step = 0;
      for (let i = 1; i < 6 * hz; i++) {
        const t = i / hz;
        const speed = t > 2 ? 1.13 : 0;
        const planted = feet();
        const w = walker!.root;
        if (t < 3) action.step(nav, p, input, dt);
        w.rotation.y = Math.PI / 2 + side * (0.75 - 0.64 * T.MathUtils.smoothstep(t, 1.43, 1.96));
        w.position.x += speed * dt * Math.sin(w.rotation.y);
        w.position.z += speed * dt * Math.cos(w.rotation.y);
        w.position.y = floor(w.position.x, w.position.z);
        walker!.update(dt, speed);
        const movement = feet().map((p, i) => p.distanceTo(planted[i]));
        maxSlide = Math.max(maxSlide, Math.min(...movement));
        step = Math.max(step, ...movement);
        if (t < 1.38) {
          reach = Math.max(reach, palm().distanceTo(hand));
          glance = Math.max(glance, startLook.angleTo(head.getWorldQuaternion(new T.Quaternion())));
          expect(Math.max(...movement)).toBeLessThan(0.001);
        }
      }
      expect(snap).toBeLessThan(0.04);
      expect(maxSlide).toBeLessThan(0.001);
      expect(reach).toBeGreaterThan(0.5);
      expect(glance).toBeGreaterThan(0.53);
      expect(step).toBeLessThan(4.5 * dt);
      expect(root.getObjectByName('Head')).toBe(head);
      expect(point(torso).distanceTo(root.position)).toBeGreaterThan(2);
      root.skeleton.dispose();
    }
  material.dispose();
  shape.geometry.dispose();
});
