import { expect, it } from 'vitest';
import { clearPath, type Explorer } from '../../../shared/game.ts';
import { cycleMotion, cycleStep, mount, parkBike } from '../../../web/src/game/cycling.ts';
import { StationCircuit } from '../../../web/src/game/stationCircuit.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const input = (p: Explorer) => ({ forward: 0, strafe: 0, yaw: p.yaw, pitch: 0, sprint: false });
it('marks a continuous loop with three checkpoints and a clear return to Leuven station', () => {
  const lap = new StationCircuit(true, false);
  expect(new StationCircuit(false, true).path.slice(0, -1)).toEqual(lap.path.slice(0, -1).reverse());
  expect(lap.path).toHaveLength(4);
  expect(lap.start).toMatchObject(lap.path[3]);
  for (const [i, to] of lap.path.entries()) {
    const from = lap.path.at(i - 1)!;
    const len = Math.hypot(to.x - from.x, to.z - from.z);
    for (let d = -3; d <= 3; d += .25) {
      const offset = (p: Explorer | typeof to) => ({
        x: p.x + (to.z - from.z) * d / len, z: p.z - (to.x - from.x) * d / len,
      });
      expect(clearPath(nav, offset(from), offset(to), .05)).toBe(true);
    }
  }
});

it.each([15, 60])('rides both ways with real bike acceleration, steering and braking at %i fps', fps => {
  for (const clockwise of [true, false]) {
    const circuit = new StationCircuit(clockwise, !clockwise);
    const p = { ...circuit.start, pitch: 0, riding: false, velocity: 0 };
    expect(mount(nav, p, p.yaw)).toBe(p.yaw);
    const bike = { ...cycleMotion(p.yaw), circuit };
    circuit.assist = true;
    const visits = [];
    for (let i = 0; i < 60 * fps && !circuit.finished; i++) {
      const next = circuit.pin;
      const control = input(p);
      circuit.guide(nav, p, control, bike.yaw, 1 / fps);
      cycleStep(bike, nav, () => 0, p, control, 1 / fps);
      if (circuit.advance(nav, p, 1 / fps)) visits.push(next);
    }
    expect(visits).toEqual(circuit.path);
    expect(circuit.finished).toBe(true);
    expect(p.velocity).toBe(0);
    expect(circuit.status.includes(':')).toBe(!clockwise);
  }
});

it('ignores a missed checkpoint, yields to manual steering and leaves no circuit on the parked bike', () => {
  const circuit = new StationCircuit(false, true);
  const p = { ...circuit.start, pitch: 0, riding: false, velocity: 0 };
  expect(circuit.advance(nav, { ...p, ...circuit.path[1] }, 1)).toBe(false);
  expect(circuit.advance(nav, { ...p, ...circuit.pin }, 0)).toBe(false);
  circuit.assist = true;
  const control = { ...input(p), strafe: 1 };
  circuit.guide(nav, p, control, p.yaw, .05);
  expect(circuit.assist).toBe(false);
  expect(control.forward).toBe(0);
  expect(circuit.status).toBe('Cycling circuit · 0 / 3 · 0:00');
  expect(parkBike(p, { ...cycleMotion(p.yaw), circuit }).bike.circuit).toBeUndefined();
  // Cutting east-west through the memorial must not be suggested.
  expect(circuit.route(nav, { x: 1002, z: -130 })).toBeUndefined();
});
