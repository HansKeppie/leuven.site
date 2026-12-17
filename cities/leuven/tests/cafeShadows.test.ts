import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { it, expect } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import plan from '../../../shared/werf.json' with { type: 'json' };

// hogeschool_fronts.py emits unfiltered grayscale rows in one IDAT chunk.
const png = readFileSync('cities/leuven/static/game/materials/werf-floor.png');
const width = png.readUInt32BE(16),
  height = png.readUInt32BE(20);
const pixels = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
function at(x: number, z: number) {
  const u = Math.floor(((x - plan.left) / (plan.right - plan.left)) * width);
  const v = Math.floor((-z / plan.depth) * height);
  return pixels[v * (width + 1) + u + 1] / 255;
}

it('keeps the aisle clear and fades the contact under the counter towards the visitor', () => {
  expect([width, height, png[24], png[25]]).toEqual([768, 384, 8, 0]);
  expect(pixels.length).toBe((width + 1) * height);
  expect(at(0, -1.62)).toBeLessThan(0.02);
  expect(at(0, -4.62)).toBeGreaterThan(0.58);
  expect(at(0, -4.51)).toBeGreaterThan(0.25);
  expect(at(0, -4.12)).toBeLessThan(0.06);
  expect(at(-2, -4.62)).toBeLessThan(0.09);
});

it('aligns the darkest points with 112 chair feet and 28 table legs', async () => {
  const glb = readFileSync('cities/leuven/static/game/DeWerf.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '');
  const room = scene.getObjectByName('Werf_Room') as Mesh;
  const pos = room.geometry.getAttribute('position');
  for (const [x, z] of plan.tables) {
    // Collect the vertices of each foot where it intersects the floor boards.
    const corners = new Set<string>();
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i),
        d = pos.getZ(i);
      if (Math.abs(pos.getY(i) - plan.floor) > 0.002 || Math.abs(u - x) > 0.9 || Math.abs(d - z) > 0.6) continue;
      if (Math.abs(u - x) < 0.25 || Math.abs(d - z) < 0.065) continue;
      corners.add([u, d].join());
      expect(at(u, d)).toBeGreaterThan(0.42);
    }
    // Four square table legs and the five-sided feet of four chairs.
    expect(corners.size).toBe(4 * 4 + 4 * 4 * 5);
    expect(at(x, z)).toBeLessThan(0.75);
  }
});
