import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { cpus, machine, platform } from 'node:os';
import { chromium } from 'playwright';
import { landmarks } from '../../../web/src/game/guide.ts';
import { playableGrid } from '../tests/playableGrid.ts';

// These links are a fixed compatibility fixture. Keep them independent of the current guide.
// Also exercise new destinations and entries whose coordinates changed.
const [port = '8787', out = 'shots/saved-links.md'] = process.argv.slice(2);
assert.match(port, /^\d{1,5}$/);
const origin = 'http://127.0.0.1:' + port;
const saved = JSON.parse(readFileSync(new URL('./saved-street-links.json', import.meta.url), 'utf8'));
assert.equal(new Set(saved.map(([name]) => name)).size, 27);
const newer = landmarks.map(([name, x, z, yaw]) => [name, '/?roam=' + [x, z, yaw].join(',')])
  .filter(([name, link]) => !saved.some(([n, url]) => n === name && url === link));
const nav = playableGrid();
const revision = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim();
const entry = readFileSync('dist/index.html', 'utf8').match(/\/assets\/index-[\w-]+\.js/)[0];
const viewport = { width: 960, height: 640 };
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const rows = [], errors = [];
let city;
try {
  const page = await browser.newPage({ viewport });
  page.on('pageerror', err => errors.push(err.message));
  page.on('response', r => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  let next = 0;
  for (const [name, link] of [...saved, ...newer]) {
    // Each navigation opens a new event stream. Respect the server's
    // sustained allowance of one new stream per five seconds.
    if (Date.now() < next) await page.waitForTimeout(next - Date.now());
    next = Date.now() + 5100;
    const url = new URL(link, origin);
    assert.equal(url.origin, origin);
    const [x, z] = url.searchParams.get('roam').split(',').map(Number);
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.waitForFunction(() => window.lb.e.city.pending === 0 && !document.querySelector('.explore').disabled);
    await page.waitForTimeout(500);
    await page.waitForFunction(() => !Array.from(document.querySelectorAll('.roam-interact button'))
      .some(b => b.getClientRects().length && /Opening |Preparing /.test(b.textContent)));
    const actual = await page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      const actions = Array.from(document.querySelectorAll('.roam-interact button:enabled'))
        .filter(b => b.getClientRects().length).map(b => b.textContent.trim());
      return { x, z, actions, city: window.lb.e.city.version, entry: document.querySelector('script[type="module"]').src };
    });
    assert.equal(actual.entry, origin + entry);
    city ??= actual.city;
    assert.equal(actual.city, city);
    const distance = Math.hypot(x - actual.x, z - actual.z);
    const moved = distance > 0.001;
    if (!nav.positionOpen(actual)) errors.push(name + ' arrived on blocked ground');
    rows.push({ name, x, z, actual, distance, moved });
    console.log(rows.length, name, distance.toFixed(3), actual.actions.join(', '));
  }
} finally {
  await browser.close();
}
const table = entries => [
  '| Destination | Requested x, z | Actual x, z | Offset (m) | Moved | Available actions |',
  '| --- | ---: | ---: | ---: | --- | --- |',
  ...entries.map(({ name, x, z, actual, distance, moved }) =>
    `| ${name} | ${x.toFixed(3)}, ${z.toFixed(3)} | ${actual.x.toFixed(3)}, ${actual.z.toFixed(3)} | ${distance.toFixed(3)} | ${moved ? 'Yes' : 'No'} | ${actual.actions.join(', ') || '—'} |`),
].join('\n');
const moved = rows.filter(row => row.moved);
const report = `# Leuven street links

The [saved URLs](../cities/leuven/bake/saved-street-links.json) preserve 27 original Explore destinations. The [replay](../cities/leuven/bake/verify-saved-links.mjs) opens each URL in the built game, including its heading. It adds any new or changed entries in the current guide for comparison.

Local build \`${revision}\`, \`${entry}\`, map \`${city}\`. Tested ${new Date().toISOString().slice(0, 10)} with Chrome ${browser.version()}, ${platform()} ${machine()}, ${cpus()[0].model}, ${viewport.width} × ${viewport.height}, mini resolution, solo play.

${rows.length} links opened. ${moved.length} forced relocations. Coordinates are metres east and south of the game origin. The offset uses the unrounded requested and actual player positions before any input. A move over 1 mm counts as a relocation. The [navigation test](../cities/leuven/tests/savedStreetLinks.test.ts) checks that the original points allow a walk of at least 80 cm in one direction. The last column lists visible, enabled interaction prompts half a second after the street loads and once opening prompts clear. A dash means no local prompt. Standard controls such as Explore and the map are omitted. Passing people and buses can change the prompts.

## Saved destinations

${table(rows.slice(0, saved.length))}

## New or changed destinations

${table(rows.slice(saved.length))}

## Repeating the check

Run \`npm run build\` and start the local server with \`HOST=127.0.0.1 PORT=8787 DISABLE_ADAPTERS=. DATA_DIR=shots/saved-links npm start\`. In a second terminal run \`node --import tsx cities/leuven/bake/verify-saved-links.mjs 8787 shots/saved-links.md\` from the same checkout. The replay writes its results before failing on a relocation so the affected link is identifiable.
`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, report);
assert.deepEqual(errors, []);
assert.deepEqual(moved.map(row => row.name), []);
