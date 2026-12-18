import { expect, it } from 'vitest';
import { tilesCity } from '../../../server/src/core/load.ts';
import { approachSurvey, scanApproach } from '../bake/approachSurvey.ts';
it('separates legitimate crossing heights but flags a split, a step and floating paint with location links', () => {
  const crossing = { a: { x: 0, z: 0 }, b: { x: 0, z: -8 }, ring: true };
  const scan = (ring: boolean, jump = 0, road = 0, paint = 0) =>
    scanApproach({ ...crossing, ring }, (_x, z, upper) => {
      const y = upper ? 7 : 1;
      const step = z < -2 ? jump : 0;
      return { contact: y + step, road: y + step + road, soil: 1, paint: 1 + paint };
    }).faults.map((q) => q.issue + ' ' + q.link);
  for (const level of [true, false]) {
    expect(scan(level)).toEqual([]);
    expect(scan(level, 0.119)).toEqual([]);
    expect(scan(level, 0.121)).toHaveLength(3);
    expect(scan(level, 0.121)[1]).toMatch(/step .*https:\/\/leuven.site\/\?roam=0.00000,-2.10000/);
    expect(scan(level, 0, -0.8)[0]).toContain('wheel vs road');
    expect(scan(level, 0, 0, 0.15)[0]).toContain('paint vs soil');
  }
});
it.runIf(tilesCity() === 'leuven')(
  'checks the steep Gasthuisberg approaches and both levels at Brusselsepoort',
  () => {
    const r = approachSurvey();
    expect(r.routes).toBe(39);
    expect(r.samples).toBeGreaterThan(10000);
    expect(r.painted).toBeGreaterThan(8000);
    // The survey found one existing motorway joint on the pinned map.
    // Keep the three published probe positions visible until it is refitted.
    const known = [
      [-1887.59162, -642.18435, 1.334],
      [-1888.3125, -642.53125, 1.414],
      [-1889.03338, -642.87815, 1.493],
    ];
    const unexpected = r.faults.filter(
      (q) =>
        !known.some(
          ([x, z, max]) => q.issue === 'road step' && Math.hypot(q.x - x, q.z - z) < 0.001 && q.error <= max,
        ),
    );
    expect(unexpected).toEqual([]);
    expect(r.peak).toBeLessThanOrEqual(1.493);
  },
  20000,
);
