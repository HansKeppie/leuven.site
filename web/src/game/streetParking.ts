import { garages } from './motorcycles.ts';
import type { Motor } from './powertrain.ts';
import { footprints, Neighbourhood, type Site } from '../../../shared/livingCity.ts';
import { clearPath, type Explorer, type Fixture, type Point, type WalkGrid } from '../../../shared/game.ts';
import { mount } from './cycling.ts';

export type Bay = Point & {
  site: Site;
  yaw: number;
  key: string;
  style: number;
  bit: number;
  bike: boolean;
  fixtures: Fixture[];
  prop?: number;
  motor?: Motor;
};

export function along(b: Bay, x: number, z: number) {
  return { x: b.x + x * Math.cos(b.yaw) + z * Math.sin(b.yaw), z: b.z - x * Math.sin(b.yaw) + z * Math.cos(b.yaw) };
}

// One identity per parked frame, including the individual bikes in a rack.
// The renderer and both seasonal walk grids share the same vacancy flags.
export class StreetParking {
  private index = new Neighbourhood<Bay>();
  private byKey = new Map<string, Bay>();
  private masks = new Map<Site, number>();
  private local = new Set<string>();
  private remote = new Set<string>();
  readonly motors: Bay[] = [];
  readonly missingProps = new Set<number>();
  readonly fixtures: Fixture[] = [];
  revision = 0;
  constructor(sites: Site[]) {
    sites.forEach((site, i) => {
      const fixtures = footprints(site);
      this.fixtures.push(...fixtures);
      this.add(site, i, fixtures);
    });
  }
  addMotors() {
    garages.forEach(({ x, z, yaw, motor }, i) => {
      const site: Site = ['bike', x, z, yaw + Math.PI / 2, 0];
      const fixtures = footprints(site);
      this.fixtures.push(...fixtures);
      this.add(site, i, fixtures, undefined, motor);
    });
  }
  addProp(x: number, z: number, yaw: number, i: number) {
    this.add(['bike', x, z, yaw, 0], i, [], i);
  }
  private add(site: Site, i: number, fixtures: Fixture[], prop?: number, motor?: Motor) {
    const [kind, x, z, yaw, seed] = site;
    const bike = kind === 'bike' || kind === 'rack' || kind === 'cargo' || kind === 'fallen';
    if (!bike && kind !== 'car' && kind !== 'taxi' && kind !== 'van') return;
    if (kind !== 'rack') for (const f of fixtures) f.vacant = false;
    const variant = seed % 2;
    const row = kind === 'rack' ? [-0.56, 0.02, ...(variant ? [0.59] : [])] : [0];
    row.forEach((offset, j) => {
      const style = kind === 'rack' ? [variant, 2, 3][j] : kind === 'car' ? seed % 4 : kind === 'van' ? 3 : variant;
      const group =
        motor === 'street'
          ? 5
          : motor === 'mx'
            ? 6
            : prop !== undefined
              ? 1
              : kind === 'cargo'
                ? 2
                : kind === 'taxi'
                  ? 3
                  : kind === 'car' && style === 3
                    ? 4
                    : 0;
      const key = (bike ? 'cycling' : 'driving') + ':-' + (70000000 + group) + ':' + (i * 3 + j);
      const bay = {
        site,
        x: x + offset * Math.sin(yaw),
        z: z + offset * Math.cos(yaw),
        yaw,
        key,
        style,
        bit: 1 << j,
        bike,
        fixtures,
        prop,
        motor,
      };
      if (motor) this.motors.push(bay);
      this.index.add(bay.x, bay.z, bay);
      this.byKey.set(key, bay);
    });
  }
  mask(site: Site) {
    return this.masks.get(site) ?? 0;
  }
  available(b: Bay) {
    return !(this.mask(b.site) & b.bit);
  }
  private change(b: Bay, gone: boolean) {
    if (gone !== this.available(b)) return;
    const mask = this.mask(b.site);
    this.masks.set(b.site, gone ? mask | b.bit : mask & ~b.bit);
    if (b.site[0] !== 'rack') for (const f of b.fixtures) f.vacant = gone;
    if (b.prop !== undefined) {
      if (gone) this.missingProps.add(b.prop);
      else this.missingProps.delete(b.prop);
    }
    this.revision++;
  }
  claim(b: Bay) {
    if (!this.available(b)) return false;
    this.local.add(b.key);
    this.change(b, true);
    return true;
  }
  observe(vehicles: readonly { key: string }[]) {
    if (!vehicles.length && !this.remote.size) return;
    const next = new Set<string>();
    for (const { key } of vehicles) {
      const b = this.byKey.get(key);
      if (!b) continue;
      next.add(key);
      this.change(b, true);
    }
    for (const key of this.remote) if (!next.has(key) && !this.local.has(key)) this.change(this.byKey.get(key)!, false);
    this.remote = next;
  }
  nearby(p: Explorer) {
    const choices: { bay: Bay; score: number }[] = [];
    for (const bay of this.index.near(p.x, p.z, 4)) {
      const dx = p.x - bay.x,
        dz = p.z - bay.z;
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4 || !this.available(bay)) continue;
      const distance = Math.hypot(dx, dz);
      if (distance > (bay.bike ? 2.45 : 3.75)) continue;
      const ahead = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
      if (ahead < -0.65 && distance > (bay.bike ? 1.3 : 2.1)) continue;
      choices.push({ bay, score: distance - (0.38 * ahead) / Math.max(0.1, distance) - (bay.bike ? 0 : 0.5) });
    }
    return choices.sort((a, b) => a.score - b.score);
  }
}

export function parkedApproach(b: Bay, p: Explorer, grid: WalkGrid, floor: (x: number, z: number) => number) {
  const nav = { positionOpen: (q: Point) => grid.positionOpen(q, b.fixtures) };
  const side = Math.sign((p.x - b.x) * Math.sin(b.yaw) + (p.z - b.z) * Math.cos(b.yaw)) || 1;
  const y = floor(p.x, p.z);
  const rack = b.site[0] === 'rack';
  const end = (p.x - b.x) * Math.cos(b.yaw) - (p.z - b.z) * Math.sin(b.yaw) > 0 ? 1 : -1;
  // Pull straight out between the hoops, or ease an outer bike sideways
  // when approached from the pavement. Keep the rack itself solid.
  const offsets = rack
    ? [
        [0, side * 0.95],
        [end * 2.17, 0],
        [-end * 2.17, 0],
      ]
    : [
        [0, 0],
        [0, 0.49 * side],
        [0, 0.9 * side],
        [0.85 * end, 0],
        [0.85 * end, 0.68 * side],
        [1.32 * end, 0.39 * side],
      ];
  for (const [u, w] of offsets) {
    const stop = along(b, u, w),
      reach = along(b, u - 0.075, w + 0.545 * side);
    if (Math.hypot(stop.x - p.x, stop.z - p.z) > 3 || Math.abs(floor(stop.x, stop.z) - y) > 0.38) continue;
    const space = rack ? grid : nav;
    if (
      mount(space, stop, b.yaw - Math.PI / 2) !== b.yaw - Math.PI / 2 ||
      !clearPath(space, p, reach) ||
      !clearPath(space, reach, stop) ||
      !clearPath(nav, b, stop)
    )
      continue;
    return { stop, reach, side, yaw: b.yaw, distance: Math.hypot(p.x - b.x, p.z - b.z), roll: 0 };
  }
}
