import { describe, expect, it } from 'vitest';
import { TrafficTile } from '../web/src/engine/trafficRoads.ts';

// One baked lane crossing a bank at an angle. The underlying triangle rises
// above the lane on its uphill edge; an elevated deck crosses at the same XZ.
const strip = new Int16Array([
  -32, 16, 0, 0, 32, 16, 0, 0,
  -32, 32, 160, 40, 32, 32, 160, 40,
]);
const attr = new Uint8Array([30, 0, 16, 2, 30, 255, 16, 2, 30, 0, 16, 2, 30, 255, 16, 2]);
const index = new Uint16Array([1, 3, 0, 0, 3, 2]);
const source = {
  bp: new Int16Array([-32, 0, 0, 0, 32, 48, 0, 0, -32, 0, 160, 0, 32, 48, 160, 0]),
  ba: new Uint8Array(16), bi: index,
  op: strip, oa: attr, oi: index,
  sp: strip.map((v, i) => i % 4 === 1 ? v + 80 : v), sa: attr, si: index,
};

describe('ambient traffic on baked streets', () => {
  it('extracts the sloping lane and deck without routing through end-cap triangles', () => {
    const tile = new TrafficTile(500, -500, {...source, oi: new Uint16Array([...index, 0, 1, 2])});
    expect([...tile.segments]).toEqual([0,1,0, 0,2,10, 30,4,2,0, 0,6,0, 0,7,10, 30,4,2,1]);
  });
  it('supports wheels on the rendered surface and keeps traffic below an overpass at street level', () => {
    const tile = new TrafficTile(500, -500, source);
    expect(tile.elevation(499, -495, false)).toBeCloseTo(1.5);
    expect(tile.elevation(501, -495, false)).toBeCloseTo(2.25);
    expect(tile.elevation(499, -495, true)).toBeCloseTo(6.5);
    const draped = new TrafficTile(500, -500, {...source, qp: new Float32Array(12)});
    expect(draped.elevation(499, -495, false)).toBeCloseTo(.75);
  });
});
