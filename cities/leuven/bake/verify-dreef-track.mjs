import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

import { forecourt, ground, stadiumPoint } from '../../../shared/denDreef.ts';

const [origin = 'http://localhost:8787', output = '/tmp/leuven-dreef-track'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const issues = [];
async function setup() {
  const page = await browser.newPage({
    viewport: { width: 1500, height: 1000 },
  });
  page.setDefaultTimeout(45000);
  page.on('pageerror', (e) => issues.push(e.message));
  page.on('console', (m) => {
    if (/invalid operation|shader error|unavailable|could not load pedestrian|webgl.*error/i.test(m.text())) {
      console.log(m.text().slice(0, 480));
      issues.push(m.text());
    }
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && new URL(r.url()).pathname.startsWith('/game/')) issues.push(r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"low"');
  });
  const { x, z, yaw } = forecourt;
  await page.goto(origin + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.locator('.street-head span').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post;
    const render = post.render;
    post.render = function (scene, cam, ...args) {
      window.scene = scene;
      window.camera = cam;
      return render.call(this, scene, cam, ...args);
    };
  });
  await page.waitForFunction(
    () => window.scene?.getObjectByName('Den Dreef')?.getObjectByName('Lichtmast')?.count === 4,
  );
  return page;
}

try {
  const page = await setup();
  await page.waitForFunction(() => window.lb.e.city.pending === 0);
  await page.keyboard.press('h');
  await page.evaluate(({ x, y, z, yaw }) => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      const o = cam.clone();
      o.position.set(x, y + 130, z);
      o.fov = (2 * Math.atan(66 / 130) * 180) / Math.PI;
      o.zoom = 1;
      o.updateProjectionMatrix();
      o.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      o.lookAt(x, y, z);
      if (window.pitchView) {
        const { eye, target } = window.pitchView;
        o.position.set(eye.x, y + 1.65, eye.z);
        o.up.set(0, 1, 0);
        o.fov = 69;
        o.updateProjectionMatrix();
        o.lookAt(target.x, y + 2.4, target.z);
      }
      o.updateMatrixWorld(true);
      const stadium = scene.getObjectByName('Den Dreef');
      const visible = stadium.visible;
      if (window.inspectUnderneath) stadium.visible = false;
      try {
        return draw.call(this, scene, o, ...args);
      } finally {
        stadium.visible = visible;
      }
    };
  }, ground);
  await page.waitForTimeout(850);
  await page.screenshot({ path: join(output, 'overhead.jpg'), quality: 94 });
  // Inspect the ground under the stands too. A roof or a seat could hide a stray track.
  await page.evaluate(() => (window.inspectUnderneath = true));
  await page.waitForTimeout(600);
  const png = await page.screenshot({ path: join(output, 'underneath.png') });
  const counts = await page.evaluate(async (data) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + data;
    await img.decode();
    const canvas = document.createElement('canvas');
    const w = (canvas.width = img.width),
      h = (canvas.height = img.height);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    const counts = { interior: 0, west: 0, east: 0 };
    for (let i = 0; i < w * h; i++) {
      const u = (((i % w) - w / 2) * 132) / h,
        d = ((Math.floor(i / w) - h / 2) * 132) / h;
      const r = pixels[i * 4],
        g = pixels[i * 4 + 1],
        b = pixels[i * 4 + 2];
      if (r < 95 || r - g < 42 || r - b < 55 || g - b > 56) continue;
      if (Math.abs(u) < 69 && Math.abs(d) < 49) counts.interior++;
      if (Math.abs(d) < 19 && u < -74 && u > -89) counts.west++;
      if (Math.abs(d) < 19 && u > 74 && u < 87) counts.east++;
    }
    return counts;
  }, png.toString('base64'));
  console.log(counts);
  // Before the correction there were 89,569 red pixels inside the stadium.
  // Leave room for passers-by and vehicles. Both outside arcs must still show.
  assert.ok(counts.interior < 250 && counts.west > 4000 && counts.east > 4000, JSON.stringify(counts));
  for (const [label, u, d, x, z] of [
    ['main-stand', -11, 0, 0, 40],
    ['opposite', 11, 0, 0, -40],
    ['west', -33, -8, -57, 0],
    ['east', 33, 8, 57, 0],
  ]) {
    await page.evaluate(
      (view) => {
        window.inspectUnderneath = false;
        window.pitchView = view;
      },
      { eye: stadiumPoint(u, d), target: stadiumPoint(x, z) },
    );
    await page.waitForTimeout(460);
    await page.screenshot({ path: join(output, label + '.jpg'), quality: 92 });
  }
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
