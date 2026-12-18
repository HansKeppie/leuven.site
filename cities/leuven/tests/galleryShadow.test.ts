import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { it, expect } from 'vitest';
import plan from '../../../shared/raffat.json' with { type: 'json' };

// The bake writes one IDAT chunk with an unfiltered eight-bit shadow map.
const png = readFileSync('cities/leuven/static/game/materials/raffat-stairs.png');
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
const pixels = inflateSync(png.subarray(41, 41 + png.readUInt32BE(33)));
function daylight(depth: number, y: number) {
  const col = Math.floor((depth * width) / plan.depth);
  const row = Math.floor((1 - y / 6.634) * height);
  return pixels[row * (width + 1) + col + 1] / 255;
}

it('projects the gallery balusters and lets light through their gaps', () => {
  expect([width, height, png[24], png[25]]).toEqual([768, 384, 8, 0]);
  expect(pixels.length).toBe((width + 1) * height);
  // Project five consecutive posts and the spaces between them along
  // the beam from the left clerestory. The next one meets the stone pier.
  const spacing = 4.78 / 32;
  for (let i = 0; i < 5; i++) {
    for (const offset of [0, 0.5]) {
      const travel = (plan.halfWidth - 0.0115 - 2.39 + (i + offset) * spacing) / 0.3;
      const light = daylight(-plan.front + travel, plan.gallery + 0.47 - travel * 0.23);
      if (offset) expect(light).toBeGreaterThan(0.9);
      else expect(light).toBeLessThan(0.1);
    }
  }
});

it('softens the leaves and keeps the doorway and the pier between windows clear', () => {
  expect(daylight(4.7, 5)).toBeGreaterThan(0.9);
  expect(daylight(5.1, 5)).toBeLessThan(0.05);
  expect(daylight(4.9, 4.85)).toBeGreaterThan(0.2);
  expect(daylight(4.9, 4.85)).toBeLessThan(0.7);
  for (let y = 0.1; y < 6.55; y += 0.05) {
    for (const d of [0.2, 1.1, 1.9, 7.5, 8.6]) expect(daylight(d, y)).toBe(0);
  }
});

it('projects the Taste sculpture onto the ceiling without repeating an edge into the next room', () => {
  const map = readFileSync('cities/leuven/static/game/materials/taste-branches.png');
  expect([map.readUInt32BE(16), map.readUInt32BE(20), map[24], map[25]]).toEqual([256, 256, 8, 0]);
  const data = inflateSync(map.subarray(41, 41 + map.readUInt32BE(33)));
  const shade = (x: number, y: number) => data[y * 257 + x + 1];
  expect(shade(128, 128)).toBe(255);
  expect(shade(128, 40)).toBe(0);
  expect(data.filter((n) => n > 16 && n < 220).length).toBeGreaterThan(3000);
  for (let i = 0; i < 256; i++) {
    expect(shade(i, 0) + shade(i, 255) + shade(0, i) + shade(255, i)).toBe(0);
  }
});
