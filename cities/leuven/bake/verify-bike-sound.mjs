import { streetMeters } from './streetMeters.mjs';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-bike-sound'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const enter = (drop) => streetMeters(browser, origin, errors, drop, true);
  const [p, corner] = await Promise.all([enter('974,-141.75,-1.318'), enter('832,-109,.31')]);
  await p.waitForFunction(() => window.road.tracks.some((track) => track.at(-1)?.support < -0.9), null, {
    timeout: 21000,
  });
  await p.waitForTimeout(500);
  await p.keyboard.down('d');
  await p.waitForTimeout(930);
  await p.keyboard.up('d');
  await p.waitForTimeout(8100);
  const tracks = (await Promise.all([p, corner].map((q) => q.evaluate(() => window.road.tracks)))).flat();
  await writeFile(join(out, 'sound.json'), JSON.stringify(tracks));
  let stops = 0,
    coast = 0,
    drive = 0,
    east = 0,
    west = 0,
    peak = 0;
  for (const rows of tracks) {
    const seen = rows.filter((r) => r.d < 1.6);
    if (seen.length < 4) continue;
    const move = seen.at(-1).x - seen[0].x;
    const level = Math.max(...seen.map((r) => Math.max(r.left, r.right)));
    if (level > 0.001) {
      if (move > 4) east++;
      if (move < -4) west++;
    }
    for (let i = 1; i < seen.length; i++) {
      const a = seen[i - 1],
        r = seen[i];
      if (a.id !== r.id) continue;
      if (r.support < -0.9 && r.tyre < 0.001 && r.tick < 0.001) stops++;
      if (Math.abs(r.wheel - a.wheel) > 0.01) {
        if (r.crank === a.crank && r.tick > 0.04) coast++;
        if (r.crank !== a.crank && r.tick < 0.003 && r.tyre > 0.005) drive++;
      }
    }
    peak = Math.max(peak, level);
  }
  console.log('Samples and passes', { stops, coast, drive, east, west, peak });
  assert.ok(stops && coast && drive && east && west && peak < 0.09);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
