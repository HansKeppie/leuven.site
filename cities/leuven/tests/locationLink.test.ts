import { describe, expect, it } from 'vitest';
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
