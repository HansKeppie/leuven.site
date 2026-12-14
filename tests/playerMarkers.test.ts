import { expect, it } from 'vitest';
import { cityPin, streetPin } from '../web/src/game/playerMarkers.ts';

const center = { x: 20, z: -35 };

it('shows dots inside the minimap and keeps distant players on the correct bearing', () => {
  const close = streetPin(center, { x: 40, z: -35 }, 60, []);
  expect(close).toMatchObject({ x: 20, y: 0, outside: false });
  expect(streetPin(center, { x: 80, z: -35 }, 60, []).outside).toBe(false);
  const far = streetPin(center, { x: 1020, z: -1035 }, 60, []);
  expect(far.outside).toBe(true);
  expect(far.angle).toBeCloseTo(-Math.PI / 4);
  expect(Math.hypot(far.x, far.y)).toBeCloseTo(53);
  expect(far.x).toBeCloseTo(-far.y);
  const behind = streetPin(center, { x: 2020, z: -2035 }, 60, [far]);
  expect(behind.angle).toBe(far.angle);
  expect(Math.hypot(far.x - behind.x, far.y - behind.y)).toBeGreaterThan(10);
});

it('keeps friends sharing a spawn visible around the self pointer', () => {
  const here = streetPin(center, center, 60, []);
  const other = streetPin(center, center, 60, [here]);
  expect(Math.hypot(here.x, here.y)).toBeGreaterThan(9);
  expect(other).not.toEqual(here);
});

it('projects visible positions and clamps all edges, including players behind a tilted camera', () => {
  for (const [w, h] of [
    [360, 780],
    [1280, 800],
    [720, 320],
  ]) {
    const pin = (x: number, y: number, d = 1) => cityPin({ x, y, w: d }, w, h);
    expect(pin(0, 0)).toMatchObject({ x: w / 2, y: h / 2, outside: false });
    expect(pin(0.5, 0, 2).x).toBeCloseTo(w * 0.625);
    for (const depth of [0, 1, -1]) {
      expect(pin(-10, 0, depth).x).toBeLessThan(50);
      expect(pin(10, 0, depth).x).toBeGreaterThan(w - 50);
      expect(pin(0, 5, depth).y).toBeLessThan(100);
      expect(pin(0, -5, depth).y).toBeGreaterThan(h / 2);
      const p = pin(-8, -11, depth);
      expect(p.outside).toBe(true);
      expect(p.x).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(h);
      expect(p.angle).toBeCloseTo(Math.atan2(11 * h, -8 * w));
      expect(Number.isFinite(pin(0, 0, depth).x)).toBe(true);
    }
  }
});
