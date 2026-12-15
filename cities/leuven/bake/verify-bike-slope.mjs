import assert from 'node:assert/strict';
import { Matrix4, Vector3 } from 'three';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { streetWalk } from './streetWalk.mjs';

// Compare the actual tyre vertices with the triangles being drawn on Naamsesteenweg.
await streetWalk('bike-slope', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Naamsesteenweg · overweg')?.visible;
  const x = -330.3;
  for (const [direction, name] of [[1, 'uphill'], [-1, 'downhill']]) {
    const z = direction === 1 ? 1905 : 1923;
    await arrive({ x, z }, { x, z: z + direction }, ready, true);
    await page.keyboard.press('v');
    await page.keyboard.press('c');
    await page.waitForFunction(() => window.scene.getObjectByName('Leuven · city bike')?.getObjectByName('Kader'));
    const { mesh, tread } = await page.evaluate(() => {
      const bike = window.scene.getObjectByName('Leuven · city bike');
      const wheels = bike.getObjectsByProperty('name', 'Wiel');
      const geometry = window.scene.getObjectByName('Naamsesteenweg · overweg').geometry;
      const mesh = [], tread = [];
      const p = bike.position.clone();
      for (const i of geometry.index.array) {
        p.fromBufferAttribute(geometry.attributes.position, i);
        mesh.push(p.x, p.z, p.y);
      }
      const rim = wheels[0].geometry.attributes.position;
      for (let i = 0; i < rim.count; i++) {
        p.fromBufferAttribute(rim, i);
        if (Math.hypot(p.y, p.z) > 0.343) tread.push(p.toArray());
      }
      // A side camera observes the normal pedal and brake inputs.
      const post = window.lb.e.post, draw = post.render;
      window.samples = [];
      post.render = function (scene, cam, ...args) {
        bike.updateMatrixWorld(true);
        const { x, y, z } = bike.position;
        const saddle = p.set(0, 0.848, -0.169).applyMatrix4(bike.matrixWorld);
        window.samples.push({ z, seat: saddle.y, pitch: -bike.rotation.x, wheels: wheels.map(w => w.matrixWorld.toArray()) });
        const side = cam.clone();
        side.position.set(x + 2.52, y + 0.71, z);
        side.lookAt(x, y + 0.91, z);
        side.updateMatrixWorld(true);
        return draw.call(this, scene, side, ...args);
      };
      return { mesh, tread };
    });
    await page.keyboard.down('w');
    await page.waitForFunction((d) => d * (window.samples.at(-1)?.z - (d === 1 ? 1913.25 : 1915.5)) > 0, direction);
    await shot(name);
    await page.keyboard.up('w');
    await page.keyboard.down('s');
    await page.waitForFunction(() => {
      const rows = window.samples;
      return rows.length >= 10 && rows.at(-1).z === rows.at(-10).z;
    });
    await page.keyboard.up('s');
    await shot(name + '-stop');

    const rows = await page.evaluate(() => window.samples);
    const road = new SurfaceTriangles(Float32Array.from(mesh));
    const gaps = [0, 0];
    const p = new Vector3(), m = new Matrix4();
    assert.ok(rows.some(row => row.pitch * direction > 0.09));
    for (const [i, row] of rows.entries()) {
      assert.equal(row.wheels.length, 2);
      for (const [w, matrix] of row.wheels.entries()) {
        m.fromArray(matrix);
        let gap = Infinity;
        for (const v of tread) {
          p.fromArray(v).applyMatrix4(m);
          if (p.y > m.elements[13] - 0.321) continue;
          gap = Math.min(gap, p.y - road.elevation(p.x, p.z));
        }
        gaps[w] = Math.max(gaps[w], Math.abs(gap));
      }
      if (!i) continue;
      const travel = Math.abs(row.z - rows[i - 1].z);
      assert.ok(Math.abs(row.seat - rows[i - 1].seat) <= 0.16 * travel + 0.0001, 'Saddle jump at ' + row.z);
    }
    const stopped = rows.slice(-10);
    assert.ok(stopped.every(row => row.z === stopped[0].z && Math.abs(row.seat - stopped[0].seat) < 0.0001));
    console.log(name, rows.length, 'frames, peak tyre errors in mm', gaps.map(gap => gap * 1000));
    assert.ok(gaps.every(gap => gap < 0.0015));
  }
});
