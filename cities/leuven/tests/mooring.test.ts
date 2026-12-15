import { expect, it } from 'vitest';
import { landing, quay, slip } from '../../../shared/vaartkom.ts';
import { afloat, castOff, recoverBoat, steer } from '../../../web/src/game/boating.ts';
import { launchAt, dijle, crossDeck, transferBoat, inReach } from '../../../web/src/game/mooring.ts';

it('keeps the original landing and only offers Dijle at the west end of the pier', () => {
  expect(launchAt(landing)).toBeUndefined();
  expect(launchAt(quay(19, 2.4))).toBeUndefined();
  expect(launchAt(quay(13.46, 2.23))).toBe(dijle);
  expect(launchAt(dijle.step)).toBe(dijle);
});

it('blocks exactly the other boat and restores its actual berth after a trip', () => {
  const { berth } = dijle;
  expect(afloat(berth.u, berth.d, berth.heading)).toBe(false);
  expect(afloat(berth.u, berth.d, berth.heading, dijle)).toBe(true);
  expect(afloat(slip.u, slip.d, slip.heading, dijle)).toBe(false);
  expect(afloat(slip.u, slip.d, slip.heading)).toBe(true);
});

it.each([14, 60, 120])('clears the neighbouring slip, steers and docks at %d fps', (fps) => {
  const p = { ...dijle.step, velocity: 0, riding: false, pitch: 0 };
  const b = castOff(false, dijle);
  const cross = () => {
    while (b.transfer) {
      const { u, d } = b;
      transferBoat(b, p, 1 / fps);
      expect(Math.hypot(u - b.u, d - b.d)).toBeLessThan(3 / fps);
      expect(afloat(b.u, b.d, b.heading, b.vessel)).toBe(true);
    }
  };
  crossDeck(b, p);
  cross();
  expect(inReach(b)).toBe(true);
  steer(b, p, { forward: 1, strafe: 0, pitch: 0, yaw: 0, sprint: false }, 2);
  expect(b.u).toBeGreaterThan(slip.u);
  expect(inReach(b)).toBe(false);
  expect(recoverBoat(b, p).vessel).toBe(dijle);
  Object.assign(b, dijle.approach, { heading: Math.PI, speed: 5 });
  expect(inReach(b)).toBe(false);
  b.speed = 1;
  expect(inReach(b)).toBe(true);
  crossDeck(b);
  cross();
  expect(b).toMatchObject(dijle.berth);
  expect(p.x).toBeCloseTo(dijle.step.x, 4);
  expect(p.z).toBeCloseTo(dijle.step.z, 4);
});
