import { describe, expect, it } from 'vitest';
import { motorwayPoint, rennesPoint, WestBridgeTravel } from '../../../shared/rennes.ts';
import { STREET_LIGHT_MODES } from '../../../shared/game.ts';
import { linkedView, locationLink } from '../../../web/src/game/locationLink.ts';

const point = { x: -16.13487654321, z: 53.757, yaw: 1.2308 };
const base = 'https://someone:password@example.org/secret?account=Alice&build=wrong#private';
const revision = 'ab'.repeat(20);

describe('street feedback links', () => {
  it.each(STREET_LIGHT_MODES)('round-trips the %s street view and drops unrelated data', (light) => {
    const view = { pitch: -0.1834, shoulder: false, light, torch: false };
    const url = new URL(locationLink(base, { ...point, ...view }, revision));
    expect(url.origin + url.pathname).toBe('https://example.org/');
    expect(url.username + url.password + url.hash).toBe('');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      roam: [point.x, point.z, point.yaw].join(','), pitch: '-0.1834', light,
      camera: 'first', torch: 'off', build: revision,
    });
    expect(linkedView(url.searchParams)).toEqual(view);
  });
  it('keeps the normal preset angle and lighting for old and invalid links', () => {
    for (const extra of ['', '&pitch=&light=noon', '&pitch=Infinity', '&pitch=-9&camera=other', '&pitch=1.35']) {
      const params = new URLSearchParams('roam=95,73,2.22' + extra);
      expect(linkedView(params)).toEqual({ pitch: undefined, shoulder: true, light: 'day', torch: true });
    }
  });
});

it('restores a sideways view at either crossing and ignores stale levels on unambiguous roads', () => {
  for (const at of [rennesPoint, motorwayPoint]) {
    const p = at(0,4);
    for (const upper of [true,false]) {
      const travel = new WestBridgeTravel();
      travel.update({ ...p, yaw: upper ? 0 : Math.PI / 2 });
      const yaw = upper ? Math.PI / 2 : 0;
      travel.update({ ...p, yaw });
      const level = travel.level(p);
      expect(level).toBe(upper ? 'upper' : 'lower');
      const view = { ...p, yaw, level, pitch: 0, shoulder: false, light: 'day' as const, torch: false };
      const link = new URL(locationLink(base, view, revision));
      const restored = new WestBridgeTravel();
      restored.update(view, linkedView(link.searchParams).level);
      expect(restored.upper).toBe(upper);
      restored.reset();
      restored.update({ ...at(36,4), yaw }, 'lower');
      expect(restored.upper).toBe(true);
      expect(restored.level(at(36,4))).toBeUndefined();
      restored.update({ ...at(0,13), yaw }, 'upper');
      expect(restored.upper).toBe(false);
      for (const value of ['roof','1','LOWER','']) {
        link.searchParams.set('level',value);
        expect(linkedView(link.searchParams).level).toBeUndefined();
      }
    }
  }
});
