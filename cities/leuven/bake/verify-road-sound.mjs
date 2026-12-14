import { streetMeters } from './streetMeters.mjs';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-road-sound'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const enter = (drop) => streetMeters(browser, origin, errors, drop);
  const [p, square] = await Promise.all([enter('832.04,-109.45,.35'), enter('419,122,1.82')]);
  await p.waitForTimeout(9950);
  await p.keyboard.down('s');
  await p.waitForTimeout(1700);
  await p.keyboard.up('s');
  await p.screenshot({ path: join(out, 'avenue.jpg') });
  await p.waitForTimeout(7600);
  const tracks = await p.evaluate(() => window.road.tracks);
  const distant = await square.evaluate(() => window.road.tracks.flat());
  await writeFile(join(out, 'sound.json'), JSON.stringify(tracks));
  const max = (rows, k) => Math.max(...rows.map((r) => r[k]));
  let pass = false,
    start = false;
  for (const rows of tracks) {
    const seen = rows.filter((r) => r.d < 1.6);
    if (seen.length < 4) continue;
    const near = seen.filter((r) => r.d < 1.6 && r.x > 816 && r.x < 848);
    const idle = seen.findIndex((r) => r.tyre < 0.003 && r.motor > 0.003 && r.hz < 40);
    const restart = idle >= 0 && seen.slice(idle).some((r) => r.tyre > 0.05 && r.hz > 47);
    const crossing =
      near.some((r) => r.left > r.right * 1.6 && r.left > 0.002) &&
      near.some((r) => r.right > r.left * 1.6 && r.right > 0.002);
    pass ||= crossing;
    start ||= restart;
    console.log(
      seen[0].name,
      seen.length,
      'samples, peak tyre',
      max(seen, 'tyre'),
      'left/right',
      max(seen, 'left'),
      max(seen, 'right'),
      { crossing, restart },
    );
  }
  console.log('Road samples on Ladeuzeplein', distant.length);
  assert.ok(pass && start);
  assert.equal(distant.length, 0);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
