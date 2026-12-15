import { expect, it } from 'vitest';
import { gamepad } from '../../../web/src/game/gamepad.ts';

function controls() {
  const standard = {
    index: 1,
    connected: true,
    mapping: 'standard' as const,
    axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false, touched: false, value: 0 })),
  };
  const pad = gamepad(() => [null, { ...standard, index: 0, mapping: '' }, standard]);
  return { pad, standard };
}

it('keeps drifting sticks still, normalises the diagonals and drops the whole sample on disconnect', () => {
  const { pad, standard } = controls();
  standard.axes = [0.1, 0.12, 0.08, -0.05];
  pad.poll();
  expect(pad.poll()?.strafe).toBe(0);
  standard.axes = [1, -1, 0.74, 0];
  const p = pad.poll()!;
  expect(Math.hypot(p.forward, p.strafe)).toBeCloseTo(1);
  expect(p.x).toBeGreaterThan(0.5);
  standard.connected = false;
  expect(pad.poll()).toBeUndefined();
  expect(pad.connected).toBe(false);
  standard.connected = true;
  expect(pad.poll()).toBeUndefined();
  standard.axes = [0, 0, 0, 0];
  pad.poll();
  expect(pad.poll()?.x).toBe(0);
});

it('triggers an action only once per press and requires release after opening a menu', () => {
  const { pad, standard } = controls();
  pad.poll();
  standard.buttons[0].pressed = true;
  expect(pad.poll()?.interact).toBe(true);
  expect(pad.poll()?.interact).toBe(false);
  pad.reset();
  expect(pad.poll()).toBeUndefined();
  standard.buttons[0].pressed = false;
  pad.poll();
  standard.buttons[0].pressed = true;
  expect(pad.poll()?.interact).toBe(true);
});
