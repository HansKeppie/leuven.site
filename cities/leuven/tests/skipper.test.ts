import { expect, it } from 'vitest';
import { Group, Vector3 } from 'three';
import { afloat, castOff, recoverBoat } from '../../../web/src/game/boating.ts';
import { launchAt, transferBoat, crossDeck } from '../../../web/src/game/mooring.ts';
import { school, lessonAction, changeHands, advanceLesson, handover, waiting } from '../../../web/src/game/lesson.ts';
import { animateLesson, wheelCentre } from '../../../web/src/game/skipper.ts';
import type { pedestrian } from '../../../web/src/game/pedestrian.ts';
import type { driverPose } from '../../../web/src/game/driverPose.ts';
import { helmAxis } from '../../../web/src/game/driverPose.ts';
import { playableGrid } from './playableGrid.ts';

it('keeps the teaching launch, raised quay and second person clear of traffic', () => {
  const grid = playableGrid();
  for (const p of [school.step, waiting]) expect(grid.positionOpen(p)).toBe(true);
  expect(launchAt(school.step)).toBe(school);
  const { u, d } = school.berth;
  expect(afloat(u, d, 0)).toBe(false);
  expect(afloat(u, d, 0, school)).toBe(true);
});

it.each([14, 60, 120])('returns both grips after a cancel and transfers the same moving hull at %i fps', (fps) => {
  const p = { ...school.step, pitch: 0, riding: false, velocity: 0 };
  const b = castOff(false, school);
  const dt = 1 / fps;
  crossDeck(b, p);
  function frame() {
    advanceLesson(b, p, dt);
    if (b.transfer) transferBoat(b, p, dt);
    expect(afloat(b.u, b.d, b.heading, b.vessel)).toBe(true);
  }
  expect(lessonAction(b)).toBeUndefined();
  for (let i = 0; i < 4 * fps; i++) frame();
  expect(lessonAction(b)).toContain('Take helm');
  const start = b.d;
  changeHands(b);
  for (let i = 0; i < fps; i++) frame();
  expect(lessonAction(b)).toContain('Cancel');
  changeHands(b);
  for (let i = 0; i < fps + 1; i++) frame();
  expect(b.lesson?.elapsed).toBe(0);
  expect(b.d - start).toBeGreaterThan(4);
  changeHands(b);
  for (let i = 0; i < fps * 5; i++) frame();
  expect(lessonAction(b)).toBeUndefined();
  expect(b.lesson?.elapsed).toBe(handover);
  expect(recoverBoat(b, p).lesson).toBe(b.lesson);
  crossDeck(b);
  for (let i = 0; i < fps * 17; i++) frame();
  expect(b.transfer).toBeUndefined();
  expect(p.x).toBeCloseTo(school.step.x);
  expect(p.z).toBeCloseTo(school.step.z);
});

it('holds world-space shoes to the moving deck and transfers the steering wheel between rigs', () => {
  const hull = new Group();
  const b = castOff(false, school);
  const actor = () => {
    const root = new Group();
    let pose: ReturnType<typeof driverPose>;
    const model = {
      root,
      update(_dt: number, _speed: number, _reverse: boolean, activity: { pose: typeof pose }) {
        pose = activity.pose;
      },
    } as unknown as ReturnType<typeof pedestrian>;
    const deck = (v: Vector3) => hull.worldToLocal(root.localToWorld(v));
    return {
      root,
      model,
      goal: (s: number) => {
        const goal = pose.goal(s);
        return { hand: deck(goal.hand), foot: deck(goal.foot) };
      },
    };
  };
  const teacher = actor(),
    pilot = actor();
  const grips: Vector3[] = [];
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    b.lesson!.elapsed = t * handover;
    b.turn = Math.sin(t * 7);
    hull.position.set(193 + Math.sin(t), 17.5 + 0.04 * Math.cos(t * 9), -863 + 8 * t);
    hull.rotation.set(0.04 * Math.sin(t * 11), 2 + 7 * t, 0.08 * Math.sin(t * 13), 'YXZ');
    for (const a of [teacher, pilot]) {
      animateLesson(a.model, hull, b, 0.016, a === teacher, false);
      for (const sign of [-1, 1]) {
        const { hand, foot } = a.goal(sign);
        expect(foot.y).toBeGreaterThanOrEqual(0.88599);
        expect(foot.y).toBeLessThan(1.007);
        expect(Math.abs(foot.x)).toBeLessThan(1.1);
        expect(Math.abs(foot.z)).toBeLessThan(0.065);
        const local = hand.sub(wheelCentre).applyAxisAngle(helmAxis, 0.61 * b.turn);
        if (t === 0 && a === teacher) grips.push(local);
        if (t === 1 && a === pilot) expect(grips[sign === -1 ? 0 : 1].distanceTo(local)).toBeLessThan(0.0001);
      }
    }
    expect(teacher.root.position.distanceTo(pilot.root.position)).toBeGreaterThan(0.9);
  }
});
