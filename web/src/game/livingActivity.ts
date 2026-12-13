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
  const scatter = new Map<Site | Detail, number>();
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
  function update(x: number, z: number, time: number, r: Rhythm) {
    batches.begin();
    for (const [site, t] of scatter) if (time - t > 18) scatter.delete(site);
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
            draw('cup', a + 0.31 * Math.sin(yaw), y + (kind === 'table' || kind === 'cafe' ? .817 : .52), b + 0.31 * Math.cos(yaw), yaw + seed, '#fff', 1.57);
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
              draw('bird', a + i * 0.45 * Math.cos(yaw), y, b - i * 0.45 * Math.sin(yaw), yaw + i);
          break;
        case 'fries':
        case 'paving': {
          if (kind === 'fries') draw('fries', a, y, b, yaw);
          if (r.dark || r.rain || (kind === 'paving' && roll % 3 === 0)) break;
          if (d < 4 && !scatter.has(site)) scatter.set(site, time);
          const fly = time - (scatter.get(site) ?? time);
          if (fly > 3.5) break;
          for (let i = 0; i < 3; i++) {
            const angle = yaw + i * 2.15,
              px = a + (fly * 3 + 0.4) * Math.sin(angle),
              pz = b + (fly * 3 + 0.4) * Math.cos(angle);
            const h = fly ? y + fly * 1.68 : floor(px, pz);
            draw('bird', px, h, pz, angle + (fly ? Math.PI : 0));
            if (fly)
              for (const side of [-1, 1])
                draw(
                  'wing',
                  px + side * 0.119 * Math.cos(angle),
                  h + 0.15,
                  pz - side * 0.119 * Math.sin(angle),
                  angle,
                  '#fff',
                  0,
                  side * Math.sin(fly * 27),
                );
          }
          break;
        }
      }
    }
    batches.end();
  }
  return { add, update, dispose: batches.dispose };
}
