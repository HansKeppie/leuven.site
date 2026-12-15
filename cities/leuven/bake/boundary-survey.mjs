// Run from the repository root with the matching Leuven tiles installed.
// node --import tsx cities/leuven/bake/boundary-survey.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import { tilesDir } from '../../../server/src/core/load.ts';
import { lightPosts, squarePlantings } from '../../../shared/beckerRemy.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { clearPath, WALK_CLEARANCE_SUBDIVISIONS } from '../../../shared/game.ts';
import { playableGrid } from '../tests/playableGrid.ts';
import { approaches, enclosed, flood, pockets, start } from './boundarySurvey.ts';

const read = (file) => readFileSync(join(tilesDir(), file));
const meta = JSON.parse(read('meta.json'));
assert.equal(meta.city, 'leuven');
// The game permits a missing wall mask. Never publish that fallback as a survey.
const centre = JSON.parse(read('game-nav.json'));
assert.equal(gunzipSync(read('walk-clearance.bin.gz')).length,
  Math.ceil(centre.width * centre.height * WALK_CLEARANCE_SUBDIVISIONS ** 2 / 8));

// Traversal and street.ts add the market lights and plantings to the server fixtures.
const nav = playableGrid().withFixtures([...lightPosts, ...squarePlantings.flatMap(footprints)]);
const { grid } = nav;
const cells = new Uint8Array(grid.width * grid.height);
let open = 0;
for (let i = 0; i < cells.length; i++) {
  if (nav.positionOpen(nav.point(i))) {
    cells[i] = 1;
    open++;
  }
}
assert.ok(nav.positionOpen(start));
assert.ok(clearPath(nav, start, nav.point(nav.index(start))));
const connected = flood(cells, grid.width, nav.index(start), (i, j) => clearPath(nav, nav.point(i), nav.point(j)));
console.log(meta.v, { grid, connected, unverified: open - connected, blocked: cells.length - open });
for (const [area, road, district, edge, [ox, oz]] of approaches) {
  for (const [x, z] of [district, edge]) {
    const cell = nav.index({ x, z });
    assert.equal(cells[cell], 2, area + ' ' + road);
    assert.ok(clearPath(nav, nav.point(cell), { x, z }), road);
  }
  assert.equal(nav.index({ x: ox, z: oz }), -1, road);
  console.log(area, road, district, edge, 'connected');
}
for (const [name, x, z] of pockets) {
  assert.equal(cells[nav.index({ x, z })], 1, name);
  const size = enclosed(nav, x, z);
  assert.ok(size, name);
  console.log(name, size, 'enclosed fine samples');
}

// Use the actual ground tiles, including the padding beyond the nav grid.
// Each pixel combines eight by eight walk samples (12 m on the pinned map).
const pixel = grid.step * 8;
const { tile } = meta;
const xs = meta.tiles.g.map(([i]) => i), zs = meta.tiles.g.map(([, j]) => -1 - j);
const west = Math.min(...xs) * tile, north = Math.min(...zs) * tile;
const width = ((Math.max(...xs) + 1) * tile - west) / pixel;
const height = ((Math.max(...zs) + 1) * tile - north) / pixel;
assert.equal(new Set(meta.tiles.g.map(String)).size, (width * height * pixel ** 2) / tile ** 2);
const reached = Buffer.alloc(width * height), unknown = Buffer.alloc(width * height);
for (let i = 0; i < cells.length; i++) {
  const { x, z } = nav.point(i);
  const k = Math.floor((z - north) / pixel) * width + Math.floor((x - west) / pixel);
  if (cells[i] === 2) reached[k]++;
  if (cells[i] === 1) unknown[k]++;
}
const data = { width, height, west, north, pixel, grid, approaches, start, pockets,
  reached: reached.toString('base64'), unknown: unknown.toString('base64') };

// Use the same local font and browser dependency as the game.
const font = readFileSync('node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2', 'base64');
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width, height: height + 144 } });
  await page.setContent(`<style>body{margin:0}@font-face{font-family:Map;font-weight:400 700;src:url(data:font/woff2;base64,${font})}</style>
    <canvas width="${width}" height="${height + 144}"></canvas>`);
  await page.evaluate(async ({ width, height, west, north, pixel, grid, approaches, start, pockets, reached, unknown }) => {
    await document.fonts.load('700 24px Map');
    const ctx = document.querySelector('canvas').getContext('2d');
    const X = (x) => (x - west) / pixel, Y = (z) => (z - north) / pixel;
    const ink = '#163748', red = '#b43731', blue = '#164ea4';
    const palette = ['#264454', '#a8dec0', '#ffb530', '#e3eaf6', '#c4d2ec'];
    const map = ctx.createImageData(width, height);
    const visible = atob(reached), gaps = atob(unknown);
    const channels = [1, 3, 5].map((i) => palette.map((c) => parseInt(c.slice(i, i + 2), 16)));
    const left = X(grid.x0), top = Y(grid.z0), right = X(grid.x0 + grid.width * grid.step), bottom = Y(grid.z0 + grid.height * grid.step);
    for (let k = 0; k < visible.length; k++) {
      const i = k % width, j = Math.floor(k / width);
      const outside = i < left || i >= right || j < top || j >= bottom;
      const t = visible.charCodeAt(k) / 64;
      for (let channel = 0; channel < 3; channel++) {
        const [blocked, open, unverified, sky, hatch] = channels[channel];
        map.data[4 * k + channel] = outside ? ((i + j) % 12 < 2 ? hatch : sky)
          : gaps.charCodeAt(k) ? unverified : blocked + t * (open - blocked);
      }
      map.data[4 * k + 3] = 255;
    }
    ctx.putImageData(map, 0, 0);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(left, top, right - left, bottom - top);

    function text(label, x, y, size = 22, colour = ink, align = 'left', halo = false) {
      ctx.font = '700 ' + size + 'px Map';
      ctx.textBaseline = 'middle';
      ctx.textAlign = align;
      ctx.fillStyle = colour;
      if (halo) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 6;
        ctx.lineJoin = 'round';
        ctx.strokeText(label, x, y);
      }
      ctx.fillText(label, x, y);
    }
    function pin(x, y, colour, label = '') {
      ctx.fillStyle = colour;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      if (colour === red) {
        ctx.moveTo(x, y - 21);
        ctx.lineTo(x + 21, y);
        ctx.lineTo(x, y + 21);
        ctx.lineTo(x - 21, y);
        ctx.closePath();
      } else ctx.arc(x, y, label ? 17 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (label) text(label, x, y + 1, 19, '#fff', 'center');
    }
    text('Leuven  /  Walking limits', 32, 43, 33);
    text('N ↑', width - 67, 43, 25);
    ctx.fillRect(width - 235, 53, 1000 / pixel, 4);
    text('1 km', width - 235 + 500 / pixel, 35, 20, ink, 'center');
    for (const [i, [area, road, [x, z], [ex, ez]]] of approaches.entries()) {
      pin(X(x), Y(z), ink);
      if (i < 3) text(area, X(x) + 15, Y(z), 24, ink, 'left', true);
      else text(road, X(x), Y(z) - 25, 23, ink, 'center', true);
      pin(X(ex), Y(ez), blue, String(i + 1));
    }
    pin(X(start.x), Y(start.z), ink);
    text('Grote Markt', X(start.x) + 15, Y(start.z), 24, ink, 'left', true);
    for (const [i, [, x, z]] of pockets.entries()) pin(X(x), Y(z), red, 'ABC'[i]);
    text('Visible scenery beyond the walking grid', width / 2, height - 42, 23, ink, 'center');
    for (const [i, label] of ['Connected to Grote Markt', 'Blocked', 'Unverified gaps'].entries()) {
      const x = [30, 407, 640][i];
      ctx.fillStyle = palette[[1, 0, 2][i]];
      ctx.fillRect(x, height + 17, 26, 24);
      text(label, x + 40, height + 30);
    }
    pin(43, height + 77, blue, '1');
    text('Walking limit checked', 70, height + 77);
    pin(420, height + 77, ink);
    text('Walk tested', 447, height + 77);
    pin(653, height + 77, red, 'A');
    text('Isolated pocket', 680, height + 77);
    text('© OpenStreetMap contributors  ·  Overture Maps Foundation  ·  Bron: Digitaal Vlaanderen, GRB', 30, height + 121, 16);
  }, data);
  mkdirSync('shots', { recursive: true });
  await page.screenshot({ path: 'shots/leuven-boundary.png' });
} finally {
  await browser.close();
}
