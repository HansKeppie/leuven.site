import type { WalkGrid } from '../../../shared/game.ts';
import { pigeon, scatter } from './pigeons.ts';
import type { Rhythm } from './livingTime.ts';
import type * as T from 'three';
import { Neighbourhood, seedFor, type Detail, type Site } from '../../../shared/livingCity.ts';
import type { MarketTerraces } from '../../../shared/marketTerraces.ts';
import { objectBatches } from './livingObjects.ts';

export function livingActivity(
  scene: T.Scene,
  floor: (x: number, z: number) => number,
  compact: boolean,
  sites: Site[],
  terraces?: MarketTerraces,
) {
  const batches = objectBatches(scene, compact),
    { draw } = batches;
  const anchors = new Neighbourhood<Site | Detail>();
  type Trip = NonNullable<ReturnType<typeof scatter>>;
  const trips = new Map<Site | Detail, { flight: Trip; elapsed: number; back: boolean }>();
  const retry = new WeakMap<Site | Detail, number>();
  const radius = compact ? 43 : 68;
  function add(site: Site | Detail) {
    const [k, x, z, , s] = site;
    if (
      ['table', 'seat', 'cafe', 'roof', 'yard', 'stall', 'fries', 'busker'].includes(k) ||
      (k === 'wall' && (s % 4 === 2 || s % 31 === 0 || s % 17 === 0)) ||
      (k === 'paving' && s % 29 === 0)
    )
      anchors.add(x, z, site);
  }
  for (const s of sites) add(s);
  for (const [x, z, yaw, id] of terraces?.tables ?? []) add(['cafe', x, z, yaw, id]);
  function update(x: number, z: number, time: number, r: Rhythm, nav?: WalkGrid) {
    batches.begin();
    for (const site of trips.keys())
      if (Math.hypot(site[1] - x, site[2] - z) > radius || r.dark || r.rain) trips.delete(site);
    for (const site of anchors.near(x, z, radius)) {
      const [kind, a, b, yaw, seed] = site,
        d = Math.hypot(a - x, b - z);
      if (d > radius) continue;
      const y = kind === 'roof' ? seed / 100 : floor(a, b);
      const roll = seedFor(seed, r.day);
      switch (kind) {
        case 'table':
        case 'cafe':
        case 'seat':
          if (seed % 3 === 0)
            draw(
              'cup',
              a + 0.31 * Math.sin(yaw),
              y + (kind === 'table' || kind === 'cafe' ? 0.817 : 0.52),
              b + 0.31 * Math.cos(yaw),
              yaw + seed,
              '#fff',
              1.57,
            );
          break;
        case 'wall':
          if (seed % 4 === 2) {
            if (seed % 5 === 0) draw('window', a, y + 1.79, b, yaw, r.palette);
            if (r.month === 12 && seed % 3 === 0) {
              const u = a + Math.sin(yaw) * 1.03,
                v = b + Math.cos(yaw) * 1.03;
              draw('garland', u, y + 2.28, v, yaw);
              if (r.dark && seed % 7) draw('bulbs', u, y + 2.28, v, yaw);
            }
          } else if (seed % 31 === 0 && roll % 3 && d < 40) draw('cat', a, y + 3.33, b, yaw);
          break;
        case 'yard':
          if (!r.rain && roll % 3) draw('line', a, y + 4.4, b, yaw);
          break;
        case 'busker':
          draw('case', a, y, b, yaw);
          break;
        case 'stall':
          if (!r.market) break;
          if (r.market === 'open') {
            draw('stall', a, y, b, yaw, seed % 2 ? '#e6decb' : '#fff');
            draw('crate', a, y + 0.87, b, yaw + 0.16);
            if (r.dark && r.month === 12)
              draw('bulbs', a + 0.86 * Math.sin(yaw), y + 1.78, b + 0.86 * Math.cos(yaw), yaw);
          } else draw('crate', a, y + 0.87, b, yaw + seed);
          break;
        case 'roof':
          if (a === -168.81 && b === 92.72) draw('trolley', a, y, b, yaw);
          else if (!r.dark)
            for (let i = -1; i <= 1; i++)
              pigeon(
                draw,
                floor,
                { x: a + i * 0.45 * Math.cos(yaw), z: b - i * 0.45 * Math.sin(yaw) },
                yaw + i,
                i + 1,
                time,
                undefined,
                y,
              );
          break;
        case 'fries':
        case 'paving': {
          if (kind === 'fries') draw('fries', a, y, b, yaw);
          if (r.dark || r.rain || (kind === 'paving' && roll % 3 === 0)) break;
          const home = { x: a, z: b };
          let trip = trips.get(site);
          if (!trip && d < 4 && time >= (retry.get(site) ?? 0)) {
            const flight = scatter(home, { x, z }, time, nav);
            if (flight) trip = { flight, elapsed: 0, back: false };
            else retry.set(site, time + 1);
          } else if (trip) {
            const { flight, elapsed, back } = trip;
            const since = time - elapsed - flight.start - flight.duration;
            const near = Math.hypot(x - flight.perch.x, z - flight.perch.z) < 4;
            if (since > 1 && (back ? near : d > 4 && (near || since > 9))) {
              const held = elapsed + flight.duration;
              trip = {
                flight: { ...flight, home: flight.perch, perch: flight.home, start: time - held },
                elapsed: held,
                back: !back,
              };
            }
          }
          if (trip) trips.set(site, trip);
          for (let i = 0; i < 3; i++)
            pigeon(
              draw,
              floor,
              trip?.flight.home ?? home,
              yaw + (i * Math.PI * 2) / 3,
              i,
              time - (trip?.elapsed ?? 0),
              trip?.flight,
            );
          break;
        }
      }
    }
    batches.end();
  }
  return { add, update, dispose: batches.dispose };
}
