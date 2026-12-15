import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { it, expect } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { terrainMesh } from '../bake/roadMesh.ts';
import { playableGrid } from './playableGrid.ts';
import { lightPosts, squarePlantings } from '../../../shared/beckerRemy.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { BusTrip, streetRoute, boardingPoint } from '../../../web/src/game/busTrip.ts';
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
  'fits tyres, both door sweeps and the boarding path to the rendered grade at all 237 calls',
  async () => {
    const floor = readStreetGround(dir);
    const nav = playableGrid().withFixtures([...lightPosts, ...squarePlantings.flatMap(footprints)]);
    const ground = terrainMesh();
    const { scene, update, tyres, doors } = await vehicle(floor);
    const corners = doors.map((door) => {
      const a = door.geometry.attributes.position;
      const points = Array.from({ length: a.count }, (_, i) => new Vector3().fromBufferAttribute(a, i));
      const low = Math.min(...points.map((p) => p.y));
      return points.filter((p) => p.y < low + 0.001);
    });
    let calls = 0,
      gap = 0,
      treadGap = 0,
      clearance = Infinity,
      heightError = 0;
    const grade = (x: number, z: number) => {
      const y = ground(x, z);
      if (y === undefined) throw Error(`No land under bus call at ${x}, ${z}`);
      heightError = Math.max(heightError, Math.abs(y - floor(x, z)));
      return y;
    };
    for (const route of routes) {
      const bus = new BusTrip(route, new Path(route.points), 0);
      for (const [i] of route.stops.entries()) {
        bus.arrive(i);
        for (let j = 0; j <= 16; j++) {
          update(bus, j ? 0.05 : 0);
          for (const [k, door] of doors.entries()) {
            for (const pt of corners[k]) {
              const { x, y, z } = door.localToWorld(pt.clone());
              clearance = Math.min(clearance, y - grade(x, z));
            }
          }
        }
        for (const wheel of tyres) {
          const { x, y, z } = wheel.getWorldPosition(new Vector3());
          gap = Math.max(gap, Math.abs(y - 0.49 - grade(x, z)));
          // A tilted tyre touches the road off-centre. Include all four
          // strips of tread on the 49 cm rolling surface.
          const rim = wheel.geometry.attributes.position, p = new Vector3();
          let contact = Infinity;
          for (let k = 0; k < rim.count; k++) {
            p.fromBufferAttribute(rim, k);
            if (p.y * p.y + p.z * p.z < 0.48 ** 2) continue;
            p.applyMatrix4(wheel.matrixWorld);
            if (p.y < y - 0.45) contact = Math.min(contact, p.y - grade(p.x, p.z));
          }
          treadGap = Math.max(treadGap, Math.abs(contact));
        }
        // Follow the actual front or middle doorway from the cabin floor
        // to the boarding marker. Probe the intervening pavement every 5 cm.
        const marker = boardingPoint({ route, index: i }, (p) => nav.positionOpen(p))!;
        const { x, z, heading } = bus.position;
        const forward = (marker.x - x) * Math.sin(heading) + (marker.z - z) * Math.cos(heading);
        const sill = scene.localToWorld(new Vector3(1.236, 0.38, -forward));
        const rise = sill.y - grade(sill.x, sill.z);
        expect(rise, marker.name).toBeGreaterThan(0.12);
        expect(rise, marker.name).toBeLessThan(0.5);
        const dx = marker.x - sill.x, dz = marker.z - sill.z;
        const steps = Math.ceil(Math.hypot(dx, dz) / 0.05);
        for (let j = 1; j <= steps; j++) grade(sill.x + (dx * j) / steps, sill.z + (dz * j) / steps);
        expect(doors[1].position.z - doors[0].position.z).toBeCloseTo(1.21);
        bus.wait = 0.84;
        for (let k = 0; k < 8; k++) update(bus, 0.1);
        expect(doors[0].position.length() + doors[1].position.length()).toBe(0);
        calls++;
      }
    }
    expect(calls).toBe(237);
    expect(heightError).toBeLessThan(0.0001);
    expect(clearance).toBeGreaterThan(0.12);
    expect(clearance).toBeLessThan(0.4);
    expect(gap).toBeLessThan(0.002);
    expect(treadGap).toBeLessThan(0.02);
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
