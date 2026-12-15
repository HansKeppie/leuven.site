import { it, expect } from 'vitest';
import { WalkGrid } from '../../../shared/game.ts';
import { pigeon, scatter } from '../../../web/src/game/pigeons.ts';
import { activityModel } from '../../../web/src/game/livingObjects.ts';
const home = { x: 0, z: 0 };
const player = { x: 0, z: 3 };
const floor = (x: number, z: number) => 10 + x * 0.035 - z * 0.056;
function sample(i: number, time: number, flight?: ReturnType<typeof scatter>) {
  const parts: { kind: string; x: number; y: number; z: number; yaw: number; roll: number; scale: number }[] = [];
  pigeon(
    (kind, x, y, z, yaw, _colour, _pitch, roll = 0, scale = 1) => parts.push({ kind, x, y, z, yaw, roll, scale }),
    floor,
    home,
    (i * Math.PI * 2) / 3,
    i,
    time,
    flight,
  );
  return {
    body: parts[0],
    feet: parts.filter((o) => o.kind === 'pigeon foot'),
    wing: parts.find((o) => o.kind === 'wing')!,
  };
}
it('plants each foot without sliding on the slope, lifts it and takes another step', () => {
  const geometry = activityModel('pigeon foot');
  geometry.computeBoundingBox();
  expect(Math.abs(geometry.boundingBox!.min.y)).toBeLessThan(0.001);
  geometry.dispose();
  const steps = [0, 0];
  let previous = sample(1, 0);
  for (let k = 1; k <= 180; k++) {
    const now = sample(1, k / 60);
    const clear = now.feet.map((f) => f.y - floor(f.x, f.z));
    expect(Math.min(...clear)).toBeCloseTo(0, 6);
    for (const [j, foot] of now.feet.entries()) {
      const f = previous.feet[j];
      if (clear[j] < 1e-6 && f.y - floor(f.x, f.z) < 1e-6) {
        expect(Math.hypot(f.x - foot.x, f.z - foot.z)).toBeLessThan(1e-5);
        steps[j]++;
      }
    }
    previous = now;
  }
  expect(Math.min(...steps)).toBeGreaterThan(77);
});
it.each([15, 30, 60, 144])('takes off in succession and folds both wings just above the landing at %i fps', (fps) => {
  const time = 1797292200.367;
  const flight = scatter(home, player, time)!;
  const starts: number[] = [];
  for (let i = 0; i < 3; i++) {
    const rows = Array.from({ length: 5 * fps }, (_, j) => sample(i, time + j / fps, flight));
    const take = rows.findIndex((r) => r.wing.scale > 0.8),
      land = rows.findIndex((r, j) => j > take && r.wing.scale <= 0.63001);
    starts.push(take);
    expect(land).toBeGreaterThan(take + fps * 3);
    const spread = rows.filter((r) => r.wing.scale === 1);
    const stroke = spread.map((r) => Math.sin(r.wing.roll));
    expect(Math.min(...stroke)).toBeLessThan(-0.25);
    expect(Math.max(...stroke)).toBeGreaterThan(0.88);
    const coast = stroke.slice(Math.ceil(stroke.length * 0.44), Math.floor(stroke.length * 0.61));
    expect(Math.max(...coast) - Math.min(...coast)).toBeLessThan(0.025);
    const toes = rows[land].feet.map((f) => f.y - floor(f.x, f.z));
    expect(Math.min(...toes)).toBeLessThan(0.001);
    expect(Math.max(...toes)).toBeLessThan(0.013);
    const body = rows[land].body;
    expect(Math.hypot(body.x - flight.perch.x, body.z - flight.perch.z)).toBeCloseTo(0.51, 4);
  }
  expect(new Set(starts).size).toBe(3);
});
it('finds an open lane beside a wall and skips a launch from a confined patch', () => {
  const grid = { x0: -20, z0: -20, width: 40, height: 40, step: 1 };
  const nav = new WalkGrid(grid, new Uint8Array(200).fill(255), [{ x: 0, z: -5, radius: 1.9, parts: [] }]);
  const trip = scatter(home, player, 3, nav)!;
  expect(Math.abs(trip.perch.x)).toBeGreaterThan(3);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 320; j++) {
      const at = sample(i, 3 + j / 60, trip);
      expect(nav.positionOpen(at.body)).toBe(true);
    }
  expect(scatter(home, player, 3, new WalkGrid(grid, new Uint8Array(200)))).toBeUndefined();
});
