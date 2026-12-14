import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { playerViews } from './playerViews.mjs';
import { decodeFooting, footingAt } from '../../../shared/streetGround.ts';

// Martelarenplein includes pavement, paved square and asphalt within a
// few strides. Match the actual sound at a planted ankle to the city grid.
await playerViews('soles', async ({ enter, out }) => {
  const page = await enter('975,-158.3,1.56');
  const response = await page.request.get(new URL('/city/footing.bin', page.url()).href);
  assert.ok(response.ok());
  const grid = decodeFooting(Uint8Array.from(await response.body()).buffer);
  await page.evaluate(() => {
    const connects = new WeakMap(),
      positions = new WeakMap();
    const connect = AudioNode.prototype.connect,
      start = AudioBufferSourceNode.prototype.start,
      set = PannerNode.prototype.setPosition;
    const t = window.trial;
    t.rows = [];
    AudioNode.prototype.connect = function (node, ...args) {
      connects.set(this, node);
      return connect.call(this, node, ...args);
    };
    PannerNode.prototype.setPosition = function (...args) {
      positions.set(this, args);
      return set.apply(this, args);
    };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const pan = connects.get(connects.get(this));
      const position = positions.get(pan);
      if (this.buffer?.sampleRate === 24000 && position) {
        const [x, y, z] = position;
        const point = t.player.position.clone().set(x, y, z);
        const walkers = t.scene.children.filter(
          (c) => c.name === 'walking' && c.visible && c.position.distanceTo(point) < 1,
        );
        let gap = Infinity,
          id;
        for (const actor of walkers)
          for (const foot of ['ikfootL', 'ikfootR']) {
            const ankle = actor.getObjectByName(foot)?.getWorldPosition(point.clone());
            if (!ankle || ankle.distanceTo(point) >= gap) continue;
            id = actor.id;
            gap = ankle.distanceTo(point);
          }
        t.rows.push({ time: this.context.currentTime, id, x, z, gap, duration: this.buffer.duration });
      }
      return start.apply(this, args);
    };
  });
  await page.waitForTimeout(5100);
  await page.keyboard.down('w');
  await page.waitForTimeout(3100);
  await page.keyboard.up('w');
  await page.waitForTimeout(4800);
  const rows = await page.evaluate(() => window.trial.rows);
  const seen = new Set(),
    last = new Map();
  let changes = 0;
  for (const row of rows) {
    const material = (row.material = footingAt(grid, row.x, row.z));
    const played =
      row.duration < 0.14 ? 'square' : row.duration < 0.165 ? 'street' : row.duration < 0.19 ? 'path' : 'grass';
    assert.equal(played, material, JSON.stringify(row));
    assert.ok(row.gap < 0.001, JSON.stringify(row));
    if (last.has(row.id) && last.get(row.id) !== material) changes++;
    last.set(row.id, material);
    seen.add(material);
  }
  await writeFile(join(out, 'surfaces.json'), JSON.stringify(rows));
  console.log('Walkers', last.size, 'contacts', rows.length, 'ground', Array.from(seen), 'changes', changes);
  assert.ok(rows.length >= 6 && seen.size >= 2 && changes > 0);
});
