import { afterEach, expect, it, vi } from 'vitest';
import { bikeShelters, campusPoint } from '../../../shared/gasthuisberg.ts';
import { emergencyRoom } from '../../../shared/spoed.ts';
import { bikeRacks, rackSpacing, residentBikes } from '../../../web/src/game/bikeRack.ts';
import { canRemount, cycleMotion, dismount, mount } from '../../../web/src/game/cycling.ts';
import { clinicRoute } from '../../../web/src/game/clinicRoute.ts';
import { dutchNavigation } from '../../../web/src/game/navigationLanguage.ts';
import { playableGrid } from './playableGrid.ts';

afterEach(() => vi.unstubAllGlobals());
const level = () => 0;

it('stows only personal bikes in unoccupied slots, with room to step off and ride out at either shelter', () => {
  const racks = bikeRacks(level),
    nav = playableGrid();
  for (const site of bikeShelters) {
    for (let i = -5; i <= 5; i++) {
      if (residentBikes.includes(i)) continue;
      const p = campusPoint(site, i * rackSpacing, 2.18);
      const cycle = cycleMotion(site.yaw);
      const step = dismount(nav, level, p, site.yaw)!;
      const parked = racks.nearest(nav, p, step, cycle)!;
      expect(parked.rack?.frame).toEqual(campusPoint(site, i * rackSpacing, 0));
      expect(nav.positionOpen(parked.rack!.frame)).toBe(false);
      expect(mount(nav, p, parked.bike.yaw)).toBe(site.yaw + Math.PI);
      expect(canRemount(nav, level, step, parked)).toBe(true);
      expect(racks.nearest({ positionOpen: () => false }, p, step, cycle)).toBeUndefined();
      for (const field of ['round', 'taken', 'circuit', 'engine']) {
        expect(racks.nearest(nav, p, step, { ...cycle, [field]: {} })).toBeUndefined();
      }
    }
  }
});

it('can follow each marker on foot from Spoed and remount on the path', () => {
  const racks = bikeRacks(level),
    nav = playableGrid();
  for (const site of bikeShelters) {
    const p = campusPoint(site, -rackSpacing, 2.3);
    const parked = racks.nearest(nav, p, p, cycleMotion(site.yaw))!;
    const walker = { ...emergencyRoom.approach };
    const it = clinicRoute(nav, walker, parked.rack!.marker);
    let result = it.next();
    while (!result.done) result = it.next();
    for (const q of result.value!.slice(1)) {
      const dx = q.x - walker.x,
        dz = q.z - walker.z;
      const steps = Math.ceil(Math.hypot(dx, dz) / 0.16);
      for (let j = 0; j < steps; j++) nav.move(walker, dx / steps, dz / steps);
      expect(Math.hypot(walker.x - q.x, walker.z - q.z)).toBeLessThan(0.02);
    }
    expect(canRemount(nav, level, walker, parked)).toBe(true);
    expect(dutchNavigation(parked.rack!.marker.name)).toBe('Je fiets · ' + parked.rack!.side);
  }
});

it('restores a known slot only, releases it on pickup and works without storage', () => {
  const shelves = bikeRacks(level);
  let saved: string | undefined;
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (key: string, id: string) => (saved = id),
    removeItem: () => (saved = undefined),
  });
  for (const value of ['0/-4', '2/5', '{"x":0,"z":0}', '0/7', '0/0', '']) {
    saved = value;
    expect(shelves.restore()).toBeUndefined();
  }
  const p = campusPoint(bikeShelters[1], rackSpacing, 2.3);
  const rack = shelves.nearest({ positionOpen: () => true }, p, p, cycleMotion(0))!.rack!;
  shelves.remember(rack);
  expect(saved).toBe('1/1');
  expect(bikeRacks(level).restore()?.rack?.marker).toEqual(rack.marker);
  shelves.remember();
  expect(shelves.restore()).toBeUndefined();
  vi.stubGlobal('localStorage', undefined);
  expect(() => shelves.remember(rack)).not.toThrow();
  expect(shelves.restore()).toBeUndefined();
});
