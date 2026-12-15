import { Matrix4, Vector3 } from 'three';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { terrainMesh } from './roadMesh.ts';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { funbox, parkLocal, parkPoint, skate } from '../../../shared/sportpleinpark.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-skatepark'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const ground = terrainMesh();

// Compare all four moving treads against the displayed ramp instance and
// the two land faces beneath it, independently of the controller heights.
async function wheelGaps(page, samples) {
  const { mesh, tread } = await page.evaluate(() => {
    const box = window.park.getObjectByName('Funbox');
    const matrix = box.matrixWorld.clone();
    box.getMatrixAt(0, matrix);
    matrix.premultiply(box.matrixWorld);
    const mesh = [], tread = [], p = box.position.clone();
    for (const i of box.geometry.index.array) {
      p.fromBufferAttribute(box.geometry.attributes.position, i).applyMatrix4(matrix);
      mesh.push(p.x, p.z, p.y);
    }
    const rim = window.board.getObjectByName('Wheel').geometry.attributes.position;
    for (let i = 0; i < rim.count; i++) {
      p.fromBufferAttribute(rim, i);
      if (Math.hypot(p.y, p.z) >= 0.05) tread.push(p.toArray());
    }
    return { mesh, tread };
  });
  const ramp = new SurfaceTriangles(Float32Array.from(mesh));
  const gaps = [0, 0, 0, 0], p = new Vector3(), m = new Matrix4();
  for (const sample of samples) {
    assert.equal(sample.wheels.length, 4);
    for (const [i, wheel] of sample.wheels.entries()) {
      m.fromArray(wheel);
      let gap = Infinity;
      for (const vertex of tread) {
        p.fromArray(vertex).applyMatrix4(m);
        if (p.y > m.elements[13] - 0.045) continue;
        const surface = Math.max(ground(p.x, p.z), ramp.elevation(p.x, p.z) ?? -Infinity);
        gap = Math.min(gap, p.y - surface);
      }
      gaps[i] = Math.max(gaps[i], Math.abs(gap));
    }
  }
  console.log(samples.length, 'frames, peak wheel errors in mm', gaps.map((gap) => (gap * 1000).toFixed(2)));
  assert.ok(gaps.every((gap) => gap < 0.02));
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Sportpleinpark unavailable|longboard unavailable/i.test(m.text()))
      errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  async function arrive(u, v, yaw) {
    const from = parkPoint(u, v);
    await page.goto(origin + '/?roam=' + [from.x, from.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      window.samples = [];
      post.render = function (scene, ...args) {
        window.camera = args[0];
        window.park = scene.getObjectByName('Skatepark Kessel-Lo');
        const board = (window.board = scene.getObjectByName('Leuven · electric longboard'));
        if (board?.visible && board.getObjectByName('Wheel')) {
          const { x, y, z } = board.position;
          board.updateMatrixWorld(true);
          const wheels = board.getObjectsByProperty('name', 'Wheel').map((w) => w.matrixWorld.toArray());
          window.samples.push({ x, y, z, pitch: board.rotation.x, wheels });
        }
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.park?.visible &&
        window.park.getObjectByName('Bank')?.count === 2 &&
        window.park.getObjectByName('Tennisnet')?.count === 4 &&
        window.park.getObjectByName('Padelnet')?.count === 2 &&
        window.park.getObjectByName('Glas')?.material.transparent &&
        window.lb.e.city.pending === 0,
    );
    await page.waitForTimeout(500);
  }
  async function position() {
    const [x, , z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return parkLocal(x, z);
  }
  const along = skate.yaw - Math.PI / 2;
  for (const [name, start, v, end] of [
    ['west', -19, -1.45, 39],
    ['east', 41, -1.45, -10],
    ['ramp', 11.15, funbox.v, 20],
    ['ramp-reverse', 19.47, funbox.v, 10.62],
  ]) {
    const sign = Math.sign(end - start);
    await arrive(start, v, along + (sign < 0 ? Math.PI : 0));
    await page.keyboard.press('b');
    await page.waitForFunction(() => window.board?.visible && window.board.getObjectByName('Wheel'));
    await page.waitForTimeout(400);
    const wheels = await page.evaluate(() => {
      const points = [];
      window.board.traverse((o) => {
        if (o.name === 'Wheel') points.push(o.getWorldPosition(o.position.clone()).project(window.camera).toArray());
      });
      return points;
    });
    assert.equal(wheels.length, 4);
    assert.ok(
      wheels.every(([x, y, z]) => Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(z) < 1),
      JSON.stringify({ name, wheels }),
    );
    await shot(name);
    await page.keyboard.down('w');
    let p = await position();
    const deadline = Date.now() + 20000;
    let entrance = false;
    while (sign * (end - p.u) > 3.15 && Date.now() < deadline) {
      await page.waitForTimeout(24);
      p = await position();
      assert.ok(Math.abs(p.v - v) < 0.18, JSON.stringify(p));
      if (v !== funbox.v && !entrance && sign * (p.u - (sign > 0 ? 1 : 31)) > 0) {
        await shot(name + '-entrance');
        entrance = true;
      }
    }
    await page.keyboard.up('w');
    await page.waitForTimeout(950);
    p = await position();
    const samples = await page.evaluate(() => window.samples);
    assert.ok(Math.abs(end - p.u) < 1.25, JSON.stringify({ name, p }));
    console.log(name, 'rode', Math.abs(start - p.u).toFixed(2), 'm');
    if (v === funbox.v) {
      assert.ok(sign * (p.u - funbox.u) > funbox.half + 0.45);
      await wheelGaps(page, samples);
      const top = samples.filter((q) => Math.abs(parkLocal(q.x, q.z).u - funbox.u) < 0.81);
      const rise = Math.max(...top.map((q) => q.y)) - samples[0].y;
      const pitches = samples.map((q) => q.pitch);
      console.log(
        'Rise',
        rise.toFixed(3),
        'm, pitch range',
        Math.min(...pitches).toFixed(2),
        Math.max(...pitches).toFixed(2),
      );
      assert.ok(rise > 0.38 && rise < 0.56 && Math.min(...pitches) < -0.15 && Math.max(...pitches) > 0.15);
    }
    await page.keyboard.press('b');
    await page.waitForSelector('.street-head span:text("Free roam")');
    if (name === 'ramp') {
      await page.keyboard.down('d');
      const until = Date.now() + 7000;
      while (p.v < 9 && Date.now() < until) {
        await page.waitForTimeout(65);
        p = await position();
      }
      await page.keyboard.up('d');
      assert.ok(p.v > 8.95, 'blocked at rail ' + JSON.stringify(p));
      await shot('walk-around');
    } else {
      await page.keyboard.down('w');
      await page.waitForTimeout(970);
      await page.keyboard.up('w');
      assert.ok(sign * ((await position()).u - p.u) > 1.3);
    }
  }
  await arrive(22, 12, along + 2.17);
  await page.keyboard.press('h');
  await shot('from-south');
  await page.evaluate(({ x, z, yaw }) => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      const o = cam.clone();
      o.position.set(x - 18, 141, z - 13);
      o.up.set(-Math.sin(yaw), 0, -Math.cos(yaw));
      o.lookAt(x - 18, 31, z - 13);
      o.updateMatrixWorld(true);
      return draw.call(this, scene, o, ...args);
    };
  }, skate);
  await page.waitForTimeout(480);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
