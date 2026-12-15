import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { marketSpot, officeSpot } from '../../../shared/vismarkt.ts';
import { playableGrid } from './playableGrid.ts';

const { scene } = await new GLTFLoader().parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Vismarkt.glb')).buffer,
  '',
);
const origin = officeSpot(0, 0);

// Read the actual export in the measured wall frame, rather than relying
// on the nominal dimensions in the Blender generator.
function points(name: string) {
  const mesh = scene.getObjectByName(name) as Mesh;
  expect(mesh?.isMesh, name).toBe(true);
  const position = mesh.geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, i) => {
    const p = marketSpot(position.getX(i), position.getZ(i));
    const dx = p.x - origin.x,
      dz = p.z - origin.z;
    const c = Math.cos(origin.yaw),
      s = Math.sin(origin.yaw);
    return { x: c * dx - s * dz, y: position.getY(i), z: s * dx + c * dz };
  });
}

it('registers the long office wall, recess and southwest join with GRB 2877618', () => {
  for (const [u, d, x, z] of [
    [24.2515, 0, -25.12, -233.76],
    [-8.782, 0, -50.52, -212.64],
    [-2.215, -2, -46.75, -218.38],
    [0, -2.024, -45.07, -219.83],
  ]) {
    const point = officeSpot(u, d);
    expect(Math.hypot(point.x - x, point.z - z)).toBeLessThan(0.03);
  }
  const wall = points('OfficeStone');
  expect(wall.every((p) => p.x > -8.82 && p.x < 24.36)).toBe(true);
  const recess = wall.filter((p) => p.x > -2.28 && p.x < 0.06 && p.y < 22.6 && p.z > -2.1);
  for (const x of [-2.215, 0]) {
    expect(recess.some((p) => Math.abs(p.x - x) < 0.04 && Math.abs(p.z + 2.02) < 0.05)).toBe(true);
  }
  // First projecting slab, the second sill and the two roof levels.
  for (const y of [24.1, 27.03, 32.91, 36.06]) {
    expect(wall.some((p) => Math.abs(p.y - y) < 0.1 && p.x > 20)).toBe(true);
  }
});

it('keeps folding shutters, dark fins and upper lights at different depths', () => {
  const metal = points('OfficeMetal');
  const glass = points('OfficeGlass');
  expect(metal.some((p) => p.y > 24 && p.y < 27 && p.z > 0.7)).toBe(true);
  expect(metal.some((p) => p.y > 32 && p.z > 0.7)).toBe(true);
  expect(glass.some((p) => p.y > 35 && p.z < -3)).toBe(true);
  expect(glass.some((p) => p.y > 30 && p.z > 0)).toBe(true);
});

it('keeps the pavement and bread run clear but closes the missing return wall', () => {
  const nav = playableGrid();
  for (let x = -8.7; x < 24.5; x += 0.2) {
    expect(nav.positionOpen(officeSpot(x, 1.4))).toBe(true);
    expect(nav.positionOpen(officeSpot(x, 4))).toBe(true);
  }
  for (let z = -0.5; z > -10.3; z -= 0.2) {
    expect(nav.positionOpen(officeSpot(23.53, z))).toBe(false);
    expect(nav.positionOpen(officeSpot(25.6, z))).toBe(true);
  }
});

it('projects separate black letters and a blue chevron beyond the stone face', () => {
  const sign = points('OfficeSign');
  const letters = sign.filter((p) => p.x > 5.2);
  const mark = sign.filter((p) => p.x < 5.2);
  for (const [part, face, width] of [
    [letters, 0.071, 2.946],
    [mark, 0.081, 0.48],
  ] as const) {
    const front = part.filter((p) => Math.abs(p.z - face) < 0.001);
    const xs = front.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(width, 3);
    expect(part.some((p) => Math.abs(p.z - 0.012) < 0.0002)).toBe(true);
    expect(part.every((p) => p.y > 22.87 && p.y < 24)).toBe(true);
  }
  const colours = (scene.getObjectByName('OfficeSign') as Mesh).geometry.getAttribute('color');
  const blue = mark.filter((p) => p.z > 0.08);
  expect(blue.length).toBeGreaterThan(0);
  expect(sign.some((p, i) => p.x < 5.2 && colours.getZ(i) > 0.25 && colours.getX(i) < 0.01)).toBe(true);
  expect(sign.some((p, i) => p.x > 5.2 && colours.getZ(i) < 0.01 && colours.getX(i) < 0.01)).toBe(true);
});

it('recesses the glass and long pull, leaving only the low threshold at the door', () => {
  const door = points('OfficeEntry').filter((p) => p.x > 0 && p.x < 1.77);
  const pull = door.filter((p) => p.x > 1.13 && p.x < 1.2 && p.z > -0.06);
  const glass = points('OfficePanes').filter((p) => p.x < 1.3);
  expect(Math.max(...glass.map((p) => p.z))).toBeCloseTo(-0.173, 3);
  expect(Math.max(...pull.map((p) => p.y)) - Math.min(...pull.map((p) => p.y))).toBeCloseTo(1.481, 3);
  expect(door.filter((p) => p.z > 0.1).every((p) => p.y < 20.01)).toBe(true);
  expect(points('OfficeInterior').every((p) => p.z < 0)).toBe(true);
  expect(points('OfficeLight').every((p) => p.z < 0)).toBe(true);
});
