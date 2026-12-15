import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { Practice, stations, stroke } from '../../../web/src/game/rowing.ts';
import { Marina } from '../../../web/src/game/marina.ts';
import { crossDeck, inReach, transferBoat, dockLabel } from '../../../web/src/game/mooring.ts';
import { afloat, castOff, cruiseStatus, recoverBoat, steer } from '../../../web/src/game/boating.ts';

const captain = () => ({ x: 0, z: 0, yaw: 0, pitch: 0, riding: false, velocity: 0 });
it('drives both slides together through the catch, drive, feather and backwater strokes', () => {
  for (const turn of [0, 0.5, 1]) {
    const catchPose = stroke(0, turn);
    for (let i = 0; i < 100; i++) {
      const row = stroke(i * 0.01, turn);
      expect(row.pose.hip.z).toBe(row.slide);
      for (const [j, side] of [1, -1].entries()) {
        const { gate, rotation, blade } = row.oars[j];
        const { hand, foot } = row.pose.goal(side);
        expect(new Vector3(-0.608, 0, 0).applyEuler(rotation).add(gate).distanceTo(hand)).toBeLessThan(0.001);
        expect(foot).toEqual(catchPose.pose.goal(side).foot);
        if (i === 30) expect(blade.y).toBeLessThan(0);
        if (i === 69) {
          expect(blade.y).toBeGreaterThan(0.24);
          expect(rotation.x).toBeGreaterThan(1.48);
        }
        for (const z of stations) {
          const tip = new Vector3(2.022, 0.12, 0.012).applyEuler(rotation).add(gate);
          expect(Math.hypot(tip.x, tip.z + z)).toBeLessThan(3.64);
        }
      }
    }
  }
  expect(stroke(0.45, 0).slide).toBeCloseTo(-0.415);
});

it.each([14, 60, 120])(
  'reaches either end at %i Hz, turns before the launch and leaves the crew room on reset',
  (hz) => {
    const marina = new Marina(),
      row = (marina.practice = new Practice());
    const dt = 1 / hz;
    let low = Infinity,
      high = -Infinity;
    for (let i = 0; i < 38 * hz; i++) {
      row.update(dt);
      low = Math.min(row.u, low);
      high = Math.max(row.u, high);
    }
    expect(low).toBeLessThan(18.57);
    expect(high).toBeGreaterThan(43.93);
    row.u = 24;
    const boat = { ...castOff(false, undefined, marina), u: 35, d: row.d, heading: Math.PI };
    const p = captain();
    expect(afloat(boat.u, boat.d, boat.heading, undefined, marina)).toBe(true);
    for (let i = 0; i < 8 * hz; i++) {
      steer(boat, p, { forward: 1, strafe: 0, yaw: 0, pitch: 0, sprint: true }, dt);
      row.update(dt, boat);
      if (!afloat(boat.u, boat.d, boat.heading, undefined, marina)) throw new Error('boats overlapped');
    }
    expect(boat.blocked).toBeGreaterThan(0);
    expect(boat.u - row.u).toBeGreaterThanOrEqual(3.64 + 2.65);
    for (const vessel of [undefined, marina.fleet[11]]) {
      const reset = recoverBoat({ ...castOff(false, vessel, marina), u: row.u }, p);
      expect(afloat(reset.u, reset.d, reset.heading, vessel, marina)).toBe(true);
    }
  },
);

it.each([14, 60, 120])('yields the crossing for all neighbouring yachts both ways at %i Hz', (hz) => {
  const dt = 1 / hz;
  let paused = false;
  for (const i of [0, 1, 10, 11, 12])
    for (const phase of [0, 4, 8, 14, 18, 24]) {
      const marina = new Marina(),
        row = (marina.practice = new Practice());
      row.update(phase);
      const ship = marina.fleet[i],
        boat = castOff(false, ship),
        p = captain();
      function transfer() {
        for (let t = 0; t < hz * 42 && boat.transfer; t++) {
          transferBoat(boat, p, dt);
          row.update(dt, boat);
          if (
            boat.transfer &&
            boat.transfer.time === boat.transfer.aboard &&
            cruiseStatus(boat, 0) === 'Waiting for rowers'
          )
            paused = true;
          for (const a of [-3.4, 0, 3.87]) {
            if (row.blocks(boat.u + a * Math.cos(boat.heading), boat.d + a * Math.sin(boat.heading), 0.87))
              throw new Error('crossing ' + JSON.stringify({ i, phase, row: row.u, u: boat.u, d: boat.d, t }));
          }
        }
        expect(boat.transfer).toBeUndefined();
      }
      crossDeck(boat, p);
      transfer();
      for (let i = 0; i < hz * 28 && !inReach(boat); i++) {
        if (dockLabel(boat) !== 'Waiting for rowers') throw new Error('no queue prompt');
        row.update(dt, boat);
      }
      expect(inReach(boat)).toBe(true);
      crossDeck(boat);
      transfer();
      expect(boat.u).toBeCloseTo(ship.berth.u);
    }
  expect(paused).toBe(true);
});
