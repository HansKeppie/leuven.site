import { Group, Mesh, Scene } from 'three';
import { chalkCourse } from '../../../web/src/game/chalkCourse.ts';
import { expect, it, vi } from 'vitest';
import { chalkAt, chalkLane, chalkPoint, ChalkRun, laneClear, stripe } from '../../../web/src/game/chalkRun.ts';
import { garages } from '../../../web/src/game/motorcycles.ts';
import { squareWalks } from '../../../web/src/game/squareWalks.ts';
import { playableGrid } from './playableGrid.ts';

vi.mock('../../../web/src/ui/dom.ts', () => ({
  h: (_tag: string, p: { onclick: () => void }) => ({ ...p, click: p.onclick }),
}));

it('fits two approaches to the painted gates at Grote Markt and leaves room to slow down', () => {
  const grid = playableGrid();
  const bay = garages.find((b) => b.square === 'Grote Markt')!;
  expect(chalkPoint(0, 0, 1)).toEqual({ x: bay.x, z: bay.z });
  expect(laneClear(grid)).toBe(true);
  expect(laneClear({ positionOpen: ({ x, z }) => Math.hypot(x - bay.x, z - bay.z) < 6 })).toBe(false);
  for (let d = -2; d <= 16; d += 0.25)
    for (const dir of [1, -1] as const) {
      const p = chalkPoint(d, 0.71, dir);
      expect(grid.positionOpen(p)).toBe(true);
      expect(chalkAt(p, dir).along).toBeCloseTo(d);
      expect(chalkAt(p, dir).side).toBeCloseTo(0.71);
      for (const route of squareWalks) expect(route.nearest(p).distance).toBeGreaterThan(1.7);
    }
});

it('skips people and vehicles on the lane, including the space past each stripe', () => {
  expect(chalkLane(chalkPoint(-1.5, 0.4, 1), 0.4)).toBe(true);
  expect(chalkLane(chalkPoint(15.7, 0.1, 1), 0.4)).toBe(true);
  expect(chalkLane(chalkPoint(7, 2.4, 1), 1.9)).toBe(true);
  expect(chalkLane(chalkPoint(7, 2.4, 1), 0.4)).toBe(false);
});

it.each([1, -1] as const)('measures front tyre crossings and braking in direction %i', (dir) => {
  const run = new ChalkRun(dir);
  const sample = (d: number, offset = 0, v = 2) => run.update(chalkPoint(d, offset, dir), v);
  sample(0.7, 0, 0);
  sample(2);
  expect(run.result).toBeUndefined();
  for (const gate of run.gates) {
    sample(gate.d - 0.14, gate.side - 0.05);
    sample(gate.d + 0.14, gate.side + 0.05);
  }
  expect(run.passed).toBe(3);
  sample(stripe - 0.12);
  sample(stripe, 0, 0);
  expect(run.result).toEqual({ steering: 60, stop: 40, cm: 0 });
  sample(stripe + 2);
  expect(run.result?.stop).toBe(40);
});

it('scores a missed gate and a short stop independently and never imposes a timer', () => {
  const run = new ChalkRun(1);
  const at = (d: number, x = 0, v = 0) => run.update(chalkPoint(d, x, 1), v);
  at(0.7);
  for (let i = 0; i < 5000; i++) at(5, 1.3);
  expect(run.result).toBeUndefined();
  expect(run.passed).toBe(0);
  at(9, 0, 2);
  at(11, 0, 2);
  at(stripe - 0.64);
  expect(run.result?.steering).toBeLessThan(40);
  expect(run.result?.cm).toBe(-64);
  expect(run.result?.stop).toBeGreaterThan(0);
  expect(run.result?.stop).toBeLessThan(40);
});

it('cannot get full marks by riding off the course or far past the stop', () => {
  for (const [d, x] of [
    [7, 3.8],
    [stripe + 2.6, 0.1],
  ]) {
    const run = new ChalkRun(1);
    run.update(chalkPoint(0.7, 0, 1), 0);
    run.update(chalkPoint(d, x, 1), 2);
    expect(run.result?.stop).toBe(0);
    expect(run.comparison(-1)).toBeUndefined();
  }
});

it('waits for a crossing, ignores walkers behind, and clears the lane on dismount', () => {
  const scene = new Scene(),
    root = new Group(),
    front = new Group();
  root.add(front);
  front.position.x = 0.7;
  const bike = { motor: 'street' as const, root, front };
  const bay = garages.find((b) => b.square === 'Grote Markt')!;
  root.rotation.y = bay.yaw + Math.PI / 2;
  const place = (d: number) => {
    const p = chalkPoint(d, 0, 1);
    root.position.set(p.x, 0, p.z);
  };
  place(0);
  const actor = new Group(),
    person = (d: number) => {
      const p = chalkPoint(d, 0, 1);
      actor.position.set(p.x, 0, p.z);
    };
  person(10);
  const course = chalkCourse(
    scene,
    () => 0,
    (s) => s,
    () => {},
  );
  const update = (speed = 0) =>
    course.update(bike, speed, { positionOpen: () => true }, [{ kind: 'walking', root: actor }], new Map(), 1);
  const ride = () => {
    const input = { forward: 1, sprint: true, brake: false, yaw: 0, pitch: 0, strafe: 0 };
    course.limit(input);
    return input;
  };
  update();
  expect(course.button.hidden).toBe(true);
  actor.visible = false;
  update();
  expect(course.button.hidden).toBe(false);
  course.button.click();
  expect(update()).toContain('Gates 0/3');
  expect(scene.children).toHaveLength(1);
  const gates = scene.children[0] as Mesh;
  const stroke = gates.geometry.getAttribute('stroke');
  const pos = gates.geometry.getAttribute('position');
  expect(stroke.count).toBe(pos.count);
  for (let i = 0; i < stroke.count; i += 6) {
    // Each stroke carries distances in metres from its centre to the
    // vertex and the two edges. Widths stay constant on a tilted road.
    const distance = (j: number) => Math.hypot(pos.getX(i + j) - pos.getX(i), pos.getZ(i + j) - pos.getZ(i));
    expect(2 * Math.abs(stroke.getY(i))).toBeCloseTo(distance(1), 4);
    expect(2 * Math.abs(stroke.getX(i))).toBeCloseTo(distance(4), 4);
    expect(Math.abs(stroke.getX(i)) - stroke.getZ(i)).toBeCloseTo(0.036, 5);
    expect(Math.abs(stroke.getY(i)) - stroke.getW(i)).toBeCloseTo(0.036, 5);
    expect(stroke.getX(i)).toBe(-stroke.getX(i + 2));
    expect(stroke.getY(i)).toBe(-stroke.getY(i + 2));
  }
  expect(ride().forward).toBeLessThan(0.11);
  place(8);
  expect(update(3)).toContain('Gates 2/3');
  actor.visible = true;
  expect(update(2)).toContain('waiting');
  expect(ride().brake).toBe(true);
  expect(ride().forward).toBe(0);
  person(2);
  expect(update()).toContain('Gates 2/3');
  expect(ride().brake).toBe(false);
  place(13.9);
  expect(update(1)).toContain('Gates 3/3');
  expect(update()).toContain('10 cm short');
  expect(ride().brake).toBe(true);
  course.update(undefined, 0, { positionOpen: () => true }, [], new Map(), 1);
  expect(ride().forward).toBe(1);
  expect(scene.children).toHaveLength(0);
  expect(course.button.hidden).toBe(true);
  course.dispose();
});

it('reverses gate order and mirrors signed errors only when riding back', () => {
  const run = new ChalkRun(1);
  run.update(chalkPoint(0.7, 0, 1), 0);
  expect(run.comparison(-1)).toBeUndefined();
  for (const [i, gate] of run.gates.entries()) {
    const error = [0.13, -0.29, 0.86][i];
    run.update(chalkPoint(gate.d - 0.15, gate.side + error - 0.12, 1), 2);
    run.update(chalkPoint(gate.d + 0.1, gate.side + error + 0.08, 1), 2);
  }
  expect(run.passed).toBe(2);
  expect(run.comparison(-1)).toBeUndefined();
  run.update(chalkPoint(stripe - 0.25, 0, 1), 0);
  expect(run.comparison(-1)).toEqual({ offsets: [-86, 29, -13], stop: -25 });
  expect(run.comparison(1)).toEqual({ offsets: [13, -29, 86], stop: -25 });
  expect(run.offsets).toEqual([13, -29, 86]);
});
