import { expect, it } from 'vitest';
import { lidPose, openingSeconds } from '../../../web/src/game/musselLid.ts';
import { musselShells } from '../../../web/src/game/musselShells.ts';

it('clears the pot before the lid rolls onto the empty plate on the aisle side', () => {
  let y = Infinity;
  for (let i = 0; i < 280; i++) {
    const t = i * 0.01;
    const { x, y: height, roll, plume } = lidPose(t);
    expect(x).toBeLessThanOrEqual(0);
    expect(plume).toBeLessThanOrEqual(1);
    for (let edge = -0.149; edge < 0.15; edge += 0.001) {
      const offset = x + Math.cos(roll) * edge;
      const under = height + Math.sin(roll) * edge;
      if (Math.abs(offset) < 0.15 && t > 0.4 && t < 2.1) y = Math.min(under, y);
    }
  }
  expect(y).toBeGreaterThan(0.192);
  const end = lidPose(openingSeconds);
  expect(end.y - 0.093).toBeCloseTo(0.033, 2);
  expect(end.roll).toBeCloseTo(Math.PI);
  expect(end.plume).toBe(0);
  expect(lidPose(0.56).plume).toBeGreaterThan(0.9);
  expect(end).toEqual(lidPose(60));
});
it('packs both halves of each shell and the garnish under the cover', () => {
  const shell = musselShells();
  const v = shell.geometry.getAttribute('position');
  let r = 0,
    top = 0;
  for (let i = 0; i < v.count; i++) {
    r = Math.max(r, Math.hypot(v.getX(i), v.getZ(i)));
    top = Math.max(top, v.getY(i));
  }
  expect(r).toBeLessThan(0.145);
  expect(top).toBeGreaterThan(0.181);
  expect(top).toBeLessThan(0.213);
  shell.geometry.dispose();
  shell.material.dispose();
});

it('shares a single indexed shell draw with normalised colours and no unused vertex attributes', () => {
  const mesh = musselShells();
  const { attributes, index } = mesh.geometry;
  expect(Object.keys(attributes).sort()).toEqual(['color', 'normal', 'position']);
  expect(attributes.color.normalized).toBe(true);
  expect(index!.array).toBeInstanceOf(Uint16Array);
  expect(attributes.position.count).toBeLessThan(65536);
  expect(index!.array.every((i) => i < attributes.position.count)).toBe(true);
  expect(attributes.normal.array.every(Number.isFinite)).toBe(true);
  const bytes = Object.values(attributes).reduce((n, a) => n + a.array.byteLength, index!.array.byteLength);
  expect(bytes).toBeLessThan(800000);
  mesh.geometry.dispose();
  mesh.material.dispose();
});
