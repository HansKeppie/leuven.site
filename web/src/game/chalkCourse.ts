import { chalkComparison } from './chalkComparison.ts';
import { chalkFinish } from './chalkFinish.ts';
import * as T from 'three';
import type { Point } from '../../../shared/game.ts';
import type { Roster } from '../../../shared/presence.ts';
import { h } from '../ui/dom.ts';
import {
  chalkAt,
  chalkLane,
  chalkPoint,
  ChalkRun,
  laneClear,
  launchSide,
  stripe,
  type Direction,
  type GateRecord,
} from './chalkRun.ts';
import type { Translate } from './navigationLanguage.ts';
import type { StreetBike } from './pullCyclist.ts';
import type { RoadInput } from './powertrain.ts';
import { receiveStreetSun } from './streetLighting.ts';

// Two strokes form a chalk chevron. One, two and three bars distinguish
// the gates even when the colour is hard to see in the rain.
// Let the fractional edge extend beyond the nominal width at low angles.
const margin = 0.036;
function paint(run: ChalkRun, previous?: GateRecord) {
  const pos: number[] = [],
    rgb: number[] = [],
    strokes: number[] = [];
  const white = new T.Color('#fff7da'),
    mint = new T.Color('#61e8da'),
    yellow = new T.Color('#ffca49');
  function stroke(d: number, x: number, u: number, v: number, w: number, colour: T.Color) {
    const length = Math.hypot(u, v),
      half = (w * 0.5 + margin) / length;
    const p = (end: number, side: number) => {
      const along = end + (end * 2 - 1) * margin / length;
      const q = chalkPoint(d + along * u - side * half * v, x + along * v + side * half * u, run.dir);
      pos.push(q.x, 0, q.z);
      strokes.push((along - 0.5) * length, side * (w * 0.5 + margin), length * 0.5, w * 0.5);
      rgb.push(colour.r, colour.g, colour.b);
    };
    p(0, -1);
    p(0, 1);
    p(1, 1);
    p(1, 1);
    p(1, -1);
    p(0, -1);
  }
  for (const [i, { d, side }] of run.gates.entries()) {
    for (const sign of [-1, 1]) {
      const x = side + 0.76 * sign;
      stroke(d - 0.39, x, 0.49, 0, 0.097, white);
      stroke(d + 0.052, x, 0.001, 0.34 * sign, 0.093, white);
      for (let j = 0; j <= i; j++) stroke(d - 0.12 - j * 0.137, x + sign * 0.115, 0.001, sign * 0.15, 0.065, mint);
      stroke(d - 0.43, side + 0.243 * sign, 0.27, -0.264 * sign, 0.085, mint);
    }
  }
  stroke(stripe, -1.23, 0, 2.46, 0.136, white);
  for (const sign of [-1, 1]) {
    stroke(stripe - 0.34, 1.18 * sign, 0.4, 0, 0.105, yellow);
    for (let j = 0; j < 4; j++) stroke(stripe - 0.35, 0.15 * sign + j * 0.225 * sign, 0, 0.116 * sign, 0.124, yellow);
  }
  // Append the gold ticks last. Changing the draw range hides them
  // without allocating another material or adding a draw call.
  const gateVertices = pos.length / 3;
  if (previous) {
    for (const [i, offset] of previous.offsets.entries()) {
      const { d, side } = run.gates[i];
      const x = side + offset / 100;
      stroke(d - 0.67, x, 0.18, 0, 0.063, yellow);
      stroke(d - 0.5, x - 0.068, 0, 0.136, 0.044, yellow);
    }
  }
  const g = new T.BufferGeometry();
  g.setDrawRange(0, pos.length / 3);
  g.userData.gateVertices = gateVertices;
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  g.setAttribute('stroke', new T.Float32BufferAttribute(strokes, 4));
  const m = new T.Mesh(g, chalkFinish());
  m.name = 'Grote Markt · chalk gates';
  receiveStreetSun(m);
  return m;
}

type Motorcycle = { root: T.Object3D; front: T.Object3D; motor?: StreetBike['motor'] };
type Traffic = Iterable<{ root: T.Object3D; kind: string }>;

export function chalkCourse(scene: T.Scene, floor: (x: number, z: number) => number, t: Translate, focus: () => void) {
  let run: ChalkRun | undefined,
    marks: ReturnType<typeof paint> | undefined,
    revision = -1;
  let coast = false,
    requested = false,
    interrupted = false,
    paused = false,
    holding = false;
  const comparison = chalkComparison(t, focus);
  const front = new T.Vector3(),
    forward = new T.Vector3();
  const button = h('button', {
    class: 'roam-action chalk-run',
    hidden: true,
    onclick() {
      if (run && !run.result) {
        clear();
        coast = true;
      } else requested = true;
      focus();
    },
  });
  function clear() {
    comparison.clear();
    if (marks) {
      marks.removeFromParent();
      marks.material.dispose();
      marks.geometry.dispose();
      marks = undefined;
    }
    run = undefined;
    requested = false;
    interrupted = false;
    paused = false;
    holding = false;
  }
  function fill(label: string) {
    if (button.hidden !== !label) button.hidden = !label;
    if (label && button.textContent !== label) button.textContent = label;
  }
  function ahead(p: Point, radius: number) {
    if (!chalkLane(p, radius)) return false;
    if (!run?.previous || run.result) return true;
    return chalkAt(p, run.dir).along + radius >= run.previous.along - 0.32;
  }
  function occupied(bike: Motorcycle, traffic: Traffic, peers: Roster) {
    for (const a of traffic) {
      if (!a.root.visible || a.root === bike.root) continue;
      if (ahead(a.root.position, a.kind === 'driving' ? 2.35 : a.kind === 'cycling' ? 1.04 : 0.46)) return true;
    }
    for (const p of peers.values()) if (ahead(p, p.vehicle ? 2.45 : 0.51)) return true;
    return false;
  }
  function turned(bike: Motorcycle, dir: Direction) {
    const a = chalkPoint(0, 0, dir),
      b = chalkPoint(1, 0, dir);
    forward.set(1, 0, 0).applyQuaternion(bike.root.quaternion);
    return forward.x * (b.x - a.x) + forward.z * (b.z - a.z) > 0.94;
  }
  return {
    button,
    panel: comparison.panel,
    refresh: comparison.refresh,
    crossing(speed: number) {
      if (!run?.previous || run.result) return;
      return { dir: run.dir, along: run.previous.along - 0.7, speed: paused ? 0 : speed };
    },
    limit(input: RoadInput) {
      if (coast) {
        if (input.forward <= 0) coast = false;
        else {
          input.forward = 0;
          input.sprint = false;
        }
      }
      if (!run) return;
      // Holding the throttle must never become full acceleration because
      // someone entered the lane or the rider missed the stopping mark.
      if (run.result && !holding) return;
      if (paused || !run.previous || holding) {
        if (holding && input.forward <= 0) holding = false;
        input.forward = 0;
        input.sprint = false;
        input.brake = true;
        return;
      }
      const target = run.distance > 3.1 ? 3.5 : 1.75;
      input.forward = Math.min(input.forward, target / 34);
      input.sprint = false;
    },
    update(
      bike: Motorcycle | undefined,
      speed: number,
      grid: { positionOpen: (p: Point) => boolean },
      traffic: Traffic,
      peers: Roster,
      tiles: number,
    ) {
      if (!bike || bike.motor !== 'street' || !chalkLane(bike.root.position, 4.5)) {
        coast = false;
        if (run || interrupted || requested) clear();
        fill('');
        return '';
      }
      const launch = Math.abs(speed) < 0.13 ? launchSide(bike.root.position) : undefined;
      if (!run && !launch) {
        fill('');
        requested = false;
        interrupted = false;
        return '';
      }
      const blocked = occupied(bike, traffic, peers);
      const resumed = paused && !blocked;
      paused = !!run && !run.result && blocked;
      if (requested) {
        requested = false;
        if (launch && !blocked && laneClear(grid)) {
          const previous = run?.comparison(launch);
          clear();
          coast = false;
          run = new ChalkRun(launch);
          marks = paint(run, previous);
          if (previous) {
            const g = marks.geometry;
            comparison.start(previous, (enabled) => {
              g.setDrawRange(0, enabled ? g.getAttribute('position').count : g.userData.gateVertices);
            });
          }
          scene.add(marks);
          revision = -1;
        } else interrupted = true;
      }
      if (marks && revision !== tiles) {
        const p = marks.geometry.getAttribute('position');
        for (let i = 0; i < p.count; i++) p.setY(i, floor(p.getX(i), p.getZ(i)) + 0.018);
        p.needsUpdate = true;
        marks.geometry.computeVertexNormals();
        marks.geometry.computeBoundingSphere();
        revision = tiles;
      }
      if (run && !run.result) {
        fill(t('End chalk run (G)'));
        if (paused) return t('Lane occupied · waiting for a gap');
        if (!run.previous && !turned(bike, run.dir)) return t('Turn towards the arrows');
        // A stop imposed by a pedestrian is not a scored braking attempt.
        if (!resumed) run.update(bike.front.getWorldPosition(front), speed);
        comparison.update(run);
        if (run.result) holding = true;
        if (!run.result) {
          const dist = Math.round(run.distance * 10) / 10;
          return (
            t('Gates') +
            ' ' +
            run.passed +
            '/3 · ' +
            (dist >= 0
              ? t('Stop in') + ' ' + dist.toFixed(1) + ' m'
              : t('Past line') + ' ' + (-dist).toFixed(1) + ' m')
          );
        }
      }
      fill(
        !launch || blocked ? '' : launch === -1 ? t('Return run (G)') : run ? t('Ride again (G)') : t('Chalk run (G)'),
      );
      if (interrupted && !run) return t('Lane occupied · try again when clear');
      if (run?.result) {
        if (!holding && Math.abs(speed) > 1.2) {
          clear();
          return '';
        }
        const { steering, stop, cm } = run.result;
        const where = cm === 0 ? t('On the line') : Math.abs(cm) + ' cm ' + (cm > 0 ? t('long') : t('short'));
        return t('Gates') + ' ' + steering + '/60 · ' + t('Stop') + ' ' + stop + '/40 · ' + where;
      }
      return '';
    },
    dispose: clear,
  };
}
