import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { it, expect } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { busChassis } from '../../../web/src/game/busMotion.ts';

const dir = tilesDir();
const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8')).map(streetRoute);
async function vehicle(floor: (x: number, z: number) => number) {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Stadsbus.glb')).buffer,
    '',
  );
  const update = busChassis(scene, floor);
  const tyres = ['FrontLeft', 'FrontRight', 'RearLeft', 'RearRight'].map(
    (s) => scene.getObjectByName('Tyre' + s) as Mesh,
  );
  const doors = ['DoorFront', 'DoorBack'].map((s) => scene.getObjectByName(s) as Mesh);
  return { scene, update, tyres, doors };
}
it.runIf(tilesCity() === 'leuven' && existsSync(join(dir, 'height.bin.gz')))(
  'clears the pavement through both door sweeps at all 224 bus calls',
  async () => {
    const floor = readStreetGround(dir);
    const { update, tyres, doors } = await vehicle(floor);
    const corners = doors.map((door) => {
      const a = door.geometry.attributes.position;
      const points = Array.from({ length: a.count }, (_, i) => new Vector3().fromBufferAttribute(a, i));
      const low = Math.min(...points.map((p) => p.y));
      return points.filter((p) => p.y < low + 0.001);
    });
    let calls = 0,
      gap = 0,
      clearance = Infinity;
    for (const route of routes) {
      const bus = new BusTrip(route, new Path(route.points), 0);
      for (const [i] of route.stops.entries()) {
        bus.arrive(i);
        for (let j = 0; j <= 16; j++) {
          update(bus, j ? 0.05 : 0);
          for (const [k, door] of doors.entries()) {
            for (const pt of corners[k]) {
              const { x, y, z } = door.localToWorld(pt.clone());
              clearance = Math.min(clearance, y - floor(x, z));
            }
          }
        }
        for (const wheel of tyres) {
          const { x, y, z } = wheel.getWorldPosition(new Vector3());
          gap = Math.max(gap, Math.abs(y - 0.49 - floor(x, z)));
        }
        expect(doors[1].position.z - doors[0].position.z).toBeCloseTo(1.21);
        bus.wait = 0.84;
        for (let k = 0; k < 8; k++) update(bus, 0.1);
        expect(doors[0].position.length() + doors[1].position.length()).toBe(0);
        calls++;
      }
    }
    expect(calls).toBe(224);
    expect(clearance).toBeGreaterThan(0.12);
    expect(clearance).toBeLessThan(0.4);
    expect(gap).toBeLessThan(0.002);
  },
);
it.each([30, 60, 120])(
  'rolls four separate tyres through the station bend at %i fps and parks with doors clear',
  async (hz) => {
    const floor = (x: number, z: number) => 0.061 * x + 0.025 * z + 0.025 * Math.cos(0.42 * x + 0.5 * z);
    const { update, tyres, doors } = await vehicle(floor);
    for (const tyre of tyres) {
      const bounds = new Box3().setFromObject(tyre);
      expect(bounds.min.y).toBeCloseTo(0, 4);
      expect(bounds.max.y).toBeCloseTo(0.98, 4);
      expect(bounds.max.x - bounds.min.x).toBeGreaterThan(0.28);
    }
    const route = routes.find((r) => r.destination === 'Leuven Engels Plein' && r.line === '2')!;
    const path = new Path(route.points);
    const bus = new BusTrip(route, path, path.nearest({ x: 979.3, z: -146.23 }).at);
    const dt = 1 / hz;
    update(bus, 0);
    const hub = (m: Mesh) => m.getWorldPosition(new Vector3());
    let gap = 0,
      spin = 0,
      bend = 0,
      rate = 0,
      bank = 0;
    let stopped = 0,
      restarted = 0;
    for (let j = 0; j < 90 * hz; j++) {
      const prev = tyres.map((m) => ({ p: hub(m), spin: m.rotation.x, steer: m.rotation.y }));
      const last = bus.s;
      bus.step(dt, true);
      const steer = update(bus, dt);
      for (const [i, w] of tyres.entries()) {
        const p = hub(w),
          b = prev[i];
        gap = Math.max(gap, Math.abs(p.y - 0.49 - floor(p.x, p.z)));
        spin = Math.max(spin, Math.abs((b.spin - w.rotation.x) * 0.49 - p.distanceTo(b.p)));
        rate = Math.max(rate, Math.abs(w.rotation.y - b.steer) * hz);
        bank = Math.max(bank, Math.abs(w.position.y - 0.49));
        if (i < 2 && Math.abs(w.rotation.y) > 0.15) {
          bend = Math.max(bend, Math.abs(w.rotation.y));
          if (Math.sign(w.rotation.y) !== Math.sign(steer)) throw Error('Driver steering away from the turn');
        }
      }
      if (bus.s !== last) {
        if (doors[1].position.z !== 0) throw Error('Moving with open doors');
        if (stopped && ++restarted > hz) break;
      } else if (doors[1].position.z > 0.6) stopped++;
    }
    expect(gap).toBeLessThan(0.001);
    expect(spin).toBeLessThan(0.0001);
    expect(bend).toBeGreaterThan(0.32);
    expect(rate).toBeLessThan(1.95);
    expect(0.49 + bank + 0.49).toBeLessThan(1.036);
    expect(stopped).toBeGreaterThan(hz * 4);
    expect(restarted).toBeGreaterThan(hz);
    const before = tyres.map((w) => w.rotation.x);
    bus.arrive(bus.stop);
    update(bus, dt);
    expect(tyres.map((w) => w.rotation.x)).toEqual(before);
  },
);
