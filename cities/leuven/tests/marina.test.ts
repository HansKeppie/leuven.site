import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { playableGrid } from './playableGrid.ts';
import { Marina, berths, styles } from '../../../web/src/game/marina.ts';
import { afloat, castOff, recoverBoat, steer } from '../../../web/src/game/boating.ts';
import { crossDeck, transferBoat, destination } from '../../../web/src/game/mooring.ts';

it('fits every stern approach to a clear point on the correct quay', () => {
  const grid = playableGrid();
  const live = tilesCity() === 'leuven' && existsSync(join(tilesDir(), 'walk-clearance.bin.gz'));
  const floor = live ? readStreetGround(tilesDir()) : undefined;
  const marina = new Marina();
  for (const [i, { step }] of berths.entries()) {
    expect(grid.positionOpen(step)).toBe(true);
    expect(marina.board(step)).toBe(marina.fleet[i]);
    if (floor) expect(step.height).toBeCloseTo(floor(step.x, step.z), 2);
  }
});

it('matches the three seating platforms, cushions and steps to exported Blender faces', async () => {
  const file = readFileSync('cities/leuven/static/game/Haven.glb');
  const model = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '');
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  for (const [i, { seat, steps }] of styles.entries()) {
    const mesh = model.scene.getObjectByName('Jacht' + i) as Mesh;
    const top = (x: number, z: number) => {
      ray.ray.origin.set(x, 5, z);
      return ray.intersectObject(mesh)[0].point.y;
    };
    expect(top(0.338, 4.35)).toBeCloseTo(seat.y, 3);
    expect(top(0, seat.z)).toBeCloseTo(seat.y + 0.496, 3);
    for (const side of [-1, 1]) {
      let y = 0.962;
      for (let j = 0; j < steps; j++) {
        const next = top(side * (1.46 - ((j + 0.5) * 1.04) / steps), 4.35);
        expect(next - y).toBeGreaterThan(0.04);
        expect(next - y).toBeLessThan(0.28);
        y = next;
      }
    }
  }
});

it('retains the identity, wheel slot and collision of all 21 boats when moved to either visitor berth', () => {
  for (const [index] of new Marina().fleet.entries()) {
    const m = new Marina(),
      hull = m.fleet[index],
      b = castOff(false, hull);
    const group = m.groups[styles.indexOf(hull.style!)];
    const slot = group.indexOf(hull);
    const p = { ...hull.step, riding: false, velocity: 0, pitch: 0 };
    const trip = () => {
      while (b.transfer) {
        transferBoat(b, p, 1 / 20);
        if (!afloat(b.u, b.d, b.heading, b.vessel)) throw Error('Blocked at ' + hull.name + ' ' + b.u + ',' + b.d);
      }
    };
    for (const visitor of berths.slice(-2)) {
      const former = hull.berth;
      crossDeck(b, p);
      trip();
      for (let h = 0; h < 36; h++) expect(afloat(b.u, b.d, (Math.PI * h) / 18, hull)).toBe(true);
      expect(recoverBoat(b, p).marina).toBe(m);
      Object.assign(b, visitor.approach, { heading: Math.PI * 0.73 });
      expect(destination(b)).toBe(visitor);
      crossDeck(b);
      trip();
      expect(group[slot]).toBe(hull);
      expect(m.board(p)).toBe(hull);
      expect(m.empty.size).toBe(2);
      expect(afloat(former.u, former.d, former.heading, undefined, m)).toBe(true);
      expect(afloat(b.u, b.d, b.heading, undefined, m)).toBe(false);
      expect(afloat(b.u, b.d, b.heading, hull)).toBe(true);
    }
  }
});

it('gives the taller cruiser a wider turning circle than the low cabin or the open cockpit', () => {
  const m = new Marina();
  const radii = m.groups.map(([hull]) => {
    const b = {
      ...castOff(false, hull),
      u: 210,
      d: 15,
      heading: 0,
      turn: 1,
      throttle: 1,
      speed: 6.25 * hull.style!.speed,
    };
    const p = { ...hull.step, riding: false, velocity: 0, pitch: 0 };
    steer(b, p, { forward: 1, strafe: 1, pitch: 0, yaw: 0, sprint: false }, 0.3);
    return (b.speed * 0.3) / b.heading;
  });
  expect(radii[1]).toBeGreaterThan(radii[0]);
  expect(radii[0]).toBeGreaterThan(radii[2]);
  expect(new Set(styles.map((s) => s.spread)).size).toBe(3);
});
